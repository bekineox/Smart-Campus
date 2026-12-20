import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import Link from "next/link"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button touch-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-transparent bg-clip-padding text-[13px] font-medium whitespace-nowrap transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--ease-fluent)] outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 active:not-aria-[haspopup]:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(17,17,16,0.12)] hover:bg-[var(--primary-hover)]",
        outline:
          "border-border bg-card text-foreground shadow-[0_1px_2px_rgba(17,17,16,0.03)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-hover)] aria-expanded:bg-[var(--surface-hover)]",
        secondary:
          "bg-secondary text-secondary-foreground border-transparent hover:bg-accent-hover hover:text-foreground aria-expanded:bg-secondary",
        ghost:
          "text-muted-foreground hover:bg-[var(--sidebar-item-hover)] hover:text-foreground aria-expanded:bg-[var(--sidebar-item-hover)]",
        destructive:
          "border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive/18 focus-visible:border-destructive/40 focus-visible:ring-destructive/25 dark:bg-destructive/15 dark:hover:bg-destructive/25",
        accent:
          "border-border bg-card text-foreground shadow-[0_1px_2px_rgba(17,17,16,0.03)] hover:bg-secondary hover:border-[var(--border-hover)]",
        link: "text-foreground underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-1.5",
        xs: "h-7 rounded-full px-2.5 text-xs",
        sm: "h-8.5 rounded-full px-3.5 text-[12.5px]",
        lg: "h-10.5 rounded-full px-5 text-[13.5px]",
        icon: "touch-icon size-9",
        "icon-xs": "touch-icon size-7 rounded-full",
        "icon-sm": "touch-icon size-8 rounded-full",
        "icon-lg": "touch-icon size-10 rounded-full",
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
