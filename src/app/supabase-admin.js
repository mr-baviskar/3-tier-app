/**
 * Server-only Supabase helpers.
 *
 * Two responsibilities:
 *   1. Verify a caller's JWT (auth) against GoTrue with the anon key.
 *   2. Read/write per-user rows and delete accounts with the service-role key.
 *
 * The service-role key never leaves the server. When Supabase is not fully
 * configured the module degrades to an in-memory store so the app remains
 * usable — clearly a demo path, never presented as durable storage.
 */
import { config, hasServiceRole, hasSupabaseConfig } from './config.js';
import { logger } from './logger.js';

const timeoutMs = 8_000;

function baseUrl() {
  return config.supabase.url.replace(/\/+$/, '');
}

async function timedFetch(url, init) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Verify a user access token with GoTrue. Returns a minimal user record, or
 * `null` when the token is missing/expired/invalid.
 */
export async function verifyAccessToken(token) {
  if (!hasSupabaseConfig() || !token) return null;
  try {
    const res = await timedFetch(`${baseUrl()}/auth/v1/user`, {
      headers: {
        apikey: config.supabase.anonKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const user = await res.json();
    if (!user?.id) return null;
    return { id: user.id, email: user.email ?? null };
  } catch (err) {
    logger.warn({ err: err.message }, 'supabase token verification failed');
    return null;
  }
}

// --- per-user AWS connection storage -------------------------------------

const memory = new Map();

function adminHeaders(extra = {}) {
  return {
    apikey: config.supabase.serviceRoleKey,
    Authorization: `Bearer ${config.supabase.serviceRoleKey}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

function tableUrl(query = '') {
  return `${baseUrl()}/rest/v1/aws_connections${query}`;
}

/**
 * Read the caller's AWS connection. Returns `null` when none is stored.
 * Falls back to the in-memory store (and vice-versa) so a transient Supabase
 * outage never breaks the page.
 */
export async function getConnection(userId) {
  if (hasServiceRole()) {
    try {
      const res = await timedFetch(tableUrl(`?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`), {
        headers: adminHeaders(),
      });
      if (res.ok) {
        const rows = await res.json();
        return rows[0] ?? null;
      }
      logger.warn({ status: res.status }, 'supabase getConnection failed — using memory store');
    } catch (err) {
      logger.warn({ err: err.message }, 'supabase getConnection error — using memory store');
    }
  }
  return memory.get(userId) ?? null;
}

/** Insert or replace the caller's AWS connection row. */
export async function saveConnection(userId, record) {
  const row = { user_id: userId, ...record, updated_at: new Date().toISOString() };
  memory.set(userId, row);
  if (!hasServiceRole()) return row;
  try {
    const res = await timedFetch(tableUrl('?on_conflict=user_id'), {
      method: 'POST',
      headers: adminHeaders({ Prefer: 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      logger.warn({ status: res.status }, 'supabase saveConnection failed — kept in memory');
      return row;
    }
    const rows = await res.json();
    return rows[0] ?? row;
  } catch (err) {
    logger.warn({ err: err.message }, 'supabase saveConnection error — kept in memory');
    return row;
  }
}

/** Delete the caller's AWS connection row. */
export async function deleteConnection(userId) {
  memory.delete(userId);
  if (!hasServiceRole()) return;
  try {
    const res = await timedFetch(tableUrl(`?user_id=eq.${encodeURIComponent(userId)}`), {
      method: 'DELETE',
      headers: adminHeaders(),
    });
    if (!res.ok) logger.warn({ status: res.status }, 'supabase deleteConnection failed');
  } catch (err) {
    logger.warn({ err: err.message }, 'supabase deleteConnection error');
  }
}

/**
 * Delete the auth user entirely (service role only). Rows cascade via the
 * foreign key in supabase/migrations/0001_init.sql.
 */
export async function deleteAuthUser(userId) {
  memory.delete(userId);
  if (!hasServiceRole()) {
    throw new Error('Account deletion requires the Supabase service-role key (SUPABASE_SERVICE_ROLE_KEY).');
  }
  const res = await timedFetch(`${baseUrl()}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: adminHeaders(),
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Supabase user deletion failed with status ${res.status}`);
  }
}
