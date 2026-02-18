import React from 'react';
import { Tab } from '@headlessui/react';
import { cn } from '@/utils/cn';

export function Tabs({ items }) {
    return (
        <Tab.Group>
            <Tab.List className="flex gap-2 rounded-2xl border border-white/10 bg-white/5 p-2">
                {items.map((it) => (
                    <Tab
                        key={it.key}
                        className={({ selected }) =>
                            cn(
                                'rounded-xl px-3 py-2 text-sm font-semibold outline-none transition',
                                selected ? 'bg-slate-900 text-white' : 'text-slate-200 hover:bg-white/5'
                            )
                        }
                    >
                        {it.label}
                    </Tab>
                ))}
            </Tab.List>
            <Tab.Panels className="mt-4">
                {items.map((it) => (
                    <Tab.Panel key={it.key} className="outline-none">
                        {it.content}
                    </Tab.Panel>
                ))}
            </Tab.Panels>
        </Tab.Group>
    );
}
