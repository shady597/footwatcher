"""Supabase JWT authentication for FastAPI."""

import jwt
import httpx
from functools import lru_cache
from fastapi import HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.config import settings

security = HTTPBearer()


@lru_cache()
def _get_jwks():
    """Fetch Supabase JWKS for JWT verification."""
    jwks_url = f"{settings.supabase_url}/auth/v1/.well-known/jwks.json"
    with httpx.Client() as client:
        resp = client.get(jwks_url, timeout=10)
        resp.raise_for_status()
        return resp.json()


def verify_supabase_token(token: str) -> dict:
    """Verify a Supabase JWT and return the user payload."""
    try:
        unverified = jwt.get_unverified_header(token)
        kid = unverified.get("kid")
        jwks = _get_jwks()

        key = None
        for k in jwks.get("keys", []):
            if k.get("kid") == kid:
                key = jwt.algorithms.RSAAlgorithm.from_jwk(k)
                break

        if key is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unable to find matching key",
            )

        payload = jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            audience="authenticated",
            options={"verify_aud": True},
        )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired",
        )
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {exc}",
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    """Dependency to get the current authenticated user from a Supabase JWT."""
    token = credentials.credentials
    payload = verify_supabase_token(token)
    return {
        "user_id": payload.get("sub"),
        "email": payload.get("email"),
        "role": payload.get("role", "authenticated"),
        "payload": payload,
    }
