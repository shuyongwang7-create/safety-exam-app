"""应用配置，读取环境变量"""
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """全局配置"""

    # 数据库
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/safety_exam"
    database_url_sync: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/safety_exam"

    # JWT
    jwt_secret: str = "change-me-in-production-use-a-strong-secret-key"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 天

    # AI (Phase 2 使用)
    ai_api_key: str = ""
    ai_api_base: str = "https://api.anthropic.com"

    # 阿里云 OSS (Phase 3 使用)
    oss_endpoint: str = ""
    oss_bucket: str = ""
    oss_access_key: str = ""
    oss_secret_key: str = ""

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
