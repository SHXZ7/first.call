import test from 'node:test';
import assert from 'node:assert/strict';
import { handleSceneRequest } from '../src/scene-api.mjs';

test('distinguishes connection failures and timeouts from unreadable scene output', async () => {
  for (const [problem, expected] of [
    [Object.assign(new TypeError('fetch failed'), { cause: { code: 'EACCES' } }), /connect to Groq/i],
    [new DOMException('request timed out', 'TimeoutError'), /timed out/i],
  ]) {
    const response = await handleSceneRequest(request({ text: 'Scene 1: Opening at 08:00' }), {
      apiKey: 'private-test-key',
      fetchImpl: async () => { throw problem; },
    });
    assert.equal(response.status, 502);
    const body = await response.json();
    assert.match(body.error, expected);
    assert.equal(JSON.stringify(body).includes('private-test-key'), false);
  }
});

const request = body => new Request('http://localhost/api/import-scenes', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' }, body: JSON.stringify(body) });

test('explains provider authentication and access failures without exposing its response', async () => {
  for (const [status, expected] of [[401, /API key/i], [403, /denied access/i]]) {
    const response = await handleSceneRequest(request({ text: 'Scene 1: Opening' }), {
      apiKey: 'private-test-key',
      fetchImpl: async () => new Response('private upstream details', { status }),
    });
    const body = await response.json();
    assert.match(body.error, expected);
    assert.equal(JSON.stringify(body).includes('private upstream details'), false);
  }
});

test('identifies an unavailable model and uses the supported default model', async () => {
  let model;
  const response = await handleSceneRequest(request({ text: 'Scene 1: Opening' }), {
    apiKey: 'test-key', model: undefined,
    fetchImpl: async (_url, options) => {
      model = JSON.parse(options.body).model;
      return Response.json({ error: { code: 'model_not_found' } }, { status: 404 });
    },
  });
  assert.equal(model, process.env.GROQ_MODEL || 'openai/gpt-oss-20b');
  assert.match((await response.json()).error, /model is unavailable/i);
});

test('rejects bad input and cross-origin calls before contacting Groq', async () => {
  const noFetch = () => { throw new Error('Must not call provider'); };
  for (const body of [{ text: '' }, { text: 'x'.repeat(12001) }, {}, { text: 3 }]) {
    assert.equal((await handleSceneRequest(request(body), { apiKey: 'test-key', fetchImpl: noFetch })).status, 400);
  }
  const foreign = new Request('http://localhost/api/import-scenes', { method: 'POST', headers: { Origin: 'https://elsewhere.test' }, body: '{}' });
  assert.equal((await handleSceneRequest(foreign, { apiKey: 'test-key', fetchImpl: noFetch })).status, 403);
  assert.equal((await handleSceneRequest(new Request('http://localhost/api/import-scenes'), { apiKey: 'test-key', fetchImpl: noFetch })).status, 405);
});

test('sends text to the fixed Groq endpoint and returns validated scenes without secrets', async () => {
  let actualUrl, actualBody, authorization;
  const response = await handleSceneRequest(request({ text: 'Scene 1: Opening at 08:00' }), {
    apiKey: 'private-test-key',
    fetchImpl: async (url, options) => {
      actualUrl = url; actualBody = JSON.parse(options.body); authorization = options.headers.Authorization;
      return Response.json({ choices: [{ message: { content: JSON.stringify({ scenes: [{ number: '1', description: 'Opening', time: '08:00', extra: 'remove' }] }) } }] });
    },
  });
  assert.equal(actualUrl, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(authorization, 'Bearer private-test-key');
  assert.equal(actualBody.messages[1].content, 'Scene 1: Opening at 08:00');
  assert.deepEqual(await response.json(), { scenes: [{ number: '1', description: 'Opening', time: '08:00' }] });
});

test('returns safe errors for missing configuration, provider errors and malformed AI output', async () => {
  assert.equal((await handleSceneRequest(request({ text: 'Opening' }), { apiKey: '' })).status, 503);
  for (const fetchImpl of [async () => { throw new Error('private-key'); }, async () => new Response('private-key', { status: 401 }), async () => Response.json({ choices: [{ message: { content: '{"scenes":[null]}' } }] })]) {
    const response = await handleSceneRequest(request({ text: 'Opening' }), { apiKey: 'private-key', fetchImpl });
    assert.equal(response.status, 502);
    assert.equal((await response.text()).includes('private-key'), false);
  }
});
