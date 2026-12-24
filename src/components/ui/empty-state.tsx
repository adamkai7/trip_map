/*
 * Derived from liketrek/TREK client/src/components/shared/EmptyState.tsx
 * @ b97d3b49, AGPL-3.0. Modified 2026-12-24.
 */
import { cn } from "cn"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      data-slot="empty-state"
      className={cn("flex flex-col items-center gap-3 px-4 py-9 text-center", className)}
    >
      <span className="grid size-16 place-items-center rounded-4xl border bg-muted">
        <Icon aria-hidden="true" className="size-7 text-muted-foreground" />
      </span>
      <div className="flex max-w-xs flex-col gap-1">
        <p className="text-sm font-semibold">{title}</p>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export { EmptyState }
