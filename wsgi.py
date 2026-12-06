"""Production WSGI entry point.

Example:

    gunicorn --bind 127.0.0.1:5000 wsgi:app
"""

from app import create_app

app = create_app()
