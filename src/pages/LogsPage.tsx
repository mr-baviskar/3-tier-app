import { useNavigate } from 'react-router-dom';
import { ScrollText } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/card';

export default function LogsPage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <PageHeader title="Logs" description="CloudWatch log events for the connected AWS account." />

      <Card>
        <CardContent>
          <EmptyState
            icon={<ScrollText className="h-6 w-6" />}
            title="No log stream connected"
            description="CloudWatch Logs (logs:FilterLogEvents) is not wired up in this build. Streaming events requires a connected role with CloudWatch Logs read access and at least one log group."
            action={{ label: 'Connect AWS', onClick: () => navigate('/connect-aws') }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
