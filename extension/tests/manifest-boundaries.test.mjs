import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const extensionDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  readFileSync(path.join(extensionDir, 'manifest.json'), 'utf8')
);

test('manifest requests only the minimum protection permissions', () => {
  assert.deepEqual([...manifest.permissions].sort(), [
    'notifications',
    'storage',
    'tabs'
  ]);
  assert.deepEqual([...manifest.host_permissions].sort(), [
    'http://127.0.0.1:8000/*',
    'http://localhost:8000/*',
    'https://mimictrace-ai-gateway.onrender.com/*'
  ]);
});

test('manifest avoids broad navigation and page-content access', () => {
  assert.equal(manifest.content_scripts, undefined);
  assert.equal(manifest.declarative_net_request, undefined);
  assert.equal(manifest.externally_connectable, undefined);
  assert.equal(manifest.permissions.includes('<all_urls>'), false);
  assert.equal(manifest.permissions.some((value) => value.startsWith('webRequest')), false);
  assert.equal(manifest.host_permissions.some((value) => value.includes('*://')), false);
});

test('extension pages keep a strict local-only content security policy', () => {
  assert.match(
    manifest.content_security_policy.extension_pages,
    /^script-src 'self'; object-src 'self';$/
  );
});

test('module entry points and local icon exist', () => {
  assert.equal(manifest.background.service_worker, 'background/service-worker.js');
  assert.equal(manifest.background.type, 'module');
  assert.equal(manifest.action.default_popup, 'ui/popup.html');
  assert.equal(manifest.action.default_icon, 'ui/icon48.png');
  assert.ok(readFileSync(path.join(extensionDir, 'ui', 'icon48.png')).length > 0);
  assert.ok(readFileSync(path.join(extensionDir, 'ui', 'interstitial.html')).length > 0);
});
