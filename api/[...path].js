/**
 * Hobby plan allows ≤12 Serverless Functions. All /api/* routes dispatch
 * through this single catch-all so client URLs stay unchanged.
 * Implementations live in /server/handlers (not under /api) so they are not
 * counted as separate functions. Static requires keep Vercel NFT bundling.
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

function pathParts(req) {
  let parts = req.query && req.query.path;
  if (parts == null || parts === '') {
    const u = new URL(req.url || '/', 'http://localhost');
    const raw = u.pathname.replace(/^\/api\/?/, '');
    return raw.split('/').filter(Boolean);
  }
  if (Array.isArray(parts)) return parts.map(String).filter(Boolean);
  return String(parts)
    .split('/')
    .filter(Boolean);
}

module.exports = async function apiCatchAll(req, res) {
  const parts = pathParts(req);
  const key = parts.join('/');
  const handler = HANDLERS[key];
  if (!handler) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.end(JSON.stringify({ error: 'Not found', path: key }));
  }
  return handler(req, res);
};

/** Connect / scan proxies may need headroom; Hobby allows up to 60s. */
module.exports.config = { maxDuration: 60 };
