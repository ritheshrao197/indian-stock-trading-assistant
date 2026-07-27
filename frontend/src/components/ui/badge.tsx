import React from 'react';
import { cn } from '@/lib/utils';

export function Badge({ className, children, variant = 'default', ...props }: React.HTMLAttributes<HTMLSpanElement> & { variant?: 'default' | 'outline' }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold transition-colors focus:outline-none select-none",
        variant === 'default' && "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20",
        variant === 'outline' && "border border-slate-700 bg-slate-800 text-slate-300",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
