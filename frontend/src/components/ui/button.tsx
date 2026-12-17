import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import Link from "next/link"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button touch-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-transparent bg-clip-padding text-[13px] font-medium whitespace-nowrap transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-fluent)] outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 active:not-aria-[haspopup]:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
        outline:
          "border-border bg-card text-foreground shadow-[inset_0_1px_0_var(--specular-edge)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-hover)] aria-expanded:bg-[var(--surface-hover)]",
        secondary:
          "bg-secondary text-secondary-foreground border-border/60 hover:bg-accent-hover hover:text-foreground aria-expanded:bg-secondary",
        ghost:
          "text-muted-foreground hover:bg-[var(--sidebar-item-hover)] hover:text-foreground aria-expanded:bg-[var(--sidebar-item-hover)]",
        destructive:
          "border-destructive/25 bg-destructive/10 text-destructive hover:bg-destructive/18 focus-visible:border-destructive/40 focus-visible:ring-destructive/25 dark:bg-destructive/15 dark:hover:bg-destructive/25",
        accent:
          "border-[var(--accent-signal)]/30 bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)] hover:bg-[var(--accent-signal)]/20",
        link: "text-[var(--accent-signal-foreground)] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 py-1.5",
        xs: "h-7 rounded-md px-2 text-xs",
        sm: "h-8 rounded-md px-3 text-[13px]",
        lg: "h-10 rounded-md px-5 text-sm",
        icon: "touch-icon size-9",
        "icon-xs": "touch-icon size-7 rounded-md",
        "icon-sm": "touch-icon size-8 rounded-md",
        "icon-lg": "touch-icon size-10 rounded-md",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      suppressHydrationWarning
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> &
  VariantProps<typeof buttonVariants> & {
    className?: string
  }

/**
 * Anchor element styled as a button for navigation CTAs.
 *
 * Keeps native link semantics (screen readers announce "link", middle-click /
 * open-in-new-tab work) while sharing the exact visual contract of `Button`.
 * Never nest `<Button>` inside `<Link>` — that renders invalid `<a><button>`.
 */
function ButtonLink({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      data-slot="button-link"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, ButtonLink, buttonVariants }
