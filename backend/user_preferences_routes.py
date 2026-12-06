from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from services.auth_dependency import get_current_user
from services.postgres_db import get_db_connection

router = APIRouter(prefix="/api/user-preferences", tags=["User Preferences"])

SUPPORTED_LANGUAGES = {"en", "bn", "hi", "mr", "ta"}


def init_user_preferences_db():
    """Add a per-user language preference without changing existing user records."""
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                ALTER TABLE users
                ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(5) NOT NULL DEFAULT 'en'
            """)


class LanguagePreferenceUpdate(BaseModel):
    language: str


@router.get("/language")
def get_language_preference(current_user=Depends(get_current_user)):
    user_id = current_user.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Authenticated user is missing.")
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT preferred_language FROM users WHERE id = %s",
                (user_id,),
            )
            row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="User not found.")
    language = row[0] or "en"
    return {"language": language if language in SUPPORTED_LANGUAGES else "en"}


@router.put("/language")
def update_language_preference(
    payload: LanguagePreferenceUpdate,
    current_user=Depends(get_current_user),
):
    language = payload.language.strip().lower()
    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(status_code=422, detail="Unsupported language.")
    user_id = current_user.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Authenticated user is missing.")
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(
                """
                UPDATE users
                SET preferred_language = %s
                WHERE id = %s
                RETURNING preferred_language
                """,
                (language, user_id),
            )
            row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"success": True, "language": row[0]}
