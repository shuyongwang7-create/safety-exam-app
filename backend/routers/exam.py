"""刷题路由：每日组卷、提交答案、错题列表"""
import uuid
from datetime import datetime, timedelta, timezone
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

# 会话存储：{session_id: {"user_id": int, "question_ids": set, "expires_at": datetime}}
_exam_sessions: dict[str, dict] = {}


def _cleanup_expired_sessions():
    """清理过期会话（超过2小时）"""
    now = datetime.now(timezone.utc)
    expired = [sid for sid, s in _exam_sessions.items() if s["expires_at"] < now]
    for sid in expired:
        del _exam_sessions[sid]


@router.get("/daily", response_model=DailyExamResponse)
async def get_daily_exam(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    questions = await generate_daily_exam(db, user_id, count=30)
    session_id = str(uuid.uuid4())
    _cleanup_expired_sessions()
    _exam_sessions[session_id] = {
        "user_id": user_id,
        "question_ids": {q.id for q in questions},
        "expires_at": datetime.now(timezone.utc) + timedelta(hours=2),
    }
    return DailyExamResponse(
        questions=[QuestionOut.model_validate(q) for q in questions],
        total=len(questions),
        session_id=session_id,
    )


@router.post("/submit", response_model=SubmitAnswerResponse)
async def submit(
    req: SubmitAnswerRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    # 验证题目属于该用户的当前考试会话
    session = _exam_sessions.get(req.session_id)
    if not session:
        raise HTTPException(status_code=400, detail="会话无效或已过期，请重新获取今日练习")
    if session["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="无权访问此会话")
    if req.question_id not in session["question_ids"]:
        raise HTTPException(status_code=400, detail="题目不属于当前会话")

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


@router.get("/mock")
async def start_mock_exam(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """开始模拟考试"""
    from services.exam import generate_mock_exam
    exam_data = await generate_mock_exam(db, user_id)

    # 保存会话
    _cleanup_expired_sessions()
    _exam_sessions[exam_data["session_id"]] = {
        "user_id": user_id,
        "question_ids": {q.id for q in exam_data["questions"]},
        "expires_at": datetime.now(timezone.utc) + timedelta(hours=3),
    }

    return {
        "session_id": exam_data["session_id"],
        "questions": [QuestionOut.model_validate(q) for q in exam_data["questions"]],
        "total": exam_data["total"],
        "duration_minutes": exam_data["duration_minutes"],
        "passing_score": exam_data["passing_score"],
    }


@router.post("/mock/submit-all")
async def submit_mock_exam(
    answers: list[SubmitAnswerRequest],
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """提交全部模拟考试答案并评分"""
    if not answers:
        raise HTTPException(400, "答案列表为空")

    correct = 0
    total = len(answers)
    details = []

    for ans in answers:
        try:
            result = await submit_answer(
                db, user_id, ans.question_id,
                ans.user_answer, ans.time_spent, "exam",
            )
            if result["is_correct"]:
                correct += 1
            details.append({
                "question_id": ans.question_id,
                "is_correct": result["is_correct"],
                "correct_answer": result["correct_answer"],
            })
        except ValueError:
            continue

    score = round(correct / total * 100, 1) if total > 0 else 0
    passed = score >= 60

    return {
        "total": total,
        "correct": correct,
        "score": score,
        "passed": passed,
        "details": details,
    }
