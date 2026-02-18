import React from 'react';
import { cn } from '@/utils/cn';

export function Badge({ tone = 'neutral', children }) {
    const tones = {
        neutral: 'bg-black/5 text-[color:var(--muted)] border-[color:var(--border)]',
        ok: 'bg-[color:var(--brand2)]/15 text-emerald-800 border-emerald-200',
        warn: 'bg-[color:var(--accent)]/15 text-amber-900 border-amber-200',
        bad: 'bg-[color:var(--danger)]/10 text-rose-800 border-rose-200',
        info: 'bg-[color:var(--brand)]/15 text-sky-900 border-sky-200',
    };

    return (
        <span className={cn('inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold', tones[tone])}>
            {children}
        </span>
    );
}
