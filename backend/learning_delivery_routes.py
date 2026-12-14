from datetime import datetime
from typing import Optional
from pathlib import Path
from uuid import uuid4
import os
import shutil

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel, Field
from services.auth_dependency import get_current_user
from services.postgres_db import get_db_connection
from services.auth_service import hash_password
from services.user_db import create_user

router = APIRouter(prefix="/api/learning-delivery", tags=["Learning & Delivery"])
UPLOAD_ROOT = Path(os.getenv("LEARNING_DELIVERY_UPLOAD_DIR", "uploads/learning_delivery")).resolve()
ALLOWED_ROLES = {"company_admin", "department_head", "learning_delivery_head", "learning_delivery_agent", "employee"}


def _company(user):
    if user.get("role") not in ALLOWED_ROLES or not user.get("company_id"):
        raise HTTPException(status_code=403, detail="Learning & Delivery access is not available for this account.")
    return int(user["company_id"])


def init_learning_delivery_db():
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS learning_delivery_requests (
                    id BIGSERIAL PRIMARY KEY,
                    company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
                    title VARCHAR(240) NOT NULL,
                    description TEXT NOT NULL,
                    objectives TEXT DEFAULT '',
                    priority VARCHAR(20) NOT NULL DEFAULT 'medium',
                    target_audience TEXT DEFAULT '',
                    requested_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
                    assigned_ld_head INTEGER REFERENCES users(id) ON DELETE SET NULL,
                    material_notes TEXT DEFAULT '',
                    material_path TEXT,
                    material_name TEXT,
                    status VARCHAR(40) NOT NULL DEFAULT 'submitted',
                    department_review_by INTEGER REFERENCES users(id),
                    department_review_note TEXT DEFAULT '',
                    department_approved_at TIMESTAMP,
                    deployment_review_by INTEGER REFERENCES users(id),
                    deployment_review_note TEXT DEFAULT '',
                    department_deployment_approved_at TIMESTAMP,
                    ld_deployment_approved_at TIMESTAMP,
                    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
                )
            """)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS learning_delivery_history (
                    id BIGSERIAL PRIMARY KEY,
                    request_id BIGINT NOT NULL REFERENCES learning_delivery_requests(id) ON DELETE CASCADE,
                    company_id INTEGER NOT NULL,
                    actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
                    action VARCHAR(80) NOT NULL,
                    note TEXT DEFAULT '',
                    created_at TIMESTAMP NOT NULL DEFAULT NOW()
                )
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_ld_requests_company_status ON learning_delivery_requests(company_id, status, updated_at DESC)")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_ld_requests_department ON learning_delivery_requests(company_id, department_id)")


class LearningDeliveryAgentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    state: Optional[str] = None
    location: Optional[str] = None


class RequirementCreate(BaseModel):
    department_id: int
    title: str = Field(min_length=3, max_length=240)
    description: str = Field(min_length=5)
    objectives: str = ""
    priority: str = "medium"
    target_audience: str = ""


class MaterialNotes(BaseModel):
    material_notes: str = Field(min_length=1)


class ReviewDecision(BaseModel):
    decision: str
    note: str = ""


def _get_request(cur, request_id, company_id, lock=False):
    cur.execute("""
        SELECT r.id, r.company_id, r.department_id, d.department_name, r.title,
               r.description, r.objectives, r.priority, r.target_audience,
               r.requested_by, requester.name, r.assigned_ld_head, ld.name,
               r.material_notes, r.material_name, r.status,
               r.department_review_note, r.deployment_review_note,
               r.created_at, r.updated_at, r.department_approved_at,
               r.department_deployment_approved_at, r.ld_deployment_approved_at
        FROM learning_delivery_requests r
        JOIN departments d ON d.id = r.department_id
        JOIN users requester ON requester.id = r.requested_by
        LEFT JOIN users ld ON ld.id = r.assigned_ld_head
        WHERE r.id = %s AND r.company_id = %s
        """ + (" FOR UPDATE OF r" if lock else ""), (request_id, company_id))
    row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Training requirement not found.")
    keys = ["id","company_id","department_id","department","title","description","objectives","priority","target_audience","requested_by","requester_name","assigned_ld_head","learning_delivery_head","material_notes","material_name","status","department_review_note","deployment_review_note","created_at","updated_at","department_approved_at","department_deployment_approved_at","ld_deployment_approved_at"]
    return dict(zip(keys, row))


def _history(cur, request_id, company_id, actor_id, action, note=""):
    cur.execute("""
        INSERT INTO learning_delivery_history (request_id, company_id, actor_id, action, note)
        VALUES (%s, %s, %s, %s, %s)
    """, (request_id, company_id, actor_id, action, note))


@router.get("/overview")
def overview(user=Depends(get_current_user)):
    if user.get("role") not in {"company_admin","department_head","learning_delivery_head","learning_delivery_agent"}:
        raise HTTPException(status_code=403, detail="This view is not available for this role.")
    company_id = _company(user)
    role = user.get("role")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            if role == "department_head":
                scope_sql, params = " AND r.department_id = %s", (company_id, int(user.get("department_id") or 0))
            else:
                scope_sql, params = "", (company_id,)
            cur.execute("""
                SELECT r.status, COUNT(*) FROM learning_delivery_requests r
                WHERE r.company_id = %s""" + scope_sql + " GROUP BY r.status", params)
            counts = {row[0]: row[1] for row in cur.fetchall()}
            cur.execute("""
                SELECT r.id, r.title, r.status, r.priority, d.department_name,
                       u.name, r.created_at, r.updated_at
                FROM learning_delivery_requests r
                JOIN departments d ON d.id = r.department_id
                JOIN users u ON u.id = r.requested_by
                WHERE r.company_id = %s""" + scope_sql + " ORDER BY r.updated_at DESC LIMIT 100", params)
            rows = cur.fetchall()
    return {"counts": counts, "requests": [
        {"id":r[0],"title":r[1],"status":r[2],"priority":r[3],"department":r[4],"requested_by":r[5],"created_at":r[6].isoformat() if r[6] else None,"updated_at":r[7].isoformat() if r[7] else None}
        for r in rows
    ]}


@router.get("/my-trainings")
def employee_trainings(user=Depends(get_current_user)):
    if user.get("role") != "employee":
        raise HTTPException(status_code=403, detail="Employee access only.")
    company_id = _company(user)
    department_id = int(user.get("department_id") or 0)
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT r.id, r.title, r.description, r.objectives, r.material_name,
                       d.department_name, r.ld_deployment_approved_at
                FROM learning_delivery_requests r
                JOIN departments d ON d.id=r.department_id
                WHERE r.company_id=%s AND r.department_id=%s
                  AND r.status='published' AND r.material_path IS NOT NULL
                ORDER BY r.ld_deployment_approved_at DESC, r.id DESC
            """, (company_id, department_id))
            rows=cur.fetchall()
    return [{"id":r[0],"title":r[1],"description":r[2],"objectives":r[3],"material_name":r[4],"department":r[5],"published_at":r[6].isoformat() if r[6] else None} for r in rows]


@router.get("/my-trainings/{request_id}/material")
def employee_training_material(request_id: int, user=Depends(get_current_user)):
    if user.get("role") != "employee":
        raise HTTPException(status_code=403, detail="Employee access only.")
    company_id = _company(user)
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT r.material_path, r.material_name
                FROM learning_delivery_requests r
                WHERE r.id=%s AND r.company_id=%s AND r.department_id=%s
                  AND r.status='published' AND r.material_path IS NOT NULL
            """, (request_id, company_id, int(user.get("department_id") or 0)))
            row=cur.fetchone()
    if not row or not Path(row[0]).is_file():
        raise HTTPException(status_code=404, detail="Published training material not found.")
    from fastapi.responses import FileResponse
    return FileResponse(row[0], filename=row[1] or "training-material")


@router.get("/requests")
def list_requests(user=Depends(get_current_user)):
    if user.get("role") not in {"company_admin","department_head","learning_delivery_head","learning_delivery_agent"}:
        raise HTTPException(status_code=403, detail="This view is not available for this role.")
    company_id = _company(user)
    role = user.get("role")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            if role == "department_head":
                cur.execute("SELECT id FROM learning_delivery_requests WHERE company_id=%s AND department_id=%s ORDER BY updated_at DESC", (company_id, int(user.get("department_id") or 0)))
            else:
                cur.execute("SELECT id FROM learning_delivery_requests WHERE company_id=%s ORDER BY updated_at DESC", (company_id,))
            ids = [r[0] for r in cur.fetchall()]
            return [_get_request(cur, rid, company_id) for rid in ids]


@router.get("/requests/{request_id}")
def request_detail(request_id: int, user=Depends(get_current_user)):
    if user.get("role") not in {"company_admin","department_head","learning_delivery_head","learning_delivery_agent"}:
        raise HTTPException(status_code=403, detail="This view is not available for this role.")
    company_id = _company(user)
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            item = _get_request(cur, request_id, company_id)
            if user.get("role") == "department_head" and item["department_id"] != int(user.get("department_id") or 0):
                raise HTTPException(status_code=403, detail="This requirement belongs to another department.")
            cur.execute("""
                SELECT h.action, h.note, h.created_at, u.name
                FROM learning_delivery_history h JOIN users u ON u.id=h.actor_id
                WHERE h.request_id=%s AND h.company_id=%s ORDER BY h.created_at, h.id
            """, (request_id, company_id))
            item["history"] = [{"action":r[0],"note":r[1],"created_at":r[2].isoformat() if r[2] else None,"actor":r[3]} for r in cur.fetchall()]
            return item


@router.post("/requests")
def create_requirement(payload: RequirementCreate, user=Depends(get_current_user)):
    company_id = _company(user)
    if user.get("role") != "department_head":
        raise HTTPException(status_code=403, detail="Only Department Heads can submit training requirements.")
    if payload.priority not in {"low","medium","high","urgent"}:
        raise HTTPException(status_code=400, detail="Invalid priority.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM departments WHERE id=%s AND company_id=%s", (payload.department_id, company_id))
            if not cur.fetchone() or int(user.get("department_id") or 0) != payload.department_id:
                raise HTTPException(status_code=403, detail="You can submit requirements only for your own department.")
            cur.execute("SELECT id FROM users WHERE company_id=%s AND role IN ('learning_delivery_agent','learning_delivery_head') ORDER BY CASE WHEN role='learning_delivery_agent' THEN 0 ELSE 1 END, id DESC LIMIT 1", (company_id,))
            ld = cur.fetchone()
            cur.execute("""
                INSERT INTO learning_delivery_requests
                (company_id,department_id,title,description,objectives,priority,target_audience,requested_by,assigned_ld_head)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id
            """, (company_id,payload.department_id,payload.title.strip(),payload.description.strip(),payload.objectives.strip(),payload.priority,payload.target_audience.strip(),int(user["user_id"]),ld[0] if ld else None))
            rid = cur.fetchone()[0]
            _history(cur,rid,company_id,int(user["user_id"]),"requirement_submitted","Training requirement submitted.")
    return {"success":True,"id":rid}


@router.post("/requests/{request_id}/material-notes")
def save_material_notes(request_id: int, payload: MaterialNotes, user=Depends(get_current_user)):
    company_id = _company(user)
    if user.get("role") not in {"learning_delivery_head", "learning_delivery_agent"}:
        raise HTTPException(status_code=403, detail="Only the Learning & Delivery Head can prepare training material.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            item = _get_request(cur,request_id,company_id,True)
            if item["status"] not in {"submitted","material_in_preparation","material_revision_requested"}:
                raise HTTPException(status_code=409, detail="Material can no longer be edited at this stage.")
            cur.execute("UPDATE learning_delivery_requests SET material_notes=%s,status='material_ready_for_review',updated_at=NOW() WHERE id=%s AND company_id=%s", (payload.material_notes.strip(),request_id,company_id))
            _history(cur,request_id,company_id,int(user["user_id"]),"material_prepared","Material prepared and sent to Department Head for review.")
    return {"success":True}


@router.post("/requests/{request_id}/material")
async def upload_material(request_id: int, file: UploadFile = File(...), user=Depends(get_current_user)):
    company_id = _company(user)
    if user.get("role") != "company_admin":
        raise HTTPException(status_code=403, detail="Only Company Admin can upload the reviewed training material.")
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in {".pdf",".ppt",".pptx",".doc",".docx",".zip"}:
        raise HTTPException(status_code=400, detail="Upload PDF, PowerPoint, Word or SCORM ZIP material.")
    data = await file.read()
    if not data or len(data) > 100 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File must be between 1 byte and 100 MB.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            item = _get_request(cur,request_id,company_id,True)
            if item["status"] != "department_material_approved":
                raise HTTPException(status_code=409, detail="Department Head must approve the material before upload.")
            UPLOAD_ROOT.mkdir(parents=True,exist_ok=True)
            stored = f"{request_id}-{uuid4().hex}{suffix}"
            path = UPLOAD_ROOT / stored
            path.write_bytes(data)
            cur.execute("UPDATE learning_delivery_requests SET material_path=%s,material_name=%s,status='material_uploaded',updated_at=NOW() WHERE id=%s AND company_id=%s", (str(path),file.filename,request_id,company_id))
            _history(cur,request_id,company_id,int(user["user_id"]),"material_uploaded",f"Company Admin uploaded {file.filename}.")
    return {"success":True,"filename":file.filename}


@router.get("/requests/{request_id}/material")
def download_material(request_id: int, user=Depends(get_current_user)):
    from fastapi.responses import FileResponse
    if user.get("role") not in {"company_admin","department_head","learning_delivery_head","learning_delivery_agent"}:
        raise HTTPException(status_code=403, detail="This material is not available for this role.")
    company_id = _company(user)
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            item = _get_request(cur,request_id,company_id)
            if user.get("role") == "department_head" and item["department_id"] != int(user.get("department_id") or 0):
                raise HTTPException(status_code=403, detail="Access denied.")
            cur.execute("SELECT material_path,material_name FROM learning_delivery_requests WHERE id=%s AND company_id=%s",(request_id,company_id))
            row=cur.fetchone()
    if not row or not row[0] or not Path(row[0]).is_file():
        raise HTTPException(status_code=404,detail="Training material not found.")
    return FileResponse(row[0],filename=row[1] or "training-material")


@router.post("/requests/{request_id}/decision")
def decision(request_id: int, payload: ReviewDecision, user=Depends(get_current_user)):
    company_id = _company(user)
    role = user.get("role")
    if payload.decision not in {"approve","reject","request_revision"}:
        raise HTTPException(status_code=400,detail="Invalid decision.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            item = _get_request(cur,request_id,company_id,True)
            status = item["status"]
            actor = int(user["user_id"])
            if role == "department_head":
                if item["department_id"] != int(user.get("department_id") or 0):
                    raise HTTPException(status_code=403,detail="This requirement belongs to another department.")
                if status == "material_ready_for_review":
                    if payload.decision == "approve":
                        new_status = "department_material_approved"
                        cur.execute("UPDATE learning_delivery_requests SET department_review_by=%s,department_review_note=%s,department_approved_at=NOW() WHERE id=%s",(actor,payload.note,request_id))
                    else:
                        new_status = "material_revision_requested"
                        cur.execute("UPDATE learning_delivery_requests SET department_review_by=%s,department_review_note=%s WHERE id=%s",(actor,payload.note,request_id))
                elif status == "material_uploaded":
                    if payload.decision != "approve":
                        raise HTTPException(status_code=400,detail="Deployment approval can only be approved or rejected.")
                    new_status = "department_deployment_approved"
                    cur.execute("UPDATE learning_delivery_requests SET deployment_review_by=%s,deployment_review_note=%s,department_deployment_approved_at=NOW() WHERE id=%s",(actor,payload.note,request_id))
                else:
                    raise HTTPException(status_code=409,detail="No Department Head approval is pending.")
            elif role in {"learning_delivery_head", "learning_delivery_agent"}:
                if status != "department_deployment_approved":
                    raise HTTPException(status_code=409,detail="Department Head must approve deployment first.")
                if payload.decision != "approve":
                    raise HTTPException(status_code=400,detail="Final deployment approval must be approved.")
                new_status = "published"
                cur.execute("UPDATE learning_delivery_requests SET ld_deployment_approved_at=NOW() WHERE id=%s",(request_id,))
            else:
                raise HTTPException(status_code=403,detail="This role cannot approve this stage.")
            cur.execute("UPDATE learning_delivery_requests SET status=%s,updated_at=NOW() WHERE id=%s AND company_id=%s",(new_status,request_id,company_id))
            _history(cur,request_id,company_id,actor,f"{role}_{payload.decision}",payload.note)
    return {"success":True,"status":new_status}


@router.get("/agent")
def get_learning_delivery_agent(user=Depends(get_current_user)):
    company_id = _company(user)
    if user.get("role") != "company_admin":
        raise HTTPException(status_code=403, detail="Only Company Admin can view the Learning & Delivery Agent account.")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, name, email, created_at
                FROM users
                WHERE company_id=%s AND role='learning_delivery_agent'
                ORDER BY id DESC
                LIMIT 1
            """, (company_id,))
            row = cur.fetchone()
    if not row:
        return None
    return {"id": row[0], "name": row[1], "email": row[2], "created_at": row[3]}


@router.post("/agent")
def create_learning_delivery_agent(payload: LearningDeliveryAgentCreate, user=Depends(get_current_user)):
    company_id = _company(user)
    if user.get("role") != "company_admin":
        raise HTTPException(status_code=403, detail="Only Company Admin can create the Learning & Delivery Agent.")
    name = payload.name.strip()
    email = payload.email.strip().lower()
    password = payload.password
    if not name or not email or any(ch.isspace() for ch in email):
        raise HTTPException(status_code=422, detail="Enter a valid name and email address.")
    if "@" not in email or "." not in email.rsplit("@", 1)[-1]:
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    if len(password) < 8 or password.isspace():
        raise HTTPException(status_code=422, detail="Password must be at least 8 characters long.")

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM users WHERE LOWER(email)=LOWER(%s) LIMIT 1", (email,))
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="An account with this email already exists.")
            cur.execute("SELECT id FROM users WHERE company_id=%s AND role='learning_delivery_agent' LIMIT 1", (company_id,))
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="A Learning & Delivery Agent account already exists for this company. Contact support if you need to replace it.")

    user_id = create_user(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role="learning_delivery_agent",
        company_id=company_id,
        department_id=None,
        state=(payload.state or "").strip() or None,
        location=(payload.location or "").strip() or None,
    )
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                UPDATE learning_delivery_requests
                SET assigned_ld_head=%s
                WHERE company_id=%s AND status NOT IN ('published')
            """, (user_id, company_id))
    return {"success": True, "user_id": user_id, "name": name, "email": email, "role": "learning_delivery_agent"}
