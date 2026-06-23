FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y curl build-essential && rm -rf /var/lib/apt/lists/*
COPY shared/base_requirements.txt ./base_requirements.txt
COPY services/pm-agent/requirements.txt ./service_requirements.txt
RUN pip install --no-cache-dir -r base_requirements.txt -r service_requirements.txt
COPY shared/ ./shared/
COPY services/pm-agent/ ./service/
ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1
EXPOSE 8011
CMD ["uvicorn", "service.app.main:app", "--host", "0.0.0.0", "--port", "8011", "--reload"]
