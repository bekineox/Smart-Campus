/**
 * Motion tokens — single source of truth for JS (framer-motion) motion.
 *
 * Mirrors the CSS custom properties in `app/globals.css` so every animated
 * surface eases on the same Fluent 2 curves instead of hand-rolled values:
 *   --ease-fluent: cubic-bezier(0.16, 1, 0.3, 1)
 *   --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)
 *
 * Framer Motion's `<MotionConfig reducedMotion="user">` (mounted in
 * `components/providers.tsx`) already strips transform/layout animation for
 * users who request reduced motion, so components should not duplicate that
 * check for standard reveals.
 */

/** Fluent 2 exponential deceleration — matches `--ease-fluent`. */
export const EASE_FLUENT: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Drawer / sheet curve — matches `--ease-drawer`. */
export const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1];

/** Shared duration scale (seconds) — keep micro-interactions fast. */
export const MOTION_DURATION = {
  /** 150ms — hover/press/tooltips */
  fast: 0.15,
  /** 200ms — menus, dropdowns, toasts */
  base: 0.2,
  /** 300ms — drawers, sheets, modals */
  slow: 0.3,
  /** 550ms — scroll reveals on marketing surfaces */
  reveal: 0.55,
} as const;

/** Shared entrance/exit distances (px) — short offsets keep long lists calm. */
export const MOTION_DISTANCE = {
  /** 8px — micro shifts, dropdowns */
  sm: 8,
  /** 16px — standard reveals, drawers */
  md: 16,
} as const;

/** Standard transition for reveals and controls. */
export const fluentTransition = {
  duration: MOTION_DURATION.base,
  ease: EASE_FLUENT,
} as const;

/** Standard transition for drawers, sheets, and modal panels. */
export const drawerTransition = {
  duration: MOTION_DURATION.slow,
  ease: EASE_DRAWER,
} as const;
