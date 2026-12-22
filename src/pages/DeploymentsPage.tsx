import { useNavigate } from 'react-router-dom';
import { Rocket } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/card';

export default function DeploymentsPage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <PageHeader title="Deployments" description="CI/CD pipeline runs for the connected AWS account." />

      <Card>
        <CardContent>
          <EmptyState
            icon={<Rocket className="h-6 w-6" />}
            title="No pipeline connected"
            description="CI/CD runs appear only when a real pipeline (GitHub Actions or AWS CodePipeline) is connected. No pipeline is connected to this workspace yet."
            action={{ label: 'Connect AWS', onClick: () => navigate('/connect-aws') }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
