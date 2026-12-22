/**
 * Single reader for public (client-exposed) configuration. Only variables that
 * are safe to ship to the browser live here — never a service-role key, an AWS
 * secret, or the External ID.
 */
function read(...keys: string[]): string {
  const source = import.meta.env as unknown as Record<string, string | undefined>;
  for (const key of keys) {
    const value = source[key];
    if (value && value.trim()) return value.trim();
  }
  return '';
}

export const env = {
  apiBaseUrl: read('VITE_API_BASE_URL'),
  supabaseUrl: read('VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'),
  supabaseAnonKey: read('VITE_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  appUrl: read('NEXT_PUBLIC_APP_URL', 'VITE_APP_URL') || (typeof window !== 'undefined' ? window.location.origin : ''),
} as const;
