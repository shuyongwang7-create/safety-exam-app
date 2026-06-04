"""刷题相关 schemas"""
from pydantic import BaseModel


class QuestionOut(BaseModel):
    id: int
    knowledge_point_id: int
    question_type: str
    question_text: str
    options: list[str] | None = None
    difficulty: int
    source: str

    class Config:
        from_attributes = True


class SubmitAnswerRequest(BaseModel):
    question_id: int
    user_answer: str
    session_id: str = ""
    time_spent: float | None = None
    exam_mode: str = "practice"


class SubmitAnswerResponse(BaseModel):
    is_correct: bool
    correct_answer: str
    analysis: str | None = None
    error_type: str | None = None


class DailyExamResponse(BaseModel):
    questions: list[QuestionOut]
    total: int
    session_id: str


class ExamStats(BaseModel):
    total_questions: int
    correct_count: int
    correct_rate: float
    today_count: int
    streak_days: int
