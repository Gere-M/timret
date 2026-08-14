"""
Auth schemas — register supports both phone and email login.
"""
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator
import re


class RegisterRequest(BaseModel):
    phone: Optional[str] = Field(None, min_length=9, max_length=15)
    email: Optional[EmailStr] = None
    password: str = Field(..., min_length=6, max_length=128)

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, v):
        if v is None or v == "":
            return None
        cleaned = re.sub(r"[\s\-\(\)]", "", str(v))
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

    def get_identifier(self) -> str:
        """Return phone or email as the login identifier."""
        return self.phone or str(self.email)


class LoginRequest(BaseModel):
    phone: Optional[str] = Field(None)
    email: Optional[EmailStr] = None
    password: str = Field(..., min_length=1)

    def get_identifier(self) -> Optional[str]:
        return self.phone or (str(self.email) if self.email else None)


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class VerifyOTPRequest(BaseModel):
    phone: str
    otp_code: str = Field(..., min_length=4, max_length=8)


class RequestPasswordResetRequest(BaseModel):
    phone: Optional[str] = None
    email: Optional[EmailStr] = None


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=6, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class UserResponse(BaseModel):
    id: str
    phone: Optional[str] = None
    email: Optional[str] = None
    role: str
    status: str
    subscription_tier: str
    phone_verified: bool
    identity_verified: bool
    profile_approved: bool
    is_online: bool

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    user: UserResponse
    tokens: TokenResponse
    message: str = "Authentication successful"
