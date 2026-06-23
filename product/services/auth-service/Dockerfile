FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y curl git build-essential && rm -rf /var/lib/apt/lists/*
COPY shared/base_requirements.txt ./base_requirements.txt
COPY services/auth-service/requirements.txt ./service_requirements.txt
RUN pip install --no-cache-dir -r base_requirements.txt && pip install email-validator==2.2.0
COPY shared/ ./shared/
COPY services/auth-service/ ./service/
ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1
EXPOSE 8001
CMD ["uvicorn", "service.app.main:app", "--host", "0.0.0.0", "--port", "8001", "--reload"]
