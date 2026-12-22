import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import { Button, type ButtonProps } from '@/components/ui/button';

export function CopyButton({
  value,
  label = 'Copy',
  className,
  variant = 'outline',
  size = 'sm',
}: {
  value: string;
  label?: string;
  className?: string;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard unavailable */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <Tooltip content={copied ? 'Copied to clipboard' : 'Copy to clipboard'}>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={copy}
        className={cn(className)}
        aria-label={copied ? 'Copied to clipboard' : label}
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {size !== 'icon' && (copied ? 'Copied' : label)}
      </Button>
    </Tooltip>
  );
}
