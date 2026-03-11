"""
Text Diff Extractor
Deterministic text comparison using difflib with enriched statistics.
"""
import difflib
from models import TextDiffFacts


def extract_text_diff(text_a: str, text_b: str) -> TextDiffFacts:
    """
    Extract comprehensive text diff with word-level and line-level analysis.
    Returns structured TextDiffFacts.
    """
    words_a = text_a.split()
    words_b = text_b.split()
    lines_a = text_a.splitlines()
    lines_b = text_b.splitlines()

    # Word-level diff
    word_diff = list(difflib.ndiff(words_a, words_b))
    added_words = [w[2:] for w in word_diff if w.startswith('+ ')]
    removed_words = [w[2:] for w in word_diff if w.startswith('- ')]

    # Similarity ratio (0-1)
    seq_matcher = difflib.SequenceMatcher(None, text_a, text_b)
    similarity = round(seq_matcher.ratio(), 4)

    # Line-level diff summary
    line_diff = list(difflib.unified_diff(lines_a, lines_b, lineterm='', n=0))
    added_lines = sum(1 for l in line_diff if l.startswith('+') and not l.startswith('+++'))
    removed_lines = sum(1 for l in line_diff if l.startswith('-') and not l.startswith('---'))

    line_summary = f"{added_lines} lines added, {removed_lines} lines removed"

    return TextDiffFacts(
        word_count_a=len(words_a),
        word_count_b=len(words_b),
        added_words=added_words,
        removed_words=removed_words,
        similarity_ratio=similarity,
        line_diff_summary=line_summary,
        char_count_a=len(text_a),
        char_count_b=len(text_b),
    )
