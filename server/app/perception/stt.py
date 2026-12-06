"""
Q&Ace — Faster-Whisper STT wrapper.

Architecture per ADR-002:
  - distil-large-v3, FP16, beam_size=1 (greedy), ~140 ms on RTX 4090.
  - Runs inside ProcessPoolExecutor worker (Phase 2), called directly in Phase 1.
  - Input: int16 numpy array @ 16 kHz.
  - Output: transcript text + word-level timestamps + metrics.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from typing import Any, Optional

import numpy as np

logger = logging.getLogger("qace.stt")


@dataclass
class STTResult:
    text: str = ""
    words: list[dict] = field(default_factory=list)  # [{word, start, end, probability}]
    language: str = "en"
    inference_ms: float = 0.0
    wpm: float = 0.0
    filler_count: int = 0


# Common filler words for interview context
FILLER_WORDS = {"um", "uh", "uhm", "umm", "er", "ah", "like", "you know", "basically", "actually"}


def _normalize_for_cloud(audio: np.ndarray, target_rms: float = 3000.0, max_gain: float = 12.0) -> np.ndarray:
    """Quiet laptop mics give RMS of a few hundred; cloud STT then returns nothing. Boost to a usable level."""
    if audio.size == 0:
        return audio
    f = audio.astype(np.float32)
    rms = float(np.sqrt(np.mean(f * f)))
    if rms < 1.0 or rms >= target_rms:
        return audio
    gain = min(target_rms / rms, max_gain)
    peak = float(np.max(np.abs(f)))
    if peak > 0:
        gain = min(gain, 30000.0 / peak)
    if gain <= 1.05:
        return audio
    logger.info("STT input boost: rms %.0f -> x%.1f", rms, gain)
    return np.clip(f * gain, -32768, 32767).astype(np.int16)


def _wav_bytes(audio: np.ndarray) -> bytes:
    import io
    import wave

    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16_000)
        w.writeframes(audio.astype(np.int16).tobytes())
    return buf.getvalue()


def _transcribe_elevenlabs(audio: np.ndarray) -> STTResult:
    """Cloud STT: ElevenLabs Scribe. Primary cloud engine when local Whisper is unavailable."""
    import httpx

    from ..config import get_settings

    cfg = get_settings()
    key = cfg.elevenlabs_api_key.strip()
    if not key:
        return STTResult()

    duration_s = len(audio) / 16_000
    t0 = time.perf_counter()
    try:
        resp = httpx.post(
            "https://api.elevenlabs.io/v1/speech-to-text",
            headers={"xi-api-key": key},
            data={"model_id": cfg.elevenlabs_stt_model, "language_code": "en", "tag_audio_events": "false"},
            files={"file": ("audio.wav", _wav_bytes(audio), "audio/wav")},
            timeout=30.0,
        )
        resp.raise_for_status()
        body = resp.json()
    except Exception as exc:
        logger.error("ElevenLabs STT error: %s", exc)
        return STTResult()

    text = (body.get("text") or "").strip()
    words = [
        {
            "word": w.get("text", ""),
            "start": round(float(w.get("start", 0.0)), 3),
            "end": round(float(w.get("end", 0.0)), 3),
            "probability": round(float(1.0 + w.get("logprob", 0.0)), 3) if w.get("logprob") is not None else 1.0,
        }
        for w in body.get("words", [])
        if w.get("type", "word") == "word"
    ]
    filler_count = sum(1 for w in words if w["word"].strip(".,?! ").lower() in FILLER_WORDS)
    word_count = len(text.split())
    wpm = word_count / duration_s * 60.0 if duration_s > 0 else 0.0
    ms = (time.perf_counter() - t0) * 1000.0
    logger.info("STT (elevenlabs): '%s' (%.0f ms, %d words)", text[:80], ms, word_count)
    return STTResult(text=text, words=words, language="en", inference_ms=round(ms, 1), wpm=round(wpm, 1), filler_count=filler_count)


def _transcribe_cloud(audio: np.ndarray) -> STTResult:
    """ElevenLabs first, Deepgram if that returns nothing."""
    result = _transcribe_elevenlabs(audio)
    if result.text:
        return result
    return _transcribe_deepgram(audio)


def _transcribe_deepgram(audio: np.ndarray) -> STTResult:
    """Cloud fallback: Deepgram prerecorded STT, used only when local Whisper is unavailable."""
    import io
    import wave

    import httpx

    from ..config import get_settings

    cfg = get_settings()
    key = cfg.deepgram_api_key.strip()
    if not key:
        return STTResult()

    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16_000)
        w.writeframes(audio.astype(np.int16).tobytes())

    duration_s = len(audio) / 16_000
    t0 = time.perf_counter()
    try:
        resp = httpx.post(
            "https://api.deepgram.com/v1/listen",
            params={
                "model": cfg.deepgram_stt_model,
                "language": "en",
                "punctuate": "true",
                "smart_format": "true",
                "filler_words": "true",  # keep um/uh so filler detection still works
            },
            headers={"Authorization": f"Token {key}", "Content-Type": "audio/wav"},
            content=buf.getvalue(),
            timeout=30.0,
        )
        resp.raise_for_status()
        alt = resp.json()["results"]["channels"][0]["alternatives"][0]
    except Exception as exc:
        logger.error("Deepgram STT error: %s", exc)
        return STTResult()

    text = (alt.get("transcript") or "").strip()
    words = [
        {
            "word": w.get("word", ""),
            "start": round(float(w.get("start", 0.0)), 3),
            "end": round(float(w.get("end", 0.0)), 3),
            "probability": round(float(w.get("confidence", 0.0)), 3),
        }
        for w in alt.get("words", [])
    ]
    filler_count = sum(1 for w in words if w["word"].strip(".,?! ").lower() in FILLER_WORDS)
    word_count = len(text.split())
    wpm = word_count / duration_s * 60.0 if duration_s > 0 else 0.0
    ms = (time.perf_counter() - t0) * 1000.0
    logger.info("STT (deepgram): '%s' (%.0f ms, %d words)", text[:80], ms, word_count)
    return STTResult(text=text, words=words, language="en", inference_ms=round(ms, 1), wpm=round(wpm, 1), filler_count=filler_count)


def transcribe(audio: np.ndarray, whisper_model: Any) -> STTResult:
    """
    Transcribe int16 @ 16 kHz audio using Faster-Whisper.

    Returns STTResult with text, word timestamps, WPM, and filler count.
    Falls back to empty result if model is unavailable.
    """
    if whisper_model is None:
        result = _transcribe_cloud(_normalize_for_cloud(audio))
        if not result.text:
            logger.warning("Whisper model not loaded and no cloud STT result — returning empty transcript")
        return result

    # Convert int16 → float32 normalised [-1, 1]
    audio_f32 = audio.astype(np.float32) / 32768.0
    duration_s = len(audio_f32) / 16_000

    t0 = time.perf_counter()
    try:
        logger.info("STT start: %.2fs audio", duration_s)
        segments, info = whisper_model.transcribe(
            audio_f32,
            beam_size=1,  # greedy — per ADR-002
            language="en",
            word_timestamps=False,
            condition_on_previous_text=False,
            vad_filter=False,  # we do our own VAD
        )
        # Materialise generator
        segments = list(segments)
    except Exception as exc:
        logger.error("Whisper transcribe error: %s", exc)
        return STTResult()

    inference_ms = (time.perf_counter() - t0) * 1000.0

    # Build result
    full_text_parts: list[str] = []
    words: list[dict] = []
    filler_count = 0

    for seg in segments:
        full_text_parts.append(seg.text.strip())
        if getattr(seg, "words", None):
            for w in seg.words:
                word_lower = w.word.strip().lower()
                words.append(
                    {
                        "word": w.word.strip(),
                        "start": round(w.start, 3),
                        "end": round(w.end, 3),
                        "probability": round(w.probability, 3),
                    }
                )
                if word_lower in FILLER_WORDS:
                    filler_count += 1

    full_text = " ".join(full_text_parts).strip()
    word_count = len(full_text.split()) if full_text else 0
    wpm = (word_count / duration_s * 60.0) if duration_s > 0 else 0.0

    logger.info(
        "STT: '%s' (%.0f ms, %d words, %.0f WPM, %d fillers)",
        full_text[:80],
        inference_ms,
        word_count,
        wpm,
        filler_count,
    )

    return STTResult(
        text=full_text,
        words=words,
        language=info.language if hasattr(info, "language") else "en",
        inference_ms=round(inference_ms, 1),
        wpm=round(wpm, 1),
        filler_count=filler_count,
    )
