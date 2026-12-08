const store = new Map();
const TTL_MS = 5 * 60 * 1000;

function withIdempotency(key, fn) {
  if (!key) return fn();
  if (store.has(key)) return store.get(key);

  const result = fn();
  store.set(key, result);
  const timer = setTimeout(() => store.delete(key), TTL_MS);
  timer.unref();
  return result;
}

module.exports = { withIdempotency };
