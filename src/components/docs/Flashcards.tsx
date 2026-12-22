import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, RotateCcw, Shuffle, ThumbsUp } from 'lucide-react';
import { INTERVIEW_QA } from '@/data/docs';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tooltip } from '@/components/ui/tooltip';

const STORAGE_KEY = 't3.flashcards.mastered';

function loadMastered(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is number => typeof v === 'number') : [];
  } catch {
    return [];
  }
}

function shuffleIndices(count: number): number[] {
  const next = Array.from({ length: count }, (_, i) => i);
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Self-test flashcards generated from the interview Q&A set. */
export default function Flashcards() {
  const total = INTERVIEW_QA.length;
  const [mastered, setMastered] = useState<number[]>(() => loadMastered());
  const [order, setOrder] = useState<number[]>(() => Array.from({ length: total }, (_, i) => i));
  const [current, setCurrent] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selfTest, setSelfTest] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mastered));
    } catch {
      /* storage unavailable */
    }
  }, [mastered]);

  const card = INTERVIEW_QA[order[current]];
  const masteredSet = new Set(mastered);
  const masteredCount = INTERVIEW_QA.filter((qa) => masteredSet.has(qa.id)).length;

  function move(delta: number) {
    setCurrent((prev) => (prev + delta + total) % total);
    setRevealed(false);
  }

  function shuffleDeck() {
    setOrder(shuffleIndices(total));
    setCurrent(0);
    setRevealed(false);
  }

  function mark(known: boolean) {
    setMastered((prev) => {
      const set = new Set(prev);
      if (known) set.add(card.id);
      else set.delete(card.id);
      return [...set];
    });
    move(1);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Flashcards</CardTitle>
            <Badge tone="brand">
              {masteredCount} / {total} mastered
            </Badge>
          </div>
          <Tooltip content="Adds Got it / Review buttons to track mastery">
            <label className="flex items-center gap-2 text-xs text-muted">
              Self-test
              <Switch checked={selfTest} onCheckedChange={setSelfTest} aria-label="Toggle self-test mode" />
            </label>
          </Tooltip>
        </div>
        <CardDescription>
          Click a card to reveal the model answer, then advance and mark how you did. Progress is saved locally.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <div
            className="h-full rounded-full bg-brand transition duration-base"
            style={{ width: `${total ? (masteredCount / total) * 100 : 0}%` }}
          />
        </div>

        <p className="sr-only" aria-live="polite">
          Card {current + 1} of {total}. Topic {card.topic}. {revealed ? 'Answer revealed.' : 'Answer hidden.'}
        </p>

        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          aria-pressed={revealed}
          className="block w-full rounded-lg border border-border bg-surface-2/50 p-5 text-left transition duration-base hover:border-brand/40 focus-ring"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="info">{card.topic}</Badge>
            <span className="text-xs text-muted">
              Card {current + 1} / {total}
            </span>
            {masteredSet.has(card.id) && <Badge tone="success">Mastered</Badge>}
          </div>
          <p className="mt-3 text-base font-medium text-fg">{card.question}</p>
          {revealed ? (
            <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-muted animate-fade-in">
              {card.answer}
            </p>
          ) : (
            <p className="mt-3 text-xs text-muted">Click to reveal the answer.</p>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => move(-1)} aria-label="Previous card">
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <Button variant="outline" size="sm" onClick={() => setRevealed((v) => !v)}>
            {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {revealed ? 'Hide' : 'Reveal'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => move(1)} aria-label="Next card">
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Tooltip content="Randomize the deck order and start from the first card">
            <Button variant="ghost" size="sm" onClick={shuffleDeck}>
              <Shuffle className="h-4 w-4" />
              Shuffle
            </Button>
          </Tooltip>
        </div>

        {selfTest && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <span className="text-xs text-muted">Mark this card:</span>
            <Tooltip content="Mark this card as mastered and advance">
              <Button size="sm" variant="primary" onClick={() => mark(true)}>
                <ThumbsUp className="h-4 w-4" />
                Got it
              </Button>
            </Tooltip>
            <Tooltip content="Keep this card in the deck and advance">
              <Button size="sm" variant="outline" onClick={() => mark(false)}>
                <RotateCcw className="h-4 w-4" />
                Review
              </Button>
            </Tooltip>
            <span className={cn('ml-auto text-xs', masteredCount === total ? 'text-success' : 'text-muted')}>
              {masteredCount === total ? 'Deck complete 🎉' : `${total - masteredCount} left to master`}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
