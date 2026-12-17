import os
import re
import shutil
import subprocess
import tempfile
from datetime import datetime
from io import BytesIO

import cloudinary
import cloudinary.uploader
import requests
from PIL import Image

from config import settings
from services.postgres_db import get_db_connection

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)

MAX_TEMPLATE_BYTES = 20 * 1024 * 1024
ALLOWED_EXTENSIONS = {
    ".pdf", ".png", ".jpg", ".jpeg", ".webp",
    ".doc", ".docx", ".odt", ".rtf",
    ".ppt", ".pptx", ".odp",
    ".svg",
}
OFFICE_EXTENSIONS = {".doc", ".docx", ".odt", ".rtf", ".ppt", ".pptx", ".odp", ".svg"}


def ensure_certificate_template_table():
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS company_certificate_templates (
                    company_id INTEGER PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
                    original_url TEXT NOT NULL,
                    pdf_url TEXT NOT NULL,
                    original_filename TEXT NOT NULL,
                    file_extension TEXT NOT NULL,
                    file_size BIGINT NOT NULL,
                    updated_by INTEGER,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    is_active BOOLEAN NOT NULL DEFAULT TRUE
                )
            """)


    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("ALTER TABLE company_certificate_templates ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE")


def get_company_certificate_template(company_id):
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT company_id, original_url, pdf_url, original_filename,
                       file_extension, file_size, updated_at, is_active
                FROM company_certificate_templates
                WHERE company_id = %s
            """, (company_id,))
            row = cursor.fetchone()
    if not row:
        return None
    return {
        "company_id": row[0], "original_url": row[1], "pdf_url": row[2],
        "original_filename": row[3], "file_extension": row[4],
        "file_size": row[5],
        "updated_at": row[6].isoformat() if row[6] else None,
        "is_active": bool(row[7]),
    }


def set_company_certificate_template_active(company_id, is_active):
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("UPDATE company_certificate_templates SET is_active = %s, updated_at = CURRENT_TIMESTAMP WHERE company_id = %s", (bool(is_active), company_id))
            return cursor.rowcount > 0


def _convert_to_pdf(contents, filename):
    extension = os.path.splitext(filename)[1].lower()
    with tempfile.TemporaryDirectory(prefix="lms-certificate-") as directory:
        source = os.path.join(directory, "template" + extension)
        with open(source, "wb") as handle:
            handle.write(contents)
        output = os.path.join(directory, "template.pdf")
        if extension == ".pdf":
            return contents
        if extension in {".png", ".jpg", ".jpeg", ".webp"}:
            with Image.open(BytesIO(contents)) as image:
                image = image.convert("RGB")
                image.save(output, "PDF", resolution=150)
        else:
            executable = shutil.which("libreoffice") or shutil.which("soffice")
            if not executable:
                raise ValueError("Office and SVG files require LibreOffice conversion, which is unavailable on the server.")
            result = subprocess.run(
                [executable, "--headless", "-env:UserInstallation=file://" + os.path.join(directory, "lo-profile"),
                 "--convert-to", "pdf", "--outdir", directory, source],
                capture_output=True, text=True, timeout=45, check=False,
            )
            if result.returncode != 0 or not os.path.exists(output):
                raise ValueError("This file could not be converted to PDF. Please check that it opens correctly and try again.")
        with open(output, "rb") as handle:
            converted = handle.read()
        if not converted.startswith(b"%PDF"):
            raise ValueError("The uploaded file did not produce a valid PDF.")
        return converted


def save_company_certificate_template(company_id, user_id, filename, contents):
    extension = os.path.splitext(filename or "")[1].lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported file format. Upload PDF, PNG, JPG, JPEG, WEBP, SVG, DOC, DOCX, ODT, RTF, PPT, PPTX or ODP.")
    if not contents or len(contents) > MAX_TEMPLATE_BYTES:
        raise ValueError("Certificate template must be between 1 byte and 20 MB.")
    # Verify common file signatures before conversion; extension alone is not trusted.
    signatures = {
        ".pdf": contents.startswith(b"%PDF"),
        ".png": contents.startswith(b"\\x89PNG\\r\\n\\x1a\\n"),
        ".jpg": contents.startswith(b"\\xff\\xd8\\xff"),
        ".jpeg": contents.startswith(b"\\xff\\xd8\\xff"),
        ".webp": len(contents) >= 12 and contents[:4] == b"RIFF" and contents[8:12] == b"WEBP",
        ".docx": contents.startswith(b"PK"),
        ".pptx": contents.startswith(b"PK"),
        ".odt": contents.startswith(b"PK"),
        ".odp": contents.startswith(b"PK"),
        ".doc": contents.startswith(b"\\xd0\\xcf\\x11\\xe0"),
        ".ppt": contents.startswith(b"\\xd0\\xcf\\x11\\xe0"),
    }
    if extension in signatures and not signatures[extension]:
        raise ValueError("The file contents do not match the selected file format.")
    if extension == ".svg":
        try:
            text = contents[:2_000_000].decode("utf-8").lower()
            if "<svg" not in text or "<!entity" in text or "<!doctype" in text:
                raise ValueError()
        except Exception:
            raise ValueError("Invalid or unsafe SVG file.")
    pdf_contents = _convert_to_pdf(contents, filename)
    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", os.path.basename(filename))[:120]
    folder = f"lms/certificate-templates/company-{company_id}"
    original_result = cloudinary.uploader.upload(
        BytesIO(contents), resource_type="raw", folder=folder,
        public_id=f"source-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')}-{safe_name}",
        overwrite=False,
    )
    pdf_result = cloudinary.uploader.upload(
        BytesIO(pdf_contents), resource_type="raw", folder=folder,
        public_id=f"print-ready-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')}",
        format="pdf", overwrite=False,
    )
    original_url = original_result.get("secure_url")
    pdf_url = pdf_result.get("secure_url")
    if not original_url or not pdf_url:
        raise RuntimeError("Cloud storage did not return the uploaded template URLs.")
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                INSERT INTO company_certificate_templates
                    (company_id, original_url, pdf_url, original_filename,
                     file_extension, file_size, updated_by, updated_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
                ON CONFLICT (company_id) DO UPDATE SET
                    original_url = EXCLUDED.original_url,
                    pdf_url = EXCLUDED.pdf_url,
                    original_filename = EXCLUDED.original_filename,
                    file_extension = EXCLUDED.file_extension,
                    file_size = EXCLUDED.file_size,
                    updated_by = EXCLUDED.updated_by,
                    updated_at = CURRENT_TIMESTAMP
            """, (company_id, original_url, pdf_url, safe_name, extension.lstrip("."), len(contents), user_id))
    return get_company_certificate_template(company_id)


def delete_company_certificate_template(company_id):
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("DELETE FROM company_certificate_templates WHERE company_id = %s", (company_id,))
            return cursor.rowcount > 0
