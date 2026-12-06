# Q&Ace backend for a free cloud VM. Cloud-first: no model downloads at build time.
# STT/TTS/LLM go to Deepgram and Groq; the small local Whisper and the VAD still load.
# Build from the repo root:  docker build -f deploy/oracle/Dockerfile -t qace-backend .
FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    libavcodec-dev libavformat-dev libavutil-dev libswresample-dev libswscale-dev \
    libavdevice-dev libavfilter-dev libopus-dev libvpx-dev libsrtp2-dev \
    pkg-config gcc g++ wget ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY deploy/oracle/requirements-cloud.txt requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

RUN mkdir -p models/silero-vad && \
    wget -q -O models/silero-vad/silero_vad.onnx \
    https://github.com/snakers4/silero-vad/raw/master/src/silero_vad/data/silero_vad.onnx

COPY server/ .
COPY data/chroma/ ./data/chroma/

ENV QACE_MODEL_DIR=/app/models \
    QACE_SILERO_ONNX=/app/models/silero-vad/silero_vad.onnx \
    QACE_CHROMA_DIR=/app/data/chroma

CMD ["uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"]
