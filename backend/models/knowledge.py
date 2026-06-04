"""知识体系模型：科目、章节、知识点"""
from sqlalchemy import Column, String, Integer, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from models.base import Base, TimestampMixin


class Subject(Base, TimestampMixin):
    __tablename__ = "subjects"

    name = Column(String(50), unique=True, nullable=False, comment="科目名称")
    sort_order = Column(Integer, default=0, comment="排序")
    icon = Column(String(10), nullable=True, comment="图标emoji")
    description = Column(Text, nullable=True, comment="科目简介")

    chapters = relationship("Chapter", back_populates="subject", order_by="Chapter.sort_order")


class Chapter(Base, TimestampMixin):
    __tablename__ = "chapters"

    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False, index=True)
    parent_id = Column(Integer, ForeignKey("chapters.id"), nullable=True, index=True, comment="父章节(支持多级)")
    name = Column(String(200), nullable=False, comment="章节名称")
    sort_order = Column(Integer, default=0, comment="排序")
    exam_weight = Column(Integer, default=3, comment="考纲权重(1-5)")

    subject = relationship("Subject", back_populates="chapters")
    parent = relationship("Chapter", back_populates="children", remote_side="Chapter.id")
    children = relationship("Chapter", back_populates="parent", order_by="Chapter.sort_order")
    knowledge_points = relationship("KnowledgePoint", back_populates="chapter", order_by="KnowledgePoint.importance_star.desc()")


class KnowledgePoint(Base, TimestampMixin):
    __tablename__ = "knowledge_points"

    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=False, index=True)
    title = Column(String(200), nullable=False, comment="知识点标题")
    content = Column(Text, nullable=True, comment="知识点正文(300-500字符)")
    difficulty_level = Column(Integer, default=3, comment="难度(1-5)")
    importance_star = Column(Integer, default=3, comment="重要度星级(1-5)")
    exam_frequency = Column(Integer, default=0, comment="近5年考频")
    tags = Column(JSON, nullable=True, comment="分类标签: ['概念','计算','案例']")
    mnemonic = Column(Text, nullable=True, comment="记忆口诀")
    keywords = Column(JSON, nullable=True, comment="关键词列表")
    related_point_ids = Column(JSON, nullable=True, comment="关联知识点ID列表")
    source_doc = Column(String(500), nullable=True, comment="来源文档(法规出处)")

    chapter = relationship("Chapter", back_populates="knowledge_points")
    questions = relationship("Question", back_populates="knowledge_point")
