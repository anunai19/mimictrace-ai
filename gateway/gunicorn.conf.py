import os

bind = os.getenv("GATEWAY_GUNICORN_BIND", "0.0.0.0:8000")
workers = int(os.getenv("GATEWAY_WEB_CONCURRENCY", "2"))
timeout = int(os.getenv("GATEWAY_GUNICORN_TIMEOUT", "60"))
graceful_timeout = 30
keepalive = 5
accesslog = "-"
errorlog = "-"
