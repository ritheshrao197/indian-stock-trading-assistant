import React, { createContext, useContext, useState } from 'react';
import { cn } from '@/lib/utils';

const TabsContext = createContext<{
  value: string;
  onValueChange: (val: string) => void;
}>({ value: '', onValueChange: () => {} });

export function Tabs({ defaultValue, value, onValueChange, className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { defaultValue?: string, value?: string, onValueChange?: (val: string) => void }) {
  const [localValue, setLocalValue] = useState(defaultValue || '');
  const activeValue = value !== undefined ? value : localValue;
  const handleValueChange = onValueChange || setLocalValue;

  return (
    <TabsContext.Provider value={{ value: activeValue, onValueChange: handleValueChange }}>
      <div className={cn("w-full", className)} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export function TabsList({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("inline-flex items-center justify-start bg-[#0e1322] border border-[rgba(255,255,255,0.06)] p-1 rounded-xl", className)} {...props}>
      {children}
    </div>
  );
}

export function TabsTrigger({ value, className, children, ...props }: React.HTMLAttributes<HTMLButtonElement> & { value: string }) {
  const context = useContext(TabsContext);
  const isActive = context.value === value;

  return (
    <button
      onClick={() => context.onValueChange(value)}
      className={cn(
        "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all select-none focus:outline-none",
        isActive ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20" : "text-slate-400 hover:text-white",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { value: string }) {
  const context = useContext(TabsContext);
  const isActive = context.value === value;

  if (!isActive) return null;

  return (
    <div className={cn("mt-4", className)} {...props}>
      {children}
    </div>
  );
}
