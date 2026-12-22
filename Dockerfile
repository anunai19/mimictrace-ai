FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt requirements-prod.txt ./
RUN pip install --no-cache-dir -r requirements-prod.txt

COPY gunicorn.conf.py wsgi.py run.py ./
COPY app ./app
COPY detection ./detection
COPY intelligence ./intelligence
COPY models ./models
COPY tools ./tools

# Fail the image build if the packaged runtime artifact is missing or changed.
RUN python -c "from models.model_utils import verify_model_artifact; verify_model_artifact('models/phishing_url_model.joblib')"

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/health', timeout=2)" || exit 1

CMD ["gunicorn", "--config", "gunicorn.conf.py", "wsgi:app"]
