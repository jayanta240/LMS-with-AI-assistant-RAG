from datetime import datetime

from services.postgres_db import get_db_connection


# ============================================================
# DATABASE INITIALIZATION
# ============================================================

def init_db():
    """
    Ensure the core PostgreSQL tables used by this module exist.

    Existing migrated data is preserved.
    """

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            # ========================================================
            # COMPANIES
            # ========================================================

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS companies (
                    id INTEGER PRIMARY KEY,
                    company_name TEXT NOT NULL,
                    company_email TEXT,
                    company_phone TEXT,
                    company_address TEXT,
                    status TEXT DEFAULT 'active',
                    created_at TIMESTAMP,
                    logo_url TEXT DEFAULT '',
                    logo_public_id TEXT DEFAULT '',
                    primary_color TEXT DEFAULT '#FBBF24',
                    secondary_color TEXT DEFAULT '#0F172A',
                    accent_color TEXT DEFAULT '#F59E0B'
                )
            """)

            # ========================================================
            # DEPARTMENTS
            # ========================================================

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS departments (
                    id INTEGER PRIMARY KEY,
                    company_id INTEGER,
                    department_name TEXT,
                    department_head INTEGER,
                    created_at TIMESTAMP
                )
            """)

            # ========================================================
            # USERS
            # ========================================================

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY,
                    name TEXT,
                    email TEXT UNIQUE,
                    password_hash TEXT,
                    role TEXT,
                    company_id INTEGER,
                    department_id INTEGER,
                    created_at TIMESTAMP
                )
            """)

            # ========================================================
            # ENROLLMENTS
            # ========================================================

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS enrollments (
                    id INTEGER PRIMARY KEY,
                    user_id INTEGER,
                    course_id INTEGER,
                    assigned_at TIMESTAMP
                )
            """)

            # ========================================================
            # UPLOADED FILES
            # ========================================================

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS uploaded_files (
                    id INTEGER PRIMARY KEY,
                    filename TEXT,
                    filetype TEXT,
                    cloudinary_url TEXT,
                    size_mb DOUBLE PRECISION,
                    uploaded_at TIMESTAMP,
                    company_id INTEGER
                )
            """)
            cursor.execute("""
                ALTER TABLE uploaded_files
                ADD COLUMN IF NOT EXISTS company_id INTEGER
            """)
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_uploaded_files_company_id
                ON uploaded_files(company_id)
            """)
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_uploaded_files_company_filename_uploaded
                ON uploaded_files(company_id, filename, uploaded_at DESC, id DESC)
            """)

            # ========================================================
            # ISSUE IMAGES
            # ========================================================

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS issue_images (
                    id INTEGER PRIMARY KEY,
                    image_url TEXT,
                    public_id TEXT,
                    problem TEXT,
                    solution TEXT,
                    created_at TIMESTAMP,
                    company_id INTEGER,
                    visibility_scope TEXT DEFAULT 'company',
                    department_ids INTEGER[] DEFAULT '{}'
                )
            """)
            cursor.execute("ALTER TABLE issue_images ADD COLUMN IF NOT EXISTS company_id INTEGER")
            cursor.execute("ALTER TABLE issue_images ADD COLUMN IF NOT EXISTS visibility_scope TEXT DEFAULT 'company'")
            cursor.execute("ALTER TABLE issue_images ADD COLUMN IF NOT EXISTS department_ids INTEGER[] DEFAULT '{}'")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_issue_images_company_id ON issue_images(company_id)")


# ============================================================
# FILE MANAGEMENT
# ============================================================

def add_file(
    filename,
    filetype,
    cloudinary_url,
    size_mb,
    company_id=None
):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                INSERT INTO uploaded_files
                (
                    filename,
                    filetype,
                    cloudinary_url,
                    size_mb,
                    uploaded_at,
                    company_id
                )
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                filename,
                filetype,
                cloudinary_url,
                size_mb,
                datetime.now(),
                company_id,
            ))

            return cursor.fetchone()[0]

def get_file_uploaded_at_by_company_and_filename(company_id, filename):
    """Return the latest upload timestamp for a company-owned file."""
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT uploaded_at
                FROM uploaded_files
                WHERE company_id = %s AND filename = %s
                ORDER BY uploaded_at DESC, id DESC
                LIMIT 1
            """, (company_id, filename))
            row = cursor.fetchone()
    return row[0].isoformat() if row and row[0] else None


def get_file_upload_timestamps_by_company_and_filenames(company_id, filenames):
    """Fetch latest upload timestamps for many company files in one DB round trip."""
    names = list({str(name) for name in filenames if name})
    if not names:
        return {}

    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT DISTINCT ON (filename) filename, uploaded_at
                FROM uploaded_files
                WHERE company_id = %s AND filename = ANY(%s)
                ORDER BY filename, uploaded_at DESC NULLS LAST, id DESC
            """, (company_id, names))
            rows = cursor.fetchall()

    return {
        filename: uploaded_at.isoformat()
        for filename, uploaded_at in rows
        if uploaded_at is not None
    }


def get_file_url_by_company_and_filename(
    company_id,
    filename
):
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT cloudinary_url
                FROM uploaded_files
                WHERE company_id = %s
                  AND filename = %s
                ORDER BY id DESC
                LIMIT 1
            """, (
                company_id,
                filename
            ))

            row = cursor.fetchone()

    return row[0] if row and row[0] else None


def get_all_files():

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                SELECT *
                FROM uploaded_files
                ORDER BY id DESC
            """)

            return cursor.fetchall()

def get_file_count(company_id=None):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            if company_id is not None:

                cursor.execute("""
                    SELECT COUNT(*)
                    FROM uploaded_files
                    WHERE company_id = %s
                """, (company_id,))

            else:

                cursor.execute("""
                    SELECT COUNT(*)
                    FROM uploaded_files
                """)

            return cursor.fetchone()[0] or 0

        
def delete_file(file_id):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                DELETE FROM uploaded_files
                WHERE id = %s
            """, (
                file_id,
            ))

            return cursor.rowcount > 0


# ============================================================
# ISSUE IMAGE KNOWLEDGE BASE
# ============================================================

def add_issue(
    image_url,
    public_id,
    problem,
    solution,
    company_id=None,
    visibility_scope="company",
    department_ids=None
):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                INSERT INTO issue_images
                (
                    image_url,
                    public_id,
                    problem,
                    solution,
                    created_at,
                    company_id,
                    visibility_scope,
                    department_ids
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                image_url,
                public_id,
                problem,
                solution,
                datetime.now(),
                company_id,
                visibility_scope,
                department_ids or [],
            ))

            return cursor.fetchone()[0]


def get_all_issues(company_id=None):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT *
                FROM issue_images
                WHERE company_id = %s OR company_id IS NULL
                ORDER BY id DESC
            """, (company_id,))
            return cursor.fetchall()


def delete_issue(issue_id):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                DELETE FROM issue_images
                WHERE id = %s
            """, (
                issue_id,
            ))

            return cursor.rowcount > 0


# ============================================================
# UPDATE COURSE
# ============================================================

def update_course(
    course_id,
    title,
    description,
    thumbnail_url
):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                UPDATE courses
                SET
                    title = %s,
                    description = %s,
                    thumbnail_url = %s
                WHERE id = %s
            """, (
                title,
                description,
                thumbnail_url,
                course_id,
            ))

            return cursor.rowcount > 0


# ============================================================
# DELETE COURSE
# ============================================================

def delete_course(course_id):

    with get_db_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                DELETE FROM courses
                WHERE id = %s
            """, (
                course_id,
            ))

            return cursor.rowcount > 0