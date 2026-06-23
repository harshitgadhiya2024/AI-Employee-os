FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y curl git build-essential && rm -rf /var/lib/apt/lists/*
COPY shared/base_requirements.txt ./base_requirements.txt
RUN pip install --no-cache-dir -r base_requirements.txt && pip install qdrant-client==1.12.1
COPY shared/ ./shared/
COPY services/memory-service/ ./service/
ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1
EXPOSE 8003
CMD ["uvicorn", "service.app.main:app", "--host", "0.0.0.0", "--port", "8003", "--reload"]
