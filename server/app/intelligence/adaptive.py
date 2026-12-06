"""
Q&Ace — adaptive next question.

Takes the next planned bank question (its topic and rubric stay fixed) and rewrites it so it
follows naturally from what this candidate just said, uses their CV when relevant, and matches
how well they are doing. Returns None on any problem so the caller keeps the bank wording.
"""

from __future__ import annotations

import logging
import re
from typing import Any, Optional

from .llm import call_llm, resolve_provider_config

logger = logging.getLogger("qace.adaptive")

_SYSTEM = (
    "You are a senior interviewer writing the NEXT question of a live spoken interview. "
    "You are given the planned question, a hidden rubric for it, the last exchange, the "
    "candidate's CV summary and how they are doing so far. Rewrite the planned question so that it:\n"
    "- keeps the same topic and tests the same skills as the planned question;\n"
    "- opens with at most one short natural bridge clause tied to something the candidate actually "
    "said, only if it genuinely connects (otherwise no bridge);\n"
    "- uses a concrete detail from the CV (a project, tool or company) when it fits, never invented;\n"
    "- matches difficulty: if they are doing well, add a harder constraint or a twist; if they are "
    "struggling, make the scenario simpler and more concrete;\n"
    "- never states as fact anything the candidate did not say: put scenarios in the hypothetical "
    "(\"imagine your payments service...\", \"suppose...\"), and only refer to events they actually described;\n"
    "- is one question, at most 40 words, plain spoken English, no lists, no markdown, "
    "no praise, and never reveals the rubric.\n"
    "Output ONLY the final question text."
)


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().strip('"').strip())


def _valid(text: str) -> bool:
    if not (25 <= len(text) <= 320):
        return False
    low = text.lower()
    if "rubric" in low or "planned question" in low or "\n" in text:
        return False
    return text.endswith("?")


def _performance(per_question_scores: list[dict[str, Any]]) -> str:
    scores = [float(s.get("score", 0)) for s in per_question_scores if not s.get("skipped")]
    if not scores:
        return "no data yet"
    recent = scores[-3:]
    avg = sum(recent) / len(recent)
    label = "doing well" if avg >= 75 else "struggling" if avg < 50 else "average"
    return f"{label} (recent average {avg:.0f}/100)"


async def adapt_question(
    *,
    planned: dict[str, Any],
    history: list[dict[str, Any]],
    per_question_scores: list[dict[str, Any]],
    cv_summary: str,
    settings: Any,
    timeout_s: float = 4.0,
) -> Optional[str]:
    if planned.get("type") not in ("role_specific", "behavioral"):
        return None
    provider = resolve_provider_config(settings)
    if provider is None:
        return None

    last = history[-1] if history else {}
    user = (
        f"PLANNED QUESTION: {planned.get('text', '')}\n"
        f"HIDDEN RUBRIC: {str(planned.get('ideal_approach', ''))[:600]}\n"
        f"LAST QUESTION ASKED: {str(last.get('question', ''))[:220]}\n"
        f"CANDIDATE'S LAST ANSWER: {str(last.get('answer', ''))[:500]}\n"
        f"CV SUMMARY: {cv_summary[:700] or 'none'}\n"
        f"CANDIDATE SO FAR: {_performance(per_question_scores)}"
    )
    out = await call_llm(
        [{"role": "system", "content": _SYSTEM}, {"role": "user", "content": user}],
        provider,
        temperature=0.6,
        max_tokens=450,
        timeout_s=timeout_s,
    )
    text = _clean(out or "")
    if not _valid(text):
        if text:
            logger.info("Adaptive question rejected: %r", text[:80])
        return None
    return text
