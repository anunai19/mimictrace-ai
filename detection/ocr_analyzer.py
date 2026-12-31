"""Optional local OCR extraction for uploaded screenshots and logo crops.

Uses pytesseract + the local Tesseract binary when installed. Never makes
network requests and degrades gracefully to status="unavailable" when OCR
dependencies are missing.
"""

from __future__ import annotations

from io import BytesIO
import re
from typing import Any, Dict, List, Optional
from urllib.parse import urlsplit

from PIL import Image
import tldextract

from detection.brand_analyzer import get_registered_brands

_MAX_OCR_DIMENSION = 1600
_OCR_TIMEOUT_SECONDS = 8
_MAX_SNIPPET_CHARS = 240

_TLD_EXTRACTOR = tldextract.TLDExtract(
    suffix_list_urls=(),
    cache_dir=None,
    fallback_to_snapshot=True,
)

_DOMAIN_PATTERN = re.compile(
    r"(?i)\b(?:https?://)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+"
    r"(?:com|in|org|net|io|co|ai|app|dev|xyz|info|biz|me|uk|us|shop|online|site|store|top|club|live|tech|cloud))\b"
)

_TOKEN_PATTERN = re.compile(r"[a-z0-9]+")


def _registrable_domain(hostname: str) -> Optional[str]:
    if not hostname:
        return None
    cleaned = hostname.strip().lower().rstrip(".")
    if cleaned.startswith("www."):
        cleaned = cleaned[4:]
    extracted = _TLD_EXTRACTOR(cleaned)
    if not extracted.domain or not extracted.suffix:
        return None
    return f"{extracted.domain}.{extracted.suffix}"


def _submitted_registrable_domain(submitted_url: Optional[str]) -> Optional[str]:
    if not isinstance(submitted_url, str) or not submitted_url.strip():
        return None
    try:
        parsed = urlsplit(submitted_url.strip())
        host = parsed.hostname or ""
    except ValueError:
        return None
    return _registrable_domain(host)


def _extract_domains_from_text(text: str) -> List[str]:
    seen: set = set()
    domains: List[str] = []
    for match in _DOMAIN_PATTERN.finditer(text or ""):
        raw = match.group(1).lower().lstrip("-").rstrip(".")
        reg = _registrable_domain(raw)
        if not reg or reg in seen:
            continue
        seen.add(reg)
        domains.append(reg)
    return domains


def _extract_brands_from_text(text: str, detected_domains: List[str]) -> List[Dict[str, str]]:
    tokens = set(_TOKEN_PATTERN.findall((text or "").lower()))
    domain_labels = {
        (_TLD_EXTRACTOR(d).domain or "").lower()
        for d in detected_domains
    }
    found: List[Dict[str, str]] = []
    seen: set = set()
    for brand_name, canonical_domain in get_registered_brands():
        brand_label = (_TLD_EXTRACTOR(canonical_domain).domain or canonical_domain.split(".", 1)[0]).lower()
        if not brand_label or len(brand_label) < 4:
            continue
        if brand_label in tokens or brand_label in domain_labels:
            key = (brand_name, canonical_domain)
            if key in seen:
                continue
            seen.add(key)
            found.append({
                "brand": brand_name,
                "canonical_domain": canonical_domain,
            })
    return found


def extract_ocr_signals(
    image_bytes: Optional[bytes],
    *,
    submitted_url: Optional[str] = None,
    ocr_reader=None,
) -> Dict[str, Any]:
    """Extract text, candidate domains, and brand mentions from an uploaded image."""
    if not isinstance(image_bytes, bytes) or not image_bytes:
        return {
            "status": "not_run",
            "availability": "no_image_uploaded",
            "extracted_text_length": 0,
            "text_snippet": "",
            "detected_domains": [],
            "detected_brands": [],
            "domain_mismatch": False,
            "brand_mismatch": False,
        }

    if ocr_reader is None:
        try:
            import pytesseract
        except ImportError:
            return {
                "status": "unavailable",
                "availability": "pytesseract_missing",
                "extracted_text_length": 0,
                "text_snippet": "",
                "detected_domains": [],
                "detected_brands": [],
                "domain_mismatch": False,
                "brand_mismatch": False,
            }

        def _default_reader(img: Image.Image) -> str:
            return pytesseract.image_to_string(img, timeout=_OCR_TIMEOUT_SECONDS)

        ocr_reader = _default_reader

    try:
        with Image.open(BytesIO(image_bytes)) as raw_img:
            img = raw_img.convert("RGB")
            if max(img.size) > _MAX_OCR_DIMENSION:
                img.thumbnail((_MAX_OCR_DIMENSION, _MAX_OCR_DIMENSION))
            text = ocr_reader(img) or ""
    except Exception as error:
        err_name = type(error).__name__
        if "TesseractNotFound" in err_name:
            return {
                "status": "unavailable",
                "availability": "tesseract_binary_missing",
                "extracted_text_length": 0,
                "text_snippet": "",
                "detected_domains": [],
                "detected_brands": [],
                "domain_mismatch": False,
                "brand_mismatch": False,
            }
        if "Timeout" in err_name:
            return {
                "status": "error",
                "availability": "ocr_timeout",
                "extracted_text_length": 0,
                "text_snippet": "",
                "detected_domains": [],
                "detected_brands": [],
                "domain_mismatch": False,
                "brand_mismatch": False,
            }
        return {
            "status": "error",
            "availability": "ocr_failed",
            "extracted_text_length": 0,
            "text_snippet": "",
            "detected_domains": [],
            "detected_brands": [],
            "domain_mismatch": False,
            "brand_mismatch": False,
        }

    compact_text = " ".join(text.split())
    snippet = compact_text[:_MAX_SNIPPET_CHARS]
    detected_domains = _extract_domains_from_text(text)
    detected_brands = _extract_brands_from_text(text, detected_domains)
    submitted_reg = _submitted_registrable_domain(submitted_url)

    domain_mismatch = bool(
        submitted_reg
        and any(domain != submitted_reg for domain in detected_domains)
    )
    brand_mismatch = bool(
        submitted_reg
        and any(
            (_registrable_domain(b["canonical_domain"]) or b["canonical_domain"]) != submitted_reg
            for b in detected_brands
        )
    )

    return {
        "status": "observed",
        "availability": "available",
        "extracted_text_length": len(compact_text),
        "text_snippet": snippet,
        "detected_domains": detected_domains,
        "detected_brands": detected_brands,
        "domain_mismatch": domain_mismatch,
        "brand_mismatch": brand_mismatch,
    }
