import os

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
FROM_EMAIL = os.getenv("NOTIFICATION_FROM_EMAIL", "noreply@aiemployeeos.com")
SERVICE_PORT = int(os.getenv("SERVICE_PORT", "8006"))

SLACK_SERVICE_URL = os.getenv("SLACK_SERVICE_URL", "http://aiemployee_slack:8007")
