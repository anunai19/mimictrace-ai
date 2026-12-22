import { DEFAULT_BACKEND_ORIGIN } from './protocol.js';
import { DEFAULT_GATEWAY_ORIGIN } from './protocol.js';

const DANGEROUS_SCHEME_PATTERN =
  /^(javascript|data|file|chrome|chrome-extension|about|blob|filesystem|vbscript):/i;
const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;
const ALLOWED_BACKEND_HOSTS = new Set(['127.0.0.1', 'localhost']);
const STAGE2_BACKEND_PORT = '5000';
const STAGE3_GATEWAY_PORT = '8000';

export class UrlPolicyError extends Error {
  constructor(message, code = 'INVALID_URL') {
    super(message);
    this.name = 'UrlPolicyError';
    this.code = code;
  }
}

function assertNoControlCharacters(value, code) {
  if (CONTROL_CHARACTER_PATTERN.test(value)) {
    throw new UrlPolicyError('The URL contains control characters.', code);
  }
}

export function normalizeUrl(input) {
  if (typeof input !== 'string') {
    throw new UrlPolicyError('Enter a URL as text.');
  }

  const value = input.trim();
  if (!value) {
    throw new UrlPolicyError('Enter a URL to check.');
  }
  if (value.includes('\\')) {
    throw new UrlPolicyError('Backslashes are not accepted in URLs.');
  }
  assertNoControlCharacters(value, 'INVALID_URL');

  if (DANGEROUS_SCHEME_PATTERN.test(value)) {
    throw new UrlPolicyError('Only HTTP and HTTPS URLs are accepted.');
  }

  const candidate = SCHEME_PATTERN.test(value) ? value : `https://${value}`;
  let parsed;

  try {
    parsed = new URL(candidate);
  } catch {
    throw new UrlPolicyError('Enter a valid HTTP or HTTPS URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UrlPolicyError('Only HTTP and HTTPS URLs are accepted.');
  }
  if (!parsed.hostname) {
    throw new UrlPolicyError('The URL must include a hostname.');
  }
  if (parsed.username || parsed.password) {
    throw new UrlPolicyError('URLs with embedded credentials are not accepted.');
  }

  return parsed.toString();
}

export function isHttpUrl(input) {
  try {
    normalizeUrl(input);
    return true;
  } catch {
    return false;
  }
}

export function normalizeBackendOrigin(input = DEFAULT_BACKEND_ORIGIN) {
  if (typeof input !== 'string') {
    throw new UrlPolicyError(
      'The backend origin must be a URL string.',
      'INVALID_BACKEND_ORIGIN'
    );
  }

  const value = input.trim();
  if (!value) {
    throw new UrlPolicyError(
      'Enter the local backend origin.',
      'INVALID_BACKEND_ORIGIN'
    );
  }
  if (/\s/.test(value) || value.includes('\\')) {
    throw new UrlPolicyError(
      'The backend origin cannot contain spaces or backslashes.',
      'INVALID_BACKEND_ORIGIN'
    );
  }
  assertNoControlCharacters(value, 'INVALID_BACKEND_ORIGIN');

  const candidate = SCHEME_PATTERN.test(value) ? value : `http://${value}`;
  let parsed;

  try {
    parsed = new URL(candidate);
  } catch {
    throw new UrlPolicyError(
      'Enter a valid backend origin.',
      'INVALID_BACKEND_ORIGIN'
    );
  }

  if (parsed.protocol !== 'http:') {
    throw new UrlPolicyError(
      'Stage 2 supports only the local HTTP backend.',
      'INVALID_BACKEND_ORIGIN'
    );
  }
  if (parsed.username || parsed.password) {
    throw new UrlPolicyError(
      'The backend origin cannot include credentials.',
      'INVALID_BACKEND_ORIGIN'
    );
  }
  if (!ALLOWED_BACKEND_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new UrlPolicyError(
      'Stage 2 accepts only 127.0.0.1 or localhost as the backend host.',
      'INVALID_BACKEND_ORIGIN'
    );
  }
  if (parsed.port !== STAGE2_BACKEND_PORT) {
    throw new UrlPolicyError(
      'Stage 2 accepts only backend port 5000.',
      'INVALID_BACKEND_ORIGIN'
    );
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new UrlPolicyError(
      'Enter an origin only, without a path, query, or fragment.',
      'INVALID_BACKEND_ORIGIN'
    );
  }

  return parsed.origin;
}

function isLocalHostname(hostname) {
  const normalized = String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');
  return (
    normalized === 'localhost' ||
    normalized === '0.0.0.0' ||
    normalized === '::1' ||
    normalized.startsWith('127.') ||
    normalized.endsWith('.localhost')
  );
}

export function normalizeGatewayOrigin(input = DEFAULT_GATEWAY_ORIGIN) {
  if (typeof input !== 'string') {
    throw new UrlPolicyError(
      'The gateway origin must be a URL string.',
      'INVALID_GATEWAY_ORIGIN'
    );
  }

  const value = input.trim();
  if (!value) {
    throw new UrlPolicyError(
      'Enter the local or production gateway origin.',
      'INVALID_GATEWAY_ORIGIN'
    );
  }
  if (/\s/.test(value) || value.includes('\\')) {
    throw new UrlPolicyError(
      'The gateway origin cannot contain spaces or backslashes.',
      'INVALID_GATEWAY_ORIGIN'
    );
  }
  assertNoControlCharacters(value, 'INVALID_GATEWAY_ORIGIN');

  const candidate = SCHEME_PATTERN.test(value) ? value : `http://${value}`;
  let parsed;

  try {
    parsed = new URL(candidate);
  } catch {
    throw new UrlPolicyError(
      'Enter a valid gateway origin.',
      'INVALID_GATEWAY_ORIGIN'
    );
  }

  if (parsed.username || parsed.password) {
    throw new UrlPolicyError(
      'The gateway origin cannot include credentials.',
      'INVALID_GATEWAY_ORIGIN'
    );
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new UrlPolicyError(
      'Enter an origin only, without a path, query, or fragment.',
      'INVALID_GATEWAY_ORIGIN'
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  const localHttpDevelopment =
    parsed.protocol === 'http:' &&
    ALLOWED_BACKEND_HOSTS.has(hostname) &&
    parsed.port === STAGE3_GATEWAY_PORT;
  const productionHttps =
    parsed.protocol === 'https:' && !isLocalHostname(hostname);

  if (!localHttpDevelopment && !productionHttps) {
    throw new UrlPolicyError(
      'Use http://127.0.0.1:8000 or http://localhost:8000 for local testing, ' +
        'or an HTTPS production gateway origin.',
      'INVALID_GATEWAY_ORIGIN'
    );
  }

  return parsed.origin;
}
