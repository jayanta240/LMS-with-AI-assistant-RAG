import threading
import time

from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer

from services.auth_service import decode_token
from services.user_db import get_user_by_id

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login"
)

# Role/company/department claims must not remain trusted for the full lifetime
# of a remembered token after an account is changed or removed. A short cache
# avoids a PostgreSQL round trip on every API request while bounding staleness.
_USER_CACHE_TTL_SECONDS = 15.0
_USER_CACHE_MAX_ENTRIES = 4096
_user_cache: dict[int, tuple[float, dict]] = {}
_user_cache_lock = threading.Lock()


def _load_current_user(user_id: int):
    now = time.monotonic()
    with _user_cache_lock:
        cached = _user_cache.get(user_id)
        if cached and now < cached[0]:
            return dict(cached[1])

    row = get_user_by_id(user_id)
    if not row:
        with _user_cache_lock:
            _user_cache.pop(user_id, None)
        return None

    # Keep these positions aligned with the users table SELECT * layout used
    # by the login endpoint.
    user = {
        "user_id": int(row[0]),
        "name": row[1],
        "email": row[2],
        "role": row[4],
        "company_id": row[5],
        "department_id": row[6],
    }

    with _user_cache_lock:
        if len(_user_cache) >= _USER_CACHE_MAX_ENTRIES:
            _user_cache.clear()
        _user_cache[user_id] = (now + _USER_CACHE_TTL_SECONDS, user)

    return dict(user)


def get_current_user(
    token: str = Depends(oauth2_scheme)
):
    payload = decode_token(token)
    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    try:
        user_id = int(payload.get("user_id"))
    except (TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    try:
        current_user = _load_current_user(user_id)
    except Exception:
        # Fail closed if the authoritative account record cannot be checked.
        raise HTTPException(status_code=503, detail="Authentication service is temporarily unavailable.")

    if current_user is None:
        raise HTTPException(status_code=401, detail="User account is no longer active.")

    return current_user
