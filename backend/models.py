"""
re-prompt Data Models
Pydantic schemas for API request/response and internal data structures.
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict


class PromptDetail(BaseModel):
    """A single prompt term identified by the LLM."""
    term: str = Field(..., description="The prompt keyword or phrase")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score 0-1")
    reason: str = Field(..., description="Reasoning for why this term was identified")


class LLMResult(BaseModel):
    """Structured output from LLM analysis."""
    added_prompts: List[PromptDetail] = Field(default_factory=list, description="Prompts added in Source B")
    removed_prompts: List[PromptDetail] = Field(default_factory=list, description="Prompts removed from Source A")
    style_shift_summary: str = Field(default="", description="Summary of overall style changes")
    inferred_full_prompt: str = Field(default="", description="The inferred full prompt for Source B")
    raw_response: Optional[str] = Field(default=None, description="Raw LLM response text for debugging")


class TextDiffFacts(BaseModel):
    """Deterministic text diff analysis results."""
    word_count_a: int = 0
    word_count_b: int = 0
    added_words: List[str] = Field(default_factory=list)
    removed_words: List[str] = Field(default_factory=list)
    similarity_ratio: float = Field(default=0.0, description="SequenceMatcher similarity 0-1")
    line_diff_summary: str = ""
    char_count_a: int = 0
    char_count_b: int = 0


class ColorInfo(BaseModel):
    """Color information from image analysis."""
    r: int = 0
    g: int = 0
    b: int = 0
    hex: str = "#000000"
    percentage: float = 0.0


class ImageDiffFacts(BaseModel):
    """Deterministic image diff analysis results."""
    brightness_a: float = 0.0
    brightness_b: float = 0.0
    brightness_shift: str = ""
    size_a: Optional[List[int]] = None
    size_b: Optional[List[int]] = None
    dominant_colors_a: List[ColorInfo] = Field(default_factory=list)
    dominant_colors_b: List[ColorInfo] = Field(default_factory=list)
    color_histogram_shift: str = ""
    aspect_ratio_a: str = ""
    aspect_ratio_b: str = ""
    metadata_a: Dict[str, Any] = Field(default_factory=dict)
    metadata_b: Dict[str, Any] = Field(default_factory=dict)


class HardFacts(BaseModel):
    """Combined hard facts from all extractors."""
    modality: str = "unknown"
    text_facts: Optional[TextDiffFacts] = None
    image_facts: Optional[ImageDiffFacts] = None
    summary: str = Field(default="", description="Human-readable summary of hard facts")


class AnalysisResponse(BaseModel):
    """Final API response returned to the frontend."""
    status: str = Field(default="success", description="'success' or 'error'")
    modality: str = Field(default="unknown", description="'text', 'image', or 'unknown'")
    hard_facts: HardFacts = Field(default_factory=HardFacts)
    llm_result: Optional[LLMResult] = None
    error_message: Optional[str] = None


class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "ok"
    version: str = "2.0.0"
