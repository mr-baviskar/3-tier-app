import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { CodeBlock } from '@/components/common/CodeBlock';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SOURCE_FILES } from '@/data/sourceFiles';
import ApiSandbox from '@/components/source/ApiSandbox';

export default function SourcePage() {
  const pushRecent = useAppStore((s) => s.pushRecent);
  const [activeFile, setActiveFile] = useState(SOURCE_FILES[0]?.name ?? '');

  useEffect(() => {
    pushRecent({ path: '/source', label: 'Source' });
  }, [pushRecent]);

  const active = SOURCE_FILES.find((f) => f.name === activeFile) ?? SOURCE_FILES[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Source & API Sandbox"
        description="Read the repository files that make up this project — the serverless entry point, the container build and the EC2 bootstrap script — then call any HTTP endpoint from the request builder."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Tabs value={active?.name ?? ''} onValueChange={setActiveFile} className="space-y-3">
            <TabsList className="flex-wrap">
              {SOURCE_FILES.map((file) => (
                <TabsTrigger key={file.name} value={file.name} className="font-mono text-xs">
                  {file.name}
                </TabsTrigger>
              ))}
            </TabsList>
            {SOURCE_FILES.map((file) => (
              <TabsContent key={file.name} value={file.name} className="space-y-3">
                <p className="text-sm text-muted">{file.description}</p>
                <CodeBlock code={file.code} lang={file.lang} filename={file.name} maxHeight="36rem" />
              </TabsContent>
            ))}
          </Tabs>
        </div>

        <div className="space-y-5">
          <ApiSandbox />
        </div>
      </div>

      <Card>
        <CardContent className="text-xs text-muted">
          <span className="font-medium text-fg">Architecture note:</span> the same Express app is deployed inside the
          container shown in the Dockerfile and bootstrapped on EC2 by the user-data script, so the endpoints you call
          here mirror the deployed API surface.
        </CardContent>
      </Card>
    </div>
  );
}
