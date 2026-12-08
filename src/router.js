const { routes } = require('./routes');
const { buildContext } = require('./context');
const { fail, readJson, CORS_HEADERS } = require('./http');
const { HttpError, Errors } = require('./utils/errors');

function matchRoute(method, pathname) {
  for (const item of routes) {
    if (item.method !== method) continue;
    const match = item.regex.exec(pathname);
    if (!match) continue;
    const params = {};
    item.keys.forEach((key, index) => {
      params[key] = decodeURIComponent(match[index + 1]);
    });
    return { item, params };
  }
  return null;
}

async function handleRequest(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  const url = new URL(req.url, 'http://localhost');
  const matched = matchRoute(req.method, url.pathname);

  if (!matched) {
    fail(res, new HttpError(404001, 404, '接口不存在'));
    return;
  }

  try {
    req.params = matched.params;
    req.query = Object.fromEntries(url.searchParams.entries());
    req.body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readJson(req) : {};

    const ctx = matched.item.options.public ? {} : buildContext(req);
    await matched.item.handler(req, res, ctx);
  } catch (error) {
    fail(res, error || Errors.internal());
  }
}

module.exports = { handleRequest };
