"""Demo authentication: JWT tokens and the signed-in user."""

import os
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

JWT_SECRET = os.getenv("JWT_SECRET", "change-me-in-production")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "60"))

DEMO_USERS = {
    os.getenv("DEMO_ADMIN_EMAIL", "admin@example.com"): {
        "email": os.getenv("DEMO_ADMIN_EMAIL", "admin@example.com"),
        "password": os.getenv("DEMO_ADMIN_PASSWORD", "admin123"),
        "role": os.getenv("DEMO_ADMIN_ROLE", "admin"),
    },
    os.getenv("DEMO_USER_EMAIL", "user@example.com"): {
        "email": os.getenv("DEMO_USER_EMAIL", "user@example.com"),
        "password": os.getenv("DEMO_USER_PASSWORD", "user123"),
        "role": os.getenv("DEMO_USER_ROLE", "user"),
    },
}

security = HTTPBearer(auto_error=False)


def create_access_token(email: str, role: str) -> str:
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=JWT_EXPIRE_MINUTES)
    payload = {
        "sub": email,
        "role": role,
        "iat": now,
        "exp": expire,
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)]
) -> dict:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(
            credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM]
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    email = payload.get("sub")
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return DEMO_USERS.get(email)
