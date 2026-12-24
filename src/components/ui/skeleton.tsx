/*
 * Derived from liketrek/TREK client/src/components/shared/Skeleton.tsx
 * @ b97d3b49, AGPL-3.0. Modified 2026-12-24.
 */
import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-sm select-none", className)}
      {...props}
    />
  )
}

export { Skeleton }
