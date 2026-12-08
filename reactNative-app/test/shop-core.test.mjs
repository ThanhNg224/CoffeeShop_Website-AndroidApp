import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveApiConfig } from '../src/shared/config.ts';
import { createShopGateway } from '../src/shared/gateway.ts';
import { createOrderGate, parseQuantity } from '../src/features/cart/draft.ts';

const base = 'https://example.invalid/api';

function stub(reply, config = { base, timeoutMs: 1500 }) {
  const calls = [];
  const gateway = createShopGateway(async (request) => {
    calls.push(request);
    return { status: 200, data: await reply(request) };
  }, config);
  return { gateway, calls };
}

test('API config resolves Android and iOS local defaults, trims path and rejects invalid input', () => {
  assert.equal(resolveApiConfig(undefined, 'android')?.base, 'http://10.0.2.2:8080');
  assert.equal(resolveApiConfig('', 'ios')?.base, 'http://localhost:8080');
  assert.equal(resolveApiConfig(' ' + base + '// ', 'ios')?.base, base);
  for (const value of ['ftp://example.invalid', 'https://demo:dummy@example.invalid', base + '?x=1', base + '#x', 'https://example.invalid:99999']) {
    assert.equal(resolveApiConfig(value, 'android'), null);
  }
});

test('sign-in sends one trimmed email, leaves password alone, and admits only a minimal profile', async () => {
  const { gateway, calls } = stub(() => [{ id: 17, username: 'Demo', password: 'fixture-only', email: 'demo@example.invalid' }]);
  const { signal } = new AbortController();
  await assert.rejects(gateway.signIn({ email: ' ', password: 'fixture-only' }), /required/);
  assert.equal(calls.length, 0);
  const user = await gateway.signIn({ email: ' demo@example.invalid ', password: ' literal spaces ' }, signal);
  assert.deepEqual(user, { id: 17, username: 'Demo' });
  assert.deepEqual(calls, [{ method: 'POST', url: base + '/', data: { email: 'demo@example.invalid', password: ' literal spaces ' }, timeout: 1500, signal }]);
});

test('invalid login differs from malformed and unreachable responses without echoing transport data', async () => {
  const input = { email: 'demo@example.invalid', password: 'fixture-only' };
  assert.equal(await stub(() => []).gateway.signIn(input), null);
  await assert.rejects(stub(() => ({ username: 'Unexpected' })).gateway.signIn(input), /Unexpected sign-in/);
  await assert.rejects(stub(() => { throw new Error('sensitive synthetic request details'); }).gateway.signIn(input), { message: 'Could not reach the Coffee Shop API.' });
});

test('catalog normalizes malformed records, rejects duplicate/invalid keys and strips unwanted fields', async () => {
  const { gateway, calls } = stub(() => [
    null, {}, { id: 0, name: 'Tea', img: 'file:///invalid', price: 20, secret: 'not needed' }, { id: '0', name: 'Duplicate' },
    { id: 1, name: 'Coffee', img: 'https://example.invalid/sample.png', price: '35' },
  ]);
  const { signal } = new AbortController();
  assert.deepEqual(await gateway.menu(signal), [
    { id: 0, name: 'Tea', image: null, price: '20', description: '' },
    { id: 1, name: 'Coffee', image: 'https://example.invalid/sample.png', price: '35', description: '' },
  ]);
  assert.equal(calls[0].url, base + '/menu');
  assert.equal(calls[0].signal, signal);
  await assert.rejects(stub(() => ({})).gateway.menu(), /Unexpected menu/);
});

test('product detail retains only visible fields and keeps existing endpoint behavior', async () => {
  const { gateway, calls } = stub(() => ({ name: 'Iced coffee', price: 42, description: 'Served cold', ignored: true }));
  assert.deepEqual(await gateway.product(0), { id: 0, name: 'Iced coffee', price: '42', description: 'Served cold', image: null });
  assert.equal(calls[0].url, base + '/menu/0');
  await assert.rejects(gateway.product('invalid'), /Invalid product/);
  assert.equal(calls.length, 1);
});

test('orders keep quantity and signed-in user contract; invalid state never sends', async () => {
  const { gateway, calls } = stub(() => ({}));
  const user = { id: 17, username: 'Demo' };
  for (const input of ['', '0', '1.5', '1e1', '1000', '-1']) assert.equal(parseQuantity(input), null);
  assert.equal(parseQuantity('009'), 9);
  await assert.rejects(gateway.submitOrder(0, user, 0), /valid quantity/);
  await assert.rejects(gateway.submitOrder(0, { id: '', username: 'Demo' }, 1), /signed-in/);
  assert.equal(calls.length, 0);
  await gateway.submitOrder(0, user, 2);
  assert.deepEqual(calls[0], { method: 'POST', url: base + '/menu/0/order', data: { userId: 17, quantity: 2 }, timeout: 1500, signal: undefined });
});

test('one cart cannot submit twice while pending, after success, or on ambiguous transport failure', async () => {
  const submit = createOrderGate();
  let complete;
  let count = 0;
  const pending = submit(() => {
    count += 1;
    return new Promise((resolve) => { complete = resolve; });
  });
  assert.equal(await submit(() => assert.fail('duplicate request')), 'blocked');
  complete();
  assert.equal(await pending, 'submitted');
  assert.equal(count, 1);
  assert.equal(await submit(() => assert.fail('repeat after success')), 'blocked');
  const failed = createOrderGate();
  assert.equal(await failed(async () => { throw new Error('unknown server result'); }), 'uncertain');
  assert.equal(await failed(() => assert.fail('repeat could duplicate order')), 'blocked');
});

test('invalid endpoint enters an unconfigured state without calling transport', async () => {
  const { gateway, calls } = stub(() => assert.fail('unexpected transport'), null);
  await assert.rejects(gateway.menu(), /not configured/);
  assert.equal(calls.length, 0);
});
