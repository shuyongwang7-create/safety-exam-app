"""认证相关 Pydantic schemas"""
from pydantic import BaseModel, Field, field_validator
import re


class RegisterRequest(BaseModel):
    phone: str = Field(..., pattern=r"^1[3-9]\d{9}$", description="手机号")
    password: str = Field(..., min_length=6, max_length=50, description="密码")
    nickname: str = Field(default="学员", max_length=50, description="昵称")

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        if not re.match(r"^1[3-9]\d{9}$", v):
            raise ValueError("手机号格式不正确")
        return v


class LoginRequest(BaseModel):
    phone: str = Field(..., description="手机号")
    password: str = Field(..., description="密码")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    nickname: str


class UserProfile(BaseModel):
    id: int
    phone: str
    nickname: str
    email: str | None = None
    avatar_url: str | None = None
    daily_goal: int
    retention_target: int

    class Config:
        from_attributes = True
