FROM python:3.12-slim
WORKDIR /tracking
ENV MLFLOW_DISABLE_TELEMETRY=true
RUN pip install --no-cache-dir mlflow==3.6.0 SQLAlchemy==2.0.45
COPY ml/tracking.py .
COPY api/models models
COPY api/rag/evaluation.json api/rag/unseen.json api/rag/comparison.json api/rag/challenge.json metrics/
