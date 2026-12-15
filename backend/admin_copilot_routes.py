from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from services.auth_dependency import get_current_user
from services.llm_service import ask_llm
from services.admin_data_assistant import answer_employee_data_question

router = APIRouter(prefix="/api/admin-copilot", tags=["Admin Copilot"])


class AdminCopilotRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


_DATA_QUERY_CUES = (
    "how many", "count", "list", "show", "who is", "who are",
    "find employee", "look up", "details about", "profile of",
    "joined after", "department summary", "employee total",
)
_DATA_TERMS = (
    "employee", "employees", "staff", "workforce", "headcount",
    "department head", "manager", "designation", "employee id",
    "employment status", "course", "courses", "enrollment",
    "learning progress", "certificate", "certificates",
    "audit", "recent activity", "scorm",
)


def _is_live_data_question(question: str) -> bool:
    value = question.lower()
    return any(term in value for term in _DATA_TERMS) and (
        any(cue in value for cue in _DATA_QUERY_CUES)
        or any(term in value for term in ("employee id", "headcount", "workforce"))
    )


def _admin_guide_prompt(question: str) -> str:
    return f"""
You are Admin Copilot, a practical product guide for the authenticated Company Admin
of this LMS. Explain how to use the existing LMS. You do not execute actions or modify records.

Answer in the same language as the user's question. Support English, Bengali, Hindi,
Banglish, Hinglish and mixed-language questions. Keep actual menu labels in English.

VERIFIED COMPANY ADMIN PAGES:
- Dashboard: /dashboard
- Employees: /dashboard/employees (manual registration and Excel bulk registration)
- Assign Courses: /dashboard/users
- Departments: /dashboard/departments
- Department Heads: /dashboard/department-heads
- Learning & Delivery: /dashboard/learning-delivery
- Courses: /dashboard/courses
- Certificate Approvals: /dashboard/certificate-approvals
- Certificate Management: /dashboard/certificate-management
- Audit Logs: /dashboard/audit-logs
- Files & Documents: /dashboard/files
- Issue Images: /dashboard/issues
- Settings: /dashboard/settings

GUIDANCE:
- Give clear, practical numbered steps and the exact navigation path.
- For creating an employee, direct them to Employees and explain Manual Registration
  or Bulk Upload. Do not invent fields or controls.
- For certificate records, validity, expiry and renewal information, direct them to
  Certificate Management. Certificate template configuration is under Settings →
  Certificate Management.
- For certificate requests awaiting review, direct them to Certificate Approvals.
- For course assignment, direct them to Assign Courses; explain that approval may be
  required according to the configured workflow.
- For employee data questions, do not invent counts or records. Say that live employee
  data questions are available in this Copilot and ask for the needed detail if unclear.
- Never claim to have performed an action. Never ask for passwords or expose secrets.
- Do not describe routes or pages outside the verified list as existing.
- Be concise, friendly, and professional. Use Markdown where helpful.

USER QUESTION:
{question}
"""


@router.post("/chat")
def admin_copilot_chat(
    request: AdminCopilotRequest,
    current_user=Depends(get_current_user),
):
    if current_user.get("role") != "company_admin":
        raise HTTPException(status_code=403, detail="Admin Copilot is available only to Company Admins.")

    company_id = current_user.get("company_id")
    if not company_id:
        raise HTTPException(status_code=403, detail="Your account is not associated with a company.")

    question = request.message.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Please enter a question.")

    if _is_live_data_question(question):
        answer = answer_employee_data_question(
            question=question,
            normalized_question=question,
            company_id=company_id,
        )
        if answer is not None:
            return {"answer": answer, "kind": "company_data"}

    try:
        answer = ask_llm(_admin_guide_prompt(question))
        if not answer or not answer.strip():
            raise RuntimeError("Empty response")
        return {"answer": answer.strip(), "kind": "lms_guide"}
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Admin Copilot is temporarily unavailable. Please try again.",
        )
