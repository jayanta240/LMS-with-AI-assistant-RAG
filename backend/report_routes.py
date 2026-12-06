import csv
import io
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse

from services.auth_dependency import get_current_user
from services.postgres_db import get_db_connection

router = APIRouter()


@router.get("/api/reports/download")
def download_report(
    company_id: int | None = Query(default=None),
    scope: str = Query(default="company"),
    department_id: int | None = Query(default=None),
    user_id: int | None = Query(default=None),
    course_id: int | None = Query(default=None),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    current_user=Depends(get_current_user),
):
    """Download a role-scoped employee/course progress report as CSV."""
    role = str(current_user.get("role") or "").lower()
    user_company_id = current_user.get("company_id")
    user_department_id = current_user.get("department_id")

    conditions = ["u.role = 'employee'"]
    params = []
    report_scope = "All companies"

    if start_date:
        try:
            datetime.strptime(start_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start date. Use YYYY-MM-DD.")
    if end_date:
        try:
            datetime.strptime(end_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end date. Use YYYY-MM-DD.")
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=400, detail="Start date must be before or equal to end date.")

    if role == "super_admin":
        # Super admins can export all companies or select one company.
        if company_id is not None:
            conditions.append("u.company_id = %s")
            params.append(company_id)
            report_scope = "Selected company"
    elif role == "company_admin":
        if user_company_id is None:
            raise HTTPException(status_code=403, detail="Your account is not associated with a company.")
        conditions.append("u.company_id = %s")
        params.append(user_company_id)
        report_scope = "Company"
        if scope == "department":
            if department_id is None:
                raise HTTPException(status_code=400, detail="Select a department for a department report.")
            conditions.append("u.department_id = %s")
            params.append(department_id)
            report_scope = "Department"
        elif scope != "company":
            raise HTTPException(status_code=400, detail="Invalid report scope.")
    elif role == "department_head":
        if user_company_id is None or user_department_id is None:
            raise HTTPException(status_code=403, detail="Your account is not assigned to a department.")
        # Ignore any client-supplied scope/company/department; token identity is authoritative.
        conditions.extend(["u.company_id = %s", "u.department_id = %s"])
        params.extend([user_company_id, user_department_id])
        report_scope = "Assigned department"
    else:
        raise HTTPException(status_code=403, detail="You do not have permission to download reports.")

    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            if role == "super_admin" and company_id is not None:
                cursor.execute("SELECT id FROM companies WHERE id = %s", (company_id,))
                if cursor.fetchone() is None:
                    raise HTTPException(status_code=404, detail="Company not found.")

            if role == "company_admin" and scope == "department":
                cursor.execute(
                    "SELECT id FROM departments WHERE id = %s AND company_id = %s",
                    (department_id, user_company_id),
                )
                if cursor.fetchone() is None:
                    raise HTTPException(status_code=404, detail="Department not found in your company.")

            if role == "super_admin" and department_id is not None:
                if company_id is not None:
                    cursor.execute(
                        "SELECT id FROM departments WHERE id = %s AND company_id = %s",
                        (department_id, company_id),
                    )
                else:
                    cursor.execute("SELECT id FROM departments WHERE id = %s", (department_id,))
                if cursor.fetchone() is None:
                    raise HTTPException(status_code=404, detail="Department not found.")

            if department_id is not None and role == "super_admin":
                conditions.append("u.department_id = %s")
                params.append(department_id)
            if user_id is not None:
                conditions.append("u.id = %s")
                params.append(user_id)
            if course_id is not None:
                conditions.append("c.id = %s")
                params.append(course_id)
            if start_date or end_date:
                # Learning Analytics dates refer to learner activity, not course
                # assignment. Match a learner/course when a lesson was completed
                # or a SCORM attempt was active inside the selected date window.
                activity_conditions = []
                activity_params = []
                if start_date:
                    activity_conditions.append("activity_at >= %s")
                    activity_params.append(start_date)
                if end_date:
                    end_exclusive = (
                        datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)
                    ).strftime("%Y-%m-%d")
                    activity_conditions.append("activity_at < %s")
                    activity_params.append(end_exclusive)
                activity_window = " AND ".join(activity_conditions)
                conditions.append(f"""
                    (
                        EXISTS (
                            SELECT 1
                            FROM lesson_progress lp_date
                            WHERE lp_date.user_id = u.id
                              AND lp_date.course_id = e.course_id
                              AND lp_date.completed = 1
                              AND lp_date.completed_at IS NOT NULL
                              AND {activity_window.replace("activity_at", "lp_date.completed_at::timestamptz")}
                        )
                        OR EXISTS (
                            SELECT 1
                            FROM scorm_attempts sa_date
                            JOIN scorm_packages sp_date ON sp_date.id = sa_date.package_id
                            WHERE sa_date.user_id = u.id
                              AND sa_date.company_id = u.company_id
                              AND sp_date.course_id = e.course_id
                              AND {activity_window.replace("activity_at", "sa_date.last_accessed_at")}
                        )
                    )
                """)
                # Each activity branch has the same date predicates.
                params.extend(activity_params)
                params.extend(activity_params)

            cursor.execute(
                f"""
                SELECT
                    COALESCE(co.company_name, ''),
                    COALESCE(d.department_name, ''),
                    COALESCE(u.name, ''),
                    COALESCE(u.email, ''),
                    COALESCE(u.employee_id, ''),
                    COALESCE(c.title, ''),
                    activity.last_activity_at,
                    COUNT(DISTINCT l.id) + COUNT(DISTINCT sp.id) AS total_learning_units,
                    COUNT(DISTINCT lp.lesson_id)
                        + COUNT(DISTINCT CASE
                            WHEN sa.completion_status IN ('completed', 'passed')
                             AND COALESCE(sa.success_status, 'unknown') <> 'failed'
                            THEN sp.id
                          END) AS completed_learning_units,
                    (
                        COALESCE((
                            SELECT SUM(lt.seconds)
                            FROM learning_time lt
                            WHERE lt.user_id = u.id AND lt.course_id = c.id
                        ), 0)
                        +
                        COALESCE((
                            SELECT SUM(
                                split_part(a.total_time, ':', 1)::numeric * 3600
                                + split_part(a.total_time, ':', 2)::numeric * 60
                                + split_part(a.total_time, ':', 3)::numeric
                            )
                            FROM scorm_attempts a
                            INNER JOIN scorm_packages p ON p.id = a.package_id
                            WHERE a.user_id = u.id AND p.course_id = c.id
                        ), 0)
                    ) AS learning_seconds
                FROM users u
                LEFT JOIN companies co ON co.id = u.company_id
                LEFT JOIN departments d ON d.id = u.department_id
                LEFT JOIN enrollments e ON e.user_id = u.id
                LEFT JOIN courses c ON c.id = e.course_id
                LEFT JOIN LATERAL (
                    SELECT MAX(activity_at) AS last_activity_at
                    FROM (
                        SELECT lp_activity.completed_at::timestamptz AS activity_at
                        FROM lesson_progress lp_activity
                        WHERE lp_activity.user_id = u.id
                          AND lp_activity.course_id = c.id
                          AND lp_activity.completed = 1
                        UNION ALL
                        SELECT sa_activity.last_accessed_at AS activity_at
                        FROM scorm_attempts sa_activity
                        JOIN scorm_packages sp_activity
                          ON sp_activity.id = sa_activity.package_id
                        WHERE sa_activity.user_id = u.id
                          AND sa_activity.company_id = u.company_id
                          AND sp_activity.course_id = c.id
                    ) learner_activity
                ) activity ON TRUE
                LEFT JOIN lessons l ON l.course_id = c.id
                LEFT JOIN lesson_progress lp
                    ON lp.lesson_id = l.id
                   AND lp.user_id = u.id
                   AND lp.course_id = c.id
                   AND lp.completed = 1
                LEFT JOIN scorm_packages sp ON sp.course_id = c.id
                LEFT JOIN scorm_attempts sa
                    ON sa.package_id = sp.id
                   AND sa.user_id = u.id
                   AND sa.company_id = u.company_id
                WHERE {" AND ".join(conditions)}
                GROUP BY
                    co.company_name, d.department_name, u.id, u.name,
                    u.email, u.employee_id, c.id, c.title, activity.last_activity_at
                ORDER BY co.company_name, d.department_name, u.name, c.title
                """,
                tuple(params),
            )
            rows = cursor.fetchall()

    if not rows:
        raise HTTPException(
            status_code=404,
            detail="No employees matched this report scope and filter selection. Try clearing the course, employee, or date filters.",
        )

    output = io.StringIO(newline="")
    writer = csv.writer(output)
    writer.writerow([
        "Company", "Department", "Employee", "Email", "Employee ID",
        "Course", "Last Learning Activity", "Total Lessons", "Completed Lessons",
        "Completion %", "Learning Hours",
    ])

    for row in rows:
        total_lessons = int(row[7] or 0)
        completed_lessons = int(row[8] or 0)
        completion = round((completed_lessons / total_lessons) * 100, 1) if total_lessons else 0
        learning_hours = round((int(row[9] or 0) / 3600), 2)
        assigned_at_value = row[6]
        if isinstance(assigned_at_value, datetime):
            assigned_at = assigned_at_value.isoformat()
        elif assigned_at_value:
            # Some database drivers/configurations return timestamp columns as strings.
            assigned_at = str(assigned_at_value)
        else:
            assigned_at = ""
        writer.writerow([
            row[0], row[1], row[2], row[3], row[4], row[5],
            assigned_at, total_lessons, completed_lessons, completion, learning_hours,
        ])

    output.seek(0)
    filename = f"lms_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        iter(["\ufeff" + output.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
