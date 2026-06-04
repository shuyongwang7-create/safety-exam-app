"""AI 服务网关：统一调用 Claude API"""
import json
import re
import httpx
from config import get_settings

settings = get_settings()

# Claude API 配置
CLAUDE_API_URL = f"{settings.ai_api_base}/v1/messages"
CLAUDE_MODEL = "claude-sonnet-4-6"

SYSTEM_PROMPTS = {
    "extract_knowledge": """你是一位注册安全工程师考试辅导专家。请将以下学习材料拆分为独立知识点分片。

拆分规则：
1. 每个分片300-500字符，一个独立考点为一个分片
2. 提取一级标题、二级知识点作为分类标签
3. 剔除无效空格、冗余语句、广告、乱码
4. 每条附带1-3个分类标签
5. 标注重难点星级（1-5星，基于近5年考频）
6. 生成关键词列表和记忆口诀

输出格式（JSON）：
{
  "knowledge_points": [
    {
      "title": "知识点标题",
      "content": "精简后的300-500字内容",
      "subject": "法规|管理|技术|实务",
      "chapter": "所属章节",
      "tags": ["标签1", "标签2"],
      "importance": 5,
      "difficulty": 3,
      "keywords": ["关键词1", "关键词2"],
      "mnemonic": "记忆口诀"
    }
  ]
}""",

    "generate_questions": """你是一位注册安全工程师考试出题专家。请基于以下知识点生成题目。

出题规则：
- 生成5道单选题 + 3道填空题
- 题目严格基于知识点内容，不编造
- 单选题4个选项，仅1个正确
- 附带标准答案和详细解析
- 难度与知识点重要度匹配

输出格式（JSON）：
{
  "questions": [
    {
      "type": "single_choice|fill_blank",
      "question_text": "题目正文",
      "options": ["A. xxx", "B. xxx", "C. xxx", "D. xxx"],
      "correct_answer": "A",
      "analysis": "解析说明",
      "difficulty": 3
    }
  ]
}""",

    "generate_variants": """你是一位注册安全工程师考试出题专家。请基于以下错题信息，生成3道变式题。

变式规则：
- 考察同一知识点，但改变场景、数字或问法
- 不能与原题完全相同
- 选项重新编排，正确选项位置随机

错题信息：
原题：{original_question}
正确答案：{correct_answer}
知识点：{knowledge_point}

输出格式（JSON）：
{
  "variants": [
    {
      "type": "single_choice",
      "question_text": "变式题目正文",
      "options": ["A. xxx", "B. xxx", "C. xxx", "D. xxx"],
      "correct_answer": "B",
      "analysis": "解析",
      "difficulty": 3
    }
  ]
}""",

    "generate_mnemonic": """你是一位记忆技巧专家。请为以下知识点生成一个简短的记忆口诀。

要求：
- 4-8个字或短句
- 押韵或谐音
- 覆盖知识点核心关键词
- 容易记忆

输出格式（JSON）：
{
  "mnemonic": "口诀内容",
  "explanation": "口诀解释"
}""",
}


def _parse_json_response(text: str) -> dict:
    """从 Claude 响应中提取 JSON"""
    # 尝试直接解析
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # 尝试提取 ```json ... ``` 代码块
    match = re.search(r'```(?:json)?\s*\n?(.*?)\n?```', text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # 尝试找最外层的 {...} 或 [...]
    for pattern in [r'\{.*\}', r'\[.*\]']:
        match = re.search(pattern, text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                continue

    return {"raw_text": text, "error": "无法从AI响应中提取结构化JSON"}


async def call_claude(system_prompt: str, user_message: str, max_tokens: int = 2000) -> dict:
    """统一调用 Claude API"""
    if not settings.ai_api_key:
        return {"error": "AI_API_KEY 未配置"}

    headers = {
        "x-api-key": settings.ai_api_key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }

    payload = {
        "model": CLAUDE_MODEL,
        "max_tokens": max_tokens,
        "system": system_prompt,
        "messages": [{"role": "user", "content": user_message}],
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        for attempt in range(3):
            try:
                response = await client.post(CLAUDE_API_URL, headers=headers, json=payload)
                response.raise_for_status()
                data = response.json()
                text = data["content"][0]["text"]

                # 尝试解析 JSON
                return _parse_json_response(text)
            except httpx.HTTPError as e:
                if attempt == 2:
                    return {"error": f"AI 调用失败（已重试3次）: {str(e)}"}
                continue
            except (KeyError, IndexError, json.JSONDecodeError) as e:
                if attempt == 2:
                    return {"error": f"AI 响应解析失败: {str(e)}"}
                continue


async def extract_knowledge_points(text: str) -> dict:
    """从文本中提取知识点"""
    return await call_claude(
        SYSTEM_PROMPTS["extract_knowledge"],
        f"请分析以下学习材料并提取知识点：\n\n{text[:8000]}",
        max_tokens=3000,
    )


async def generate_questions(knowledge_point: dict) -> dict:
    """基于知识点生成题目"""
    user_msg = f"知识点标题：{knowledge_point.get('title', '')}\n知识点内容：{knowledge_point.get('content', '')}"
    return await call_claude(
        SYSTEM_PROMPTS["generate_questions"],
        user_msg,
        max_tokens=3000,
    )


async def generate_variants(original_question: dict, knowledge_point: dict) -> dict:
    """基于错题生成变式题"""
    prompt = SYSTEM_PROMPTS["generate_variants"].format(
        original_question=original_question.get("question_text", ""),
        correct_answer=original_question.get("correct_answer", ""),
        knowledge_point=knowledge_point.get("title", ""),
    )
    return await call_claude(prompt, "", max_tokens=2000)


async def generate_mnemonic(knowledge_point: dict) -> dict:
    """为知识点生成记忆口诀"""
    user_msg = f"知识点：{knowledge_point.get('title', '')}\n内容：{knowledge_point.get('content', '')}"
    return await call_claude(
        SYSTEM_PROMPTS["generate_mnemonic"],
        user_msg,
        max_tokens=500,
    )
