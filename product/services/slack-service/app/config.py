import os

SLACK_BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN", "")
SLACK_SIGNING_SECRET = os.getenv("SLACK_SIGNING_SECRET", "")
SLACK_APP_ID = os.getenv("SLACK_APP_ID", "")
SERVICE_PORT = int(os.getenv("SERVICE_PORT", "8007"))

# Default channel for agent notifications
DEFAULT_CHANNEL = os.getenv("SLACK_DEFAULT_CHANNEL", "#ai-employee-os")
