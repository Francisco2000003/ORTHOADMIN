import React from 'react';
import { cn } from '@/utils/cn';

export function Field({ label, hint, children, className }) {
  return (
    <label className={cn('block space-y-1', className)}>
      {label && (
        <span className="text-sm font-medium text-slate-900">
          {label}
        </span>
      )}

      {children}

      {hint && (
        <span className="text-xs text-slate-500">
          {hint}
        </span>
      )}
    </label>
  );
}

export function Input(props) {
  return (
    <input
      {...props}
      className={cn(
        'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900',
        'placeholder:text-slate-400',
        'focus:outline-none focus:ring-2 focus:ring-sky-300',
        props.className
      )}
    />
  );
}

export function Select(props) {
  return (
    <select
      {...props}
      className={cn(
        'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900',
        'focus:outline-none focus:ring-2 focus:ring-sky-300',
        props.className
      )}
    />
  );
}

export function Textarea(props) {
  return (
    <textarea
      {...props}
      className={cn(
        'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900',
        'placeholder:text-slate-400',
        'focus:outline-none focus:ring-2 focus:ring-sky-300',
        props.className
      )}
    />
  );
}
