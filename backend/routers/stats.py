"""统计路由：学习仪表盘、每日打卡"""
from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import get_db
from models.question import ExamRecord
from models.content import CheckIn
from middleware.auth import get_current_user_id

router = APIRouter()


@router.get("/stats/dashboard")
async def get_dashboard(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    total_result = await db.execute(
        select(func.count(), func.sum(ExamRecord.is_correct.cast(int)))
        .where(ExamRecord.user_id == user_id)
    )
    total_count, correct_count = total_result.one()
    correct_rate = round(correct_count / total_count * 100, 1) if total_count else 0

    today = date.today()
    today_result = await db.execute(
        select(func.count())
        .where(ExamRecord.user_id == user_id, func.date(ExamRecord.created_at) == today)
    )
    today_count = today_result.scalar() or 0

    checkin_result = await db.execute(
        select(CheckIn).where(CheckIn.user_id == user_id).order_by(CheckIn.date.desc()).limit(1)
    )
    latest_checkin = checkin_result.scalar_one_or_none()
    streak = latest_checkin.streak_days if latest_checkin else 0

    return {
        "total_questions": total_count or 0,
        "correct_count": correct_count or 0,
        "correct_rate": correct_rate,
        "today_count": today_count,
        "streak_days": streak,
    }


@router.post("/checkin")
async def do_checkin(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()

    existing = await db.execute(
        select(CheckIn).where(CheckIn.user_id == user_id, CheckIn.date == today)
    )
    if existing.scalar_one_or_none():
        return {"message": "今日已打卡", "date": today.isoformat()}

    today_result = await db.execute(
        select(func.count())
        .where(ExamRecord.user_id == user_id, func.date(ExamRecord.created_at) == today)
    )
    today_count = today_result.scalar() or 0

    yesterday_result = await db.execute(
        select(CheckIn).where(CheckIn.user_id == user_id).order_by(CheckIn.date.desc()).limit(1)
    )
    last = yesterday_result.scalar_one_or_none()
    streak = (last.streak_days + 1) if last else 1

    checkin = CheckIn(
        user_id=user_id,
        date=today,
        questions_done=today_count,
        streak_days=streak,
    )
    db.add(checkin)

    return {
        "message": "打卡成功",
        "date": today.isoformat(),
        "questions_done": today_count,
        "streak_days": streak,
    }
