/**
 * Biohost: prefer BIOHOST_* secrets so we never bake Lumo host env by accident.
 * Set BIOHOST_USE_SUPABASE=1 to inject URL/anon into Expo extra.
 */
function normalizeSupabaseUrl(raw) {
  let url = String(raw || '')
    .trim()
    .replace(/\/+$/, '');
  if (!url) return '';
  url = url.replace(/\/rest\/v1$/i, '').replace(/\/rest$/i, '');
  return url.replace(/\/+$/, '');
}

module.exports = ({ config }) => {
  const allow =
    String(process.env.BIOHOST_USE_SUPABASE || '').trim() === '1';
  const supabaseUrl = allow
    ? normalizeSupabaseUrl(
        process.env.BIOHOST_SUPABASE_URL ||
          process.env.SUPABASE_URL ||
          process.env.EXPO_PUBLIC_SUPABASE_URL ||
          '',
      )
    : '';
  const supabaseAnonKey = allow
    ? process.env.BIOHOST_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
      ''
    : '';

  return {
    ...config,
    extra: {
      ...(config.extra || {}),
      publicWebPath: '/biohost',
      supabaseUrl: supabaseUrl || undefined,
      supabaseAnonKey: supabaseAnonKey || undefined,
      biohostUseSupabase: allow,
    },
  };
};
