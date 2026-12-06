"""
Q&Ace — Question Bank.

Loads DSA questions from dsa_final_a_plus.json and generates per-role
question sets for Quick (~7 Qs) and Extensive (~15 Qs) interview formats.
"""

from __future__ import annotations

import json
import logging
import random
import re
from pathlib import Path
from typing import Any

logger = logging.getLogger("qace.question_bank")

_REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent  # → LLM/
_DSA_FILE = _REPO_ROOT / "dsa_final_a_plus.json"

_dsa_questions: list[dict[str, Any]] | None = None

from .question_content import BEHAVIORAL as _BEHAVIORAL
from .question_content import CLOSING as _CLOSING
from .question_content import ROLE_QUESTIONS as _ROLE_QUESTIONS

ROLE_SPECIFIC_QUESTIONS: dict[str, list[str]] = {
    role: [q for q, _ in items] for role, items in _ROLE_QUESTIONS.items()
}
BEHAVIORAL_QUESTIONS: list[str] = [q for q, _ in _BEHAVIORAL]
CLOSING_QUESTIONS: list[str] = [q for q, _ in _CLOSING]

# question text -> what a strong answer covers (never spoken; shown to the interviewer model)
RUBRICS: dict[str, str] = {
    q: r
    for items in (*_ROLE_QUESTIONS.values(), _BEHAVIORAL, _CLOSING)
    for q, r in items
}


def _load_dsa_questions() -> list[dict[str, Any]]:
    global _dsa_questions
    if _dsa_questions is not None:
        return _dsa_questions

    if not _DSA_FILE.exists():
        logger.warning("DSA question file not found at %s", _DSA_FILE)
        _dsa_questions = []
        return _dsa_questions

    try:
        with open(_DSA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, list):
            _dsa_questions = data
            logger.info("Loaded %d DSA questions from %s", len(data), _DSA_FILE.name)
        else:
            logger.warning("DSA file is not a JSON array")
            _dsa_questions = []
    except Exception as exc:
        logger.warning("Failed to load DSA questions: %s", exc)
        _dsa_questions = []

    return _dsa_questions


def _format_dsa_question(q: dict[str, Any]) -> dict[str, str]:
    """Format a DSA entry into an interview question dict."""
    return {
        "text": (
            f"Coding question: {q.get('title', 'Unknown')}. "
            f"{q.get('problem_description', '')} "
            f"Please explain your approach and walk through your solution."
        ),
        "type": "dsa",
        "difficulty": q.get("difficulty", "Medium"),
        "category": q.get("category", "General"),
        "title": q.get("title", ""),
        "ideal_approach": q.get("optimal_approach", "")[:500],
        "python_code": q.get("python_code", ""),
        "time_complexity": q.get("time_complexity", ""),
        "space_complexity": q.get("space_complexity", ""),
    }


def _format_role_question(text: str, role: str) -> dict[str, str]:
    """Format a role-specific question into an interview question dict."""
    return {
        "text": text,
        "type": "role_specific",
        "difficulty": "Medium",
        "category": role,
        "title": "",
        "ideal_approach": "",
        "python_code": "",
        "time_complexity": "",
        "space_complexity": "",
    }


def _format_behavioral_question(text: str) -> dict[str, str]:
    """Format a behavioral question into an interview question dict."""
    return {
        "text": text,
        "type": "behavioral",
        "difficulty": "Easy",
        "category": "behavioral",
        "title": "",
        "ideal_approach": "",
        "python_code": "",
        "time_complexity": "",
        "space_complexity": "",
    }


def _format_closing_question(text: str) -> dict[str, str]:
    """Format a closing question into an interview question dict."""
    return {
        "text": text,
        "type": "closing",
        "difficulty": "Easy",
        "category": "closing",
        "title": "",
        "ideal_approach": "",
        "python_code": "",
        "time_complexity": "",
        "space_complexity": "",
    }


def _format_cv_question(text: str, role: str) -> dict[str, str]:
    return {
        "text": text,
        "type": "cv_personalized",
        "difficulty": "Medium",
        "category": role,
        "title": "",
        "ideal_approach": "",
        "python_code": "",
        "time_complexity": "",
        "space_complexity": "",
    }


def _adapt_question_to_cv(text: str, cv: Any) -> str:
    """Lightly personalise a templated question by injecting CV details.

    Replaces generic phrases like 'a system you built' / 'a project you worked on'
    with the candidate's actual first project name when available.
    """
    if cv is None or getattr(cv, "is_empty", lambda: True)():
        return text
    projects = getattr(cv, "projects", None) or []
    if not projects:
        return text
    first = projects[0]
    name = (first.get("name") or "").strip() if isinstance(first, dict) else ""
    if not name:
        return text
    patterns = [
        (r"\ba (?:system|service|app(?:lication)?|project) you (?:built|designed|worked on|shipped)\b",
         f"{name}"),
        (r"\ba recent project\b", f"{name}"),
    ]
    adapted = text
    for pat, repl in patterns:
        adapted = re.sub(pat, repl, adapted, count=1, flags=re.IGNORECASE)
    return adapted


def generate_question_set(
    job_role: str,
    interview_type: str,
    seed: int | None = None,
    cv: Any | None = None,
    cv_questions: list[str] | None = None,
) -> list[dict[str, str]]:
    """Generate a question set based on job role and interview type.

    Returns a list of question dicts with 'text', 'type', 'difficulty', etc.
    Order: technical (role-specific first) → behavioral → closing.

    Quick:     1 behavioral + 3 role + 1 closing = ~5
    Extensive: 2 behavioral + 6 role + 2 closing = ~10
    """
    rng = random.Random(seed)
    role_key = job_role if job_role in ROLE_SPECIFIC_QUESTIONS else "software_engineer"
    role_questions = list(ROLE_SPECIFIC_QUESTIONS[role_key])
    behavioral_pool = list(BEHAVIORAL_QUESTIONS)
    closing_pool = list(CLOSING_QUESTIONS)

    has_cv_questions = bool(cv_questions)
    if interview_type == "quick":
        behavioral_count = 1
        role_count = 2 if has_cv_questions else 3
        closing_count = 1
    else:
        behavioral_count = 2
        role_count = 4 if has_cv_questions else 6
        closing_count = 2

    # Behavioral (front)
    rng.shuffle(behavioral_pool)
    selected_behavioral = []
    for q in behavioral_pool[:behavioral_count]:
        item = _format_behavioral_question(q)
        item["ideal_approach"] = RUBRICS.get(q, "")
        selected_behavioral.append(item)

    # Technical (middle, shuffled together)
    rng.shuffle(role_questions)
    selected_role = []
    for q in role_questions[:role_count]:
        item = _format_role_question(_adapt_question_to_cv(q, cv), role_key)
        item["ideal_approach"] = RUBRICS.get(q, "")
        selected_role.append(item)

    # CV-personalised questions (if provided) sit alongside role questions
    selected_cv = [_format_cv_question(q, role_key) for q in (cv_questions or [])]

    technical = selected_role + selected_cv
    rng.shuffle(technical)

    # Closing (end, never shuffled into the middle)
    rng.shuffle(closing_pool)
    selected_closing = []
    for q in closing_pool[:closing_count]:
        item = _format_closing_question(q)
        item["ideal_approach"] = RUBRICS.get(q, "")
        selected_closing.append(item)

    # Fix 3: question_bank[0] must be a technical question so that the first
    # bank question delivered by _start_question_flow(0) is never a behavioral
    # repeat of the intro.  Pull the first technical question to the front,
    # then append behavioral, remaining technical, then closing.
    if technical:
        return [technical[0]] + selected_behavioral + technical[1:] + selected_closing
    return selected_behavioral + technical + selected_closing
