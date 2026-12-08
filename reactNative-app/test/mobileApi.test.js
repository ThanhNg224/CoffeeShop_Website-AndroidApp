const test = require('node:test');
const assert = require('node:assert/strict');
const { createMobileApi, resolveApiBase } = require('../mobileApi');

const base = 'https://example.invalid/api';
function stub(reply) {
  const calls = [];
  const api = createMobileApi({ request(options) { calls.push(options); return reply(options); } }, base);
  return { api, calls };
}

test('API setup keeps platform defaults, allows public path prefixes and rejects credentials/queries', () => {
  assert.equal(resolveApiBase(undefined, 'android'), 'http://10.0.2.2:8080');
  assert.equal(resolveApiBase('', 'ios'), 'http://localhost:8080');
  assert.equal(resolveApiBase(base + '//', 'ios'), base);
  for (const invalid of ['file:///tmp/a', 'https://test:dummy@example.invalid/', base + '?x=1', base + '#x', 'example.invalid']) {
    assert.equal(resolveApiBase(invalid, 'android'), null);
  }
});

test('login validates input, uses the existing endpoint and keeps only the required session fields', async () => {
  const { api, calls } = stub(() => ({ data: [{ id: 17, username: 'Demo', password: 'fake', email: 'demo@example.invalid' }] }));
  await assert.rejects(api.login({ email: ' ', password: 'test' }), /required/);
  assert.equal(calls.length, 0);
  assert.deepEqual(await api.login({ email: ' demo@example.invalid ', password: ' demo ' }), { id: 17, username: 'Demo' });
  assert.deepEqual(calls[0], { method: 'POST', url: base + '/', data: { email: 'demo@example.invalid', password: ' demo ' }, signal: undefined, timeout: 12000 });
});

test('empty login is rejected cleanly and transport failures do not expose their payload', async () => {
  const input = { email: 'demo@example.invalid', password: 'dummy' };
  assert.equal(await stub(() => ({ data: [] })).api.login(input), null);
  await assert.rejects(stub(() => ({ data: [{ id: 'wrong' }] })).api.login(input), /Unexpected sign-in/);
  await assert.rejects(stub(() => { throw new Error('private request detail'); }).api.login(input), { message: 'Could not reach the Coffee Shop API.' });
});

test('menu filters invalid rows, preserves zero IDs and forwards cancellation to the fake client', async () => {
  const { api, calls } = stub(() => ({ data: [null, {}, { id: 0, name: 'Tea', img: '', price: '20', private: 'discarded' }] }));
  const { signal } = new AbortController();
  assert.deepEqual(await api.menu(signal), [{ id: 0, name: 'Tea', img: '', price: '20' }]);
  assert.equal(calls[0].url, base + '/menu');
  assert.equal(calls[0].signal, signal);
  await assert.rejects(stub(() => ({ data: {} })).api.menu(), /Unexpected menu/);
});

test('invalid configuration and unsigned or invalid orders never call the transport', async () => {
  const { api, calls } = stub(() => ({}));
  const disabled = createMobileApi({ request() { assert.fail('unexpected transport'); } }, null);
  await assert.rejects(disabled.menu(), /not configured/);
  await assert.rejects(api.order(0, null, 1), /signed-in/);
  await assert.rejects(api.order(0, 17, 0), /positive quantity/);
  assert.equal(calls.length, 0);
  await api.order(0, 17, 2);
  assert.equal(calls[0].url, base + '/menu/0/order');
  assert.deepEqual(calls[0].data, { userId: 17, quantity: 2 });
});
