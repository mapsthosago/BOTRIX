/**
 * Local brokers API for Expo web proofs (port 8787).
 * Same gateway as Vercel: api/go.js + server/handlers.
 */
import http from 'http';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gateway = require(path.join(__dirname, 'go.js'));

const PORT = Number(process.env.BROKERS_DEV_PORT || 8787);

function dispatch(req, fakeRes, apiPath) {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const suffix = apiPath.replace(/^\/api\/?/, '');
  req.url = `/api/go?__path=${encodeURIComponent(suffix)}${url.search ? '&' + url.search.slice(1) : ''}`;
  req.query = { __path: suffix };
  return gateway(req, fakeRes);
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
    if (p.startsWith('/api/') || p.startsWith('/brokers') || p.startsWith('/scan')) {
      const apiPath = p.startsWith('/api/') ? p : `/api${p}`;
      await dispatch(req, fakeRes, apiPath);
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
});
