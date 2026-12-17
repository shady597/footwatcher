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


def _find_jwk(kid: str):
    jwks = _get_jwks()
    for k in jwks.get("keys", []):
        if k.get("kid") == kid:
            return k
    # Retry once with fresh JWKS in case Supabase rotated keys
    _get_jwks.cache_clear()
    jwks = _get_jwks()
    for k in jwks.get("keys", []):
        if k.get("kid") == kid:
            return k
    return None


def verify_supabase_token(token: str) -> dict:
    """Verify a Supabase JWT and return the user payload."""
    try:
        unverified = jwt.get_unverified_header(token)
        kid = unverified.get("kid")
        jwk_data = _find_jwk(kid)

        if jwk_data is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unable to find matching key",
            )

        signing_key = jwt.PyJWK.from_dict(jwk_data)
        alg = unverified.get("alg") or jwk_data.get("alg") or "ES256"
        if alg not in ("ES256", "RS256"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Unsupported token algorithm: {alg}",
            )

        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=[alg],
            audience="authenticated",
            options={"verify_aud": True},
        )
        return payload
    except HTTPException:
        raise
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
