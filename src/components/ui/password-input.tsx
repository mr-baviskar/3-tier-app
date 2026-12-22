import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from './input';
import { cn } from '@/lib/utils';

export function PasswordInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const id = useId();
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? 'text' : 'password'}
        className={cn('pr-12', className)}
        autoComplete={props.autoComplete ?? 'current-password'}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="tap-target absolute right-1 top-1/2 grid -translate-y-1/2 place-items-center rounded-sm px-2 text-muted transition duration-fast hover:text-fg focus-ring"
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: { label: string; met: boolean }[];
}

/** Cheap, client-side-only strength signal. Never a substitute for server rules. */
export function evaluatePassword(pw: string): PasswordStrength {
  const checks = [
    { label: 'At least 8 characters', met: pw.length >= 8 },
    { label: 'A lowercase letter', met: /[a-z]/.test(pw) },
    { label: 'An uppercase letter', met: /[A-Z]/.test(pw) },
    { label: 'A number', met: /[0-9]/.test(pw) },
    { label: 'A symbol', met: /[^A-Za-z0-9]/.test(pw) },
  ];
  const met = checks.filter((c) => c.met).length;
  const score = (pw.length === 0 ? 0 : Math.min(4, Math.max(1, met - 1))) as PasswordStrength['score'];
  const label = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'][score];
  return { score, label, checks };
}

const colors = ['bg-border', 'bg-danger', 'bg-warning', 'bg-info', 'bg-success'];

export function StrengthMeter({ password }: { password: string }) {
  const { score, label, checks } = evaluatePassword(password);
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1" role="presentation">
          {[1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={cn('h-1.5 flex-1 rounded-full transition duration-base', i <= score ? colors[score] : 'bg-border')}
            />
          ))}
        </div>
        <span className="w-16 text-right text-xs text-muted">{password ? label : ''}</span>
      </div>
      <ul className="grid grid-cols-1 gap-1 text-xs xs:grid-cols-2">
        {checks.map((c) => (
          <li key={c.label} className={cn('flex items-center gap-1.5', c.met ? 'text-success' : 'text-muted')}>
            <span aria-hidden className={cn('inline-block h-1.5 w-1.5 rounded-full', c.met ? 'bg-success' : 'bg-border')} />
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
