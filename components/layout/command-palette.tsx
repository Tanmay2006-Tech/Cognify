'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CommandItem {
  label: string;
  href: string;
  section: 'General' | 'Workspace' | 'Auth';
}

const COMMANDS: CommandItem[] = [
  { label: 'Home', href: '/', section: 'General' },
  { label: 'Dashboard Overview', href: '/dashboard', section: 'Workspace' },
  { label: 'Enter Marks', href: '/dashboard/upload', section: 'Workspace' },
  { label: 'Analysis', href: '/dashboard/analysis', section: 'Workspace' },
  { label: 'Recommendations', href: '/dashboard/recommendations', section: 'Workspace' },
  { label: 'Progress', href: '/dashboard/progress', section: 'Workspace' },
  { label: 'Study Plan', href: '/dashboard/study-plan', section: 'Workspace' },
  { label: 'Report Center', href: '/dashboard/report', section: 'Workspace' },
  { label: 'Mentor Workspace', href: '/dashboard/mentor', section: 'Workspace' },
  { label: 'Sign in', href: '/sign-in', section: 'Auth' },
  { label: 'Sign up', href: '/sign-up', section: 'Auth' },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      if (!isShortcut) return;

      event.preventDefault();
      setOpen((value) => !value);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    function onEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    if (!open) return;

    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [open]);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return COMMANDS;

    return COMMANDS.filter((item) =>
      `${item.label} ${item.href} ${item.section}`.toLowerCase().includes(trimmed)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center bg-black/40 px-4 pt-20" onClick={() => setOpen(false)}>
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card/95 shadow-2xl backdrop-blur"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages..."
            autoFocus
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <span className="rounded-md border border-border px-2 py-0.5 text-[11px] text-muted-foreground">ESC</span>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">
              No matching actions found.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={`${item.section}-${item.href}`}
                onClick={() => {
                  setOpen(false);
                  setQuery('');
                  router.push(item.href);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors',
                  'hover:bg-accent hover:text-foreground'
                )}
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.href}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{item.section}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          Tip: Press Ctrl+K (Windows/Linux) or Cmd+K (macOS) anywhere.
        </div>
      </div>
    </div>
  );
}
