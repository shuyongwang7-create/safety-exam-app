"""统计路由：学习仪表盘、每日打卡"""
from datetime import datetime, timezone, timedelta, date
from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import get_db
from models.question import ExamRecord, Question
from models.content import CheckIn
from models.knowledge import Subject, Chapter, KnowledgePoint
from middleware.auth import get_current_user_id

router = APIRouter()


@router.get("/stats/dashboard")
async def get_dashboard(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """获取增强版学习仪表盘数据"""
    now = datetime.now(timezone.utc)

    # 总答题统计
    total_result = await db.execute(
        select(func.count(), func.sum(ExamRecord.is_correct.cast(int)))
        .where(ExamRecord.user_id == user_id)
    )
    total_count, correct_count = total_result.one()
    correct_rate = round(correct_count / total_count * 100, 1) if total_count else 0

    # 今日统计
    today = date.today()
    today_result = await db.execute(
        select(func.count())
        .where(ExamRecord.user_id == user_id, func.date(ExamRecord.created_at) == today)
    )
    today_count = today_result.scalar() or 0

    # 连续打卡
    checkin_result = await db.execute(
        select(CheckIn).where(CheckIn.user_id == user_id).order_by(CheckIn.date.desc()).limit(1)
    )
    latest_checkin = checkin_result.scalar_one_or_none()
    streak = latest_checkin.streak_days if latest_checkin else 0

    # 各科掌握度（需要 join questions → knowledge_points → chapters → subjects）
    subject_mastery = []
    subject_result = await db.execute(select(Subject).order_by(Subject.sort_order))
    for subject in subject_result.scalars().all():
        # 获取该科目所有题目
        subj_stats = await db.execute(
            select(func.count(), func.sum(ExamRecord.is_correct.cast(int)))
            .select_from(ExamRecord)
            .join(Question, ExamRecord.question_id == Question.id)
            .join(KnowledgePoint, Question.knowledge_point_id == KnowledgePoint.id)
            .join(Chapter, KnowledgePoint.chapter_id == Chapter.id)
            .where(ExamRecord.user_id == user_id, Chapter.subject_id == subject.id)
        )
        s_total, s_correct = subj_stats.one()
        s_rate = round(s_correct / s_total * 100, 1) if s_total else 0
        subject_mastery.append({
            "subject_id": subject.id,
            "subject_name": subject.name,
            "icon": subject.icon,
            "total_questions": s_total or 0,
            "correct_rate": s_rate,
        })

    # 近7天正确率趋势
    daily_trend = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        day_result = await db.execute(
            select(func.count(), func.sum(ExamRecord.is_correct.cast(int)))
            .where(ExamRecord.user_id == user_id, func.date(ExamRecord.created_at) == d)
        )
        day_total, day_correct = day_result.one()
        day_rate = round(day_correct / day_total * 100, 1) if day_total else 0
        daily_trend.append({
            "date": d.isoformat(),
            "total": day_total or 0,
            "correct_rate": day_rate,
        })

    # 薄弱章节 Top 5（正确率最低的章节）
    weak_chapters_result = await db.execute(
        select(
            Chapter.id, Chapter.name, Subject.name,
            func.count().label("total"),
            func.sum(ExamRecord.is_correct.cast(int)).label("correct"),
        )
        .select_from(ExamRecord)
        .join(Question, ExamRecord.question_id == Question.id)
        .join(KnowledgePoint, Question.knowledge_point_id == KnowledgePoint.id)
        .join(Chapter, KnowledgePoint.chapter_id == Chapter.id)
        .join(Subject, Chapter.subject_id == Subject.id)
        .where(ExamRecord.user_id == user_id, ExamRecord.is_correct == False)
        .group_by(Chapter.id, Chapter.name, Subject.name)
        .order_by(func.count().desc())
        .limit(5)
    )
    weak_chapters = []
    for row in weak_chapters_result:
        weak_chapters.append({
            "chapter_id": row.id,
            "chapter_name": row.name,
            "subject_name": row.name,
            "wrong_count": row.total,
        })

    # FSRS 记忆统计
    from models.memory import MemorySchedule
    mem_result = await db.execute(
        select(MemorySchedule).where(MemorySchedule.user_id == user_id)
    )
    schedules = mem_result.scalars().all()
    due_count = sum(1 for s in schedules if s.next_review_at and s.next_review_at <= now and s.stage < 5)
    mastered_count = sum(1 for s in schedules if s.stage >= 5)

    return {
        "total_questions": total_count or 0,
        "correct_count": correct_count or 0,
        "correct_rate": correct_rate,
        "today_count": today_count,
        "streak_days": streak,
        "subject_mastery": subject_mastery,
        "daily_trend": daily_trend,
        "weak_chapters": weak_chapters,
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
