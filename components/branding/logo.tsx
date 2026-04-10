import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  href?: string | null;
  compact?: boolean;
  className?: string;
}

export function Logo({ href = '/', compact = false, className }: LogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-white shadow-[0_10px_30px_rgba(58,87,232,0.14)] ring-1 ring-border/60">
        <Image
          src="/cognify-logo.svg"
          alt="Cognify logo"
          fill
          priority
          className="object-cover"
        />
      </span>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-foreground">
          Cognify
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} aria-label="Cognify home">
      {content}
    </Link>
  );
}
