/**
 * Hobby ≤12 functions: single entry. vercel.json rewrites
 * `/api/:path+` → `/api/go?__path=:path+` so nested routes
 * (licenses/status, brokers/connect, …) reach this handler.
 * Implementations in /server/handlers (not counted as functions).
 */
const HANDLERS = {
  brokers: require('../server/handlers/brokers/index.js'),
  'brokers/connect': require('../server/handlers/brokers/connect.js'),
  'brokers/health': require('../server/handlers/brokers/health.js'),
  'brokers/account': require('../server/handlers/brokers/account.js'),
  'brokers/order': require('../server/handlers/brokers/order.js'),
  'brokers/symbols': require('../server/handlers/brokers/symbols.js'),
  'eas/get': require('../server/handlers/eas/get.js'),
  'eas/list': require('../server/handlers/eas/list.js'),
  'eas/put': require('../server/handlers/eas/put.js'),
  'licenses/activate': require('../server/handlers/licenses/activate.js'),
  'licenses/challenge': require('../server/handlers/licenses/challenge.js'),
  'licenses/delete': require('../server/handlers/licenses/delete.js'),
  'licenses/list': require('../server/handlers/licenses/list.js'),
  'licenses/lookup': require('../server/handlers/licenses/lookup.js'),
  'licenses/put': require('../server/handlers/licenses/put.js'),
  'licenses/status': require('../server/handlers/licenses/status.js'),
  'licenses/validate': require('../server/handlers/licenses/validate.js'),
  'mentors/get': require('../server/handlers/mentors/get.js'),
  'mentors/list': require('../server/handlers/mentors/list.js'),
  'mentors/register': require('../server/handlers/mentors/register.js'),
  'mentors/set-status': require('../server/handlers/mentors/set-status.js'),
  'public-config': require('../server/handlers/public-config.js'),
  scan: require('../server/handlers/scan/index.js'),
  'scan/auto': require('../server/handlers/scan/auto.js'),
  'scan/status': require('../server/handlers/scan/status.js'),
  'subscriptions/list': require('../server/handlers/subscriptions/list.js'),
  'subscriptions/set-status': require('../server/handlers/subscriptions/set-status.js'),
  'subscriptions/submit': require('../server/handlers/subscriptions/submit.js'),
};

function routeKey(req) {
  const u = new URL(req.url || '/', 'http://localhost');
  let raw =
    u.searchParams.get('__path') ||
    (req.query && (req.query.__path || req.query.path)) ||
    '';
  if (Array.isArray(raw)) raw = raw.filter(Boolean).join('/');
  raw = String(raw || '').replace(/^\/+/, '').replace(/\/+$/, '');
  if (raw) return raw;

  // Fallback: parse pathname (/api/go or /api/licenses/status)
  let pathname = u.pathname || '';
  pathname = pathname.replace(/^\/api\/go\/?/, '').replace(/^\/api\/?/, '');
  return pathname.split('/').filter(Boolean).join('/');
}

module.exports = async function apiGateway(req, res) {
  const key = routeKey(req);
  const handler = HANDLERS[key];
  if (!handler) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.end(JSON.stringify({ error: 'Not found', path: key }));
  }
  return handler(req, res);
};

module.exports.config = { maxDuration: 60 };
