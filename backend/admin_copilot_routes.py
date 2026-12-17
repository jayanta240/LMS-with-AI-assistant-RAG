import re
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from services.auth_dependency import get_current_user
from services.llm_service import ask_llm
from services.admin_data_assistant import answer_employee_data_question

router = APIRouter(prefix="/api/admin-copilot", tags=["Admin Copilot"])


class AdminCopilotMessage(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=2000)


class AdminCopilotRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[AdminCopilotMessage] = Field(default_factory=list, max_length=12)


def _build_conversation_context(history, question: str) -> str:
    """Keep recent turns so short follow-ups retain their meaning."""
    allowed = []
    for item in history[-12:]:
        if item.role not in {"user", "assistant"}:
            continue
        content = item.content.strip()
        if content:
            allowed.append(f"{item.role.upper()}: {content[:2000]}")
    allowed.append(f"USER: {question}")
    return "\n".join(allowed)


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
    # A confirmation can complete a prior employee-identification question.
    confirmed_employee_context = bool(
        re.search(r"\bis\s+[\w .'-]+\s+an?\s+employee\b", value)
        and re.search(r"\buser:\s*(yes|yeah|yep|correct|হ্যাঁ|हाँ)\b", value)
    )
    direct_person_lookup = bool(
        re.search(r"\b(?:details?|information|info)\s+(?:of|about|for)\s+[a-z]", value)
        or re.search(r"\b(?:tell me about|profile of)\s+[a-z]", value)
    )
    return confirmed_employee_context or direct_person_lookup or (
        any(term in value for term in _DATA_TERMS) and (
            any(cue in value for cue in _DATA_QUERY_CUES)
            or any(term in value for term in ("employee id", "headcount", "workforce"))
        )
    )


def _admin_guide_prompt(question: str, conversation: str) -> str:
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
- Match the conversational, helpful style of the LMS AI Assistant: warm, natural and clear.
- Answer the user's actual question immediately; do not begin with generic greetings or
  repeat the question.
- Give the direct answer first, then a short explanation or practical numbered steps.
- Use concise Markdown headings, bullets and bold labels so answers are easy to scan.
- Do not ask whether a named person is an employee when a direct company-directory lookup
  can establish that. Do not ask for details the user has already supplied.
- Ask only one focused clarification when the request genuinely cannot be resolved.
- For creating an employee, direct them to Employees and explain Manual Registration
  or Bulk Upload. Do not invent fields or controls.
- For certificate records, validity, expiry and renewal information, direct them to
  Certificate Management. Certificate template configuration is under Settings →
  Certificate Management.
- For certificate requests awaiting review, direct them to Certificate Approvals.
- For course assignment, direct them to Assign Courses; explain that approval may be
  required according to the configured workflow.
- For employee data questions, use verified company-scoped records and never invent
  counts, employee details or activity.
- Never claim to have performed an action. Never ask for passwords or expose secrets.
- Do not describe routes or pages outside the verified list as existing.

RECENT CONVERSATION (oldest to newest):
{conversation}

LATEST USER MESSAGE:
{question}

Treat the latest message as part of the conversation, not as a standalone request.
Resolve references and short replies (yes/no, that person, them, more details, etc.)
using the recent conversation. If the user confirms that a named person is an employee,
continue with that person's employee record lookup when appropriate. If the confirmation
does not identify what information they want, ask one focused follow-up question.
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
    conversation = _build_conversation_context(request.history, question)
    if not question:
        raise HTTPException(status_code=400, detail="Please enter a question.")

    if _is_live_data_question(conversation):
        answer = answer_employee_data_question(
            question=question,
            normalized_question=conversation,
            company_id=company_id,
        )
        if answer is not None:
            return {"answer": answer, "kind": "company_data"}

    try:
        answer = ask_llm(_admin_guide_prompt(question, conversation))
        if not answer or not answer.strip():
            raise RuntimeError("Empty response")
        return {"answer": answer.strip(), "kind": "lms_guide"}
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Admin Copilot is temporarily unavailable. Please try again.",
        )
