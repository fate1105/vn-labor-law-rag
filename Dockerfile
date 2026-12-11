# Dockerfile triển khai FastAPI Backend (Railway / Render / Hugging Face Spaces / VPS)
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/app/.cache/huggingface \
    PORT=8000

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN grep -vE '^(streamlit|datasets|matplotlib|beautifulsoup4|tqdm)' requirements.txt > /tmp/requirements-backend.txt \
    && pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r /tmp/requirements-backend.txt \
    && rm -f /tmp/requirements-backend.txt

COPY src ./src
COPY data/graph ./data/graph
COPY data/index/faiss.index ./data/index/faiss.index
COPY data/processed/chunk_metadata.parquet ./data/processed/chunk_metadata.parquet
COPY evaluation ./evaluation

EXPOSE 8000

CMD ["sh", "-c", "uvicorn src.web.api:app --host 0.0.0.0 --port ${PORT:-8000}"]
