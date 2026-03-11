"""
LLM Gateway
Handles all communication with OpenAI-compatible LLM endpoints.
Supports both text and vision modalities with robust error handling.
"""
import json
import re
import base64
import asyncio
from openai import AsyncOpenAI
from models import HardFacts, LLMResult


# ---------------------------------------------------------------------------
# Prompt Templates
# ---------------------------------------------------------------------------

SYSTEM_PROMPT_TEXT = """{system_prompt}

## 确定性分析（硬特征数据）
{hard_facts}

## 原始文本 A
```
{source_a}
```

## 修改后文本 B
```
{source_b}
```

请从以下八个维度逐一对比文本 A 和文本 B 的差异，然后推断提示词的变化：

### 分析维度
1. **语气与口吻**：正式/口语化？严肃/轻松？第一人称/第三人称？是否有情感色彩变化？
2. **长度与详略策略**：篇幅是扩写还是精简？哪些段落被扩展或压缩？信息密度有无变化？
3. **用词与术语**：专业术语增减？用词是更书面还是更白话？有无特定领域词汇引入或删除？
4. **格式与结构**：段落划分、列表、标题层级、排版方式有何变化？
5. **创意与修辞**：比喻、拟人、排比等修辞手法的增减？叙述是更直白还是更富文学性？
6. **目标受众**：面向的读者群体是否变化？（如从专业人士→大众，或从成人→儿童）
7. **逻辑与论证**：论述结构有无变化？因果链是否调整？举例/数据的增减？
8. **核心主题与立场**：主旨有无偏移？观点是否有倾向性变化？

基于以上多维度分析，推断从 A 到 B 的提示词修改。每个推断项的 term 应尽可能具体。

请务必使用**中文**回答，并严格以以下 JSON 格式返回：
{{
  "added_prompts": [
    {{"term": "新增的具体提示词", "confidence": 0.0-1.0, "reason": "从哪个维度的哪个变化推断出来的"}}
  ],
  "removed_prompts": [
    {{"term": "删除的具体提示词", "confidence": 0.0-1.0, "reason": "从哪个维度的哪个变化推断出来的"}}
  ],
  "style_shift_summary": "综合八个维度的整体风格变化描述",
  "inferred_full_prompt": "推断出的能生成 B 的完整提示词"
}}"""

SYSTEM_PROMPT_VISION = """{system_prompt}

## 确定性分析（硬特征数据）
{hard_facts}

附带的两张图片分别为：第一张是原图 A，第二张是修改后的图 B。

请从以下十二个维度逐一对比两张图片的差异，然后推断提示词的变化：

### 分析维度
1. **结构与轮廓**：整体形状有无变化？边缘是锐利还是柔化？是实心填充还是仅有轮廓？是否从实体变成了透明/玻璃质感？
2. **材质与质感**：表面质感如何变化？（金属、玻璃、磨砂、光泽、哑光、透明、木纹、布料等）纹理细节是增加还是减少？
3. **抽象程度**：主体的表现风格有何变化？是更写实还是更抽象/极简？是否从具象变为符号化/意象化？"像而不是"的程度？
4. **色彩与色调**：主色调如何变化？冷暖色温是否偏移？饱和度高低？是否引入了新的配色方案？
5. **渐变与光效**：背景和主体的渐变方向、颜色过渡有何不同？高光和阴影的处理方式？
6. **构图与比例**：主体的大小、位置、留白是否有变化？画面的对称性？
7. **光影与方向**：光源方向是否改变？阴影的软硬程度？是否有环境光/反射光的差异？
8. **景深与层次**：前景/背景的模糊程度？是否有景深效果的增减？层次感的变化？
9. **主体识别**：核心物体/角色是否相同？有无元素的增删？主体的姿态/角度变化？
10. **艺术风格/流派**：是否从某种风格切换到了另一种？（如：3D渲染→扁平插画，写实→赛博朋克，油画→矢量图）
11. **情绪与氛围**：画面传达的整体情绪有何变化？（温暖/冷酷/活泼/沉静/高级/可爱）
12. **装饰与细节元素**：是否有边框、标识、水印、文字、装饰纹样、粒子效果等的增删？

基于以上多维度分析，推断从 A 到 B 的提示词修改。每个推断项的 term 应尽可能具体（如"玻璃轮廓效果"而非笼统的"风格变化"）。

请务必使用**中文**回答，并严格以以下 JSON 格式返回：
{{
  "added_prompts": [
    {{"term": "新增的具体提示词", "confidence": 0.0-1.0, "reason": "从哪个维度的哪个变化推断出来的"}}
  ],
  "removed_prompts": [
    {{"term": "删除的具体提示词", "confidence": 0.0-1.0, "reason": "从哪个维度的哪个变化推断出来的"}}
  ],
  "style_shift_summary": "综合十二个维度的整体风格变化描述",
  "inferred_full_prompt": "推断出的能生成图 B 的完整提示词"
}}"""


# ---------------------------------------------------------------------------
# JSON Parsing Helpers
# ---------------------------------------------------------------------------

def _extract_json_from_text(text: str) -> dict:
    """
    Extract JSON from LLM response, handling markdown code fences and other wrappers.
    """
    # Try direct parse first
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Try extracting from ```json ... ``` or ``` ... ``` blocks
    patterns = [
        r'```json\s*\n?(.*?)\n?\s*```',
        r'```\s*\n?(.*?)\n?\s*```',
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(1).strip())
            except json.JSONDecodeError:
                continue

    # Try finding the first { ... } block
    brace_start = text.find('{')
    brace_end = text.rfind('}')
    if brace_start != -1 and brace_end != -1 and brace_end > brace_start:
        try:
            return json.loads(text[brace_start:brace_end + 1])
        except json.JSONDecodeError:
            pass

    raise ValueError(f"Could not extract valid JSON from LLM response: {text[:200]}...")


def _facts_to_string(facts: HardFacts) -> str:
    """Serialize HardFacts to a readable string for the LLM prompt."""
    try:
        data = facts.model_dump(exclude_none=True)
    except AttributeError:
        data = facts.dict(exclude_none=True)
    return json.dumps(data, ensure_ascii=False, indent=2)


# ---------------------------------------------------------------------------
# Main Analysis Function
# ---------------------------------------------------------------------------

async def analyze_with_llm(
    config_data: dict,
    modality: str,
    hard_facts: HardFacts,
    file_a_bytes: bytes,
    file_b_bytes: bytes,
    file_a_mime: str,
    file_b_mime: str,
    timeout_seconds: int = 120,
    max_retries: int = 2,
) -> LLMResult:
    """
    Send analysis request to LLM with retry and error handling.
    """
    # --- Resolve model config ---
    active_model_id = config_data.get("active_model_id")
    models = config_data.get("models", [])
    system_prompts = config_data.get("system_prompts", {})

    model_config = next((m for m in models if m.get("id") == active_model_id), None)
    if not model_config:
        raise ValueError(f"Model config not found for id: {active_model_id}")

    # --- Setup client ---
    base_url = model_config.get("base_url") or None
    client = AsyncOpenAI(
        api_key=model_config.get("api_key", "sk-none"),
        base_url=base_url,
        timeout=timeout_seconds,
    )

    is_vision = model_config.get("is_vision", False)
    target_model = model_config.get("model_identifier") or model_config.get("id", "gpt-4o")
    system_prompt = system_prompts.get(modality, "Please analyze the differences between Source A and Source B.")
    facts_str = _facts_to_string(hard_facts)

    # --- Build messages ---
    messages = _build_messages(
        modality=modality,
        is_vision=is_vision,
        system_prompt=system_prompt,
        facts_str=facts_str,
        file_a_bytes=file_a_bytes,
        file_b_bytes=file_b_bytes,
        file_a_mime=file_a_mime,
        file_b_mime=file_b_mime,
    )

    # --- Execute with retry ---
    last_error = None
    raw_response = None

    for attempt in range(max_retries + 1):
        try:
            response = await asyncio.wait_for(
                client.chat.completions.create(
                    model=target_model,
                    messages=messages,
                    response_format={"type": "json_object"},
                    temperature=0.1,
                ),
                timeout=timeout_seconds,
            )

            raw_response = response.choices[0].message.content or ""
            result_json = _extract_json_from_text(raw_response)

            return LLMResult(
                added_prompts=result_json.get("added_prompts", []),
                removed_prompts=result_json.get("removed_prompts", []),
                style_shift_summary=result_json.get("style_shift_summary", ""),
                inferred_full_prompt=result_json.get("inferred_full_prompt", ""),
                raw_response=raw_response,
            )

        except asyncio.TimeoutError:
            last_error = f"Request timed out after {timeout_seconds}s (attempt {attempt + 1})"
        except Exception as e:
            last_error = f"LLM call failed (attempt {attempt + 1}): {str(e)}"

        # Wait before retry
        if attempt < max_retries:
            await asyncio.sleep(1 * (attempt + 1))

    raise RuntimeError(f"LLM analysis failed after {max_retries + 1} attempts. Last error: {last_error}")


def _build_messages(
    modality: str,
    is_vision: bool,
    system_prompt: str,
    facts_str: str,
    file_a_bytes: bytes,
    file_b_bytes: bytes,
    file_a_mime: str,
    file_b_mime: str,
) -> list[dict]:
    """Build the messages array for the LLM API call."""

    if modality == "text" or not is_vision:
        # Text mode: embed content directly
        text_a = file_a_bytes.decode('utf-8', errors='ignore')
        text_b = file_b_bytes.decode('utf-8', errors='ignore')
        prompt = SYSTEM_PROMPT_TEXT.format(
            system_prompt=system_prompt,
            hard_facts=facts_str,
            source_a=text_a,
            source_b=text_b,
        )
        return [{"role": "user", "content": prompt}]

    elif modality == "image" and is_vision:
        # Vision mode: attach images as base64
        prompt = SYSTEM_PROMPT_VISION.format(
            system_prompt=system_prompt,
            hard_facts=facts_str,
        )

        b64_a = base64.b64encode(file_a_bytes).decode('utf-8')
        b64_b = base64.b64encode(file_b_bytes).decode('utf-8')

        mime_a = file_a_mime or "image/jpeg"
        mime_b = file_b_mime or "image/jpeg"

        return [{
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": f"data:{mime_a};base64,{b64_a}"}},
                {"type": "image_url", "image_url": {"url": f"data:{mime_b};base64,{b64_b}"}},
            ]
        }]

    else:
        raise ValueError(
            f"Unsupported modality/vision combination: modality={modality}, is_vision={is_vision}"
        )
