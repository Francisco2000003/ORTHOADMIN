import React from 'react';
import { cn } from '@/utils/cn';

export function Button({ variant = 'primary', className, ...props }) {
    const styles = {
        primary:
            'text-white bg-[color:var(--brand)] hover:brightness-95 active:brightness-90',
        soft:
            'bg-white/70 hover:bg-white text-[color:var(--text)] border border-[color:var(--border)]',
        ghost:
            'bg-transparent hover:bg-black/5 text-[color:var(--text)] border border-transparent',
        danger:
            'text-white bg-[color:var(--danger)] hover:brightness-95 active:brightness-90',
    };

    return (
        <button
            className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition shadow-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30 disabled:opacity-50 disabled:cursor-not-allowed',
                styles[variant],
                className
            )}
            {...props}
        />
    );
}
