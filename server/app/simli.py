"""Q&Ace — Simli session tokens. Keeps the Simli API key on the server."""

from __future__ import annotations

import logging
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .auth import require_user
from .config import get_settings

logger = logging.getLogger("qace.simli")
router = APIRouter()


class SessionRequest(BaseModel):
    voice: str = "male"


@router.get("/status")
async def simli_status():
    return {"enabled": bool(get_settings().simli_api_key.strip())}


@router.post("/session")
async def simli_session(req: SessionRequest, user_id: Optional[str] = Depends(require_user)):
    cfg = get_settings()
    key = cfg.simli_api_key.strip()
    if not key:
        raise HTTPException(status_code=503, detail="Simli is not configured")
    face = (cfg.simli_face_id_female or cfg.simli_face_id) if req.voice == "female" else cfg.simli_face_id
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://api.simli.ai/compose/token",
                headers={"x-simli-api-key": key},
                json={
                    "faceId": face,
                    "handleSilence": True,
                    "maxSessionLength": 1800,
                    "maxIdleTime": 600,
                },
            )
            resp.raise_for_status()
            token = resp.json().get("session_token")
    except Exception as exc:
        logger.error("Simli token error: %s", exc)
        raise HTTPException(status_code=502, detail="Could not start Simli session")
    if not token:
        raise HTTPException(status_code=502, detail="Simli returned no token")
    return {"session_token": token}
