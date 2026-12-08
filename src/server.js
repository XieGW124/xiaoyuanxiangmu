const http = require('node:http');
const { getDb, DB_PATH } = require('./db');
const { handleRequest } = require('./router');

getDb();

const port = Number(process.env.PORT || 3000);
const server = http.createServer(handleRequest);

server.listen(port, () => {
  console.log(`[campus-club-api] listening on http://localhost:${port}`);
  console.log(`[campus-club-api] sqlite: ${DB_PATH}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
