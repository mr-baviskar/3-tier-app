import { useCallback, useRef, useState, type InputHTMLAttributes } from 'react';

/**
 * A minimum time (ms) between the form mounting and a submit that a human could
 * plausibly reach. Scripted form-fillers post almost instantly.
 */
const MIN_FILL_MS = 700;

/**
 * Lightweight, client-side bot deterrent shared by the sign-in and sign-up
 * forms. It combines a hidden "honeypot" field — which a human never sees or
 * fills, but a DOM-scraping bot happily does — with a time-to-submit check.
 *
 * This is a first line of defence only: the authoritative controls live
 * server-side (Supabase auth, rate limiting and the API's bearer-token gate).
 * It exists to stop naive automation and third-party form tooling, not to
 * replace real authentication.
 */
export function useFormGuard() {
  const mountedAt = useRef(Date.now());
  const [trap, setTrap] = useState('');

  const honeypotProps: InputHTMLAttributes<HTMLInputElement> = {
    type: 'text',
    name: 'company_url',
    value: trap,
    onChange: (e) => setTrap(e.target.value),
    tabIndex: -1,
    autoComplete: 'off',
    'aria-hidden': true,
    className: 'sr-only',
  };

  /** True when the submission carries signs of automation. */
  const looksAutomated = useCallback(
    () => trap.trim().length > 0 || Date.now() - mountedAt.current < MIN_FILL_MS,
    [trap],
  );

  /** Restart the clock and clear the trap after a rejected attempt. */
  const reset = useCallback(() => {
    mountedAt.current = Date.now();
    setTrap('');
  }, []);

  return { honeypotProps, looksAutomated, reset };
}
