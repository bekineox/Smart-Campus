'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { EASE_OUT, MOTION_DURATION } from '@/features/landing/union-data';

export interface NavDropdownItem {
  label: string;
  description?: string;
  icon?: LucideIcon;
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
  widthClassName = 'w-72',
  reduceMotion,
  items,
  onHoverEnter,
  onHoverLeave,
  onTriggerClick,
  onItemSelect,
  onContainerBlur,
}: NavDropdownMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const focusItem = (index: number) => {
    const count = items.length;
    if (count === 0) return;
    const wrapped = (index + count) % count;
    itemRefs.current[wrapped]?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        onTriggerClick();
      }
      const targetIndex = e.key === 'ArrowUp' ? items.length - 1 : 0;
      window.setTimeout(() => focusItem(targetIndex), 0);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const currentIndex = itemRefs.current.findIndex((el) => el === document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusItem(currentIndex < 0 ? 0 : currentIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusItem(currentIndex < 0 ? items.length - 1 : currentIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusItem(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusItem(items.length - 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onItemSelect();
      triggerRef.current?.focus();
    }
  };

  return (
    <div
      className="relative"
      onMouseEnter={onHoverEnter}
      onMouseLeave={onHoverLeave}
      onBlur={(e) => onContainerBlur(e.relatedTarget)}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={(e) => {
          e.stopPropagation();
          onTriggerClick();
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`relative inline-flex cursor-pointer items-center gap-1 rounded-md py-1.5 text-[13.5px] font-medium transition-colors duration-150 hover:text-[#E5B88E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
          isSectionActive
            ? 'text-white'
            : isOpen
              ? 'text-[#E5B88E]'
              : 'text-white/95'
        }`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-white/75 transition-transform duration-150 ease-[var(--ease-fluent)] ${isOpen ? 'rotate-180 text-[#B98256]' : ''}`}
          aria-hidden="true"
        />
        {isSectionActive && (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#B98256]"
          />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className={`absolute top-full left-0 z-50 pt-3 ${widthClassName}`}>
            <motion.ul
              id={id}
              role="menu"
              onKeyDown={handleMenuKeyDown}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'scale(0.97) translateY(-4px)' }
              }
              animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'scale(0.97) translateY(-4px)' }
              }
              transition={{ duration: MOTION_DURATION.fast, ease: EASE_OUT }}
              style={{ transformOrigin: 'top left' }}
              className="w-full space-y-0.5 rounded-xl border border-[#38485D]/90 bg-[#0E1D30]/96 p-2 text-[#F4F0E8] shadow-[0_20px_50px_rgba(4,12,24,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl backdrop-saturate-150"
            >
              {items.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <li key={item.href} role="none">
                    <Link
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      role="menuitem"
                      href={item.href}
                      aria-current={item.isActive ? 'page' : undefined}
                      onClick={onItemSelect}
                      className={`group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none ${
                        item.isActive ? 'bg-[#B98256]/18 text-white' : 'text-[#F4F0E8]'
                      }`}
                    >
                      {Icon && (
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            item.isActive
                              ? 'border-[#B98256]/50 bg-[#B98256]/20 text-[#E5B88E]'
                              : 'border-white/10 bg-white/5 text-[#B98256] group-hover:border-[#B98256]/40 group-hover:bg-[#B98256]/15'
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[13.5px] leading-5 font-medium ${
                            item.isActive
                              ? 'text-[#E5B88E]'
                              : 'text-white group-hover:text-[#E5B88E]'
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="mt-0.5 block text-[12px] leading-4 text-[#F4F0E8]/65">
                            {item.description}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </motion.ul>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
