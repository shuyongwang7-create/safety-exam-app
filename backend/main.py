"""FastAPI 应用入口"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import get_settings
from models.base import engine, Base
from routers import auth, knowledge, exam, stats, memory, upload, question_gen


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期：启动时创建表"""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(
    title="注安学习助手 API",
    description="注册安全工程师智能学习助手后端服务",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS 配置（允许移动端访问）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router, prefix="/auth", tags=["认证"])
app.include_router(knowledge.router, tags=["知识库"])
app.include_router(exam.router, prefix="/exam", tags=["刷题"])
app.include_router(stats.router, tags=["统计"])
app.include_router(memory.router, prefix="/memory", tags=["记忆"])
app.include_router(upload.router, tags=["文档上传"])
app.include_router(question_gen.router, tags=["AI出题"])


@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "ok", "version": "0.1.0"}
