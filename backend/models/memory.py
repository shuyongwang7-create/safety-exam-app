"""FSRS 记忆调度模型"""
from sqlalchemy import Column, Integer, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from models.base import Base, TimestampMixin


class MemorySchedule(Base, TimestampMixin):
    __tablename__ = "memory_schedules"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    knowledge_point_id = Column(Integer, ForeignKey("knowledge_points.id"), nullable=False, index=True)
    stage = Column(Integer, default=0, comment="记忆阶段 0-5")
    next_review_at = Column(DateTime(timezone=True), nullable=True, comment="下次复习时间")
    retention_score = Column(Float, default=100.0, comment="记忆保持度 0-100")
    review_count = Column(Integer, default=0, comment="复习总次数")
    last_review_at = Column(DateTime(timezone=True), nullable=True, comment="上次复习时间")
    fsrs_s = Column(Float, default=1.0, comment="FSRS 稳定性参数")
    fsrs_d = Column(Float, default=5.0, comment="FSRS 难度参数")
    fsrs_r = Column(Float, default=100.0, comment="FSRS 可提取性参数")

    user = relationship("User", backref="memory_schedules")
    knowledge_point = relationship("KnowledgePoint", backref="memory_schedules")
