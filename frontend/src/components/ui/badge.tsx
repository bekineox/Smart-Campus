import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-5.5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border px-2 py-0.5 text-[12px] leading-none font-medium tracking-tight whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground [a]:hover:bg-primary/85",
        secondary:
          "border-border bg-secondary text-secondary-foreground [a]:hover:bg-accent-hover",
        destructive:
          "border-[var(--color-status-critical-border)] bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)] [a]:hover:opacity-90",
        outline:
          "border-border bg-transparent text-foreground [a]:hover:bg-muted",
        accent:
          "border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)]",
        ghost:
          "border-transparent hover:bg-muted hover:text-foreground",
        link: "border-transparent text-[var(--accent-signal-foreground)] underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
