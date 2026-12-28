import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, ShieldCheck, Trash2, Undo2 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { CodeBlock } from '@/components/common/CodeBlock';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { useAuth } from '@/lib/auth';
import { useAwsSetup } from '@/hooks/useAws';
import { cn } from '@/lib/utils';

const PERMISSIONS: { service: string; actions: string }[] = [
  { service: 'STS', actions: 'sts:GetCallerIdentity' },
  { service: 'CloudWatch', actions: 'cloudwatch:GetMetricData, GetMetricStatistics, DescribeAlarms, ListMetrics' },
  { service: 'EC2', actions: 'ec2:DescribeInstances, DescribeInstanceStatus, DescribeTags, DescribeRegions' },
  { service: 'Auto Scaling', actions: 'autoscaling:DescribeAutoScalingGroups, DescribeAutoScalingInstances' },
  { service: 'Elastic Load Balancing', actions: 'elasticloadbalancing:DescribeLoadBalancers, DescribeTargetGroups, DescribeTargetHealth' },
  { service: 'RDS', actions: 'rds:DescribeDBInstances, DescribeDBClusters' },
  { service: 'Cost Explorer', actions: 'ce:GetCostAndUsage, GetDimensionValues' },
];

const REVOKE_STEPS = [
  'Open the AWS CloudFormation console and delete the stack you created (for example ThreeTierConsoleReadOnly). Deleting the stack removes the IAM role.',
  'If you created the role with Terraform, run terraform destroy on that module.',
  'In this console, open Connect AWS and choose Disconnect to clear the stored role ARN.',
  'Verify: authentication for the role now fails and the console returns to the empty "Connect AWS" state.',
];

const INFO_CARDS = [
  { icon: Lock, title: 'No access keys', body: 'You never generate or share an access key. The console assumes a role instead.' },
  { icon: ShieldCheck, title: 'Read-only', body: 'Only Get / List / Describe calls are granted — the role cannot change anything.' },
  { icon: KeyRound, title: 'External ID', body: 'A unique per-user ID is required by the trust policy to prevent the confused-deputy problem.' },
  { icon: Undo2, title: 'Revocable', body: 'Delete the role or stack at any time to revoke access immediately.' },
];

export default function DocsAwsPage() {
  const { status } = useAuth();
  const setup = useAwsSetup();

  useEffect(() => {
    document.title = 'Connecting AWS · Three-Tier Console';
  }, []);

  const authenticated = status === 'authenticated';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Connecting your AWS account"
        description="A read-only guide to how the console connects, exactly which permissions it uses, and how to revoke access."
        badge={<Badge tone="brand">Setup guide</Badge>}
        actions={
          <Link
            to="/connect-aws"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
          >
            Open the wizard <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {INFO_CARDS.map((c) => (
          <Card key={c.title} className="p-5">
            <c.icon className="h-5 w-5 text-brand" aria-hidden />
            <p className="mt-3 text-sm font-semibold text-fg">{c.title}</p>
            <p className="mt-1 text-sm text-muted">{c.body}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>How to connect</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted">
          <p>
            The console uses cross-account access with AWS STS. You create a read-only IAM role in{' '}
            <em>your</em> account that trusts the console&apos;s AWS account and requires a unique External ID. The
            console assumes that role to obtain short-lived credentials, which are held in memory on the server and
            never sent to the browser.
          </p>
          <ol className="space-y-3">
            {[
              'Open Connect AWS and read what the integration does — no keys, read-only, revocable.',
              'Copy the External ID the console generates for your account.',
              'Deploy the provided CloudFormation template (one-click quick-create) or apply the Terraform snippet. Both create the same read-only role and trust policy.',
              'Paste the resulting Role ARN, choose your region, and test the connection before saving.',
            ].map((text, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold text-brand-fg">
                  {i + 1}
                </span>
                <span className="pt-0.5">{text}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>The account and External ID for your session</CardTitle>
        </CardHeader>
        <CardContent>
          {!authenticated ? (
            <p className="text-sm text-muted">
              <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
                Sign in
              </Link>{' '}
              to see the console&apos;s AWS account ID and your unique External ID, then follow the wizard.
            </p>
          ) : setup.isLoading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : setup.isError ? (
            <p className="text-sm text-danger">
              Could not load your setup details. Try again from the{' '}
              <Link to="/connect-aws" className="font-medium underline focus-ring">
                Connect AWS
              </Link>{' '}
              page.
            </p>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Console AWS account ID</dt>
                <Tooltip content="The AWS account your read-only role must trust">
                  <dd className="mt-1 font-mono text-sm text-fg">{setup.data?.appAccountId ?? 'Not configured'}</dd>
                </Tooltip>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Your External ID</dt>
                <Tooltip content="Paste into your role trust policy's sts:ExternalId condition">
                  <dd className="mt-1 font-mono text-sm text-fg">{setup.data?.externalId}</dd>
                </Tooltip>
              </div>
            </dl>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permissions used</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted">
            The role grants exactly the read-only actions below — there are no write, delete or create permissions.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Service</th>
                  <th scope="col" className="py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {PERMISSIONS.map((p) => (
                  <tr key={p.service} className="border-b border-border/70 last:border-0">
                    <td className="py-2.5 pr-4 font-medium text-fg">{p.service}</td>
                    <td className="py-2.5 font-mono text-xs text-muted">{p.actions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link
            to="/permissions"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand transition duration-fast hover:underline focus-ring"
          >
            See every action by feature in the permissions helper
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trust policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted">
            The role trusts only the console&apos;s account and only when the request includes your External ID.
          </p>
          {authenticated && setup.data ? (
            <CodeBlock
              code={JSON.stringify(setup.data.trustPolicy, null, 2)}
              lang="json"
              filename="trust-policy.json"
              maxHeight="22rem"
            />
          ) : (
            <CodeBlock code={TRUST_POLICY_EXAMPLE} lang="json" filename="trust-policy.example.json" maxHeight="22rem" />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trash2 className="h-4 w-4 text-danger" aria-hidden /> How to revoke access
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3 text-sm text-muted">
            {REVOKE_STEPS.map((text, i) => (
              <li key={i} className="flex gap-3">
                <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger')} aria-hidden />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

/** Shown before sign-in, when the live per-user artifacts are not available. */
const TRUST_POLICY_EXAMPLE = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::<console-account-id>:root" },
      "Action": "sts:AssumeRole",
      "Condition": {
        "StringEquals": { "sts:ExternalId": "<your-external-id>" }
      }
    }
  ]
}`;
