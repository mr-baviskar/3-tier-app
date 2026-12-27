// @vitest-environment node
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { friendlyGithubError, githubConfigured, githubMeta, GITHUB_REPO_REGEX } from '../github.js';

const app = createApp({ serveStatic: false });

const DEMO_TOKEN = 'demo.demo-deadbeef';
const auth = (token = DEMO_TOKEN) => ({ Authorization: `Bearer ${token}` });

describe('github auth guard', () => {
  it('rejects unauthenticated requests with 401', async () => {
    await request(app).get('/api/github/status').expect(401);
    await request(app).get('/api/github/runs').expect(401);
  });
});

describe('github status', () => {
  it('reports the configured repository without contacting GitHub', async () => {
    const res = await request(app).get('/api/github/status').set(auth()).expect(200);
    expect(res.body.source).toBe('github');
    expect(typeof res.body.configured).toBe('boolean');
    // The default repository slug is valid; no token is configured in tests.
    expect(res.body.configured).toBe(true);
    expect(res.body.repo).toMatch(GITHUB_REPO_REGEX);
    expect(res.body.authenticated).toBe(false);
  });
});

describe('github query validation', () => {
  it('rejects a non-numeric workflow id before any network call', async () => {
    await request(app).get('/api/github/runs?workflow=abc').set(auth()).expect(400);
  });

  it('rejects a non-numeric run id for jobs', async () => {
    await request(app).get('/api/github/runs/not-a-number/jobs').set(auth()).expect(400);
  });
});

describe('github config + error mapping', () => {
  it('validates repository slugs', () => {
    expect(GITHUB_REPO_REGEX.test('mr-baviskar/3-tier-app')).toBe(true);
    expect(GITHUB_REPO_REGEX.test('owner/repo.name-1')).toBe(true);
    expect(GITHUB_REPO_REGEX.test('no-slash')).toBe(false);
    expect(GITHUB_REPO_REGEX.test('a/b/c')).toBe(false);
  });

  it('exposes the configured repo metadata safely', () => {
    expect(githubConfigured()).toBe(true);
    const meta = githubMeta();
    expect(meta.repo).toBe('mr-baviskar/3-tier-app');
    // The token itself is never surfaced.
    expect(JSON.stringify(meta)).not.toContain('token');
  });

  it('maps real GitHub failures to honest codes', () => {
    expect(friendlyGithubError({ status: 401 }).code).toBe('BAD_TOKEN');
    expect(friendlyGithubError({ status: 403 }).code).toBe('RATE_LIMITED');
    expect(friendlyGithubError({ status: 404 }).code).toBe('NOT_FOUND');
    expect(friendlyGithubError({ name: 'AbortError' }).code).toBe('TIMEOUT');
    expect(friendlyGithubError({}).code).toBe('NETWORK');
  });
});
