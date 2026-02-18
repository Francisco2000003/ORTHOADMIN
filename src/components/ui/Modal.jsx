import React, { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { Button } from './Button';

export function Modal({ open, onClose, title, children, footer }) {
    return (
        <Transition appear show={open} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={onClose}>
                <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100"
                    leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0">
                    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
                </Transition.Child>

                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4">
                        <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100" leave="ease-in duration-150" leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95">
                            <Dialog.Panel className="w-full max-w-2xl rounded-2xl border border-[color:var(--border)] bg-white/85 backdrop-blur-xl shadow-[var(--shadow)]">
                                <div className="flex items-center justify-between px-5 py-4 border-b border-[color:var(--border2)]">
                                    <Dialog.Title className="text-sm font-bold text-[color:var(--text)]">{title}</Dialog.Title>
                                    <Button variant="ghost" className="px-2 py-2" onClick={onClose}>
                                        <XMarkIcon className="h-5 w-5" />
                                    </Button>
                                </div>

                                <div className="p-5">{children}</div>

                                {footer ? (
                                    <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[color:var(--border2)]">
                                        {footer}
                                    </div>
                                ) : null}
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}
