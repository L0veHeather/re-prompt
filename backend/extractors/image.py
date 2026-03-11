"""
Image Diff Extractor
Deterministic image comparison with color, brightness, edge density,
transparency, color temperature, and texture analysis.
"""
from PIL import Image, ImageStat, ImageFilter
from collections import Counter
import io
import math
import numpy as np
from models import ImageDiffFacts, ColorInfo


def _rgb_to_hex(r: int, g: int, b: int) -> str:
    return f"#{r:02x}{g:02x}{b:02x}"


def _get_dominant_colors(img: Image.Image, num_colors: int = 5) -> list[ColorInfo]:
    """Extract dominant colors by quantizing the image."""
    try:
        small = img.copy()
        small.thumbnail((100, 100))
        if small.mode != 'RGB':
            small = small.convert('RGB')

        quantized = small.quantize(colors=num_colors, method=Image.Quantize.MEDIANCUT)
        palette = quantized.getpalette()
        if not palette:
            return []

        pixel_count = Counter(quantized.getdata())
        total_pixels = sum(pixel_count.values())

        colors = []
        for idx, count in pixel_count.most_common(num_colors):
            r, g, b = palette[idx * 3], palette[idx * 3 + 1], palette[idx * 3 + 2]
            colors.append(ColorInfo(
                r=r, g=g, b=b,
                hex=_rgb_to_hex(r, g, b),
                percentage=round(count / total_pixels * 100, 1)
            ))
        return colors
    except Exception:
        return []


def _get_aspect_ratio(size: tuple[int, int]) -> str:
    w, h = size
    if h == 0:
        return "N/A"
    gcd = math.gcd(w, h)
    return f"{w // gcd}:{h // gcd}"


def _edge_density(img: Image.Image) -> float:
    """
    Calculate edge density using Sobel-like filter.
    Returns 0.0~1.0, higher = more edges/outlines.
    """
    try:
        gray = img.convert('L').resize((200, 200))
        edges = gray.filter(ImageFilter.FIND_EDGES)
        arr = np.array(edges, dtype=np.float32)
        return round(float(arr.mean() / 255.0), 4)
    except Exception:
        return 0.0


def _transparency_ratio(img: Image.Image) -> float:
    """
    Calculate what percentage of pixels are transparent or semi-transparent.
    Returns 0.0~1.0. High value = more transparent/glass-like.
    """
    try:
        if img.mode != 'RGBA':
            return 0.0
        alpha = np.array(img.getchannel('A'), dtype=np.float32)
        transparent_pixels = np.sum(alpha < 230)
        total = alpha.size
        return round(float(transparent_pixels / total), 4) if total > 0 else 0.0
    except Exception:
        return 0.0


def _color_temperature(img: Image.Image) -> str:
    """
    Estimate color temperature based on R vs B channel ratio.
    Returns: '偏暖色（暖调）' / '偏冷色（冷调）' / '中性色温'
    """
    try:
        if img.mode != 'RGB':
            rgb = img.convert('RGB')
        else:
            rgb = img
        stat = ImageStat.Stat(rgb)
        r_mean, g_mean, b_mean = stat.mean[:3]
        warmth = r_mean - b_mean
        if warmth > 20:
            return f"偏暖色（R-B差值={warmth:.0f}）"
        elif warmth < -20:
            return f"偏冷色（R-B差值={warmth:.0f}）"
        else:
            return f"中性色温（R-B差值={warmth:.0f}）"
    except Exception:
        return "无法检测"


def _texture_complexity(img: Image.Image) -> float:
    """
    Measure texture complexity via standard deviation of grayscale.
    Higher = more textured/detailed, Lower = more flat/smooth.
    Returns 0.0~1.0.
    """
    try:
        gray = img.convert('L').resize((200, 200))
        arr = np.array(gray, dtype=np.float32)
        std = float(arr.std())
        # Normalize: typical std range 0~80
        return round(min(std / 80.0, 1.0), 4)
    except Exception:
        return 0.0


def _saturation_mean(img: Image.Image) -> float:
    """Average saturation (0~255 range) via HSV conversion."""
    try:
        hsv = img.convert('HSV')
        s_channel = np.array(hsv.getchannel('S'), dtype=np.float32)
        return round(float(s_channel.mean()), 2)
    except Exception:
        return 0.0


def _analyze_single_image(image_bytes: bytes) -> dict:
    """Analyze a single image and return comprehensive stats."""
    try:
        img = Image.open(io.BytesIO(image_bytes))
        if img.mode not in ('RGB', 'RGBA'):
            rgb_img = img.convert('RGB')
        else:
            rgb_img = img if img.mode == 'RGB' else img.convert('RGB')

        stat = ImageStat.Stat(rgb_img)
        avg_brightness = round(sum(stat.mean) / len(stat.mean), 2)

        # Metadata
        metadata = {}
        for k, v in img.info.items():
            if k in ('icc_profile', 'exif') or len(str(v)) > 2000:
                continue
            metadata[k] = str(v)

        return {
            "brightness": avg_brightness,
            "size": list(img.size),
            "aspect_ratio": _get_aspect_ratio(img.size),
            "dominant_colors": _get_dominant_colors(rgb_img),
            "metadata": metadata,
            "edge_density": _edge_density(img),
            "transparency_ratio": _transparency_ratio(img),
            "color_temperature": _color_temperature(rgb_img),
            "texture_complexity": _texture_complexity(img),
            "saturation": _saturation_mean(rgb_img),
            "has_alpha": img.mode == 'RGBA',
        }
    except Exception as e:
        return {"error": str(e)}


def extract_image_diff(bytes_a: bytes, bytes_b: bytes) -> ImageDiffFacts:
    """
    Compare two images and return structured ImageDiffFacts.
    """
    stats_a = _analyze_single_image(bytes_a)
    stats_b = _analyze_single_image(bytes_b)

    if "error" in stats_a or "error" in stats_b:
        error_msg = stats_a.get("error", "") or stats_b.get("error", "")
        return ImageDiffFacts(brightness_shift=f"Error: {error_msg}")

    # Brightness
    br_a = stats_a["brightness"]
    br_b = stats_b["brightness"]
    br_diff = br_b - br_a
    if abs(br_diff) < 5:
        brightness_shift = "亮度无显著变化"
    elif br_diff > 0:
        brightness_shift = f"亮度提高了 {int(br_diff)}（变亮）"
    else:
        brightness_shift = f"亮度降低了 {int(abs(br_diff))}（变暗）"

    # Color histogram shift
    colors_a = stats_a.get("dominant_colors", [])
    colors_b = stats_b.get("dominant_colors", [])
    if colors_a and colors_b:
        top_a = colors_a[0].hex
        top_b = colors_b[0].hex
        color_shift = f"主色调从 {top_a} 变为 {top_b}" if top_a != top_b else "主色调未变化"
    else:
        color_shift = "无法对比色板"

    # --- Build enhanced summary lines ---
    extra_analysis = []

    # Edge density change
    ed_a = stats_a.get("edge_density", 0)
    ed_b = stats_b.get("edge_density", 0)
    ed_diff = ed_b - ed_a
    if abs(ed_diff) > 0.02:
        if ed_diff > 0:
            extra_analysis.append(f"边缘密度增加 {ed_diff:.3f}（B 图线条/轮廓更明显）")
        else:
            extra_analysis.append(f"边缘密度减少 {abs(ed_diff):.3f}（B 图更平滑/柔和）")

    # Transparency
    tr_a = stats_a.get("transparency_ratio", 0)
    tr_b = stats_b.get("transparency_ratio", 0)
    tr_diff = tr_b - tr_a
    if abs(tr_diff) > 0.02:
        if tr_diff > 0:
            extra_analysis.append(f"透明度增加 {tr_diff:.1%}（B 图更通透/玻璃质感）")
        else:
            extra_analysis.append(f"透明度减少 {abs(tr_diff):.1%}（B 图更实体/不透明）")

    # Texture complexity
    tc_a = stats_a.get("texture_complexity", 0)
    tc_b = stats_b.get("texture_complexity", 0)
    tc_diff = tc_b - tc_a
    if abs(tc_diff) > 0.05:
        if tc_diff > 0:
            extra_analysis.append(f"纹理复杂度增加（B 图细节更丰富）")
        else:
            extra_analysis.append(f"纹理复杂度降低（B 图更简洁/抽象）")

    # Color temperature
    ct_a = stats_a.get("color_temperature", "")
    ct_b = stats_b.get("color_temperature", "")
    extra_analysis.append(f"色温 A: {ct_a}，B: {ct_b}")

    # Saturation
    sat_a = stats_a.get("saturation", 0)
    sat_b = stats_b.get("saturation", 0)
    sat_diff = sat_b - sat_a
    if abs(sat_diff) > 10:
        if sat_diff > 0:
            extra_analysis.append(f"饱和度提高 {int(sat_diff)}（色彩更鲜艳）")
        else:
            extra_analysis.append(f"饱和度降低 {int(abs(sat_diff))}（色彩更淡雅）")

    facts = ImageDiffFacts(
        brightness_a=br_a,
        brightness_b=br_b,
        brightness_shift=brightness_shift,
        size_a=stats_a.get("size"),
        size_b=stats_b.get("size"),
        dominant_colors_a=colors_a,
        dominant_colors_b=colors_b,
        color_histogram_shift=color_shift,
        aspect_ratio_a=stats_a.get("aspect_ratio", ""),
        aspect_ratio_b=stats_b.get("aspect_ratio", ""),
        metadata_a=stats_a.get("metadata", {}),
        metadata_b=stats_b.get("metadata", {}),
    )

    # Attach extra analysis to metadata for LLM consumption
    facts.metadata_a["_edge_density"] = str(ed_a)
    facts.metadata_a["_transparency_ratio"] = str(tr_a)
    facts.metadata_a["_texture_complexity"] = str(tc_a)
    facts.metadata_a["_saturation"] = str(sat_a)
    facts.metadata_a["_color_temperature"] = ct_a
    facts.metadata_a["_has_alpha"] = str(stats_a.get("has_alpha", False))

    facts.metadata_b["_edge_density"] = str(ed_b)
    facts.metadata_b["_transparency_ratio"] = str(tr_b)
    facts.metadata_b["_texture_complexity"] = str(tc_b)
    facts.metadata_b["_saturation"] = str(sat_b)
    facts.metadata_b["_color_temperature"] = ct_b
    facts.metadata_b["_has_alpha"] = str(stats_b.get("has_alpha", False))

    # Build enhanced summary
    summary_parts = [brightness_shift, color_shift] + extra_analysis
    facts.color_histogram_shift = " | ".join(summary_parts)

    return facts
