import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { issue } from '../infra/speech-token.mjs';

const event = { routeKey: 'POST /token', headers: { origin: 'https://read.xyzzy.engineering' } };
const config = { key: 'test-value', region: 'uksouth', sku: 'F0', lock: 'ReadOnly' };

test('only the story site can request a token from a browser, without a body', async () => {
  for (const bad of [{}, { ...event, headers: {} }, { ...event, body: 'audio' },
    { ...event, routeKey: 'GET /token' }, { ...event, headers: { origin: 'https://example.org' } }]) {
    assert.equal((await issue(bad, assert.fail)).statusCode, 403);
  }
});

test('missing, unlocked, foreign or paid speech settings cannot mint tokens', async () => {
  let calls = 0;
  for (const changes of [{ sku: 'S0' }, { lock: null }, { region: 'eastus' }, { key: '' }]) {
    const response = await issue(event, async () => ({ ...config, ...changes }), () => calls++);
    assert.equal(response.statusCode, 503);
  }
  assert.equal(calls, 0);
});

test('quota, provider and parameter errors are opaque and cannot leak a secret', async () => {
  const read = async () => config;
  const fail = async () => { throw new Error(config.key); };
  for (const [get, send] of [[fail, fail], [read, fail], [read, async () => new Response(config.key, { status: 429 })]]) {
    const result = await issue(event, get, send);
    assert.equal(result.statusCode, 503);
    assert.equal(result.body, '{}');
  }
});

test('the exchange returns only the temporary token and its region and forbids caching', async () => {
  const result = await issue(event, async () => config, async (url, options) => {
    assert.equal(url, 'https://uksouth.api.cognitive.microsoft.com/sts/v1.0/issueToken');
    assert.equal(options.headers['Ocp-Apim-Subscription-Key'], config.key);
    assert.equal(options.redirect, 'error');
    return new Response('temporary');
  });
  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['cache-control'], 'no-store');
  assert.deepEqual(JSON.parse(result.body), { region: config.region, token: 'temporary' });
});

test('with no configured resource the reader gets an empty response', async () => {
  const response = await issue(event, async () => { throw { name: 'ParameterNotFound' }; });
  assert.equal(response.statusCode, 204);
  assert.equal(response.body, undefined);
});
