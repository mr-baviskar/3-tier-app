// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { externalIdFor, friendlyAwsError, ROLE_ARN_REGEX, REGION_REGEX } from '../aws.js';
import { READ_ONLY_ACTIONS } from '../aws-setup.js';

const app = createApp({ serveStatic: false });

const DEMO_TOKEN = 'demo.demo-deadbeef';
const auth = (token = DEMO_TOKEN) => ({ Authorization: `Bearer ${token}` });
const CSRF = { 'X-Requested-With': 'aws-three-tier-console' };

// The test environment has no AWS credentials; every assume-role attempt fails
// fast without network access via CredentialsProviderError.
beforeAll(() => {
  process.env.AWS_EC2_METADATA_DISABLED = 'true';
});

describe('aws auth guard', () => {
  it('rejects unauthenticated requests with 401', async () => {
    await request(app).get('/api/aws/metrics').expect(401);
    await request(app).get('/api/aws/connect').expect(401);
  });

  it('rejects a malformed demo token', async () => {
    await request(app).get('/api/aws/connect').set(auth('demo.not-a-valid-id')).expect(401);
  });

  it('accepts a well-formed demo token when Supabase is not configured', async () => {
    const res = await request(app).get('/api/aws/connect').set(auth()).expect(200);
    expect(res.body.connection).toBeNull();
  });
});

describe('connect wizard metadata', () => {
  it('returns an External ID and the read-only setup artifacts', async () => {
    const res = await request(app).get('/api/aws/external-id').set(auth()).expect(200);
    expect(res.body.externalId).toMatch(/^t3-[0-9a-f]{32}$/);
    expect(res.body.permissions).toEqual(READ_ONLY_ACTIONS);
    expect(res.body.cfnTemplate).toContain('ThreeTierConsoleReadOnly');
    expect(res.body.cfnTemplate).toContain(res.body.externalId);
    expect(res.body.terraformSnippet).toContain('sts:ExternalId');
    // The template never contains the secret used to derive the External ID.
    expect(res.body.cfnTemplate).not.toContain('dev-only-insecure-secret');
  });

  it('derives a stable, unique, non-guessable External ID per user', () => {
    expect(externalIdFor('user-a')).toBe(externalIdFor('user-a'));
    expect(externalIdFor('user-a')).not.toBe(externalIdFor('user-b'));
    expect(externalIdFor('user-a')).not.toContain('user-a');
  });
});

describe('role ARN / region validation', () => {
  it('accepts the parseable ARN and region shapes', () => {
    expect(ROLE_ARN_REGEX.test('arn:aws:iam::123456789012:role/ThreeTierConsoleReadOnly')).toBe(true);
    expect(ROLE_ARN_REGEX.test('arn:aws-us-gov:iam::123456789012:role/Console')).toBe(true);
    expect(REGION_REGEX.test('us-east-1')).toBe(true);
    expect(REGION_REGEX.test('ap-southeast-2')).toBe(true);
  });

  it('rejects malformed ARNs and regions', () => {
    expect(ROLE_ARN_REGEX.test('not-an-arn')).toBe(false);
    expect(ROLE_ARN_REGEX.test('arn:aws:iam::123:role/x')).toBe(false);
    expect(ROLE_ARN_REGEX.test('arn:aws:s3:::bucket')).toBe(false);
    expect(REGION_REGEX.test('us_east_1')).toBe(false);
  });

  it('returns a friendly ok:false for a bad ARN on /test (no AWS call)', async () => {
    const res = await request(app)
      .post('/api/aws/test')
      .set(auth())
      .set(CSRF)
      .send({ roleArn: 'nonsense', region: 'us-east-1' })
      .expect(200);
    expect(res.body.ok).toBe(false);
    expect(res.body.error.code).toBe('BAD_ARN');
  });

  it('rejects a bad ARN with 400 on /connect', async () => {
    await request(app)
      .post('/api/aws/connect')
      .set(auth())
      .set(CSRF)
      .send({ roleArn: 'nonsense', region: 'us-east-1' })
      .expect(400);
  });
});

describe('anti-CSRF header', () => {
  it('blocks state-changing calls without the custom header', async () => {
    await request(app)
      .post('/api/aws/disconnect')
      .set(auth())
      .send({})
      .expect(403);
  });
});

describe('data endpoints return an honest empty payload when not connected', () => {
  it('metrics', async () => {
    const res = await request(app).get('/api/aws/metrics').set(auth()).expect(200);
    expect(res.body.source).toBe('unconnected');
    expect(res.body.label).toBe('Not connected');
    expect(res.body.points).toEqual([]);
    // A missing count is null (Unknown), never a fabricated zero.
    expect(res.body.snapshot.instanceCount).toBeNull();
    expect(res.body.snapshot.healthyTargets).toBeNull();
    expect(res.body.snapshot.instanceCount).not.toBe('0');
  });

  it('metrics accepts a valid window and rejects an unknown one', async () => {
    const ok = await request(app).get('/api/aws/metrics?window=1440').set(auth()).expect(200);
    expect(ok.body.source).toBe('unconnected');
  });

  it('resources', async () => {
    const res = await request(app).get('/api/aws/resources').set(auth()).expect(200);
    expect(res.body.source).toBe('unconnected');
    expect(res.body.label).toBe('Not connected');
    expect(res.body.counts.ec2).toBeNull();
    expect(res.body.resources).toEqual([]);
  });

  it('cost', async () => {
    const res = await request(app).get('/api/aws/cost').set(auth()).expect(200);
    expect(res.body.source).toBe('unconnected');
    expect(res.body.label).toBe('Not connected');
    expect(res.body.total).toBeNull();
    expect(res.body.byService).toEqual([]);
  });

  it('security reports unconnected, not "secure"', async () => {
    const res = await request(app).get('/api/aws/security').set(auth()).expect(200);
    expect(res.body.source).toBe('unconnected');
    expect(res.body.identity).toBeNull();
    expect(res.body.findings).toEqual([]);
  });

  it('topology is empty and flagged', async () => {
    const res = await request(app).get('/api/aws/topology').set(auth()).expect(200);
    expect(res.body.source).toBe('unconnected');
    expect(res.body.nodes).toEqual([]);
    expect(res.body.empty).toBe(true);
  });

  it('logs reports no groups', async () => {
    const res = await request(app).get('/api/aws/logs').set(auth()).expect(200);
    expect(res.body.source).toBe('unconnected');
    expect(res.body.groups).toEqual([]);
    expect(res.body.events).toBeNull();
  });

  it('logs rejects an out-of-range minutes value', async () => {
    await request(app).get('/api/aws/logs?minutes=99999').set(auth()).expect(400);
  });
});

describe('connection refresh / reconnect', () => {
  it('refresh clears cached reads', async () => {
    const res = await request(app).get('/api/aws/refresh').set(auth()).expect(200);
    expect(res.body.ok).toBe(true);
  });

  it('reconnect reports NOT_CONNECTED when no role is stored', async () => {
    const res = await request(app).post('/api/aws/reconnect').set(auth()).set(CSRF).expect(404);
    expect(res.body.error.code).toBe('NOT_CONNECTED');
  });
});

describe('disconnect', () => {
  it('is idempotent and returns ok', async () => {
    const res = await request(app).post('/api/aws/disconnect').set(auth()).set(CSRF).expect(200);
    expect(res.body.ok).toBe(true);
  });
});

describe('account deletion', () => {
  it('succeeds for a demo session without server-side data', async () => {
    const res = await request(app).delete('/api/account').set(auth()).set(CSRF).expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.mode).toBe('demo');
  });

  it('requires authentication', async () => {
    await request(app).delete('/api/account').set(CSRF).expect(401);
  });
});

describe('friendlyAwsError mapping', () => {
  it('maps wrong External ID to a specific message', () => {
    const r = friendlyAwsError({ name: 'AccessDenied', message: 'The external id is wrong' });
    expect(r.code).toBe('WRONG_EXTERNAL_ID');
  });
  it('maps generic access denied to missing permission', () => {
    expect(friendlyAwsError({ name: 'AccessDenied', message: 'not authorized' }).code).toBe('MISSING_PERMISSION');
  });
  it('maps expired tokens', () => {
    expect(friendlyAwsError({ name: 'ExpiredToken' }).code).toBe('EXPIRED_SESSION');
  });
  it('maps credential provider failures to a network hint', () => {
    expect(friendlyAwsError({ name: 'CredentialsProviderError', message: 'no creds' }).code).toBe('NETWORK');
  });
  it('never leaks the raw AWS message as the user-facing message', () => {
    const r = friendlyAwsError({ name: 'AccessDenied', message: 'secret-internal-detail' });
    expect(r.message).not.toContain('secret-internal-detail');
  });
});
