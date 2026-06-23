FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y curl git build-essential && rm -rf /var/lib/apt/lists/*
COPY shared/base_requirements.txt ./base_requirements.txt
RUN pip install --no-cache-dir -r base_requirements.txt && pip install PyGithub==2.5.0 pygit2==1.16.0
COPY shared/ ./shared/
COPY services/github-service/ ./service/
ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1
EXPOSE 8004
CMD ["uvicorn", "service.app.main:app", "--host", "0.0.0.0", "--port", "8004", "--reload"]
