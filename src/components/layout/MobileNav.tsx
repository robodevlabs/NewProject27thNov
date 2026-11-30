import * as React from 'react';
import { Menu, X } from 'lucide-react';
import type { NavItem } from '@/constants/routes';
import { cn } from '@/lib/utils/cn';

interface MobileNavProps {
  items: readonly NavItem[];
  currentPath: string;
  label?: string;
}

export function MobileNav({ items, currentPath, label = 'Primary navigation' }: MobileNavProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-archive-border bg-archive-surface text-archive-ink hover:bg-archive-muted"
      >
        {open ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
      </button>

      {open && (
        <nav
          aria-label={label}
          className="absolute inset-x-0 top-full z-40 border-b border-archive-border bg-archive-bg px-4 py-3 shadow-sm"
        >
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const isActive =
                item.href === '/'
                  ? currentPath === '/'
                  : currentPath === item.href || currentPath.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-archive-accent-soft text-archive-accent'
                        : 'text-archive-ink-muted hover:bg-archive-muted hover:text-archive-ink'
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
