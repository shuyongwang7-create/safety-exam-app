"""刷题服务：随机组卷、答案校验、错题判定、自适应难度"""
from datetime import datetime, timezone
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from models.question import Question, ExamRecord
from models.memory import MemorySchedule
from models.knowledge import KnowledgePoint
from services.fsrs import FSRSScheduler


async def generate_daily_exam(db: AsyncSession, user_id: int, count: int = 30) -> list[Question]:
    """FSRS 权重组卷：到期复习 + 薄弱知识点 + 新知 + 随机"""
    now = datetime.now(timezone.utc)
    questions = []

    # 1. 今日到期复习题（40%）
    due_count = int(count * 0.4)
    due_result = await db.execute(
        select(Question)
        .join(MemorySchedule, Question.knowledge_point_id == MemorySchedule.knowledge_point_id)
        .where(
            MemorySchedule.user_id == user_id,
            MemorySchedule.next_review_at <= now,
            MemorySchedule.stage < 5,
        )
        .order_by(MemorySchedule.next_review_at.asc())
        .limit(due_count)
    )
    questions.extend(due_result.scalars().all())

    # 2. 薄弱知识点题（30%）
    weak_count = int(count * 0.3)
    weak_result = await db.execute(
        select(Question)
        .join(MemorySchedule, Question.knowledge_point_id == MemorySchedule.knowledge_point_id)
        .where(
            MemorySchedule.user_id == user_id,
            MemorySchedule.retention_score < 70,
        )
        .order_by(MemorySchedule.retention_score.asc())
        .limit(weak_count)
    )
    questions.extend(weak_result.scalars().all())

    # 3. 已获取的 question IDs
    existing_ids = {q.id for q in questions}

    # 4. 新知 + 随机补足
    remaining = count - len(questions)
    if remaining > 0:
        random_result = await db.execute(
            select(Question)
            .where(~Question.id.in_(existing_ids) if existing_ids else True)
            .order_by(func.random())
            .limit(remaining)
        )
        questions.extend(random_result.scalars().all())

    return questions[:count]


async def get_adaptive_difficulty(db: AsyncSession, user_id: int, knowledge_point_id: int) -> int:
    """根据用户历史表现，返回自适应难度等级"""
    result = await db.execute(
        select(
            func.count(),
            func.sum(ExamRecord.is_correct.cast(int)),
        ).where(
            ExamRecord.user_id == user_id,
            ExamRecord.question_id.in_(
                select(Question.id).where(Question.knowledge_point_id == knowledge_point_id)
            ),
        )
    )
    total, correct = result.one()
    if not total or total < 3:
        return 3  # 数据不足，默认中等难度

    rate = correct / total
    if rate > 0.85:
        return 5  # 拔高
    elif rate > 0.65:
        return 4
    elif rate > 0.40:
        return 3
    else:
        return 2  # 降低难度


async def submit_answer(
    db: AsyncSession, user_id: int, question_id: int,
    user_answer: str, time_spent: float | None, exam_mode: str,
) -> dict:
    result = await db.execute(select(Question).where(Question.id == question_id))
    question = result.scalar_one_or_none()
    if not question:
        raise ValueError("题目不存在")

    is_correct = (user_answer.strip().upper() == question.correct_answer.strip().upper())

    error_type = None
    if not is_correct:
        if time_spent and time_spent < 5:
            error_type = "careless"
        else:
            error_type = "concept"

    record = ExamRecord(
        user_id=user_id,
        question_id=question_id,
        user_answer=user_answer,
        is_correct=is_correct,
        time_spent=time_spent,
        exam_mode=exam_mode,
        error_type=error_type,
    )
    db.add(record)

    question.usage_count = (question.usage_count or 0) + 1
    if is_correct:
        question.correct_count = (question.correct_count or 0) + 1

    return {
        "is_correct": is_correct,
        "correct_answer": question.correct_answer,
        "analysis": question.analysis,
        "error_type": error_type,
    }


async def generate_mock_exam(db: AsyncSession, user_id: int) -> dict:
    """生成模拟考试（全真：85题/150分钟，按注安考试比例）"""
    import uuid
    from models.knowledge import KnowledgePoint, Chapter, Subject

    # 注安考试题型分布（法规/管理/技术各85题，实务略不同）
    # 单选题70道 + 多选题15道
    single_count = 70
    multi_count = 15

    # 按各科比例选题
    single_qs = await db.execute(
        select(Question)
        .where(Question.question_type == "single_choice")
        .order_by(func.random())
        .limit(single_count)
    )
    multi_qs = await db.execute(
        select(Question)
        .where(Question.question_type == "multi_choice")
        .order_by(func.random())
        .limit(multi_count)
    )

    questions = list(single_qs.scalars().all()) + list(multi_qs.scalars().all())

    # 如果多选题不够，用单选题补
    if len(questions) < 85:
        extra = await db.execute(
            select(Question).order_by(func.random()).limit(85 - len(questions))
        )
        questions.extend(extra.scalars().all())

    return {
        "questions": questions[:85],
        "total": len(questions[:85]),
        "duration_minutes": 150,
        "passing_score": 60,  # 及格线60%
        "session_id": str(uuid.uuid4()),
    }
