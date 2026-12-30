// The mail provider is always faked here: no test sends a real message.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createContactHandler, LIMITS } from '../../../netlify/lib/contact.mjs';

const env = { RESEND_API_KEY: 'test-key', CONTACT_TO_EMAIL: 'to@example.com', CONTACT_FROM_EMAIL: 'site@example.com' };
const good = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Hi there' };
const post = (body, headers = {}) =>
  new Request('https://www.example.com/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
function setup(answer = () => new Response('{}'), options = {}) {
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, ...init, json: JSON.parse(init.body) }); return answer(init); };
  return { calls, handle: createContactHandler({ env, fetch, ...options }) };
}
const logs = [];
test.beforeEach(() => { logs.length = 0; console.error = (...a) => logs.push(a.join(' ')); });

test('accepts a valid message with a fixed sender and recipient', async () => {
  const { calls, handle } = setup();
  const res = await handle(post({ ...good, name: '  Ada  ', to: 'evil@example.com', from: 'evil@example.com' }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].json.to, ['to@example.com']);
  assert.equal(calls[0].json.from, 'site@example.com');
  assert.equal(calls[0].json.reply_to, 'ada@example.com');
  assert.match(calls[0].json.text, /From: Ada </);
});

test('validates on the server and names each field', async () => {
  const { calls, handle } = setup();
  const res = await handle(post({ name: ' ', email: 'nope', subject: 's'.repeat(LIMITS.subject + 1), message: 'm'.repeat(LIMITS.message + 1) }));
  assert.equal(res.status, 422);
  assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['email', 'message', 'name', 'subject']);
  assert.equal(calls.length, 0);
});

test('accepts values exactly at the limits', async () => {
  const { handle } = setup();
  const email = `${'a'.repeat(LIMITS.email - 12)}@example.com`;
  assert.equal((await handle(post({ name: 'n'.repeat(100), email, subject: 's'.repeat(150), message: 'm'.repeat(5000) }))).status, 200);
});

test('line breaks cannot reach the subject or reply address', async () => {
  const { calls, handle } = setup();
  await handle(post({ ...good, subject: 'Hi\r\nBcc: x@example.com' }));
  assert.doesNotMatch(calls[0].json.subject, /[\r\n]/);
  assert.equal((await handle(post({ ...good, email: 'a@example.com\nb@example.com' }))).status, 422);
});

test('honeypot, wrong method, other origins and malformed or huge bodies are refused', async () => {
  const { calls, handle } = setup();
  assert.equal((await handle(post({ ...good, website: 'spam' }))).status, 400);
  assert.equal((await handle(new Request('https://www.example.com/api/contact'))).status, 405);
  assert.equal((await handle(post(good, { Origin: 'https://evil.example' }))).status, 403);
  assert.equal((await handle(post(good, { Origin: 'null' }))).status, 403);
  assert.equal((await handle(post('{nope'))).status, 400);
  assert.equal((await handle(post('null'))).status, 400);
  assert.equal((await handle(post({ ...good, message: 'x'.repeat(70_000) }))).status, 413);
  assert.equal(calls.length, 0);
});

test('provider rejection, network failure and timeout are failures, and nothing personal is logged', async () => {
  assert.equal((await setup(() => new Response('no', { status: 403 })).handle(post(good))).status, 502);
  assert.equal((await setup(() => { throw new TypeError('offline'); }).handle(post(good))).status, 504);
  const hang = ({ signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  // AbortSignal.timeout doesn't keep the process alive by itself.
  const keepAlive = setTimeout(() => {}, 2000);
  assert.equal((await setup(hang, { timeoutMs: 30 }).handle(post(good))).status, 504);
  clearTimeout(keepAlive);
  assert.equal(logs.length, 3);
  assert.doesNotMatch(logs.join(), /Ada|ada@|Hi there|test-key/);
});

test('missing configuration is a failure, never a fake success', async () => {
  const { calls, handle } = setup(undefined, { env: { ...env, RESEND_API_KEY: '' } });
  const res = await handle(post(good));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).ok, false);
  assert.equal(calls.length, 0);
});

test('retrying the same message reuses its idempotency key', async () => {
  const { calls, handle } = setup();
  await handle(post(good)); await handle(post(good)); await handle(post({ ...good, message: 'Different' }));
  const keys = calls.map((c) => c.headers['Idempotency-Key']);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[0], keys[2]);
});

test('works without JavaScript and escapes what it shows', async () => {
  const { handle } = setup();
  const form = (fields) => new Request('https://www.example.com/api/contact', { method: 'POST', body: new URLSearchParams(fields) });
  const ok = await handle(form(good));
  assert.match(ok.headers.get('content-type'), /text\/html/);
  assert.match(await ok.text(), /has been received/);
  const bad = await handle(form({ ...good, email: '<script>' }));
  assert.equal(bad.status, 422);
  assert.doesNotMatch(await bad.text(), /<script>/);
});
