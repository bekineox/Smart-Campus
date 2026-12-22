'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalTitle,
} from '@/components/ui/modal';

interface InitiativeModalProps {
  isOpen: boolean;
  initialTitle?: string;
  onClose: () => void;
}

export function InitiativeModal({ isOpen, initialTitle = '', onClose }: InitiativeModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState('');
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setDescription('');
      setSubmittedTitle(null);
    }
  }, [isOpen, initialTitle]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || !description.trim()) return;
    setSubmittedTitle(cleanTitle);
  };

  return (
    <Modal
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <ModalContent
        variant="bare"
        initialFocus={inputRef}
        backdropClassName="bg-[#0B1C30]/80 backdrop-blur-xs"
        className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-[#E6E2DA] bg-white p-6 text-[#142438] shadow-2xl outline-none sm:p-8"
      >
        <div className="mb-6 flex items-center justify-between border-b border-[#E6E2DA] pb-4">
          <ModalTitle
            id="initiative-dialog-title"
            className="text-[24px] leading-[30px] font-medium text-[#142438]"
          >
            Start an Academic or Innovation Initiative
          </ModalTitle>
          <ModalClose
            aria-label="Close"
            className="p-1 text-[#142438] transition-colors hover:bg-transparent hover:text-[#83542C]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </ModalClose>
        </div>

            {submittedTitle ? (
              <div role="status" className="space-y-4 py-2">
                <div className="flex items-start gap-3 rounded-md border border-[#364B41]/30 bg-[#DEF7E8] p-4 text-[#364B41]">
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
                    className="pressable rounded-md bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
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
                    className="w-full rounded-md border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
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
                    className="w-full rounded-md border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md border border-[#E6E2DA] px-4 py-2 text-[14px] font-medium text-[#142438] hover:bg-[#F4F0E8] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="pressable rounded-md bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
                  >
                    Submit Initiative
                  </button>
                </div>
              </form>
            )}
      </ModalContent>
    </Modal>
  );
}
