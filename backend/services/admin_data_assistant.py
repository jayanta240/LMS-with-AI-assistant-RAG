"""Read-only, company-scoped SQL answers for Admin Copilot.

The LLM selects a constrained query plan; application code authors and executes
all parameterized SQL. Model-generated SQL is never executed.
"""
import json
import re
from datetime import date, datetime

from services.postgres_db import get_db_connection
from services.llm_service import ask_llm, localize_fixed_response

TERMS = (
    "employee", "employees", "staff", "workforce", "headcount",
    "department head", "manager", "reporting", "designation", "job title",
    "employee id", "employment status", "active employee", "inactive employee",
    "কর্মচারী", "কর্মী", "कर्मचारी", "कर्मचारियों",
    "course", "courses", "training", "enrollment", "enrollments", "assigned course",
    "learning progress", "course progress", "completion", "completed course",
    "certificate", "certificates", "audit", "activity", "recent activity", "scorm",
)
DEPARTMENT_DATA_CUES = (
    "department", "departments", "head of", "department head",
    "how many", "count", "list", "show", "who is", "who are",
    "summary", "employees in", "people in",
)
ACTIONS = {
    "employee_count", "employee_list", "employee_lookup", "department_summary",
    "department_head_lookup", "employees_without_department", "employees_joined_after",
    "course_summary", "course_list", "enrollment_summary", "learning_progress_summary",
    "certificate_summary", "recent_activity",
}



_ROMANIZED_INDIC_MARKERS = {
    "ami", "amar", "apni", "tumi", "tomar", "koto", "koyjon", "kothay",
    "kivabe", "ki", "ache", "hobe", "chai", "dekhao", "bolo", "kemon",
    "mujhe", "kitne", "kaun", "kahan", "hai", "hain", "kya", "dikhao",
    "batao", "karna", "chahiye", "mera", "meri", "aap", "kaise", "karo",
}


def _contains_romanized_indic(question):
    words = set(re.findall(r"[a-z]+", (question or "").lower()))
    return bool(words & _ROMANIZED_INDIC_MARKERS)


def _is_employee_question(question):
    value = (question or "").lower()
    if any(term in value for term in TERMS):
        return True
    # Route natural-language person lookups (e.g. "give me details about Debdeep")
    # to the authenticated company's employee directory instead of document RAG.
    person_lookup_cues = (
        "details about", "detail about", "details of", "detail of",
        "information about", "information of", "info about", "info of",
        "tell me about", "give me details", "show me details", "profile of",
        "who is", "find employee", "look up",
    )
    if any(cue in value for cue in person_lookup_cues):
        return True
    return (
        any(term in value for term in ("department", "departments", "head of"))
        and any(cue in value for cue in DEPARTMENT_DATA_CUES)
    )


def _make_plan(question):
    # Direct named-person requests should go straight to the employee directory.
    lookup_patterns = (
        r"\b(?:details?|information|info)\s+(?:of|about|for)\s+([A-Za-z][A-Za-z .'-]{0,79}?)(?:[\n?.!,]|$)",
        r"\b(?:tell me about|profile of)\s+([A-Za-z][A-Za-z .'-]{0,79}?)(?:[?.!,]|$)",
    )
    for pattern in lookup_patterns:
        match = re.search(pattern, question or "", re.IGNORECASE)
        if match:
            name = re.sub(r"\s+", " ", match.group(1)).strip(" .'-")
            if name:
                return {
                    "action": "employee_lookup", "employee_name": name,
                    "employee_id": None, "department": None, "state": None,
                    "location": None, "joined_after": None, "status": None,
                    "limit": 1,
                }

    prompt = f"""Convert the administrator's question into one JSON query plan. Do not write SQL.
Return JSON only with keys: action, department, state, location, employee_id, employee_name,
joined_after, status, limit.
Allowed actions:
course_summary (count company courses grouped by status),
course_list (list company courses),
enrollment_summary (count enrollments for company courses),
learning_progress_summary (summarize lesson completion for company courses),
certificate_summary (count certificates for this company),
recent_activity (show recent company audit events),
employee_count (count employees, optional department/state/location/status filter),
employee_list (list employees, optional department/state/location/status/name filter),
employee_lookup (one employee by ID or name; use this for requests for details, information or a profile about a named person; optional state/location filter),
department_summary (counts grouped by department),
department_head_lookup (department heads, optional department),
employees_without_department (employees with no department),
employees_joined_after (employees with date_of_joining on/after joined_after).
Use null for unknown values. joined_after must be YYYY-MM-DD or null.
status only if explicitly requested. limit integer 1-50.
Use action "unsupported" if the question cannot be answered by these actions.
Never invent filters. Question: {question}
JSON:"""
    raw = ask_llm(prompt)
    match = re.search(r"\{.*\}", raw or "", re.DOTALL)
    if not match:
        raise ValueError("Invalid query plan")
    plan = json.loads(match.group(0))
    if not isinstance(plan, dict):
        raise ValueError("Invalid query plan")
    return plan


def _clean(value, max_length=120):
    if value is None:
        return None
    value = str(value).strip()
    return value[:max_length] or None


def _fetch_rows(company_id, plan):
    action = plan.get("action")
    if action not in ACTIONS:
        return None

    department = _clean(plan.get("department"))
    employee_id = _clean(plan.get("employee_id"), 80)
    employee_name = _clean(plan.get("employee_name"))
    joined_after = _clean(plan.get("joined_after"), 10)
    status = _clean(plan.get("status"), 40)
    state = _clean(plan.get("state"), 100)
    location = _clean(plan.get("location"), 120)
    try:
        limit = max(1, min(int(plan.get("limit") or 20), 50))
    except (TypeError, ValueError):
        limit = 20

    if action in {"course_summary", "course_list", "enrollment_summary", "learning_progress_summary", "certificate_summary", "recent_activity"}:
        queries = {
            "course_summary": ("""SELECT COALESCE(status, 'unknown') AS status, COUNT(*) AS course_count FROM courses WHERE company_id = %s GROUP BY status ORDER BY course_count DESC, status""", [company_id]),
            "course_list": ("""SELECT title, status, category, course_type, created_at FROM courses WHERE company_id = %s ORDER BY created_at DESC NULLS LAST, title LIMIT %s""", [company_id, limit]),
            "enrollment_summary": ("""SELECT c.title, COUNT(e.user_id) AS enrollment_count FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id WHERE c.company_id = %s GROUP BY c.id, c.title ORDER BY enrollment_count DESC, c.title LIMIT %s""", [company_id, limit]),
            "learning_progress_summary": ("""SELECT c.title, COUNT(DISTINCT e.user_id) AS enrolled_employees, COUNT(DISTINCT CASE WHEN lp.completed = 1 THEN lp.user_id END) AS employees_with_completed_lessons, COUNT(lp.id) FILTER (WHERE lp.completed = 1) AS completed_lessons FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id LEFT JOIN lesson_progress lp ON lp.course_id = c.id AND lp.user_id = e.user_id WHERE c.company_id = %s GROUP BY c.id, c.title ORDER BY c.title LIMIT %s""", [company_id, limit]),
            "certificate_summary": ("""SELECT COALESCE(status, 'unknown') AS status, COUNT(*) AS certificate_count FROM certificates WHERE company_id = %s GROUP BY status ORDER BY certificate_count DESC, status""", [company_id]),
            "recent_activity": ("""SELECT action, resource, actor_role, created_at FROM audit_logs WHERE company_id = %s AND created_at >= NOW() - INTERVAL '30 days' ORDER BY created_at DESC LIMIT %s""", [company_id, limit]),
        }
        sql, params = queries[action]
        with get_db_connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute(sql, tuple(params))
                columns = [item[0] for item in cursor.description]
                rows = cursor.fetchall()
        return [{key: value.isoformat() if isinstance(value, (date, datetime)) else value for key, value in zip(columns, row)} for row in rows]

    where = ["u.company_id = %s", "u.role = 'employee'"]
    params = [company_id]
    if department:
        where.append("LOWER(d.department_name) = LOWER(%s)")
        params.append(department)
    if status:
        where.append("LOWER(COALESCE(u.employment_status, '')) = LOWER(%s)")
        params.append(status)
    if state:
        where.append("LOWER(COALESCE(u.state, '')) = LOWER(%s)")
        params.append(state)
    if location:
        where.append("LOWER(COALESCE(u.location, '')) LIKE LOWER(%s)")
        params.append(f"%{location}%")
    where_sql = " AND ".join(where)

    if action == "employee_count":
        sql = f"""SELECT COUNT(*) FROM users u
                  LEFT JOIN departments d ON d.id = u.department_id
                  WHERE {where_sql}"""
    elif action == "department_summary":
        sql = """SELECT COALESCE(d.department_name, 'Unassigned') AS department,
                        COUNT(u.id) AS employee_count
                 FROM users u LEFT JOIN departments d ON d.id = u.department_id
                 WHERE u.company_id = %s AND u.role = 'employee'
                 GROUP BY d.department_name ORDER BY employee_count DESC, department"""
        params = [company_id]
    elif action == "employees_without_department":
        sql = """SELECT u.employee_id, u.name, u.email, u.designation,
                        u.employment_status, u.date_of_joining
                 FROM users u WHERE u.company_id = %s AND u.role = 'employee'
                   AND u.department_id IS NULL
                 ORDER BY u.name LIMIT %s"""
        params = [company_id, limit]
    elif action == "department_head_lookup":
        head_where = ["u.company_id = %s", "u.role = 'department_head'"]
        head_params = [company_id]
        if department:
            head_where.append("LOWER(d.department_name) = LOWER(%s)")
            head_params.append(department)
        sql = f"""SELECT u.name, u.email, u.designation, d.department_name
                  FROM users u LEFT JOIN departments d ON d.id = u.department_id
                  WHERE {' AND '.join(head_where)}
                  ORDER BY d.department_name, u.name LIMIT %s"""
        params = head_params + [limit]
    elif action == "employees_joined_after":
        if not joined_after or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", joined_after):
            return {"error": "Please specify a joining date, for example 2025-01-01."}
        sql = f"""SELECT u.employee_id, u.name, u.email, u.designation,
                         u.employment_status, u.date_of_joining, d.department_name
                  FROM users u LEFT JOIN departments d ON d.id = u.department_id
                  WHERE {where_sql} AND u.date_of_joining >= %s
                  ORDER BY u.date_of_joining DESC NULLS LAST, u.name LIMIT %s"""
        params.extend([joined_after, limit])
    else:
        if action == "employee_lookup" and not employee_id and not employee_name:
            return {"error": "Please provide an employee ID or name so I can find the correct record."}
        if employee_id:
            where.append("u.employee_id = %s")
            params.append(employee_id)
        if employee_name:
            where.append("u.name ILIKE %s")
            params.append(f"%{employee_name}%")
        sql = f"""SELECT u.employee_id, u.name, u.email, u.designation,
                         u.employment_status, u.employment_type,
                         u.date_of_joining, u.date_of_confirmation,
                         d.department_name, head.name AS department_head,
                         u.state, u.location
                  FROM users u LEFT JOIN departments d ON d.id = u.department_id
                  LEFT JOIN users head ON head.id = u.department_head_id
                  WHERE {' AND '.join(where)}
                  ORDER BY u.name LIMIT %s"""
        params.append(1 if action == "employee_lookup" else limit)

    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(sql, tuple(params))
            if action == "employee_count":
                return {"employee_count": int((cursor.fetchone() or [0])[0] or 0)}
            columns = [item[0] for item in cursor.description]
            rows = cursor.fetchall()
    return [
        {key: value.isoformat() if isinstance(value, (date, datetime)) else value
         for key, value in zip(columns, row)}
        for row in rows
    ]



def _format_live_result(question, data, plan):
    """Format verified SQL results without an additional model round trip."""
    if isinstance(data, dict) and "employee_count" in data:
        count = data["employee_count"]
        scope = plan.get("department")
        label = f" in {scope}" if scope else ""
        return f"There are **{count} employees** in your company{label}."

    if not data:
        return "I couldn't find any matching records in your company."

    action = plan.get("action")
    if action in {"course_summary", "certificate_summary"}:
        key = "course_count" if action == "course_summary" else "certificate_count"
        heading = "Course count by status" if action == "course_summary" else "Certificate count by status"
        return "\n".join([f"**{heading}**"] + [f"- **{row.get('status')}:** {row.get(key, 0)}" for row in data])
    if action == "course_list":
        return "\n".join(["**Company courses**"] + [f"- **{row.get('title')}** · {row.get('status') or 'Status unknown'}" for row in data])
    if action == "enrollment_summary":
        return "\n".join(["**Course enrolments**"] + [f"- **{row.get('title')}:** {row.get('enrollment_count', 0)}" for row in data])
    if action == "learning_progress_summary":
        return "\n".join(["**Learning progress by course**"] + [f"- **{row.get('title')}:** {row.get('enrolled_employees', 0)} enrolled; {row.get('employees_with_completed_lessons', 0)} with completed lessons; {row.get('completed_lessons', 0)} completed lessons recorded" for row in data])
    if action == "recent_activity":
        return "\n".join(["**Recent company activity (last 30 days)**"] + [f"- {row.get('created_at')}: **{row.get('action')}** ({row.get('resource')}, {row.get('actor_role')})" for row in data])
    if action == "department_summary":
        lines = ["**Employee count by department**"]
        for row in data:
            lines.append(f"- **{row.get('department') or 'Unassigned'}:** {row.get('employee_count', 0)}")
        return "\n".join(lines)

    if action == "department_head_lookup":
        lines = ["**Department heads**"]
        for row in data:
            lines.append(
                f"- **{row.get('department_name') or 'Department not assigned'}:** "
                f"{row.get('name') or 'Name unavailable'}"
                + (f" — {row['email']}" if row.get("email") else "")
            )
        return "\n".join(lines)

    if action == "employees_without_department":
        lines = ["**Employees without a department**"]
    elif action == "employees_joined_after":
        lines = ["**Employees who joined in the requested period**"]
    elif action == "employee_lookup":
        lines = ["**Employee record**"]
    else:
        lines = ["**Employees**"]

    for row in data:
        name = row.get("name") or "Name unavailable"
        employee_id = row.get("employee_id")
        department = row.get("department_name")
        lines.append(f"\n### {name}")
        if employee_id:
            lines.append(f"- **Employee ID:** {employee_id}")
        if department:
            lines.append(f"- **Department:** {department}")
        if row.get("designation"):
            lines.append(f"- **Designation:** {row['designation']}")
        if row.get("employment_status"):
            lines.append(f"- **Employment status:** {row['employment_status']}")
        if row.get("email"):
            lines.append(f"- **Email:** {row['email']}")
        if row.get("date_of_joining"):
            lines.append(f"- **Date of joining:** {row['date_of_joining']}")
        if row.get("department_head"):
            lines.append(f"- **Department head:** {row['department_head']}")
        if row.get("state"):
            lines.append(f"- **State:** {row['state']}")
        if row.get("location"):
            lines.append(f"- **City / Location:** {row['location']}")
    return "\n".join(lines)

def answer_employee_data_question(question, normalized_question, company_id):
    """Answer employee data questions from live SQL; return None for unrelated questions."""
    if not _is_employee_question(normalized_question):
        return None
    try:
        plan = _make_plan(normalized_question)
        if plan.get("action") == "unsupported":
            return "I can answer questions about employees, departments, courses, enrolments, learning progress, certificates and recent company activity. Please rephrase with the information you need."
        if plan.get("action") not in ACTIONS:
            return "I couldn't safely identify the company information you're asking for. Please rephrase with a course, enrolment, certificate, activity or employee detail."
        data = _fetch_rows(company_id, plan)
        if isinstance(data, dict) and data.get("error"):
            return data["error"]
        answer = _format_live_result(question, data, plan)
        # Preserve Bengali/Hindi and Romanized Bengali/Hindi response behavior.
        if not question.isascii() or _contains_romanized_indic(question):
            answer = localize_fixed_response(question, answer)
        return answer
    except Exception:
        # Never fall back to document RAG for a live employee-data question.
        return "I couldn't retrieve the employee records right now. Please try again in a moment."
