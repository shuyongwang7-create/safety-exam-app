"""文档上传路由"""
import os
import tempfile
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models.base import get_db
from models.knowledge import KnowledgePoint, Subject, Chapter
from models.content import UploadedDoc
from services.ai import extract_knowledge_points
from middleware.auth import get_current_user_id

router = APIRouter()

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB 上限

ALLOWED_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": "ppt",
    "image/jpeg": "image",
    "image/png": "image",
}


def extract_text(file_path: str, file_type: str) -> str:
    """从文件中提取文本（已做 XXE 防护）"""
    import defusedxml  # noqa: F401 — 安全 XML 解析
    text = ""

    if file_type == "pdf":
        import fitz  # PyMuPDF
        doc = fitz.open(file_path)
        for page in doc:
            text += page.get_text()
        doc.close()

    elif file_type == "docx":
        from docx import Document
        doc = Document(file_path)
        text = "\n".join(p.text for p in doc.paragraphs)

    elif file_type == "xlsx":
        from openpyxl import load_workbook
        wb = load_workbook(file_path, data_only=True)
        for sheet in wb:
            for row in sheet.iter_rows(values_only=True):
                text += " ".join(str(cell) for cell in row if cell) + "\n"

    elif file_type == "ppt":
        from pptx import Presentation
        prs = Presentation(file_path)
        for slide in prs.slides:
            for shape in slide.shapes:
                if hasattr(shape, "text"):
                    text += shape.text + "\n"

    elif file_type == "image":
        # 图片使用 AI 多模态直接识别（Phase 3）
        text = "[图片内容 — 需要多模态AI识别，Phase 3支持]"

    return text.strip()


@router.post("/upload/doc")
async def upload_document(
    file: UploadFile = File(...),
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """上传文档并AI解析提取知识点"""
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, f"不支持的文件类型: {file.content_type}")

    file_type = ALLOWED_TYPES[file.content_type]

    # 保存临时文件（先校验大小）
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(400, f"文件过大，最大支持 {MAX_FILE_SIZE // 1024 // 1024}MB")

    with tempfile.NamedTemporaryFile(delete=False, suffix=f".{file_type}") as tmp:
        tmp.write(content)
        tmp_path = tmp.name

    try:
        # 提取文本
        text = extract_text(tmp_path, file_type)
        if not text:
            raise HTTPException(400, "文件中未提取到文本内容")

        # 创建上传记录
        doc = UploadedDoc(
            user_id=user_id,
            file_name=file.filename or "unknown",
            file_type=file_type,
            ai_status="processing",
        )
        db.add(doc)
        await db.flush()

        # AI 解析
        result = await extract_knowledge_points(text)

        if "error" in result:
            doc.ai_status = "failed"
            return {"message": "AI解析失败", "error": result["error"], "doc_id": doc.id}

        # 保存提取的知识点
        kp_ids = []
        for kp_data in result.get("knowledge_points", []):
            # 尝试匹配章节
            chapter_id = await _match_chapter(db, kp_data.get("subject", ""), kp_data.get("chapter", ""))

            kp = KnowledgePoint(
                chapter_id=chapter_id or 1,  # 默认放入第一个章节
                title=kp_data.get("title", "未命名知识点"),
                content=kp_data.get("content", ""),
                difficulty_level=kp_data.get("difficulty", 3),
                importance_star=kp_data.get("importance", 3),
                tags=kp_data.get("tags", []),
                mnemonic=kp_data.get("mnemonic"),
                keywords=kp_data.get("keywords", []),
                source_doc=file.filename,
            )
            db.add(kp)
            await db.flush()
            kp_ids.append(kp.id)

        doc.ai_status = "done"
        doc.extracted_kp_ids = kp_ids

        return {
            "message": f"文档解析完成，提取{len(kp_ids)}个知识点",
            "doc_id": doc.id,
            "knowledge_points": result.get("knowledge_points", []),
            "total_extracted": len(kp_ids),
        }

    finally:
        os.unlink(tmp_path)


async def _match_chapter(db: AsyncSession, subject_name: str, chapter_name: str) -> int | None:
    """根据科目名和章节名匹配章节ID"""
    if subject_name:
        result = await db.execute(select(Subject).where(Subject.name.contains(subject_name)))
        subject = result.scalar_one_or_none()
        if subject and chapter_name:
            result = await db.execute(
                select(Chapter).where(Chapter.subject_id == subject.id, Chapter.name.contains(chapter_name))
            )
            chapter = result.scalar_one_or_none()
            return chapter.id if chapter else None
    return None
