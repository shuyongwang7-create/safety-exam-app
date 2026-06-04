"""知识库路由：科目、章节树、知识点"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from models.base import get_db
from models.knowledge import Subject, Chapter, KnowledgePoint
from models.content import Regulation
from schemas.knowledge import SubjectOut, ChapterTreeOut, KnowledgePointOut

router = APIRouter()


@router.get("/subjects", response_model=list[SubjectOut])
async def list_subjects(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Subject).order_by(Subject.sort_order)
    )
    return result.scalars().all()


@router.get("/subjects/{subject_id}/tree", response_model=list[ChapterTreeOut])
async def get_chapter_tree(subject_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Chapter)
        .where(Chapter.subject_id == subject_id, Chapter.parent_id.is_(None))
        .options(
            selectinload(Chapter.children).selectinload(Chapter.children),
            selectinload(Chapter.knowledge_points),
        )
        .order_by(Chapter.sort_order)
    )
    chapters = result.scalars().all()

    trees = []
    for ch in chapters:
        trees.append(_build_chapter_tree(ch))
    return trees


def _build_chapter_tree(chapter: Chapter) -> ChapterTreeOut:
    return ChapterTreeOut(
        id=chapter.id,
        name=chapter.name,
        exam_weight=chapter.exam_weight,
        children=[_build_chapter_tree(c) for c in (chapter.children or [])],
        knowledge_points=[
            {"id": kp.id, "title": kp.title, "importance_star": kp.importance_star,
             "difficulty_level": kp.difficulty_level}
            for kp in (chapter.knowledge_points or [])
        ],
    )


@router.get("/knowledge-points/{kp_id}", response_model=KnowledgePointOut)
async def get_knowledge_point(kp_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(KnowledgePoint).where(KnowledgePoint.id == kp_id)
    )
    kp = result.scalar_one_or_none()
    if not kp:
        raise HTTPException(status_code=404, detail="知识点不存在")
    return kp


@router.get("/regulations")
async def list_regulations(
    db: AsyncSession = Depends(get_db),
    category: str | None = None,
    search: str | None = None,
    limit: int = 50,
):
    """法规库列表（支持分类筛选和搜索）"""
    query = select(Regulation)
    if category:
        query = query.where(Regulation.category == category)
    if search:
        query = query.where(Regulation.title.contains(search))
    query = query.order_by(Regulation.effective_date.desc()).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/regulations/{reg_id}")
async def get_regulation(reg_id: int, db: AsyncSession = Depends(get_db)):
    """获取法规全文"""
    result = await db.execute(select(Regulation).where(Regulation.id == reg_id))
    reg = result.scalar_one_or_none()
    if not reg:
        raise HTTPException(404, "法规不存在")
    return reg
