'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';
import { EASE_OUT } from '@/features/landing/union-data';

interface InitiativeModalProps {
  isOpen: boolean;
  initialTitle?: string;
  onClose: () => void;
}

export function InitiativeModal({ isOpen, initialTitle = '', onClose }: InitiativeModalProps) {
  const reduceMotion = useReducedMotion();
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState('');
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setDescription('');
      setSubmittedTitle(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen, initialTitle]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || !description.trim()) return;
    setSubmittedTitle(cleanTitle);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="initiative-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={onClose}
            className="fixed inset-0 bg-[#09090D]/80 backdrop-blur-xs"
          />

          <motion.div
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: 'scale(0.96)' }
            }
            animate={{ opacity: 1, transform: 'scale(1)' }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: 'scale(0.96)' }
            }
            transition={{ duration: 0.22, ease: EASE_OUT }}
            style={{ transformOrigin: 'center' }}
            className="relative z-10 w-full max-w-lg rounded-md border border-border bg-card p-8 text-foreground shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
              <h3
                id="initiative-dialog-title"
                className="text-[24px] leading-[30px] font-medium text-foreground"
              >
                Start an Academic or Innovation Initiative
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="p-1 text-foreground transition-colors hover:text-[var(--accent-signal-foreground)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {submittedTitle ? (
              <div role="status" className="space-y-4 py-2">
                <div className="flex items-start gap-3 rounded-md border border-[#3B82F6]/30 bg-[#DEF7E8] p-4 text-[var(--accent-signal-foreground)]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[15px] font-semibold text-foreground">
                      Initiative proposal logged
                    </p>
                    <p className="mt-1 text-[13.5px] leading-relaxed">
                      &ldquo;{submittedTitle}&rdquo; has been queued for Academic &amp; Innovation
                      Council review. Sign in with your student portal account to attach faculty
                      sponsorship.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="pressable rounded-md bg-primary px-6 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="init-title"
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-foreground"
                  >
                    Initiative or Society Title
                  </label>
                  <input
                    ref={inputRef}
                    id="init-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Rift Valley Water Data Lab"
                    className="w-full rounded-md border border-border px-4 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-[var(--accent-signal)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="init-desc"
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-foreground"
                  >
                    Research or Project Focus
                  </label>
                  <textarea
                    id="init-desc"
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your technical focus, student team, or faculty sponsor..."
                    className="w-full rounded-md border border-border px-4 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-[var(--accent-signal)] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md border border-border px-4 py-2 text-[14px] font-medium text-foreground hover:bg-background cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="pressable rounded-md bg-primary px-6 py-2.5 text-[14px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground cursor-pointer"
                  >
                    Submit Initiative
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
