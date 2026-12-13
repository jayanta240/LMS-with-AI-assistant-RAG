from datetime import datetime, timedelta

import jwt
from jwt.exceptions import InvalidTokenError
from passlib.context import CryptContext

from config import settings


# --------------------------------
# JWT CONFIG
# --------------------------------

SECRET_KEY = settings.JWT_SECRET_KEY

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24


# --------------------------------
# PASSWORD HASHING
# --------------------------------

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)


def hash_password(password: str):

    return pwd_context.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
):

    return pwd_context.verify(
        plain_password,
        hashed_password
    )


# --------------------------------
# JWT TOKENS
# --------------------------------

def create_access_token(
    user_id,
    email,
    role,
    company_id,
    department_id,
    remember_me: bool = False
):

    # A remembered login remains valid across browser restarts.
    # The shorter default lifetime remains in place when unchecked.
    token_lifetime = (
        timedelta(days=30)
        if remember_me
        else timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    expire = datetime.utcnow() + token_lifetime

    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "company_id": company_id,
        "department_id": department_id,
        "exp": expire
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


def decode_token(token: str):

    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        return payload

    except InvalidTokenError:

        return None