import { useNavigate } from 'react-router-dom';
import { Database, Network, Server, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { StatCard } from '@/components/common/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { useAwsConnection, useAwsResources } from '@/hooks/useAws';
import type { AwsResourcesResponse } from '@/lib/aws';

type ResourceCounts = AwsResourcesResponse['counts'];

function SecuritySkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-28 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

function ConnectedView({ counts }: { counts: ResourceCounts }) {
  return (
    <div className="space-y-6">
      <section aria-label="Connected resources" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="EC2 instances" value={counts.ec2} icon={<Server className="h-4 w-4" />} />
        <StatCard label="Load balancers" value={counts.elb} icon={<Network className="h-4 w-4" />} />
        <StatCard label="RDS databases" value={counts.rds} icon={<Database className="h-4 w-4" />} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Security findings</CardTitle>
          <CardDescription>What this build inspects, and what it does not.</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" />}
            title="No findings to show"
            description="Security-group rules (ec2:DescribeSecurityGroups) and IAM roles (iam:ListRoles) are not queried by this build, so no findings are computed. The resource counts above are the only security data read from your account."
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function SecurityPage() {
  const navigate = useNavigate();
  const connection = useAwsConnection();
  const resources = useAwsResources();

  const loading = connection.isLoading || resources.isLoading;
  const error = (connection.error ?? resources.error) as Error | null;
  const connected = connection.data?.status === 'connected' && resources.data?.source === 'aws';

  const retry = () => {
    connection.refetch();
    resources.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security"
        description="Inventory of the EC2, load balancer and RDS resources connected to this workspace."
        badge={
          !loading && !error && connected ? (
            <Tooltip content="AWS account is connected and resources are read live">
              <span>
                <Badge tone="success" dot>connected</Badge>
              </span>
            </Tooltip>
          ) : undefined
        }
      />

      {loading ? (
        <SecuritySkeleton />
      ) : error ? (
        <ErrorState title="Could not load security data" description={error.message} onRetry={retry} />
      ) : connected && resources.data ? (
        <ConnectedView counts={resources.data.counts} />
      ) : (
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
          title="Connect AWS to assess security posture"
          description="Security analysis reads the resources of a connected account. Connect a read-only AWS account to begin."
          action={{ label: 'Connect AWS', onClick: () => navigate('/connect-aws') }}
        />
      )}
    </div>
  );
}
