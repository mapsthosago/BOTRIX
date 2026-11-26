/**
 * Biohost Supabase env helpers — prefer BIOHOST_* names so this clone never
 * silently reuses Lumo Edge Pro secrets from the same agent VM.
 * Values are never logged.
 */

export function normalizeSupabaseUrl(raw) {
  let url = (raw || '').trim().replace(/\/+$/, '');
  if (!url) return '';
  url = url.replace(/\/rest\/v1$/i, '').replace(/\/rest$/i, '');
  return url.replace(/\/+$/, '');
}

export function readSupabaseUrl() {
  return normalizeSupabaseUrl(
    process.env.BIOHOST_SUPABASE_URL ||
      process.env.SUPABASE_URL ||
      process.env.EXPO_PUBLIC_SUPABASE_URL ||
      '',
  );
}

export function readSupabaseAnonKey() {
  return (
    process.env.BIOHOST_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();
}

export function readSupabaseServiceRoleKey() {
  return (
    process.env.BIOHOST_SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.supabase ||
    ''
  ).trim();
}

/** Management API token — Biohost uses TOKEN2 only (TOKEN1 is another app). */
export function readSupabaseAccessToken() {
  return (
    process.env.SUPABASE_ACCESS_TOKEN2 ||
    process.env.BIOHOST_SUPABASE_ACCESS_TOKEN ||
    ''
  ).trim();
}

export function secretStatus() {
  const rawUrl = (
    process.env.BIOHOST_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    process.env.EXPO_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();
  const url = Boolean(readSupabaseUrl());
  const anon = Boolean(readSupabaseAnonKey());
  const serviceCanonical = Boolean(
    (
      process.env.BIOHOST_SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      ''
    ).trim(),
  );
  const serviceAlias = Boolean((process.env.supabase || '').trim());
  const token2 = Boolean((process.env.SUPABASE_ACCESS_TOKEN2 || '').trim());
  const token2Shape = (() => {
    const t = (process.env.SUPABASE_ACCESS_TOKEN2 || '').trim();
    if (!t) return 'absent';
    if (t.startsWith('sbp_')) return 'sbp';
    if (t.startsWith('eyJ')) return 'jwt';
    if (/\s/.test(t) || [...t].some((c) => c.charCodeAt(0) > 127)) return 'prose';
    return 'other';
  })();
  const strippedRestPath = /\/rest(\/v1)?\/?$/i.test(rawUrl.replace(/\/+$/, ''));
  const usingBiohostPrefixed = Boolean(
    (process.env.BIOHOST_SUPABASE_URL || '').trim() ||
      (process.env.BIOHOST_SUPABASE_ANON_KEY || '').trim() ||
      (process.env.BIOHOST_SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  );
  return {
    BIOHOST_SUPABASE_URL: (process.env.BIOHOST_SUPABASE_URL || '').trim()
      ? 'SET'
      : 'MISSING',
    BIOHOST_SUPABASE_ANON_KEY: (process.env.BIOHOST_SUPABASE_ANON_KEY || '')
      .trim()
      ? 'SET'
      : 'MISSING',
    BIOHOST_SUPABASE_SERVICE_ROLE_KEY: (
      process.env.BIOHOST_SUPABASE_SERVICE_ROLE_KEY || ''
    ).trim()
      ? 'SET'
      : 'MISSING',
    SUPABASE_URL: url ? 'SET' : 'MISSING',
    SUPABASE_ANON_KEY: anon ? 'SET' : 'MISSING',
    SUPABASE_SERVICE_ROLE_KEY: serviceCanonical
      ? 'SET'
      : serviceAlias
        ? 'ALIAS(supabase)'
        : 'MISSING',
    SUPABASE_ACCESS_TOKEN2: token2 ? `SET(${token2Shape})` : 'MISSING',
    usingBiohostPrefixed,
    urlHadRestPath: strippedRestPath,
    readyForClient: url && anon,
    readyForApply: url && (serviceCanonical || serviceAlias),
  };
}
