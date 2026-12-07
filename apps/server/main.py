"""Tessera server — FastAPI skeleton (phase 1).

Demo authentication with JWT and a health endpoint.
"""

import os
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from auth import create_access_token, DEMO_USERS, get_current_user, security
from html_blocks import router as html_blocks_router
from notes import router as notes_router
from samples import router as samples_router
from ui_state import router as ui_state_router

app = FastAPI(title="Tessera", version="0.1.0")
app.include_router(ui_state_router)
app.include_router(samples_router)
app.include_router(notes_router)
app.include_router(html_blocks_router)

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
]
if cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    role: str
    email: str


class UserResponse(BaseModel):
    email: str
    role: str


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.post("/api/auth/login", response_model=TokenResponse)
async def login(request: LoginRequest):
    user = DEMO_USERS.get(request.email)
    if user is None or user["password"] != request.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = create_access_token(user["email"], user["role"])
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        role=user["role"],
        email=user["email"],
    )


@app.get("/api/auth/me", response_model=UserResponse)
async def me(user: Annotated[dict | None, Depends(get_current_user)]):
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return UserResponse(email=user["email"], role=user["role"])
