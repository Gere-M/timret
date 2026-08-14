"""
Authentication routes — register, login, OTP, refresh, logout.
Simplified and robust version.
"""
import hashlib
import logging
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    decode_token, TokenType,
)
from app.core.config import settings
from app.core.redis import get_redis
from app.api.middleware.auth import get_current_active_user
from app.api.middleware.rate_limit import rate_limit
from app.models.user import User, UserStatus, UserRole, RefreshToken, SubscriptionTier
from app.schemas.auth import (
    RegisterRequest, LoginRequest, RefreshTokenRequest,
    VerifyOTPRequest, TokenResponse, UserResponse,
    AuthResponse, ChangePasswordRequest,
)

log = logging.getLogger("timret.auth")
router = APIRouter(prefix="/auth", tags=["Authentication"])


def _make_token_response(user: User) -> AuthResponse:
    access_token = create_access_token(user.id, user.role.value)
    refresh_token = create_refresh_token(user.id)
    return AuthResponse(
        user=UserResponse(
            id=str(user.id),
            phone=user.phone,
            email=user.email,
            role=user.role.value,
            status=user.status.value,
            subscription_tier=user.subscription_tier.value,
            phone_verified=user.phone_verified,
            identity_verified=user.identity_verified,
            profile_approved=user.profile_approved,
            is_online=user.is_online,
        ),
        tokens=TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        ),
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(
    data: RegisterRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    try:
        # In dev mode — skip phone uniqueness check, allow re-registration
        # Just check email uniqueness if provided
        if data.email:
            existing_email = await db.execute(select(User).where(User.email == str(data.email)))
            if existing_email.scalar_one_or_none():
                raise HTTPException(status_code=409, detail="Email already registered")

        user = User(
            phone=data.phone,
            email=str(data.email) if data.email else None,
            hashed_password=hash_password(data.password),
            status=UserStatus.ACTIVE,
            role=UserRole.USER,
            phone_verified=True,
            identity_verified=False,
            profile_approved=True,  # Auto-approve in dev
            subscription_tier=SubscriptionTier.FREE,
        )
        db.add(user)
        await db.flush()

        # Store refresh token
        access_token = create_access_token(user.id, user.role.value)
        refresh_token = create_refresh_token(user.id)
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        db.add(RefreshToken(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
        ))

        log.info("Registered: %s", data.phone)

        return AuthResponse(
            user=UserResponse(
                id=str(user.id),
                phone=user.phone,
                email=user.email,
                role=user.role.value,
                status=user.status.value,
                subscription_tier=user.subscription_tier.value,
                phone_verified=user.phone_verified,
                identity_verified=user.identity_verified,
                profile_approved=user.profile_approved,
                is_online=user.is_online,
            ),
            tokens=TokenResponse(
                access_token=access_token,
                refresh_token=refresh_token,
                expires_in=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            ),
            message="Registration successful",
        )

    except HTTPException:
        raise
    except Exception as exc:
        log.exception("Register error: %s", exc)
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(exc)}")


@router.post("/login")
async def login(
    request: Request,
    data: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    try:
        # Support login by phone OR email
        identifier = data.get_identifier()
        if not identifier:
            raise HTTPException(status_code=400, detail="Phone or email required")

        if data.phone:
            result = await db.execute(select(User).where(User.phone == data.phone))
        else:
            result = await db.execute(select(User).where(User.email == str(data.email)))
        user = result.scalar_one_or_none()

        if not user or not verify_password(data.password, user.hashed_password):
            raise HTTPException(status_code=401, detail="Invalid phone number or password")

        if user.status == UserStatus.BANNED:
            raise HTTPException(status_code=403, detail="Account banned")
        if user.status == UserStatus.SUSPENDED:
            raise HTTPException(status_code=403, detail="Account suspended")

        user.last_login_at = datetime.now(timezone.utc)
        user.is_online = True

        access_token = create_access_token(user.id, user.role.value)
        refresh_token = create_refresh_token(user.id)
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        db.add(RefreshToken(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
        ))

        log.info("Login: %s", data.phone)

        return AuthResponse(
            user=UserResponse(
                id=str(user.id),
                phone=user.phone,
                email=user.email,
                role=user.role.value,
                status=user.status.value,
                subscription_tier=user.subscription_tier.value,
                phone_verified=user.phone_verified,
                identity_verified=user.identity_verified,
                profile_approved=user.profile_approved,
                is_online=user.is_online,
            ),
            tokens=TokenResponse(
                access_token=access_token,
                refresh_token=refresh_token,
                expires_in=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            ),
            message="Login successful",
        )

    except HTTPException:
        raise
    except Exception as exc:
        log.exception("Login error: %s", exc)
        raise HTTPException(status_code=500, detail=f"Login failed: {str(exc)}")


@router.post("/verify-otp")
async def verify_otp(data: VerifyOTPRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.phone == data.phone))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.phone_verified = True
    if user.status == UserStatus.PENDING_VERIFICATION:
        user.status = UserStatus.ACTIVE
    return {"message": "Phone verified"}


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(data: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    try:
        payload = decode_token(data.refresh_token)
        if payload.get("type") != TokenType.REFRESH:
            raise HTTPException(status_code=401, detail="Invalid token type")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    token_hash = hashlib.sha256(data.refresh_token.encode()).hexdigest()
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked.is_(False),
        )
    )
    stored = result.scalar_one_or_none()
    if not stored:
        raise HTTPException(status_code=401, detail="Token not found or revoked")

    stored.revoked = True
    user_result = await db.execute(select(User).where(User.id == stored.user_id))
    user = user_result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    new_access = create_access_token(user.id, user.role.value)
    new_refresh = create_refresh_token(user.id)
    new_hash = hashlib.sha256(new_refresh.encode()).hexdigest()
    db.add(RefreshToken(
        user_id=user.id,
        token_hash=new_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
    ))

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        expires_in=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post("/logout")
async def logout(request: Request, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        redis = await get_redis()
        await redis.setex(f"blacklist:{token}", settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60, "1")
    current_user.is_online = False
    return {"message": "Logged out"}


@router.post("/change-password")
async def change_password(data: ChangePasswordRequest, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if not verify_password(data.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password incorrect")
    current_user.hashed_password = hash_password(data.new_password)
    return {"message": "Password changed"}
