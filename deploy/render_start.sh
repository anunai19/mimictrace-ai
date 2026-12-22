#!/bin/sh
set -eu

# Decode Base64 model artifact from Render Secret File into writable runtime location.
# The original model.bin.b64 is mounted read-only; decode into /tmp/.
B64_FILE="/etc/secrets/phishing_url_model.joblib.b64"
DECODED="/tmp/phishing_url_model.joblib"

if [ ! -f "$B64_FILE" ]; then
  echo "ERROR: Base64 secret file not found: $B64_FILE" >&2
  exit 1
fi

# Decode Base64 to runtime location
python3 -c "
import base64, hashlib, os, sys
with open('$B64_FILE', 'rb') as f:
    data = f.read()
decoded = base64.b64decode(data, validate=True)
with open('$DECODED', 'wb') as f:
    f.write(decoded)

# Verify SHA-256 of decoded file
expected = 'F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371'
actual = hashlib.sha256(decoded).hexdigest().upper()
if actual != expected:
    print('ERROR: Model SHA-256 mismatch after Base64 decode.', file=sys.stderr)
    print(f'  Expected: {expected}', file=sys.stderr)
    print(f'  Actual:   {actual}', file=sys.stderr)
    sys.exit(1)
"

# Model path for existing application configuration.
# The original expects /etc/secrets/phishing_url_model.joblib; point to decoded location instead.
export MIMICTRACE_MODEL_PATH="/tmp/phishing_url_model.joblib"

# Verify the protected artifact on every deploy/restart before accepting traffic.
# verify_model_artifact checks SHA-256 and does not deserialize the model.
python -c 'import os; from models.model_utils import verify_model_artifact; verify_model_artifact(os.environ["MIMICTRACE_MODEL_PATH"])'

# models.predict_model independently re-verifies SHA-256 before every worker
# loads the artifact. Gunicorn reads its existing configuration; CLI bind only
# adapts the public listener to Render's assigned PORT. No secrets are printed.
BIND="0.0.0.0:${PORT:-10000}"
exec gunicorn --config gunicorn.conf.py wsgi:app --bind "$BIND"
