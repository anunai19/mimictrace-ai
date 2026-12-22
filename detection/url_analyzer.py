import re
import ipaddress
from urllib.parse import urlsplit, urlunsplit


SUSPICIOUS_WORDS = [
    "login",
    "verify",
    "account",
    "secure",
    "update",
    "password",
    "signin",
    "banking"
]


def _meaningful_path_length(path):
    """Count path characters, treating the root slash as semantically empty."""
    if path in ("", "/"):
        return 0
    return len(path)


def analyze_url(url):
    url = url.strip()

    if not url:
        raise ValueError("Please enter a URL.")

    if re.match(r"^(?:javascript|data|mailto|file|vbscript|about):", url, re.IGNORECASE):
        raise ValueError("Please enter a valid HTTP or HTTPS URL.")

    if "://" in url:
        if not re.match(r"^https?://", url, re.IGNORECASE):
            raise ValueError("Please enter a valid HTTP or HTTPS URL.")
    else:
        url = "https://" + url

    parsed = urlsplit(url)

    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("Please enter a valid HTTP or HTTPS URL.")

    try:
        # urlsplit does not validate the port until .port is read. Reject
        # malformed or out-of-range ports before features or inference run.
        if parsed.netloc.endswith(":"):
            raise ValueError("Malformed port.")
        parsed.port
    except ValueError:
        raise ValueError("Please enter a valid HTTP or HTTPS URL.") from None

    if parsed.path == "/":
        url = urlunsplit(
            (parsed.scheme, parsed.netloc, "", parsed.query, parsed.fragment)
        )
        parsed = urlsplit(url)

    hostname = parsed.hostname.lower()

    try:
        ipaddress.ip_address(hostname)
        uses_ip_address = 1
    except ValueError:
        uses_ip_address = 0

    full_url = url.lower()

    features = {
        "url_length": len(url),
        "hostname_length": len(hostname),
        "path_length": _meaningful_path_length(parsed.path),
        "dot_count": hostname.count("."),
        "hyphen_count": hostname.count("-"),
        "at_symbol_count": url.count("@"),
        "digit_count": sum(char.isdigit() for char in url),
        "uses_https": int(parsed.scheme == "https"),
        "uses_ip_address": uses_ip_address,
        "suspicious_keyword_count": sum(
            word in full_url for word in SUSPICIOUS_WORDS
        )
    }

    return {
        "normalized_url": url,
        "hostname": hostname,
        "features": features
    }
