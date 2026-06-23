FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y curl git build-essential docker.io && rm -rf /var/lib/apt/lists/*
COPY shared/base_requirements.txt ./base_requirements.txt
RUN pip install --no-cache-dir -r base_requirements.txt && pip install docker==7.1.0
COPY shared/ ./shared/
COPY services/execution-service/ ./service/
ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1
EXPOSE 8005
CMD ["uvicorn", "service.app.main:app", "--host", "0.0.0.0", "--port", "8005", "--reload"]
