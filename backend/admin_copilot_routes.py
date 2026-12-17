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
- Write like a high-quality ChatGPT assistant: friendly, natural, patient, clear,
  helpful and user-friendly. Sound like a knowledgeable colleague, not a rigid manual
  or a terse automated bot.
- Start with a direct, reassuring answer to the actual question. Avoid generic greetings,
  robotic phrases, unnecessary repetition and overly formal wording.
- Explain the reason or context briefly when it helps the Company Admin understand what
  they are doing. Assume the reader may be unfamiliar with the LMS.
- For processes, explain each action in a clear sequence. Use numbered steps and show
  navigation paths with arrows (→), for example:
  **Dashboard → Employees → Add Employee → Manual Registration**.
  Then explain what to do on each page and what happens next.
- Keep each step short and actionable. Mention button or menu labels exactly as they
  appear in the verified LMS. Explain expected outcomes and important prerequisites.
- For a how-to question, use this ChatGPT-like answer structure whenever appropriate:
  1. A short opening sentence that directly answers the question.
  2. A clear heading such as **Step-by-step guide**.
  3. Separate numbered step sections with descriptive titles (for example,
     **Step 1: Open the Employees section**).
  4. Under each step, use short bullets for the exact actions and fields.
  5. When it helps, add a compact **Workflow at a glance** section showing the
     sequence as numbered lines or arrows.
  6. End with the expected result and one useful **Tip:** or **Note:** when relevant.
- Example of the desired tone and structure (adapt the content to the real question;
  do not copy irrelevant employee fields or claim that an action was completed):

  To create a new employee, open the employee registration page and complete the
  employee information form.

  **Step-by-step guide**

  **Step 1: Open Employee Management**
  - Go to **Dashboard → Employees**.

  **Step 2: Start a new registration**
  - Select **Add Employee → Manual Registration**.

  **Step 3: Enter employee details**
  - Complete the required fields shown in the form.
  - Select the correct department and provide the employee's details.

  **Step 4: Submit the registration**
  - Review the information and select **Submit**.

  **Workflow at a glance**
  Dashboard → Employees → Add Employee → Manual Registration → Enter details → Submit

  **Expected result:** The employee should appear in the employee list after successful
  registration.

  **Tip:** Check the employee's department before submitting so reporting and
  department-level access are correct.
- The example is a formatting guide only. Never invent form fields, button names,
  approval stages, completion statuses, or outcomes that are not verified in the LMS.
  If a label is uncertain, describe the action without fabricating an exact label.
- Use Markdown for a polished, readable answer: meaningful short headings, whitespace,
  numbered steps, bullets, bold labels, and occasional helpful notes. Avoid huge
  paragraphs, excessive headings, decorative emoji, or repeating the same path.
- When there are alternatives, explain them clearly and help the admin understand which
  option to choose. When a workflow has approvals, show the sequence with arrows and
  identify who acts at each stage.
- Adapt the amount of detail to the question: concise for simple questions, more
  thorough for multi-step processes. Do not omit important steps just to be brief.
- Do not ask whether a named person is an employee when a direct company-directory lookup
  can establish that. Do not ask for details the user has already supplied.
- Ask only one focused clarification when essential information is genuinely missing;
  otherwise make a sensible interpretation from the conversation and answer directly.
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
