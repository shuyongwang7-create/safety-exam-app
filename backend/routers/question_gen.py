"""AI 出题路由"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import get_db
from models.knowledge import KnowledgePoint
from models.question import Question
from services.ai import generate_questions, generate_variants, generate_mnemonic
from middleware.auth import get_current_user_id
from pydantic import BaseModel

router = APIRouter()


class GenerateQuestionsRequest(BaseModel):
    knowledge_point_id: int


class GenerateVariantsRequest(BaseModel):
    question_id: int


class GenerateMnemonicRequest(BaseModel):
    knowledge_point_id: int


@router.post("/ai/generate-questions")
async def ai_generate_questions(
    req: GenerateQuestionsRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """AI 为知识点生成题目"""
    result = await db.execute(select(KnowledgePoint).where(KnowledgePoint.id == req.knowledge_point_id))
    kp = result.scalar_one_or_none()
    if not kp:
        raise HTTPException(404, "知识点不存在")

    kp_data = {"title": kp.title, "content": kp.content}
    ai_result = await generate_questions(kp_data)

    if "error" in ai_result:
        raise HTTPException(500, ai_result["error"])

    saved_questions = []
    for q in ai_result.get("questions", []):
        question = Question(
            knowledge_point_id=kp.id,
            question_type=q.get("type", "single_choice"),
            question_text=q.get("question_text", ""),
            options=q.get("options"),
            correct_answer=q.get("correct_answer", ""),
            analysis=q.get("analysis", ""),
            difficulty=q.get("difficulty", 3),
            source="ai",
        )
        db.add(question)
        saved_questions.append(q)

    await db.flush()
    return {"message": f"生成{len(saved_questions)}道题目", "questions": saved_questions}


@router.post("/ai/generate-variants")
async def ai_generate_variants(
    req: GenerateVariantsRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """AI 为错题生成变式题"""
    result = await db.execute(select(Question).where(Question.id == req.question_id))
    question = result.scalar_one_or_none()
    if not question:
        raise HTTPException(404, "题目不存在")

    kp_result = await db.execute(select(KnowledgePoint).where(KnowledgePoint.id == question.knowledge_point_id))
    kp = kp_result.scalar_one_or_none()

    original = {
        "question_text": question.question_text,
        "correct_answer": question.correct_answer,
    }
    kp_data = {"title": kp.title if kp else "", "content": kp.content if kp else ""}

    ai_result = await generate_variants(original, kp_data)

    if "error" in ai_result:
        raise HTTPException(500, ai_result["error"])

    saved = []
    for v in ai_result.get("variants", []):
        q = Question(
            knowledge_point_id=question.knowledge_point_id,
            question_type=v.get("type", "single_choice"),
            question_text=v.get("question_text", ""),
            options=v.get("options"),
            correct_answer=v.get("correct_answer", ""),
            analysis=v.get("analysis", ""),
            difficulty=v.get("difficulty", 3),
            source="ai",
        )
        db.add(q)
        saved.append(v)

    await db.flush()
    return {"message": f"生成{len(saved)}道变式题", "variants": saved}


@router.post("/ai/generate-mnemonic")
async def ai_generate_mnemonic(
    req: GenerateMnemonicRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """AI 为知识点生成记忆口诀"""
    result = await db.execute(select(KnowledgePoint).where(KnowledgePoint.id == req.knowledge_point_id))
    kp = result.scalar_one_or_none()
    if not kp:
        raise HTTPException(404, "知识点不存在")

    ai_result = await generate_mnemonic({"title": kp.title, "content": kp.content})

    if "error" in ai_result:
        raise HTTPException(500, ai_result["error"])

    # 仅返回不保存 — 知识点为共享资源，用户无写权限
    return {"mnemonic": ai_result.get("mnemonic", ""), "explanation": ai_result.get("explanation", "")}
