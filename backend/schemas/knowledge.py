"""知识体系相关 schemas"""
from pydantic import BaseModel


class SubjectOut(BaseModel):
    id: int
    name: str
    sort_order: int
    icon: str | None = None
    description: str | None = None

    class Config:
        from_attributes = True


class ChapterOut(BaseModel):
    id: int
    subject_id: int
    parent_id: int | None = None
    name: str
    sort_order: int
    exam_weight: int
    children: list["ChapterOut"] = []

    class Config:
        from_attributes = True


class KnowledgePointOut(BaseModel):
    id: int
    chapter_id: int
    title: str
    content: str | None = None
    difficulty_level: int
    importance_star: int
    exam_frequency: int
    tags: list[str] | None = None
    mnemonic: str | None = None
    keywords: list[str] | None = None
    related_point_ids: list[int] | None = None

    class Config:
        from_attributes = True


class KnowledgePointBrief(BaseModel):
    id: int
    title: str
    importance_star: int
    difficulty_level: int

    class Config:
        from_attributes = True


class ChapterTreeOut(BaseModel):
    id: int
    name: str
    exam_weight: int
    children: list["ChapterTreeOut"] = []
    knowledge_points: list[KnowledgePointBrief] = []

    class Config:
        from_attributes = True
