"""种子数据执行脚本：将初始数据写入数据库"""
import asyncio
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import async_session, engine, Base
from models.knowledge import Subject, Chapter, KnowledgePoint
from seed_data.subjects import SUBJECTS_DATA
from seed_data.knowledge_points import SAMPLE_POINTS


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as db:
        result = await db.execute(select(Subject))
        if result.scalars().first():
            print("数据库已有数据，跳过种子填充")
            return

        chapter_map = {}
        for subj_idx, subj_data in enumerate(SUBJECTS_DATA):
            subject = Subject(
                name=subj_data["name"],
                sort_order=subj_data["sort_order"],
                icon=subj_data["icon"],
                description=subj_data["description"],
            )
            db.add(subject)
            await db.flush()

            for ch_data in subj_data.get("chapters", []):
                await _create_chapter(db, ch_data, subject.id, None, subj_idx, chapter_map)

        for kp_data in SAMPLE_POINTS:
            ref = kp_data["chapter_ref"]
            chapter = chapter_map.get((ref["subject"], "|".join(ref["chapter_path"])))
            if chapter:
                kp = KnowledgePoint(
                    chapter_id=chapter.id,
                    title=kp_data["title"],
                    content=kp_data["content"],
                    difficulty_level=kp_data["difficulty_level"],
                    importance_star=kp_data["importance_star"],
                    exam_frequency=kp_data["exam_frequency"],
                    tags=kp_data["tags"],
                    mnemonic=kp_data.get("mnemonic"),
                    keywords=kp_data.get("keywords"),
                )
                db.add(kp)

        # 创建预置题目
        from seed_data.questions import SAMPLE_QUESTIONS
        from models.question import Question
        from models.knowledge import KnowledgePoint

        for q_data in SAMPLE_QUESTIONS:
            r = await db.execute(select(KnowledgePoint).where(KnowledgePoint.title == q_data["kp_title"]))
            kp = r.scalar_one_or_none()
            if kp:
                question = Question(
                    knowledge_point_id=kp.id,
                    question_type=q_data["question_type"],
                    question_text=q_data["question_text"],
                    options=q_data.get("options"),
                    correct_answer=q_data["correct_answer"],
                    analysis=q_data.get("analysis"),
                    difficulty=q_data.get("difficulty", 3),
                    source="ai",
                )
                db.add(question)

        # 填充法规数据
        from seed_data.subjects import SAMPLE_REGULATIONS
        from models.content import Regulation
        for r_data in SAMPLE_REGULATIONS:
            regulation = Regulation(
                title=r_data["title"],
                doc_number=r_data["doc_number"],
                full_text=r_data["full_text"],
                category=r_data["category"],
                effective_date=r_data["effective_date"],
            )
            db.add(regulation)

        await db.commit()
        print(f"种子数据填充完毕：{len(SUBJECTS_DATA)} 科，{len(SAMPLE_POINTS)} 个知识点，{len(SAMPLE_QUESTIONS)} 道题目，{len(SAMPLE_REGULATIONS)} 部法规")


async def _create_chapter(db: AsyncSession, ch_data: dict, subject_id: int,
                          parent_id: int | None, subject_idx: int,
                          chapter_map: dict, path_prefix: str = ""):
    current_path = (path_prefix + "|" if path_prefix else "") + ch_data["name"]
    chapter = Chapter(
        subject_id=subject_id,
        parent_id=parent_id,
        name=ch_data["name"],
        sort_order=ch_data.get("sort_order", 0),
        exam_weight=ch_data.get("exam_weight", 3),
    )
    db.add(chapter)
    await db.flush()
    chapter_map[(subject_idx, current_path)] = chapter

    for child in ch_data.get("children", []):
        await _create_chapter(db, child, subject_id, chapter.id, subject_idx, chapter_map, current_path)


if __name__ == "__main__":
    asyncio.run(seed())
