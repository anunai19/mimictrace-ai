import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const extensionDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(extensionDir, relativePath), 'utf8');

const forbiddenRenderingApis = [
  'innerHTML',
  'outerHTML',
  'insertAdjacentHTML',
  'document.write'
];

test('popup and interstitial render untrusted values as text only', () => {
  for (const file of ['ui/popup.js', 'ui/interstitial.js', 'ui/options.js']) {
    const source = read(file);
    for (const api of forbiddenRenderingApis) {
      assert.equal(source.includes(api), false, `${file} must not use ${api}`);
    }
    assert.match(source, /textContent/);
  }
});

test('only the API client performs network fetch calls', () => {
  const files = [
    'background/service-worker.js',
    'background/navigation-monitor.js',
    'shared/protocol.js',
    'shared/risk-policy.js',
    'shared/url-policy.js',
    'ui/popup.js',
    'ui/interstitial.js',
    'ui/options.js'
  ];

  for (const file of files) {
    assert.equal(read(file).includes('fetch('), false, `${file} must not fetch directly`);
  }
  assert.match(read('background/api-client.js'), /fetchImpl\(/);
});

test('interstitial requires informed acknowledgement before proceeding', () => {
  const html = read('ui/interstitial.html');
  const js = read('ui/interstitial.js');

  assert.match(html, /id="acknowledge" type="checkbox"/);
  assert.match(html, /id="proceed-button" type="button" disabled/);
  assert.match(js, /byId\('acknowledge'\)\.checked/);
  assert.match(js, /proceed-button'\)\.disabled = !recordLoaded \|\| !acknowledged/);
});

test('interstitial explains heuristic limits and decision choices', () => {
  const html = read('ui/interstitial.html');
  const js = read('ui/interstitial.js');
  assert.match(html, /heuristic assessment, not a guarantee/i);
  assert.match(js, /heuristic, not a probability/i);
  assert.match(html, /Recommended actions/i);
  assert.match(html, /Limitations/i);
  assert.match(html, /Return to previous page/i);
  assert.match(html, /Proceed anyway/i);
  assert.match(html, /failed or inconclusive check is never a safety confirmation/i);
});
