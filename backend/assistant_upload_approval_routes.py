from pathlib import Path
from uuid import uuid4
import mimetypes
import os

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from services.auth_dependency import get_current_user
from services.postgres_db import get_db_connection

router = APIRouter(prefix="/api/assistant-uploads", tags=["AI Assistant Upload Approvals"])
UPLOAD_ROOT = Path(os.getenv("ASSISTANT_PENDING_UPLOAD_DIR", "uploads/assistant_pending")).resolve()
MAX_FILE_SIZE = 100 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".mp4", ".mov", ".avi"}


def init_assistant_upload_approval_db():
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS assistant_upload_approvals (
                    id BIGSERIAL PRIMARY KEY,
                    company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
                    uploaded_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
                    filename TEXT NOT NULL,
                    file_path TEXT NOT NULL,
                    size_mb NUMERIC(10,2) NOT NULL DEFAULT 0,
                    visibility VARCHAR(20) NOT NULL CHECK (visibility IN ('company','department')),
                    status VARCHAR(40) NOT NULL,
                    department_review_by INTEGER REFERENCES users(id),
                    department_review_note TEXT DEFAULT '',
                    learning_delivery_review_by INTEGER REFERENCES users(id),
                    learning_delivery_review_note TEXT DEFAULT '',
                    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
                )
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_assistant_upload_approvals_queue ON assistant_upload_approvals(company_id, status, created_at DESC)")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_assistant_upload_approvals_department ON assistant_upload_approvals(company_id, department_id, status)")


def stage_assistant_upload(file: UploadFile, visibility: str, department_id, user):
    role = user.get("role")
    company_id = user.get("company_id")
    user_id = user.get("user_id")
    if not company_id or not user_id:
        raise HTTPException(status_code=400, detail="Company or user information is missing.")
    if visibility not in {"company", "department"}:
        raise HTTPException(status_code=400, detail="Only Company and Department uploads use this approval workflow.")
    if visibility == "company" and role != "company_admin":
        raise HTTPException(status_code=403, detail="Only Company Admins can submit Company knowledge.")
    if visibility == "department" and role not in {"company_admin", "department_head"}:
        raise HTTPException(status_code=403, detail="Only Company Admins or Department Heads can submit Department knowledge.")
    if visibility == "department":
        if not department_id:
            raise HTTPException(status_code=400, detail="department_id is required for Department knowledge.")
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT id FROM departments WHERE id=%s AND company_id=%s", (department_id, company_id))
                if not cur.fetchone():
                    raise HTTPException(status_code=403, detail="The selected department does not belong to your company.")
        if role == "department_head" and int(user.get("department_id") or 0) != int(department_id):
            raise HTTPException(status_code=403, detail="You can submit knowledge only for your own department.")
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Supported files: PDF, DOCX, MP4, MOV and AVI.")
    data = file.file.read(MAX_FILE_SIZE + 1)
    if not data or len(data) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File must be between 1 byte and 100 MB.")
    UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)
    stored = f"{uuid4().hex}{suffix}"
    path = UPLOAD_ROOT / stored
    path.write_bytes(data)
    status = "pending_learning_delivery" if visibility == "company" else "pending_department"
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO assistant_upload_approvals
                    (company_id, department_id, uploaded_by, filename, file_path, size_mb, visibility, status)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id
                """, (int(company_id), int(department_id) if department_id else None, int(user_id),
                      file.filename or stored, str(path), round(len(data)/(1024*1024), 2), visibility, status))
                upload_id = cur.fetchone()[0]
    except Exception:
        path.unlink(missing_ok=True)
        raise
    return {"id": upload_id, "filename": file.filename, "status": status, "message": "File submitted for approval. It is not searchable until all required approvals are complete."}


class ApprovalDecision(BaseModel):
    decision: str
    note: str = ""


@router.get("/pending")
def pending_uploads(user=Depends(get_current_user)):
    role = user.get("role")
    if role not in {"company_admin", "department_head", "learning_delivery_head", "learning_delivery_agent"}:
        raise HTTPException(status_code=403, detail="You cannot view upload approvals.")
    company_id = user.get("company_id")
    if not company_id:
        raise HTTPException(status_code=403, detail="Company information is missing.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            if role == "department_head":
                cur.execute("""
                    SELECT a.id,a.filename,a.visibility,a.status,a.size_mb,a.created_at,
                           d.department_name,u.name
                    FROM assistant_upload_approvals a
                    LEFT JOIN departments d ON d.id=a.department_id
                    JOIN users u ON u.id=a.uploaded_by
                    WHERE a.company_id=%s AND a.department_id=%s AND a.status='pending_department'
                    ORDER BY a.created_at DESC
                """, (company_id, int(user.get("department_id") or 0)))
            elif role in {"learning_delivery_head", "learning_delivery_agent"}:
                cur.execute("""
                    SELECT a.id,a.filename,a.visibility,a.status,a.size_mb,a.created_at,
                           d.department_name,u.name
                    FROM assistant_upload_approvals a
                    LEFT JOIN departments d ON d.id=a.department_id
                    JOIN users u ON u.id=a.uploaded_by
                    WHERE a.company_id=%s AND a.status='pending_learning_delivery'
                    ORDER BY a.created_at DESC
                """, (company_id,))
            else:
                cur.execute("""
                    SELECT a.id,a.filename,a.visibility,a.status,a.size_mb,a.created_at,
                           d.department_name,u.name
                    FROM assistant_upload_approvals a
                    LEFT JOIN departments d ON d.id=a.department_id
                    JOIN users u ON u.id=a.uploaded_by
                    WHERE a.company_id=%s AND a.status IN ('pending_department','pending_learning_delivery')
                    ORDER BY a.created_at DESC
                """, (company_id,))
            rows = cur.fetchall()
    return [{
        "id": r[0], "filename": r[1], "visibility": r[2], "status": r[3],
        "size_mb": float(r[4] or 0), "created_at": r[5].isoformat() if r[5] else None,
        "department": r[6], "uploaded_by": r[7]
    } for r in rows]



@router.get("/rejected")
def rejected_uploads(user=Depends(get_current_user)):
    if user.get("role") != "company_admin":
        raise HTTPException(status_code=403, detail="Only Company Admins can view rejected uploads.")
    company_id = user.get("company_id")
    if not company_id:
        raise HTTPException(status_code=403, detail="Company information is missing.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT a.id, a.filename, a.visibility, a.size_mb, a.created_at,
                       d.department_name, u.name, a.department_review_note,
                       a.learning_delivery_review_note,
                       CASE WHEN a.learning_delivery_review_by IS NOT NULL THEN 'Learning & Delivery'
                            WHEN a.department_review_by IS NOT NULL THEN 'Department Head'
                            ELSE 'Unknown' END AS rejected_by
                FROM assistant_upload_approvals a
                LEFT JOIN departments d ON d.id=a.department_id
                JOIN users u ON u.id=a.uploaded_by
                WHERE a.company_id=%s AND a.status='rejected'
                ORDER BY a.updated_at DESC
            """, (company_id,))
            rows = cur.fetchall()
    return [{
        "id": r[0], "filename": r[1], "visibility": r[2],
        "size_mb": float(r[3] or 0), "uploaded_at": r[4].isoformat() if r[4] else None,
        "department": r[5], "uploaded_by": r[6],
        "rejection_reason": (r[7] or r[8] or "").strip(),
        "rejected_by": r[9]
    } for r in rows]


@router.get("/{upload_id}/file")
def view_upload_file(upload_id: int, user=Depends(get_current_user)):
    role = user.get("role")
    if role not in {"company_admin", "department_head", "learning_delivery_head", "learning_delivery_agent"}:
        raise HTTPException(status_code=403, detail="You cannot view this uploaded material.")
    company_id = user.get("company_id")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT file_path, filename, department_id, visibility, status
                FROM assistant_upload_approvals
                WHERE id=%s AND company_id=%s
            """, (upload_id, company_id))
            row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Uploaded material not found.")
    file_path, filename, department_id, visibility, status = row
    if role == "department_head":
        if visibility != "department" or int(user.get("department_id") or 0) != int(department_id or 0):
            raise HTTPException(status_code=403, detail="This material is outside your department.")
    if role in {"learning_delivery_head", "learning_delivery_agent"} and status not in {"pending_learning_delivery", "rejected", "approved"}:
        raise HTTPException(status_code=403, detail="This material is not available for your review.")
    path = Path(file_path)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="The uploaded source file is no longer available.")
    return FileResponse(path, filename=filename, media_type=mimetypes.guess_type(filename)[0] or "application/octet-stream", content_disposition_type="inline")


@router.post("/{upload_id}/decision")
def decide_upload(upload_id: int, payload: ApprovalDecision, user=Depends(get_current_user)):
    if payload.decision not in {"approve", "reject"}:
        raise HTTPException(status_code=400, detail="Decision must be approve or reject.")
    if payload.decision == "reject" and not payload.note.strip():
        raise HTTPException(status_code=400, detail="A rejection reason is required.")
    role = user.get("role")
    company_id = user.get("company_id")
    if role not in {"department_head", "learning_delivery_head", "learning_delivery_agent"} or not company_id:
        raise HTTPException(status_code=403, detail="Only the relevant Department Head or Learning & Delivery Head can approve.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id,uploaded_by,company_id,department_id,filename,file_path,visibility,status
                FROM assistant_upload_approvals WHERE id=%s AND company_id=%s FOR UPDATE
            """, (upload_id, company_id))
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Pending upload not found.")
            _, uploaded_by, _, department_id, filename, file_path, visibility, status = row
            if role == "department_head":
                if visibility != "department" or status != "pending_department" or int(user.get("department_id") or 0) != int(department_id or 0):
                    raise HTTPException(status_code=403, detail="This upload is not awaiting your department's approval.")
                if int(uploaded_by) == int(user["user_id"]):
                    raise HTTPException(status_code=403, detail="You cannot approve your own Department knowledge upload.")
                if payload.decision == "reject":
                    cur.execute("UPDATE assistant_upload_approvals SET status='rejected',department_review_by=%s,department_review_note=%s,updated_at=NOW() WHERE id=%s",
                                (user["user_id"], payload.note.strip(), upload_id))
                    return {"success": True, "status": "rejected"}
                cur.execute("UPDATE assistant_upload_approvals SET status='pending_learning_delivery',department_review_by=%s,department_review_note=%s,updated_at=NOW() WHERE id=%s",
                            (user["user_id"], payload.note.strip(), upload_id))
                return {"success": True, "status": "pending_learning_delivery"}
            if status != "pending_learning_delivery":
                raise HTTPException(status_code=409, detail="This upload is not awaiting Learning & Delivery approval.")
            if payload.decision == "reject":
                cur.execute("UPDATE assistant_upload_approvals SET status='rejected',learning_delivery_review_by=%s,learning_delivery_review_note=%s,updated_at=NOW() WHERE id=%s",
                            (user["user_id"], payload.note.strip(), upload_id))
                return {"success": True, "status": "rejected"}
            path = Path(file_path)
            if not path.is_file():
                raise HTTPException(status_code=404, detail="The pending source file is missing.")
            from services.document_processor import process_document
            from services.video_processor import process_video
            from services.file_db import add_file
            import cloudinary.uploader
            is_video = path.suffix.lower() in {".mp4", ".mov", ".avi"}
            cloud = cloudinary.uploader.upload(str(path), resource_type="video" if is_video else "raw")
            if is_video:
                process_video(str(path), cloud.get("secure_url") or cloud.get("url"), filename,
                              company_id=int(company_id), department_id=department_id,
                              uploaded_by=int(user["user_id"]), visibility=visibility)
                filetype = "video"
            else:
                process_document(str(path), filename, company_id=int(company_id),
                                 department_id=department_id, uploaded_by=int(user["user_id"]),
                                 visibility=visibility)
                filetype = "document"
            add_file(filename=filename, filetype=filetype,
                     cloudinary_url=cloud.get("secure_url") or cloud.get("url"),
                     size_mb=round(path.stat().st_size/(1024*1024), 2), company_id=int(company_id))
            cur.execute("UPDATE assistant_upload_approvals SET status='approved',learning_delivery_review_by=%s,learning_delivery_review_note=%s,updated_at=NOW() WHERE id=%s",
                        (user["user_id"], payload.note.strip(), upload_id))
            path.unlink(missing_ok=True)
    return {"success": True, "status": "approved", "message": "Approved content has been processed and added to the knowledge base."}
