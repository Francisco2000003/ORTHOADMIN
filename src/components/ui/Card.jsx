import React from 'react';
import { cn } from '@/utils/cn';

export function Card({ className, children }) {
    return (
        <div className={cn('rounded-2xl glass', className)}>
            {children}
        </div>
    );
}
