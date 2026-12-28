import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Network, Calculator, PlugZap, Command } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n, type TranslationKey } from '@/lib/i18n';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const STEPS: { icon: typeof PlugZap; titleKey: TranslationKey; bodyKey: TranslationKey }[] = [
  { icon: PlugZap, titleKey: 'tour.1.title', bodyKey: 'tour.1.body' },
  { icon: BarChart3, titleKey: 'tour.2.title', bodyKey: 'tour.2.body' },
  { icon: Network, titleKey: 'tour.3.title', bodyKey: 'tour.3.body' },
  { icon: Calculator, titleKey: 'tour.4.title', bodyKey: 'tour.4.body' },
  { icon: Command, titleKey: 'tour.5.title', bodyKey: 'tour.5.body' },
];

export function OnboardingTour() {
  const tourSeen = useAppStore((s) => s.tourSeen);
  const setTourSeen = useAppStore((s) => s.setTourSeen);
  const [step, setStep] = useState(0);
  const { t } = useI18n();

  const open = !tourSeen;
  const current = STEPS[step];

  function close() {
    setTourSeen(true);
    setStep(0);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-md">
        <DialogTitle className="sr-only">{t('tour.srTitle')}</DialogTitle>
        <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-brand/10 text-brand">
            <current.icon className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">{t(current.titleKey)}</h2>
          <p className="mt-2 text-sm text-muted">{t(current.bodyKey)}</p>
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
              {t('tour.skip')}
            </Button>
            {step < STEPS.length - 1 ? (
              <Button size="sm" onClick={() => setStep((s) => s + 1)}>
                {t('tour.next')}
              </Button>
            ) : (
              <Button size="sm" onClick={close}>
                {t('tour.getStarted')}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
