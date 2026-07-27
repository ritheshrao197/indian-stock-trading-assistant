import React from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("glass-panel rounded-2xl bg-[#0c1221]/90 p-6 border border-[rgba(255,255,255,0.06)] shadow-lg shadow-black/40", className)} {...props}>
      {children}
    </div>
  );
}
