#!/usr/bin/env node
/**
 * Create a NEW Supabase project named "biohost" via Management API.
 * Uses SUPABASE_ACCESS_TOKEN2 only. Never logs secret values.
 *
 * Usage: node scripts/create-biohost-project.mjs
 * Writes public ref to .biohost-project-ref (gitignored) and prints next secret names.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { readSupabaseAccessToken, secretStatus } from './supabase-env.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const token = readSupabaseAccessToken();
const status = secretStatus();
console.log('Secret names:', JSON.stringify(status));

if (!token) {
  console.error('SUPABASE_ACCESS_TOKEN2 missing — cannot create project.');
  process.exit(2);
}
if (!token.startsWith('sbp_') && !token.startsWith('eyJ')) {
  console.error(
    'SUPABASE_ACCESS_TOKEN2 is present but not a Management API token shape (expected sbp_…). Replace the Cursor secret value with a real token — do not paste into chat.',
  );
  process.exit(2);
}

async function api(method, pathName, body) {
  const res = await fetch(`https://api.supabase.com${pathName}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: 'non-json' };
  }
  return { ok: res.ok, status: res.status, json };
}

const orgs = await api('GET', '/v1/organizations');
if (!orgs.ok) {
  console.error(`organizations HTTP ${orgs.status}`);
  process.exit(1);
}
const orgList = Array.isArray(orgs.json) ? orgs.json : [];
if (!orgList.length) {
  console.error('No organizations visible to TOKEN2.');
  process.exit(1);
}
for (const o of orgList) {
  console.log(
    `ORG id=${o.id} name=${o.name || '?'} slug=${o.slug || '?'}`,
  );
}
const org = orgList[0];

const projects = await api('GET', '/v1/projects');
if (projects.ok && Array.isArray(projects.json)) {
  for (const p of projects.json) {
    console.log(
      `EXISTING_PROJECT id=${p.id} name=${p.name} status=${p.status}`,
    );
    if (String(p.name || '').toLowerCase() === 'biohost') {
      console.log(`Reuse existing biohost project ref=${p.id}`);
      fs.writeFileSync(path.join(root, '.biohost-project-ref'), p.id, 'utf8');
      console.log(
        `Public URL host will be: https://${p.id}.supabase.co`,
      );
      process.exit(0);
    }
  }
}

const dbPass = crypto.randomBytes(18).toString('base64url');
const created = await api('POST', '/v1/projects', {
  name: 'biohost',
  organization_id: org.id,
  region: 'eu-west-1',
  db_pass: dbPass,
  plan: 'free',
});
if (!created.ok) {
  console.error(
    `create project HTTP ${created.status} msg=${created.json?.message || created.json?.error || 'n/a'}`,
  );
  process.exit(1);
}
const ref = created.json?.id;
console.log(
  `CREATED name=${created.json?.name} ref=${ref} region=${created.json?.region} status=${created.json?.status}`,
);
console.log(`Public URL host: https://${ref}.supabase.co`);
fs.writeFileSync(path.join(root, '.biohost-project-ref'), ref || '', 'utf8');
console.log(
  'Next: wait until ACTIVE_HEALTHY, then save BIOHOST_SUPABASE_URL / BIOHOST_SUPABASE_ANON_KEY / BIOHOST_SUPABASE_SERVICE_ROLE_KEY into Cursor secrets (Dashboard → Secrets). Never paste values into chat.',
);
