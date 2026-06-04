"""题库模型：题目、作答记录"""
from sqlalchemy import Column, String, Integer, Text, ForeignKey, Float, Boolean, JSON
from sqlalchemy.orm import relationship
from models.base import Base, TimestampMixin


class Question(Base, TimestampMixin):
    __tablename__ = "questions"

    knowledge_point_id = Column(Integer, ForeignKey("knowledge_points.id"), nullable=False, index=True)
    question_type = Column(String(20), nullable=False, default="single_choice",
                           comment="single_choice|multi_choice|fill_blank|short_answer|case_analysis")
    question_text = Column(Text, nullable=False, comment="题目正文")
    options = Column(JSON, nullable=True, comment="选项列表(选择题)")
    correct_answer = Column(String(500), nullable=False, comment="正确答案")
    analysis = Column(Text, nullable=True, comment="答案解析")
    difficulty = Column(Integer, default=3, comment="难度(1-5)")
    source = Column(String(20), default="ai", comment="来源: real_exam|ai_generated|user_upload")
    usage_count = Column(Integer, default=0, comment="被作答次数")
    correct_count = Column(Integer, default=0, comment="被答对次数")

    knowledge_point = relationship("KnowledgePoint", back_populates="questions")


class ExamRecord(Base, TimestampMixin):
    __tablename__ = "exam_records"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False, index=True)
    user_answer = Column(String(500), nullable=True, comment="用户答案")
    is_correct = Column(Boolean, nullable=False, comment="是否正确")
    time_spent = Column(Float, nullable=True, comment="作答耗时(秒)")
    exam_mode = Column(String(20), default="practice", comment="practice|exam|review")
    error_type = Column(String(30), nullable=True, comment="错误类型: concept|memory|careless|calculation")

    user = relationship("User", backref="exam_records")
    question = relationship("Question", backref="exam_records")
