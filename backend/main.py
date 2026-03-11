"""
re-prompt API Server
FastAPI application with endpoints for prompt reverse engineering analysis.
"""
import json
import logging
from fastapi import FastAPI, File, Form, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from models import AnalysisResponse, HardFacts, HealthResponse
from extractors.text import extract_text_diff
from extractors.image import extract_image_diff
from llm_gateway import analyze_with_llm
import uvicorn

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("re-prompt")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB per file

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="re-prompt API",
    description="Cross-modal Prompt Reverse Engineering API",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/v1/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    return HealthResponse()


@app.post("/api/v1/analyze", response_model=AnalysisResponse)
async def analyze(
    file_a: UploadFile = File(..., description="Source A file"),
    file_b: UploadFile = File(..., description="Source B file"),
    config: str = Form(..., description="JSON string with LLM config"),
):
    """
    Analyze two files (text or image) and reverse-engineer the prompt diff.

    Phase 1: Deterministic hard feature extraction
    Phase 2: LLM-powered semantic analysis
    """
    # --- Parse config ---
    try:
        config_data = json.loads(config)
    except json.JSONDecodeError as e:
        logger.error(f"Invalid config JSON: {e}")
        return AnalysisResponse(
            status="error",
            error_message=f"Invalid config JSON: {str(e)}",
        )

    # --- Read files ---
    try:
        bytes_a = await file_a.read()
        bytes_b = await file_b.read()
    except Exception as e:
        logger.error(f"Failed to read uploaded files: {e}")
        return AnalysisResponse(
            status="error",
            error_message="Failed to read uploaded files",
        )

    # --- Check file size ---
    if len(bytes_a) > MAX_FILE_SIZE or len(bytes_b) > MAX_FILE_SIZE:
        return AnalysisResponse(
            status="error",
            error_message=f"File size exceeds {MAX_FILE_SIZE // 1024 // 1024}MB limit",
        )

    content_type_a = file_a.content_type or ""
    content_type_b = file_b.content_type or ""

    # --- Smart MIME detection (fallback when browser sends application/octet-stream) ---
    TEXT_EXTS = {'.txt', '.md', '.csv', '.json', '.xml', '.yaml', '.yml', '.log', '.py', '.js', '.ts', '.html', '.css', '.prompt'}
    IMAGE_EXTS = {'.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.tiff', '.svg'}

    def guess_modality(content_type: str, filename: str) -> str:
        if content_type.startswith("text/"):
            return "text"
        if content_type.startswith("image/"):
            return "image"
        # Fallback: check file extension
        ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        if ext in TEXT_EXTS:
            return "text"
        if ext in IMAGE_EXTS:
            return "image"
        # Last resort: try to decode as text
        return "unknown"

    modality_a = guess_modality(content_type_a, file_a.filename or "")

    # If still unknown, try to detect from content
    if modality_a == "unknown":
        try:
            bytes_a.decode('utf-8')
            modality_a = "text"
        except (UnicodeDecodeError, ValueError):
            # Check for common image magic bytes
            if bytes_a[:4] in (b'\x89PNG', b'\xff\xd8\xff\xe0', b'\xff\xd8\xff\xe1', b'GIF8', b'RIFF') or bytes_a[:2] == b'BM':
                modality_a = "image"

    logger.info(f"Analyzing: A={file_a.filename} ({content_type_a} -> {modality_a}), B={file_b.filename} ({content_type_b})")

    # --- Phase 1: Hard Feature Extraction ---
    hard_facts = HardFacts()

    if modality_a == "text":
        hard_facts.modality = "text"
        text_a = bytes_a.decode('utf-8', errors='ignore')
        text_b = bytes_b.decode('utf-8', errors='ignore')
        text_facts = extract_text_diff(text_a, text_b)
        hard_facts.text_facts = text_facts
        hard_facts.summary = (
            f"文本对比：{text_facts.word_count_a} → {text_facts.word_count_b} 词，"
            f"相似度 {text_facts.similarity_ratio:.1%}，"
            f"新增 {len(text_facts.added_words)} 词 / 删除 {len(text_facts.removed_words)} 词"
        )

    elif modality_a == "image":
        hard_facts.modality = "image"
        image_facts = extract_image_diff(bytes_a, bytes_b)
        hard_facts.image_facts = image_facts
        hard_facts.summary = (
            f"Image comparison: {image_facts.brightness_shift}, "
            f"{image_facts.color_histogram_shift}"
        )

    else:
        hard_facts.modality = "unknown"
        hard_facts.summary = f"Unsupported file type: {content_type_a}"

    modality = hard_facts.modality

    # --- Phase 2: LLM Analysis ---
    llm_result = None
    llm_error = None

    try:
        llm_result = await analyze_with_llm(
            config_data=config_data,
            modality=modality,
            hard_facts=hard_facts,
            file_a_bytes=bytes_a,
            file_b_bytes=bytes_b,
            file_a_mime=content_type_a,
            file_b_mime=content_type_b,
        )
        logger.info(f"LLM analysis completed successfully for {modality} modality")
    except Exception as e:
        llm_error = str(e)
        logger.warning(f"LLM analysis failed: {llm_error}")

    return AnalysisResponse(
        status="success" if llm_result else "partial",
        modality=modality,
        hard_facts=hard_facts,
        llm_result=llm_result,
        error_message=llm_error,
    )


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
