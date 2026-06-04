"""用户模型"""
from sqlalchemy import Column, String, Boolean, Integer
from models.base import Base, TimestampMixin


class User(Base, TimestampMixin):
    __tablename__ = "users"

    phone = Column(String(20), unique=True, index=True, nullable=False, comment="手机号")
    email = Column(String(120), unique=True, index=True, nullable=True, comment="邮箱")
    nickname = Column(String(50), nullable=False, default="学员", comment="昵称")
    hashed_password = Column(String(200), nullable=False, comment="密码哈希")
    avatar_url = Column(String(500), nullable=True, comment="头像URL")
    is_active = Column(Boolean, default=True, comment="是否激活")
    is_admin = Column(Boolean, default=False, comment="是否管理员")
    daily_goal = Column(Integer, default=30, comment="每日目标题数")
    retention_target = Column(Integer, default=90, comment="FSRS目标保持率(百分比)")
