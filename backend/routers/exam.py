"""刷题路由：每日组卷、提交答案、错题列表"""
import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import get_db
from models.question import ExamRecord
from schemas.exam import (
    QuestionOut, SubmitAnswerRequest, SubmitAnswerResponse,
    DailyExamResponse,
)
from services.exam import generate_daily_exam, submit_answer
from middleware.auth import get_current_user_id

router = APIRouter()


@router.get("/daily", response_model=DailyExamResponse)
async def get_daily_exam(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    questions = await generate_daily_exam(db, user_id, count=30)
    return DailyExamResponse(
        questions=[QuestionOut.model_validate(q) for q in questions],
        total=len(questions),
        session_id=str(uuid.uuid4()),
    )


@router.post("/submit", response_model=SubmitAnswerResponse)
async def submit(
    req: SubmitAnswerRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    try:
        result = await submit_answer(
            db, user_id, req.question_id,
            req.user_answer, req.time_spent, req.exam_mode,
        )
        return SubmitAnswerResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/wrong-questions")
async def list_wrong_questions(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    limit: int = 50,
):
    result = await db.execute(
        select(ExamRecord)
        .where(ExamRecord.user_id == user_id, ExamRecord.is_correct == False)
        .order_by(ExamRecord.created_at.desc())
        .limit(limit)
    )
    records = result.scalars().all()
    return [{"record_id": r.id, "question_id": r.question_id, "error_type": r.error_type,
             "created_at": r.created_at.isoformat()} for r in records]
