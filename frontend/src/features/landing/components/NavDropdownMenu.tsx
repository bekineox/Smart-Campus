'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { EASE_OUT } from '@/features/landing/union-data';

export interface NavDropdownItem {
  label: string;
  href: string;
  isActive: boolean;
}

interface NavDropdownMenuProps {
  id: string;
  label: string;
  isOpen: boolean;
  isSectionActive: boolean;
  widthClassName?: string;
  reduceMotion: boolean | null;
  items: ReadonlyArray<NavDropdownItem>;
  onHoverEnter: () => void;
  onHoverLeave: () => void;
  onTriggerClick: () => void;
  onItemSelect: () => void;
  onContainerBlur: (relatedTarget: EventTarget | null) => void;
}

export function NavDropdownMenu({
  id,
  label,
  isOpen,
  isSectionActive,
  widthClassName = 'w-60',
  reduceMotion,
  items,
  onHoverEnter,
  onHoverLeave,
  onTriggerClick,
  onItemSelect,
  onContainerBlur,
}: NavDropdownMenuProps) {
  return (
    <div
      className="relative"
      onMouseEnter={onHoverEnter}
      onMouseLeave={onHoverLeave}
      onBlur={(e) => onContainerBlur(e.relatedTarget)}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={(e) => {
          e.stopPropagation();
          onTriggerClick();
        }}
        className={`inline-flex cursor-pointer items-center gap-1 rounded-md py-1 text-[13.5px] font-medium transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
          isSectionActive
            ? 'text-[#60A5FA] underline decoration-[#60A5FA] underline-offset-8'
            : isOpen
              ? 'text-white'
              : 'text-zinc-200'
        }`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-fluent)] ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className={`absolute top-full left-0 z-50 pt-2.5 ${widthClassName}`}>
            <motion.ul
              id={id}
              role="menu"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'scale(0.96) translateY(-4px)' }
              }
              animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'scale(0.96) translateY(-4px)' }
              }
              transition={{ duration: 0.15, ease: EASE_OUT }}
              style={{ transformOrigin: 'top left' }}
              className="w-full rounded-lg border border-white/10 bg-[#14141A]/90 p-1.5 text-zinc-100 shadow-[0_16px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl backdrop-saturate-150"
            >
              {items.map((item) => (
                <li key={item.href} role="menuitem">
                  <Link
                    href={item.href}
                    aria-current={item.isActive ? 'page' : undefined}
                    onClick={onItemSelect}
                    className={`block rounded-md px-3 py-2 text-[13px] transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:outline-none ${
                      item.isActive
                        ? 'bg-[#60A5FA]/15 font-semibold text-[#93C5FD]'
                        : 'text-zinc-200'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </motion.ul>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
