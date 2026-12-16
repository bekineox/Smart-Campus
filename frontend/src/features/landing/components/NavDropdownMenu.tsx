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
        className={`inline-flex items-center gap-1 rounded-[2px] py-1 text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 hover:text-[#B98256] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
          isSectionActive
            ? 'text-[#B98256] underline decoration-[#B98256] underline-offset-8'
            : isOpen
              ? 'text-[#B98256]'
              : 'text-white'
        }`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ease-[var(--ease-out)] ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className={`absolute left-0 top-full z-50 pt-3 ${widthClassName}`}>
            <motion.ul
              id={id}
              role="menu"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'scale(0.95) translateY(-4px)' }
              }
              animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'scale(0.96) translateY(-4px)' }
              }
              transition={{ duration: 0.16, ease: EASE_OUT }}
              style={{ transformOrigin: 'top left' }}
              className="w-full rounded-[2px] border border-[#E6E2DA] bg-white py-2 text-[#142438] shadow-lg"
            >
              {items.map((item) => (
                <li key={item.href} role="menuitem">
                  <Link
                    href={item.href}
                    aria-current={item.isActive ? 'page' : undefined}
                    onClick={onItemSelect}
                    className={`block px-4 py-2 text-[14px] transition-colors duration-150 hover:bg-[#F4F0E8] focus-visible:bg-[#F4F0E8] focus-visible:outline-none ${
                      item.isActive
                        ? 'bg-[#F4F0E8] font-semibold text-[#83542C]'
                        : 'text-[#142438]'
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
