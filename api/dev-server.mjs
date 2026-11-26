/**
 * Local brokers API for Expo web proofs (port 8787).
 * Uses the same handlers as Vercel /api/* (via _handlers + catch-all map).
 * Optional: BROKER_API_URL env (never put passwords on argv).
 */
import http from 'http';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const catchAll = require(path.join(__dirname, '[...path].js'));

const PORT = Number(process.env.BROKERS_DEV_PORT || 8787);

function dispatch(req, fakeRes, apiPath) {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const suffix = apiPath.replace(/^\/api\/?/, '');
  req.url = `/api/${suffix}${url.search}`;
  req.query = { path: suffix.split('/').filter(Boolean) };
  return catchAll(req, fakeRes);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const fakeRes = {
    statusCode: 200,
    setHeader: (k, v) => res.setHeader(k, v),
    end: (body) => {
      res.statusCode = fakeRes.statusCode;
      res.end(body);
    },
  };

  try {
    const p = url.pathname;
    const map = [
      ['/api/brokers', '/api/brokers'],
      ['/brokers', '/api/brokers'],
      ['/api/brokers/connect', '/api/brokers/connect'],
      ['/brokers/connect', '/api/brokers/connect'],
      ['/api/brokers/health', '/api/brokers/health'],
      ['/brokers/health', '/api/brokers/health'],
      ['/api/brokers/account', '/api/brokers/account'],
      ['/brokers/account', '/api/brokers/account'],
      ['/api/brokers/order', '/api/brokers/order'],
      ['/brokers/order', '/api/brokers/order'],
      ['/api/brokers/symbols', '/api/brokers/symbols'],
      ['/brokers/symbols', '/api/brokers/symbols'],
      ['/api/scan', '/api/scan'],
      ['/scan', '/api/scan'],
      ['/api/scan/status', '/api/scan/status'],
      ['/scan/status', '/api/scan/status'],
      ['/api/scan/auto', '/api/scan/auto'],
      ['/scan/auto', '/api/scan/auto'],
    ];
    for (const [from, to] of map) {
      if (p === from) {
        await dispatch(req, fakeRes, to);
        return;
      }
    }
    if (p === '/health') {
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          ok: true,
          upstreamConfigured: Boolean(process.env.BROKER_API_URL),
        }),
      );
      return;
    }
    // Generic /api/* for local portal testing
    if (p.startsWith('/api/')) {
      await dispatch(req, fakeRes, p);
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Not found' }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Server error' }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[brokers-api] listening on http://127.0.0.1:${PORT}`);
  console.log(`[brokers-api] catch-all handlers under api/_handlers`);
});
