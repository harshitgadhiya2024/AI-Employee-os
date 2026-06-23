"""JWT creation, verification, and password hashing."""

import hashlib
import uuid
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
import bcrypt as _bcrypt

from .config import settings
from .schemas import TokenPayload, SuperAdminTokenPayload


def hash_password(password: str) -> str:
    return _bcrypt.hashpw(password.encode("utf-8"), _bcrypt.gensalt(12)).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return _bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# ── Org user tokens ───────────────────────────────────────────────────────────

def create_access_token(user_id: uuid.UUID, org_id: uuid.UUID, role: str) -> tuple[str, int]:
    expire_minutes = settings.JWT_EXPIRE_MINUTES
    expire = datetime.now(timezone.utc) + timedelta(minutes=expire_minutes)
    payload = {
        "sub": str(user_id),
        "org_id": str(org_id),
        "role": role,
        "exp": int(expire.timestamp()),
        "type": "access",
        "iss": "org",
    }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token, expire_minutes * 60


def create_refresh_token(user_id: uuid.UUID) -> tuple[str, datetime]:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_EXPIRE_DAYS)
    payload = {
        "sub": str(user_id),
        "exp": int(expire.timestamp()),
        "type": "refresh",
        "jti": str(uuid.uuid4()),
        "iss": "org",
    }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token, expire


def decode_token(token: str) -> TokenPayload:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        return TokenPayload(
            sub=payload["sub"],
            org_id=payload.get("org_id", ""),
            role=payload.get("role", "member"),
            exp=payload["exp"],
        )
    except JWTError as e:
        raise ValueError(f"Invalid token: {e}") from e


# ── SuperAdmin tokens — separate secret, separate issuer ──────────────────────

def create_superadmin_token(admin_id: uuid.UUID, role: str) -> tuple[str, int]:
    expire_minutes = settings.SUPERADMIN_JWT_EXPIRE_MINUTES
    expire = datetime.now(timezone.utc) + timedelta(minutes=expire_minutes)
    payload = {
        "sub": str(admin_id),
        "role": role,
        "exp": int(expire.timestamp()),
        "type": "superadmin_access",
        "iss": "superadmin",
    }
    token = jwt.encode(payload, settings.SUPERADMIN_JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return token, expire_minutes * 60


def decode_superadmin_token(token: str) -> SuperAdminTokenPayload:
    try:
        payload = jwt.decode(token, settings.SUPERADMIN_JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        if payload.get("iss") != "superadmin":
            raise ValueError("Not a superadmin token")
        return SuperAdminTokenPayload(
            sub=payload["sub"],
            role=payload.get("role", "readonly"),
            exp=payload["exp"],
        )
    except JWTError as e:
        raise ValueError(f"Invalid superadmin token: {e}") from e
