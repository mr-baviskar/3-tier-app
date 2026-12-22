import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Network, Calculator, PlugZap, Command } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const STEPS = [
  {
    icon: PlugZap,
    title: 'Connect your AWS account',
    body: 'Link a read-only IAM role (with an External ID) on the Connections page. Until then every screen shows an honest empty state — no sample numbers.',
  },
  {
    icon: BarChart3,
    title: 'Operations console',
    body: 'CloudWatch metrics, resource counts and costs stream in from your account. Switch time ranges and pause polling at any time.',
  },
  {
    icon: Network,
    title: 'Interactive architecture',
    body: 'Drag the diagram to explore the three tiers, and click any node to inspect its configuration and related Terraform module.',
  },
  {
    icon: Calculator,
    title: 'Compare & estimate cost',
    body: 'Diff dev/staging/prod side by side and model your own sizing with the list-price cost calculator.',
  },
  {
    icon: Command,
    title: 'Move fast',
    body: 'Press ⌘K / Ctrl+K for the command palette and ? for the full keyboard shortcut list.',
  },
];

export function OnboardingTour() {
  const tourSeen = useAppStore((s) => s.tourSeen);
  const setTourSeen = useAppStore((s) => s.setTourSeen);
  const [step, setStep] = useState(0);

  const open = !tourSeen;
  const current = STEPS[step];

  function close() {
    setTourSeen(true);
    setStep(0);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-md">
        <DialogTitle className="sr-only">Welcome tour</DialogTitle>
        <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-brand/10 text-brand">
            <current.icon className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">{current.title}</h2>
          <p className="mt-2 text-sm text-muted">{current.body}</p>
        </motion.div>

        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-1.5" aria-hidden>
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-brand' : 'w-1.5 bg-border'}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={close}>
              Skip
            </Button>
            {step < STEPS.length - 1 ? (
              <Button size="sm" onClick={() => setStep((s) => s + 1)}>
                Next
              </Button>
            ) : (
              <Button size="sm" onClick={close}>
                Get started
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
