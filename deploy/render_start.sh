#!/bin/sh
set -eu

MIMICTRACE_MODEL_PATH="${MIMICTRACE_MODEL_PATH:-/etc/secrets/phishing_url_model.joblib}"
export MIMICTRACE_MODEL_PATH

# Verify the protected artifact on every deploy/restart before accepting traffic.
# verify_model_artifact checks SHA-256 and does not deserialize the model.
python -c 'import os; from models.model_utils import verify_model_artifact; verify_model_artifact(os.environ["MIMICTRACE_MODEL_PATH"])'

# models.predict_model independently re-verifies SHA-256 before every worker
# loads the artifact. Gunicorn reads its existing configuration; CLI bind only
# adapts the public listener to Render's assigned PORT. No secrets are printed.
BIND="0.0.0.0:${PORT:-10000}"
exec gunicorn --config gunicorn.conf.py wsgi:app --bind "$BIND"
