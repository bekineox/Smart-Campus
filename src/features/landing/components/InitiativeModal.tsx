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
            className="fixed inset-0 bg-[#0B1C30]/80 backdrop-blur-xs"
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
            className="relative z-10 w-full max-w-lg rounded-[2px] border border-[#E6E2DA] bg-white p-8 text-[#142438] shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E6E2DA] pb-4">
              <h3
                id="initiative-dialog-title"
                className="font-display text-[24px] leading-[30px] font-medium text-[#142438]"
              >
                Start an Academic or Innovation Initiative
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="p-1 text-[#142438] transition-colors hover:text-[#83542C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {submittedTitle ? (
              <div role="status" className="space-y-4 py-2">
                <div className="flex items-start gap-3 rounded-[2px] border border-[#364B41]/30 bg-[#DEF7E8] p-4 text-[#364B41]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[15px] font-semibold text-[#142438]">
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
                    className="pressable rounded-[2px] bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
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
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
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
                    className="w-full rounded-[2px] border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="init-desc"
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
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
                    className="w-full rounded-[2px] border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-[2px] border border-[#E6E2DA] px-4 py-2 text-[14px] font-medium text-[#142438] hover:bg-[#F4F0E8] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="pressable rounded-[2px] bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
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
