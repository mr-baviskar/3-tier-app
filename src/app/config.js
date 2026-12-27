import { z } from 'zod';

/**
 * Centralised, validated configuration. Every value comes from the
 * environment — never from a request. A failed parse aborts startup so
 * misconfiguration is loud instead of silent.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8080),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:4173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),

  // Auth endpoints are gated far more tightly than the rest of the API. The
  // per-IP window is applied by express-rate-limit; the per-account lockout is
  // enforced separately so one attacker IP cannot lock out every account and a
  // distributed attack still cannot guess a single account's password.
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(600_000),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  AUTH_LOCKOUT_THRESHOLD: z.coerce.number().int().positive().default(5),
  AUTH_LOCKOUT_MS: z.coerce.number().int().positive().default(900_000),

  DB_HOST: z.string().default(''),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().default(''),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().default(''),
  DB_POOL_SIZE: z.coerce.number().int().positive().max(100).default(10),
  DB_CONNECT_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
  DB_SECRET_ARN: z.string().default(''),

  AWS_REGION: z.string().default('us-east-1'),
  // The app's own identity used to call sts:AssumeRole on the customer role.
  // The value is shown in the docs; the actual signing credentials come from the
  // standard AWS provider chain and are never accepted from a request.
  APP_AWS_ACCOUNT_ID: z.string().default(''),
  AWS_ROLE_ASSUMER_ARN: z.string().default(''),
  // Optional: host a copy of the CloudFormation template to enable one-click
  // quick-create. When empty the UI falls back to copy-paste.
  AWS_CFN_TEMPLATE_URL: z.string().default(''),

  // Supabase. URL + anon key verify user JWTs; the service-role key (server
  // only) is used for account deletion. When URL/key are absent the API runs in
  // demo auth mode and per-user data is kept in memory.
  SUPABASE_URL: z.string().default(''),
  SUPABASE_ANON_KEY: z.string().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(''),

  // Secret used to derive a stable, unique External ID per user (HMAC). A
  // default is provided for local use only; set a real secret in prod.
  RATE_LIMIT_SECRET: z.string().default('dev-only-insecure-secret'),

  // GitHub Actions (read-only). The repository whose workflow runs power the
  // Deployments page. Public repositories need no token; a token raises the
  // rate limit and unlocks runs for private repos. Nothing is fabricated when
  // this is unreachable — the page reports the real error.
  GITHUB_REPO: z.string().default('mr-baviskar/3-tier-app'),
  GITHUB_TOKEN: z.string().default(''),
  GITHUB_WORKFLOW_REF: z.string().default(''),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

export const config = Object.freeze({
  ...env,
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  corsOrigins: env.CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  auth: {
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
    max: env.AUTH_RATE_LIMIT_MAX,
    lockoutThreshold: env.AUTH_LOCKOUT_THRESHOLD,
    lockoutMs: env.AUTH_LOCKOUT_MS,
  },
  db: {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    poolSize: env.DB_POOL_SIZE,
    connectTimeoutMs: env.DB_CONNECT_TIMEOUT_MS,
    secretArn: env.DB_SECRET_ARN,
  },
  aws: {
    region: env.AWS_REGION,
    appAccountId: env.APP_AWS_ACCOUNT_ID,
    roleAssumerArn: env.AWS_ROLE_ASSUMER_ARN,
    cfnTemplateUrl: env.AWS_CFN_TEMPLATE_URL,
  },
  supabase: {
    url: env.SUPABASE_URL,
    anonKey: env.SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  },
  github: {
    repo: env.GITHUB_REPO,
    token: env.GITHUB_TOKEN,
    ref: env.GITHUB_WORKFLOW_REF,
  },
  rateLimitSecret: env.RATE_LIMIT_SECRET,
});

export function hasSupabaseConfig() {
  return Boolean(config.supabase.url && config.supabase.anonKey);
}

export function hasServiceRole() {
  return Boolean(config.supabase.url && config.supabase.serviceRoleKey);
}

export function hasDatabaseConfig() {
  return Boolean(config.db.host || config.db.secretArn);
}
