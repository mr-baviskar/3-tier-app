import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Coins,
  PlugZap,
  ScrollText,
  Server,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { CodeBlock } from '@/components/common/CodeBlock';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth';
import { useAwsSetup } from '@/hooks/useAws';

/**
 * Feature → IAM actions map. Every action listed here is one the console
 * actually calls (see src/app/aws.js); nothing is granted speculatively. The
 * server never issues a write, create or delete call, so no such action is
 * ever requested.
 */
interface FeaturePermission {
  sid: string;
  icon: LucideIcon;
  feature: string;
  where: string;
  blurb: string;
  actions: string[];
}

const FEATURES: FeaturePermission[] = [
  {
    sid: 'ConnectIdentity',
    icon: PlugZap,
    feature: 'Connect & verify',
    where: 'Connections · Setup guide',
    blurb: 'Resolve which AWS account the assumed role maps to before any data is read.',
    actions: ['sts:GetCallerIdentity'],
  },
  {
    sid: 'ReadOnlyMetrics',
    icon: Activity,
    feature: 'Metrics & health',
    where: 'Console · Dashboard · Topology',
    blurb: 'CloudWatch metric data for the time window you choose.',
    actions: ['cloudwatch:GetMetricData'],
  },
  {
    sid: 'ReadInventory',
    icon: Server,
    feature: 'Resource inventory',
    where: 'Console · Topology · Security',
    blurb: 'Describe calls for EC2, Auto Scaling, load balancers, RDS and the VPC.',
    actions: [
      'ec2:DescribeInstances',
      'ec2:DescribeInstanceStatus',
      'ec2:DescribeVpcs',
      'ec2:DescribeSubnets',
      'ec2:DescribeSecurityGroups',
      'ec2:DescribeNetworkAcls',
      'ec2:DescribeInternetGateways',
      'ec2:DescribeNatGateways',
      'autoscaling:DescribeAutoScalingGroups',
      'elasticloadbalancing:DescribeLoadBalancers',
      'elasticloadbalancing:DescribeListeners',
      'elasticloadbalancing:DescribeTargetGroups',
      'elasticloadbalancing:DescribeTargetHealth',
      'rds:DescribeDBInstances',
    ],
  },
  {
    sid: 'ReadCosts',
    icon: Coins,
    feature: 'Cost Explorer',
    where: 'Cost Explorer · Dashboard',
    blurb: 'Month-to-date spend, forecast and the per-service breakdown.',
    actions: ['ce:GetCostAndUsage'],
  },
  {
    sid: 'ReadLogs',
    icon: ScrollText,
    feature: 'CloudWatch Logs',
    where: 'Logs',
    blurb: 'The log-group list and filtered events in the window you pick.',
    actions: ['logs:DescribeLogGroups', 'logs:FilterLogEvents'],
  },
  {
    sid: 'ReadSecurity',
    icon: ShieldCheck,
    feature: 'Security posture',
    where: 'Security',
    blurb: 'S3 bucket hardening, Secrets Manager metadata, Security Hub and GuardDuty status.',
    actions: [
      's3:ListAllMyBuckets',
      's3:GetBucketLocation',
      's3:GetBucketPublicAccessBlock',
      's3:GetBucketVersioning',
      'secretsmanager:ListSecrets',
      'securityhub:DescribeHub',
      'securityhub:GetFindings',
      'guardduty:ListDetectors',
      'guardduty:GetDetector',
    ],
  },
];

/** A reference read-only policy built from the feature map above. */
function buildPolicy(): string {
  return JSON.stringify(
    {
      Version: '2012-10-17',
      Statement: FEATURES.map((f) => ({
        Sid: f.sid,
        Effect: 'Allow',
        Action: f.actions,
        Resource: '*',
      })),
    },
    null,
    2,
  );
}

const ADD_STEPS = [
  'In the AWS Console open IAM → Roles and select the role the console connected (for example ThreeTierConsoleReadOnly).',
  'Open the read-only permission policy, choose Edit, and find the read-only statement.',
  'Add the exact action named in the error - for example logs:DescribeLogGroups - with Resource set to *, then Save.',
  'Come back to the console and press Refresh on the page that failed. The data loads as soon as the policy is in effect.',
];

export default function PermissionsPage() {
  const { status } = useAuth();
  const setup = useAwsSetup();

  useEffect(() => {
    document.title = 'Permissions · Three-Tier Console';
  }, []);

  const authenticated = status === 'authenticated';
  const loading = authenticated && setup.isLoading;
  const livePolicy = authenticated && !setup.isError && setup.data ? setup.data.permissionPolicy : null;
  const policyJson = livePolicy !== null && livePolicy !== undefined
    ? JSON.stringify(livePolicy, null, 2)
    : buildPolicy();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Permissions"
        description="Exactly which read-only IAM actions each part of the console uses - and how to add a missing one."
        badge={<Badge tone="brand">Read-only</Badge>}
        actions={
          <Link
            to="/connect-aws"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-4 text-sm font-medium text-fg transition duration-fast hover:bg-surface-2 focus-ring"
          >
            Connect AWS <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      <Card className="border-brand/30 bg-brand/5">
        <CardContent className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand/15 text-brand" aria-hidden>
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-fg">Read access only - no write actions, ever</p>
            <p className="mt-0.5 text-sm text-muted">
              Every action below is a <em>Get</em>, <em>List</em> or <em>Describe</em> call. The console cannot create,
              change or delete anything in your account. Deployments are read from GitHub, not AWS, so they need no extra
              AWS permissions.
            </p>
          </div>
        </CardContent>
      </Card>

      <section aria-label="Permissions by feature" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <Card key={f.sid} className="flex h-full flex-col p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-brand" aria-hidden>
                <f.icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-fg">{f.feature}</p>
                <p className="truncate text-[11px] text-muted">{f.where}</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">{f.blurb}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {f.actions.map((a) => (
                <li key={a}>
                  <code className="rounded-sm border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">
                    {a}
                  </code>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <CardTitle>Full read-only policy</CardTitle>
          <Badge tone={livePolicy ? 'success' : 'neutral'}>{livePolicy ? 'From your setup' : 'Reference policy'}</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted">
            Paste this as a single managed policy on the role, or merge it with the CloudFormation / Terraform template
            from the setup guide. It grants exactly the actions the console calls.
          </p>
          {loading ? (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <CodeBlock code={policyJson} lang="json" filename="three-tier-console-readonly.json" maxHeight="28rem" />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add a missing permission</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted">
            If a page shows “the connected role is missing a read permission”, the role needs one more action. The error
            names it - add it like this:
          </p>
          <ol className="space-y-3">
            {ADD_STEPS.map((text, i) => (
              <li key={i} className="flex gap-3 text-sm text-muted">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold text-brand-fg">
                  {i + 1}
                </span>
                <span className="pt-0.5">{text}</span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">
            More context lives in the{' '}
            <Link to="/docs/aws" className="font-medium text-brand hover:underline focus-ring">
              setup guide
            </Link>{' '}
            and the{' '}
            <Link to="/manual" className="font-medium text-brand hover:underline focus-ring">
              user manual
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
