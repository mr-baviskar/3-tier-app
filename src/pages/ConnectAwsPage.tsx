import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Undo2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { CodeBlock } from '@/components/common/CodeBlock';
import { CopyButton } from '@/components/common/CopyButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { ErrorState } from '@/components/common/EmptyState';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAwsConnection, useAwsSetup } from '@/hooks/useAws';
import { useAuth } from '@/lib/auth';
import { awsApi, AwsApiError, type AwsTestResult } from '@/lib/aws';
import { connectSchema, fieldErrors } from '@/lib/validation';
import { cn } from '@/lib/utils';

const STEPS = [
  { id: 1, title: 'Why connect', icon: ShieldCheck },
  { id: 2, title: 'External ID', icon: KeyRound },
  { id: 3, title: 'Create the role', icon: Lock },
  { id: 4, title: 'Paste & test', icon: CheckCircle2 },
] as const;

const PERMISSION_GROUPS: { service: string; detail: string }[] = [
  { service: 'CloudWatch', detail: 'Read metric data for EC2 (CPU, network) and alarms.' },
  { service: 'EC2', detail: 'Describe instances, tags and instance status.' },
  { service: 'Auto Scaling', detail: 'Describe groups and instance membership.' },
  { service: 'Elastic Load Balancing', detail: 'Describe load balancers, target groups and health.' },
  { service: 'RDS', detail: 'Describe DB instances and clusters.' },
  { service: 'Cost Explorer', detail: 'Read cost and usage for the last 30 days.' },
  { service: 'STS', detail: 'GetCallerIdentity only — used to verify the role.' },
];

export default function ConnectAwsPage() {
  const { getAccessToken } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setup = useAwsSetup();
  const connection = useAwsConnection();

  const [step, setStep] = useState(1);
  const [roleArn, setRoleArn] = useState('');
  const [region, setRegion] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [testing, setTesting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [testResult, setTestResult] = useState<AwsTestResult | null>(null);

  useEffect(() => {
    document.title = 'Connect AWS · Three-Tier Console';
  }, []);

  // Default the region from the server config once the setup loads.
  useEffect(() => {
    if (setup.data && !region) setRegion(setup.data.region);
  }, [setup.data, region]);

  const alreadyConnected = connection.data?.status === 'connected';
  const needsReconnect = connection.data && connection.data.status !== 'connected';

  const regionOptions = useMemo(
    () => ['us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-south-1', 'ap-southeast-1', 'ap-southeast-2'],
    [],
  );

  /** Validate a single field on blur so an error shows before the user tests. */
  function checkField(name: 'roleArn' | 'region') {
    const value = name === 'roleArn' ? roleArn : region;
    if (!value.trim()) return;
    const result = connectSchema.shape[name].safeParse(value);
    setErrors((prev) => ({ ...prev, [name]: result.success ? '' : result.error.issues[0].message }));
  }

  async function onTest() {
    const parsed = connectSchema.safeParse({ roleArn, region });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setTesting(true);
    setTestResult(null);
    try {
      const result = await awsApi.test(await getAccessToken(), parsed.data);
      setTestResult(result);
      if (result.ok) toast.success('Role is reachable');
    } catch (err) {
      setTestResult({ ok: false, error: { code: 'ERROR', message: err instanceof Error ? err.message : 'Test failed' } });
    } finally {
      setTesting(false);
    }
  }

  async function onConnect() {
    const parsed = connectSchema.safeParse({ roleArn, region });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setConnecting(true);
    try {
      await awsApi.connect(await getAccessToken(), parsed.data);
      await queryClient.invalidateQueries({ queryKey: ['aws'] });
      toast.success('AWS account connected');
      navigate('/dashboard');
    } catch (err) {
      const message =
        err instanceof AwsApiError ? err.message : err instanceof Error ? err.message : 'Connection failed';
      setTestResult({ ok: false, error: { code: 'CONNECT_FAILED', message } });
      toast.error(message);
    } finally {
      setConnecting(false);
    }
  }

  if (setup.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (setup.isError) {
    return (
      <ErrorState
        title="Could not prepare the connection wizard"
        description={(setup.error as Error).message}
        onRetry={() => setup.refetch()}
      />
    );
  }

  const data = setup.data!;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Connect your AWS account"
        description="Grant read-only access with a cross-account IAM role and a unique External ID. No access keys are ever created or stored."
        actions={
          <Link to="/docs/aws" className="text-sm font-medium text-brand hover:underline focus-ring">
            Setup guide
          </Link>
        }
      />

      {alreadyConnected && connection.data && (
        <Card className="border-success/30 bg-success/5">
          <CardContent className="flex flex-wrap items-center gap-3 text-sm">
            <Badge tone="success" dot>
              Connected
            </Badge>
            <span className="text-fg">
              Account {connection.data.accountId} · {connection.data.region}
            </span>
            <Button variant="outline" size="sm" className="ml-auto" onClick={() => navigate('/dashboard')}>
              Go to dashboard
            </Button>
          </CardContent>
        </Card>
      )}

      {needsReconnect && (
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="text-sm text-warning">
            Your connection is marked <strong>{connection.data?.status}</strong>. Re-run the steps below to reconnect.
          </CardContent>
        </Card>
      )}

      {/* Stepper */}
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Setup steps">
        {STEPS.map((s) => {
          const active = s.id === step;
          const done = s.id < step;
          return (
            <li key={s.id}>
              <button
                onClick={() => setStep(s.id)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md border p-3 text-left text-sm transition duration-fast focus-ring',
                  active ? 'border-brand bg-brand/5 text-fg' : 'border-border bg-surface text-muted hover:text-fg',
                )}
                aria-current={active ? 'step' : undefined}
              >
                <span
                  className={cn(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold',
                    done ? 'bg-success text-white' : active ? 'bg-brand text-brand-fg' : 'bg-surface-2 text-muted',
                  )}
                  aria-hidden
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : s.id}
                </span>
                <span className="truncate font-medium">{s.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <Card>
        <CardHeader>
          <CardTitle>
            Step {step} · {STEPS[step - 1].title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                The console never asks for an access key or secret. Instead you create an IAM role in <em>your</em>{' '}
                account that trusts the console&apos;s account and requires a unique External ID. The console assumes
                that role for short-lived sessions.
              </p>
              <ul className="grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Lock, title: 'No access keys', body: 'Nothing long-lived to copy, store or leak.' },
                  { icon: ShieldCheck, title: 'Read-only', body: 'Only Describe/Get/List calls — no writes, ever.' },
                  { icon: Undo2, title: 'Revocable', body: 'Delete the role or the stack to revoke instantly.' },
                ].map((f) => (
                  <li key={f.title} className="rounded-lg border border-border bg-surface-2/40 p-4">
                    <f.icon className="h-5 w-5 text-brand" aria-hidden />
                    <p className="mt-2 text-sm font-medium text-fg">{f.title}</p>
                    <p className="mt-0.5 text-sm text-muted">{f.body}</p>
                  </li>
                ))}
              </ul>
              <div>
                <p className="mb-2 text-sm font-medium text-fg">What the role allows the console to read</p>
                <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
                  {PERMISSION_GROUPS.map((p) => (
                    <li key={p.service} className="flex flex-col gap-0.5 px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:gap-3">
                      <span className="w-44 shrink-0 font-medium text-fg">{p.service}</span>
                      <span className="text-muted">{p.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                This External ID is unique to your account and is required by the trust policy. It prevents the
                &ldquo;confused deputy&rdquo; problem: another AWS account cannot impersonate your role.
              </p>
              <div className="flex flex-col gap-2 rounded-md border border-border bg-surface-2/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <code className="break-all font-mono text-sm text-fg">{data.externalId}</code>
                <CopyButton value={data.externalId} label="Copy External ID" />
              </div>
              <p className="text-xs text-muted">
                Keep this ID stable — it does not change between attempts. Paste it into the <code>ExternalId</code>{' '}
                parameter of the template in the next step.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Deploy the role in your account. Choose CloudFormation for a one-click stack or Terraform if you manage
                infrastructure as code.
              </p>
              <Tabs defaultValue={data.cfnQuickCreateUrl ? 'cfn' : 'terraform'}>
                <TabsList className="flex-wrap">
                  <TabsTrigger value="cfn">CloudFormation</TabsTrigger>
                  <TabsTrigger value="terraform">Terraform</TabsTrigger>
                  <TabsTrigger value="trust">Trust policy</TabsTrigger>
                </TabsList>

                <TabsContent value="cfn" className="space-y-3">
                  {data.cfnQuickCreateUrl ? (
                    <Tooltip content="Open the CloudFormation quick-create page in a new tab">
                      <a
                        href={data.cfnQuickCreateUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden />
                        Open AWS quick-create
                      </a>
                    </Tooltip>
                  ) : (
                    <p className="rounded-md border border-border bg-surface-2/40 p-3 text-xs text-muted">
                      No hosted template URL is configured, so quick-create is unavailable. Copy the template below into{' '}
                      <em>CloudFormation → Create stack → With new resources</em>, or use the Terraform tab.
                    </p>
                  )}
                  <CodeBlock code={data.cfnTemplate} lang="text" filename="three-tier-console-readonly.yaml" maxHeight="24rem" />
                </TabsContent>

                <TabsContent value="terraform">
                  <CodeBlock code={data.terraformSnippet} lang="hcl" filename="connect-aws.tf" maxHeight="24rem" />
                </TabsContent>

                <TabsContent value="trust">
                  <CodeBlock
                    code={JSON.stringify(data.trustPolicy, null, 2)}
                    lang="json"
                    filename="trust-policy.json"
                    maxHeight="24rem"
                  />
                </TabsContent>
              </Tabs>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Paste the role ARN from the stack output, choose the region your resources live in, then test before
                saving.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="roleArn" label="Role ARN" required error={errors.roleArn} className="sm:col-span-2">
                  <Input
                    id="roleArn"
                    name="roleArn"
                    placeholder="arn:aws:iam::123456789012:role/ThreeTierConsoleReadOnly"
                    value={roleArn}
                    aria-invalid={Boolean(errors.roleArn)}
                    aria-describedby={errors.roleArn ? 'roleArn-error' : undefined}
                    onChange={(e) => setRoleArn(e.target.value)}
                    onBlur={() => checkField('roleArn')}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </Field>
                <Field name="region" label="Region" required error={errors.region}>
                  <Input
                    id="region"
                    name="region"
                    list="aws-regions"
                    value={region}
                    aria-invalid={Boolean(errors.region)}
                    aria-describedby={errors.region ? 'region-error' : undefined}
                    onChange={(e) => setRegion(e.target.value)}
                    onBlur={() => checkField('region')}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <datalist id="aws-regions">
                    {regionOptions.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </Field>
              </div>

              {testResult && (
                <div
                  role="status"
                  className={cn(
                    'flex items-start gap-2.5 rounded-md border p-3 text-sm',
                    testResult.ok
                      ? 'border-success/30 bg-success/10 text-success'
                      : 'border-danger/30 bg-danger/10 text-danger',
                  )}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  )}
                  <div>
                    {testResult.ok ? (
                      <>
                        <p className="font-medium">Role is reachable.</p>
                        <p className="mt-0.5">
                          Account {testResult.accountId} · {testResult.assumedRoleArn}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-medium">{testResult.error?.message}</p>
                        {testResult.error?.hint && <p className="mt-0.5 opacity-80">{testResult.error.hint}</p>}
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Tooltip content="Assume the role and verify it is reachable — nothing is saved">
                  <Button variant="outline" onClick={onTest} disabled={testing || connecting}>
                    {testing && <Loader2 className="h-4 w-4 animate-spin" />}
                    Test connection
                  </Button>
                </Tooltip>
                <Tooltip content="Save the connection and open the dashboard">
                  <Button onClick={onConnect} disabled={testing || connecting}>
                    {connecting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save connection
                  </Button>
                </Tooltip>
              </div>
              <p className="text-xs text-muted">
                Testing calls <code>sts:AssumeRole</code> then <code>GetCallerIdentity</code>. Credentials are held in
                memory only and expire after 15 minutes.
              </p>
            </div>
          )}

          {/* Wizard navigation */}
          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            {step < 4 ? (
              <Button onClick={() => setStep((s) => Math.min(4, s + 1))}>
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Link to="/docs/aws" className="text-sm font-medium text-brand hover:underline focus-ring">
                How to revoke access
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
