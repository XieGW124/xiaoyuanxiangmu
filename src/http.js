const { HttpError } = require('./utils/errors');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-User-Id, Idempotency-Key'
};

function requestId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function send(res, status, payload) {
  const body = JSON.stringify({ ...payload, requestId: requestId() });
  res.writeHead(status, {
    ...CORS_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function ok(res, data = null, message = 'ok') {
  send(res, 200, { code: 0, message, data });
}

function accepted(res, data = null, message = 'accepted') {
  send(res, 202, { code: 0, message, data });
}

function fail(res, error) {
  if (error instanceof HttpError) {
    send(res, error.status, { code: error.code, message: error.message, data: null });
    return;
  }
  if (error && error.code && error.status) {
    send(res, error.status, { code: error.code, message: error.message, data: null });
    return;
  }
  console.error('[unhandled]', error);
  send(res, 500, { code: 500001, message: '系统内部错误', data: null });
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new HttpError(400001, 400, '请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpError(400001, 400, '请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

module.exports = { ok, accepted, fail, readJson, CORS_HEADERS };
