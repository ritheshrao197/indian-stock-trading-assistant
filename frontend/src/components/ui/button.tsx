import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'outline';
  size?: 'default' | 'sm' | 'lg';
}

export function Button({ className, variant = 'default', size = 'default', ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-xl font-bold tracking-wide uppercase transition focus:outline-none select-none disabled:opacity-50 disabled:pointer-events-none",
        variant === 'default' && "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white shadow-md shadow-indigo-600/20",
        variant === 'ghost' && "text-slate-400 hover:text-white hover:bg-slate-850/50 hover:bg-slate-800/50",
        variant === 'outline' && "border border-[rgba(255,255,255,0.06)] hover:bg-slate-800 text-white",
        size === 'default' && "px-4 py-2.5 text-xs",
        size === 'sm' && "px-3 py-1.5 text-[10px]",
        className
      )}
      {...props}
    />
  );
}
