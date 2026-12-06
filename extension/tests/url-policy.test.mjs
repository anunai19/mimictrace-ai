import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isHttpUrl,
  normalizeBackendOrigin,
  normalizeUrl
} from '../shared/url-policy.js';

test('accepts valid HTTP and HTTPS URLs', () => {
  assert.equal(normalizeUrl('http://example.com'), 'http://example.com/');
  assert.equal(normalizeUrl('https://example.com/login'), 'https://example.com/login');
  assert.equal(isHttpUrl('https://example.org/a?b=c#d'), true);
});

test('normalizes schemeless, uppercase, and default-port URLs consistently', () => {
  assert.equal(
    normalizeUrl('HTTP://EXAMPLE.COM:80/Path?A=1#Frag'),
    'http://example.com/Path?A=1#Frag'
  );
  assert.equal(
    normalizeUrl('HTTPS://EXAMPLE.COM:443/Path'),
    'https://example.com/Path'
  );
  assert.equal(normalizeUrl('example.com/login'), 'https://example.com/login');
});

test('rejects dangerous schemes', () => {
  const dangerous = [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///C:/Windows/win.ini',
    'chrome://settings',
    'chrome-extension://abcdefghijklmnop/popup.html',
    'about:blank',
    'blob:https://example.com/1234',
    'vbscript:msgbox(1)',
    'edge://settings',
    'view-source:https://example.com',
    'filesystem:https://example.com/temporary/x',
    'moz-extension://abcdefghijklmnop/ui/popup.html'
  ];

  for (const value of dangerous) {
    assert.equal(isHttpUrl(value), false, value);
    assert.throws(() => normalizeUrl(value), /HTTP and HTTPS|valid HTTP/, value);
  }
});

test('rejects empty, malformed, credentialed, and backslash URLs', () => {
  // SYNTHETIC invalid URLs only; `user` / `pass` are not real credentials.
  const invalid = [
    '',
    '   ',
    'https://',
    'https://user:pass@example.com',
    'https://example\\.com',
    'ftp://example.com'
  ];

  for (const value of invalid) {
    assert.equal(isHttpUrl(value), false, value);
    assert.throws(() => normalizeUrl(value), undefined, value);
  }
});

test('URL validation does not use fetch', () => {
  const originalFetch = globalThis.fetch;
  let called = false;

  globalThis.fetch = async () => {
    called = true;
    throw new Error('network access during validation');
  };

  try {
    normalizeUrl('https://example.com/login');
    isHttpUrl('javascript:alert(1)');
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(called, false);
});

test('accepts only narrow local backend origins in stage 2', () => {
  assert.equal(
    normalizeBackendOrigin('http://127.0.0.1:5000'),
    'http://127.0.0.1:5000'
  );
  assert.equal(
    normalizeBackendOrigin('http://localhost:5000/'),
    'http://localhost:5000'
  );
  assert.equal(
    normalizeBackendOrigin('HTTP://LOCALHOST:5000'),
    'http://localhost:5000'
  );

  // SYNTHETIC rejected origins only; `user` / `pass` are not real credentials.
  const rejected = [
    'http://example.com:5000',
    'https://localhost:5000',
    'http://127.0.0.1:8000',
    'http://127.0.0.1:5000/api',
    'http://127.0.0.1:5000?x=1',
    'http://127.0.0.1:5000/#fragment',
    'http://user@127.0.0.1:5000',
    'http://user:pass@127.0.0.1:5000',
    'http://127.0.0.1:5000.',
    'http://[::1]:5000',
    'http://127.0.0.1:5000//evil.example',
    'http://127.0.0.1:5000%2fapi',
    'http://127.0.0.1:5000/a\tb',
    'http://127.0.0.1:5000\\@evil.example',
    'ftp://127.0.0.1:5000',
    'javascript:alert(1)',
    ''
  ];

  for (const value of rejected) {
    assert.throws(
      () => normalizeBackendOrigin(value),
      undefined,
      value
    );
  }
});
