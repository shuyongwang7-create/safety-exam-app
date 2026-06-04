"""内容模型：法规库、打卡、笔记、上传文档"""
from sqlalchemy import Column, String, Integer, Text, ForeignKey, Date, Float, JSON, Boolean
from sqlalchemy.orm import relationship
from models.base import Base, TimestampMixin


class Regulation(Base, TimestampMixin):
    __tablename__ = "regulations"

    title = Column(String(300), nullable=False, comment="法规名称")
    doc_number = Column(String(100), nullable=True, comment="文号")
    full_text = Column(Text, nullable=True, comment="全文")
    category = Column(String(50), nullable=True, comment="分类: law|regulation|rule|national_std|industry_std")
    tags = Column(JSON, nullable=True, comment="标签")
    effective_date = Column(Date, nullable=True, comment="生效日期")
    version = Column(String(20), default="1.0", comment="版本号")
    download_url = Column(String(500), nullable=True, comment="下载URL(OSS)")
    is_active = Column(Boolean, default=True, comment="是否现行有效")


class CheckIn(Base, TimestampMixin):
    __tablename__ = "check_ins"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    date = Column(Date, nullable=False, comment="打卡日期")
    questions_done = Column(Integer, default=0, comment="做题数")
    study_minutes = Column(Float, default=0.0, comment="学习时长(分钟)")
    streak_days = Column(Integer, default=0, comment="连续打卡天数")

    user = relationship("User", backref="check_ins")


class UserNote(Base, TimestampMixin):
    __tablename__ = "user_notes"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    knowledge_point_id = Column(Integer, ForeignKey("knowledge_points.id"), nullable=False, index=True)
    content_md = Column(Text, nullable=True, comment="笔记内容(Markdown)")
    voice_url = Column(String(500), nullable=True, comment="语音笔记URL")
    image_url = Column(String(500), nullable=True, comment="照片URL")

    user = relationship("User", backref="notes")
    knowledge_point = relationship("KnowledgePoint", backref="notes")


class UploadedDoc(Base, TimestampMixin):
    __tablename__ = "uploaded_docs"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    file_name = Column(String(300), nullable=False, comment="原始文件名")
    file_type = Column(String(20), nullable=False, comment="pdf|docx|xlsx|ppt|image")
    oss_path = Column(String(500), nullable=True, comment="OSS存储路径")
    ai_status = Column(String(20), default="pending", comment="pending|processing|done|failed")
    extracted_kp_ids = Column(JSON, nullable=True, comment="提取的知识点ID列表")

    user = relationship("User", backref="uploaded_docs")
