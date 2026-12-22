import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/** Derive two-letter initials from a display name, falling back to the email. */
export function initialsFrom(name: string | null | undefined, email: string | null | undefined) {
  const source = name?.trim() || email?.split('@')[0] || '';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  return letters.toUpperCase() || (source[0]?.toUpperCase() ?? '?');
}

interface AvatarProps {
  name?: string | null;
  email?: string | null;
  /** Remote image URL (e.g. a Google profile picture). */
  src?: string | null;
  /** Rendered diameter in pixels. */
  size?: number;
  className?: string;
}

/**
 * Avatar with a graceful fallback. Renders the remote profile picture when
 * available, and falls back to brand-tinted initials if the image is missing
 * *or fails to load* — so a broken or blocked image never shows the browser's
 * torn-image placeholder. The image is requested with `no-referrer`, which is
 * required by Google's CDN for cross-origin avatar loads.
 */
export function Avatar({ name, email, src, size = 28, className }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  // A new subject (different user) should get another chance at loading.
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !failed;
  const label = name?.trim() || email || 'User';

  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        'grid shrink-0 select-none place-items-center overflow-hidden rounded-full bg-brand font-semibold text-brand-fg',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {showImage ? (
        <img
          src={src as string}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        initialsFrom(name, email)
      )}
    </span>
  );
}
