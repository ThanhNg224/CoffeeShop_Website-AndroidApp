const endpointPattern = /^https?:\/\/(?:[a-z0-9.-]+|\[[0-9a-f:]+\])(?::[0-9]{1,5})?(?:\/[a-z0-9._~!$&'()*+,;=:%/-]*)?$/i;

function resolveApiBase(override, platform) {
  const value = typeof override === 'string' ? override.trim() : '';
  if (!value) return platform === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
  if (!endpointPattern.test(value)) return null;
  return value.replace(/\/+$/, '');
}

function validId(value) {
  return (Number.isSafeInteger(value) && value >= 0) ||
    (typeof value === 'string' && /^[0-9]+$/.test(value));
}

function createMobileApi(client, base) {
  function request(method, path, data, signal) {
    if (!base) throw new Error('Mobile API is not configured.');
    // Never bubble up transport errors: these may include request bodies or provider responses.
    return Promise.resolve().then(() => client.request({
      method, url: base + path, data, signal, timeout: 12000,
    })).catch(() => { throw new Error('Could not reach the Coffee Shop API.'); });
  }

  return {
    async login({ email, password }, signal) {
      if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        throw new Error('Email and password are required.');
      }
      const { data } = await request('POST', '/', { email: email.trim(), password }, signal);
      if (!Array.isArray(data)) throw new Error('Unexpected sign-in response.');
      if (!data.length) return null;
      const { id, username } = data[0] ?? {};
      if (!validId(id) || typeof username !== 'string' || !username.trim()) {
        throw new Error('Unexpected sign-in response.');
      }
      return { id, username };
    },
    async menu(signal) {
      const { data } = await request('GET', '/menu', undefined, signal);
      if (!Array.isArray(data)) throw new Error('Unexpected menu response.');
      return data.filter((item) => item && validId(item.id) && typeof item.name === 'string')
        .map(({ id, name, img, price }) => ({ id, name, img, price }));
    },
    async product(id, signal) {
      if (!validId(id)) throw new Error('Invalid product.');
      const { data } = await request('GET', '/menu/' + id, undefined, signal);
      if (!data || typeof data.name !== 'string') throw new Error('Unexpected product response.');
      return data;
    },
    async order(id, userId, quantity, signal) {
      if (!validId(id) || !validId(userId) || !Number.isSafeInteger(quantity) || quantity < 1) {
        throw new Error('A signed-in user and a positive quantity are required.');
      }
      await request('POST', '/menu/' + id + '/order', { userId, quantity }, signal);
    },
    async feedback(data, signal) {
      const response = await request('POST', '/feedback', data, signal);
      return response.status === 200;
    },
  };
}

module.exports = { createMobileApi, resolveApiBase };
