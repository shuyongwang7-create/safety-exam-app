"""统计路由：学习仪表盘、每日打卡"""
from datetime import date, datetime, timezone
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
    """获取学习仪表盘数据"""
    # 总答题统计
    records_result = await db.execute(
        select(ExamRecord).where(ExamRecord.user_id == user_id)
    )
    records = records_result.scalars().all()
    total_count = len(records)
    correct_count = sum(1 for r in records if r.is_correct)
    correct_rate = round(correct_count / total_count * 100, 1) if total_count else 0

    # 今日统计
    today = date.today()
    today_count = sum(1 for r in records if r.created_at and r.created_at.date() == today)

    # 连续打卡
    checkin_result = await db.execute(
        select(CheckIn).where(CheckIn.user_id == user_id).order_by(CheckIn.date.desc()).limit(1)
    )
    latest_checkin = checkin_result.scalar_one_or_none()
    streak = latest_checkin.streak_days if latest_checkin else 0

    # 记忆统计
    from models.memory import MemorySchedule
    now = datetime.now(timezone.utc)
    mem_result = await db.execute(
        select(MemorySchedule).where(MemorySchedule.user_id == user_id)
    )
    schedules = mem_result.scalars().all()
    due_count = sum(1 for s in schedules if s.next_review_at and s.next_review_at <= now and s.stage < 5)
    mastered_count = sum(1 for s in schedules if s.stage >= 5)

    return {
        "total_questions": total_count,
        "correct_count": correct_count,
        "correct_rate": correct_rate,
        "today_count": today_count,
        "streak_days": streak,
        "subject_mastery": [],
        "daily_trend": [],
        "weak_chapters": [],
        "memory": {
            "due_today": due_count,
            "mastered": mastered_count,
            "total_tracked": len(schedules),
        },
    }


@router.post("/checkin")
async def do_checkin(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """执行每日打卡"""
    today = date.today()

    existing = await db.execute(
        select(CheckIn).where(CheckIn.user_id == user_id, CheckIn.date == today)
    )
    if existing.scalar_one_or_none():
        return {"message": "今日已打卡", "date": today.isoformat()}

    today_result = await db.execute(
        select(func.count())
        .where(ExamRecord.user_id == user_id)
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
