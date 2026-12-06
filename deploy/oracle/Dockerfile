# Q&Ace backend for a small free VM (1 GB). Cloud-first: no model downloads, no torch.
# Build from the repo root:  docker build -f deploy/oracle/Dockerfile -t qace-backend .
FROM python:3.11-slim

WORKDIR /app
COPY deploy/oracle/requirements-cloud.txt requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Silero VAD (~2 MB) for turn detection
RUN mkdir -p models/silero-vad && \
    python -c "import urllib.request as u; u.urlretrieve('https://github.com/snakers4/silero-vad/raw/master/src/silero_vad/data/silero_vad.onnx','models/silero-vad/silero_vad.onnx')"

COPY server/ .
COPY data/chroma/ ./data/chroma/

ENV QACE_MODEL_DIR=/app/models \
    QACE_SILERO_ONNX=/app/models/silero-vad/silero_vad.onnx \
    QACE_CHROMA_DIR=/app/data/chroma

CMD ["uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"]
