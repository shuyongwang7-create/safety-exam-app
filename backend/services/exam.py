"""刷题服务：随机组卷、答案校验、错题判定"""
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from models.question import Question, ExamRecord


async def generate_daily_exam(db: AsyncSession, user_id: int, count: int = 30) -> list[Question]:
    result = await db.execute(
        select(Question).order_by(func.random()).limit(count)
    )
    return list(result.scalars().all())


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
