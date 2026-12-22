/// <reference types="vite/client" />

/**
 * Environment variables consumed by the SPA. Both the Vite (`VITE_*`) and the
 * Next.js-style (`NEXT_PUBLIC_*`) names from the brief are supported so the
 * documented `.env.example` works unchanged.
 */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly NEXT_PUBLIC_SUPABASE_URL?: string;
  readonly NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  readonly NEXT_PUBLIC_APP_URL?: string;
}
