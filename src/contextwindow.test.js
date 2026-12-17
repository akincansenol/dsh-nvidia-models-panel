// Unit tests for inferContextWindow (the fix for the false CONTEXT_WINDOW_EXCEEDED).
// Run: ELECTRON_RUN_AS_NODE=1 "<DSH_NODE_EXECUTABLE>" --test src/contextwindow.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { inferContextWindow, inferReasoning, inferVision, inferMaxTokens, validateBaseUrl, validateApiKey } from './index.js';

test('inferContextWindow: upstream value wins when reported', () => {
  assert.equal(inferContextWindow('deepseek-ai/deepseek-v4.1-flash', 1048576), 1048576);
  assert.equal(inferContextWindow('weird/model', 2097152), 2097152);
  assert.equal(inferContextWindow('weird/model', 40000), 40000);
});

test('inferContextWindow: never falls back to the old 128K default', () => {
  const W = inferContextWindow('meta/llama-3.1-8b', undefined);
  assert.ok(W > 131072, 'declared window must exceed legacy 128K, got ' + W);
  assert.equal(W, 1048576);
});

test('inferContextWindow: known long-context families get 1M', () => {
  assert.equal(inferContextWindow('nvidia/nemotron-3-ultra-550b-a55b'), 1048576);
  assert.equal(inferContextWindow('deepseek-ai/deepseek-v4.1-flash'), 1048576);
  assert.equal(inferContextWindow('mistralai/mistral-large-4-1t-a52b'), 1048576);
});

test('inferContextWindow: other chat families get 256K', () => {
  assert.equal(inferContextWindow('nvidia/nemotron-3.5-lightning-30b-a3b'), 262144);
  assert.equal(inferContextWindow('z-ai/glm-5.3-flash'), 262144);
  assert.equal(inferContextWindow('stepfun-ai/step-5-preview'), 262144);
});

test('inferContextWindow: unknown ids fall back to the loose default', () => {
  assert.equal(inferContextWindow('totally-unknown-model'), 1048576);
  assert.equal(inferContextWindow(undefined), 1048576);
});

test('inferReasoning, inferVision, and inferMaxTokens classify models accurately', () => {
  assert.equal(inferReasoning('deepseek-ai/deepseek-r1'), true);
  assert.equal(inferReasoning('mistralai/mistral-7b-instruct-v0.3'), false);
  assert.equal(inferReasoning('custom/plain', true), true);

  assert.equal(inferVision('meta/llama-3.2-90b-vision-instruct'), true);
  assert.equal(inferVision('moonshotai/kimi-k3'), true);
  assert.equal(inferVision('mistralai/mistral-7b-instruct-v0.3'), false);

  assert.equal(inferMaxTokens('deepseek-ai/deepseek-r1'), 32768);
  assert.equal(inferMaxTokens('mistralai/mistral-7b-instruct-v0.3'), 16384);
  assert.equal(inferMaxTokens('mistralai/mistral-7b-instruct-v0.3', 65536), 65536);
});

test('validateBaseUrl enforces HTTPS (or loopback HTTP) and rejects unsafe inputs', () => {
  assert.deepEqual(validateBaseUrl('https://gateway.example.com/api/compat///'), {
    ok: true,
    url: 'https://gateway.example.com/api/compat',
  });
  assert.deepEqual(validateBaseUrl('http://127.0.0.1:8787/api/compat/'), {
    ok: true,
    url: 'http://127.0.0.1:8787/api/compat',
  });
  assert.equal(validateBaseUrl('').ok, false);
  assert.equal(validateBaseUrl('http://remote.example.com/api/compat').ok, false);
  assert.equal(validateBaseUrl('https://user:pass@gateway.example.com/api').ok, false);
  assert.equal(validateBaseUrl('https://gateway.example.com/api?token=secret').ok, false);
  assert.equal(validateBaseUrl('https://gateway.example.com/api\nEvil: 1').ok, false);
});

test('validateApiKey rejects empty, oversized, and header-injection values', () => {
  assert.deepEqual(validateApiKey('  ob_live_key_12345  '), { ok: true, key: 'ob_live_key_12345' });
  assert.equal(validateApiKey('   ').ok, false);
  assert.equal(validateApiKey('key\r\nInjected-Header: 1').ok, false);
  assert.equal(validateApiKey('key with spaces').ok, false);
  assert.equal(validateApiKey('x'.repeat(513)).ok, false);
});
