"""记忆调度路由"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import get_db
from models.memory import MemorySchedule
from models.knowledge import KnowledgePoint
from middleware.auth import get_current_user_id
from services.fsrs import FSRSScheduler, FSRSState
from pydantic import BaseModel

router = APIRouter()


class ReviewRequest(BaseModel):
    knowledge_point_id: int
    grade: int = 3  # 1=忘记, 2=困难, 3=正常, 4=轻松


class MemoryStatsOut(BaseModel):
    total_scheduled: int
    due_today: int
    mastered: int
    avg_retention: float
    avg_stability: float


@router.get("/due-today")
async def get_due_reviews(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    limit: int = 20,
):
    """获取今日到期的复习知识点"""
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(MemorySchedule)
        .where(
            MemorySchedule.user_id == user_id,
            MemorySchedule.next_review_at <= now,
            MemorySchedule.stage < 5,
        )
        .order_by(MemorySchedule.next_review_at.asc())
        .limit(limit)
    )
    schedules = result.scalars().all()

    items = []
    for s in schedules:
        r = await db.execute(select(KnowledgePoint).where(KnowledgePoint.id == s.knowledge_point_id))
        kp = r.scalar_one_or_none()
        items.append({
            "schedule_id": s.id,
            "knowledge_point_id": s.knowledge_point_id,
            "title": kp.title if kp else "未知知识点",
            "stage": s.stage,
            "retention_score": s.retention_score,
            "days_overdue": max(0, (now - s.next_review_at).days) if s.next_review_at else 0,
        })
    return items


@router.post("/update")
async def update_memory(
    req: ReviewRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """答题后更新 FSRS 记忆状态"""
    now = datetime.now(timezone.utc)

    # 查找或创建记忆调度记录
    result = await db.execute(
        select(MemorySchedule).where(
            MemorySchedule.user_id == user_id,
            MemorySchedule.knowledge_point_id == req.knowledge_point_id,
        )
    )
    schedule = result.scalar_one_or_none()

    if not schedule:
        schedule = MemorySchedule(
            user_id=user_id,
            knowledge_point_id=req.knowledge_point_id,
            stage=0,
            fsrs_s=1.0,
            fsrs_d=5.0,
            fsrs_r=100.0,
        )
        db.add(schedule)
        await db.flush()

    # 计算距上次复习的天数
    last_review = schedule.last_review_at or schedule.created_at
    days_elapsed = (now - last_review).total_seconds() / 86400.0 if last_review else 0

    # FSRS 调度
    state = FSRSState(s=schedule.fsrs_s, d=schedule.fsrs_d, r=schedule.fsrs_r)
    new_state = FSRSScheduler.review(state, req.grade, days_elapsed)
    next_review = FSRSScheduler.get_next_review_date(state, req.grade, now)

    # 更新阶段
    if req.grade >= 3:
        schedule.stage = min(5, schedule.stage + 1)
    elif req.grade <= 1:
        schedule.stage = max(0, schedule.stage - 1)

    schedule.fsrs_s = new_state.s
    schedule.fsrs_d = new_state.d
    schedule.fsrs_r = new_state.r
    schedule.retention_score = new_state.r
    schedule.last_review_at = now
    schedule.next_review_at = next_review
    schedule.review_count = (schedule.review_count or 0) + 1

    return {
        "knowledge_point_id": req.knowledge_point_id,
        "stage": schedule.stage,
        "next_review_at": next_review.isoformat(),
        "stability": round(schedule.fsrs_s, 2),
        "retrievability": round(schedule.fsrs_r, 1),
    }


@router.get("/stats", response_model=MemoryStatsOut)
async def get_memory_stats(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """获取记忆统计"""
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(MemorySchedule).where(MemorySchedule.user_id == user_id)
    )
    schedules = result.scalars().all()

    total = len(schedules)
    due = sum(1 for s in schedules if s.next_review_at and s.next_review_at <= now and s.stage < 5)
    mastered = sum(1 for s in schedules if s.stage >= 5)
    avg_r = sum(s.fsrs_r or 0 for s in schedules) / total if total else 0
    avg_s = sum(s.fsrs_s or 0 for s in schedules) / total if total else 0

    return MemoryStatsOut(
        total_scheduled=total,
        due_today=due,
        mastered=mastered,
        avg_retention=round(avg_r, 1),
        avg_stability=round(avg_s, 2),
    )
