import { cn } from "cn"
import { CalendarDays } from "lucide-react"
import type { CSSProperties } from "react"
import type { TripStatus, TripSummary } from "@/lib/types"

const STATUS: Record<TripStatus, { label: string; className: string }> = {
  dreaming: { label: "Dreaming", className: "bg-idea-soft text-idea" },
  planning: { label: "Planning", className: "bg-warning-soft text-warning" },
  booked: { label: "Booked", className: "bg-success-soft text-success" },
}

function StatusBadge({ status, className }: { status: TripStatus; className?: string }) {
  const { label, className: tone } = STATUS[status]
  return (
    <span
      data-slot="status-badge"
      className={cn(
        "inline-flex h-6 w-fit items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold",
        tone,
        className
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}

// Built by hand: Intl output differs between Node and browsers, which breaks hydration.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const parseDay = (value: string) => new Date(`${value}T00:00:00Z`)
const monthDay = (date: Date) => `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
const fullDay = (date: Date) => `${monthDay(date)}, ${date.getUTCFullYear()}`

function formatTripDates({ startDate, endDate }: Pick<TripSummary, "startDate" | "endDate">) {
  if (!startDate) return endDate ? `Until ${fullDay(parseDay(endDate))}` : "No dates yet"
  const start = parseDay(startDate)
  if (!endDate) return `From ${fullDay(start)}`
  if (endDate === startDate) return fullDay(start)
  const end = parseDay(endDate)
  if (start.getUTCFullYear() !== end.getUTCFullYear()) return `${fullDay(start)} – ${fullDay(end)}`
  const until = start.getUTCMonth() === end.getUTCMonth() ? end.getUTCDate() : monthDay(end)
  return `${monthDay(start)} – ${until}, ${end.getUTCFullYear()}`
}

/** Inclusive day count, or null unless both dates are set. */
function tripDayCount({ startDate, endDate }: Pick<TripSummary, "startDate" | "endDate">) {
  if (!startDate || !endDate) return null
  return Math.round((parseDay(endDate).getTime() - parseDay(startDate).getTime()) / 86_400_000) + 1
}

function TripDates({
  trip,
  className,
}: {
  trip: Pick<TripSummary, "startDate" | "endDate">
  className?: string
}) {
  return (
    <span data-slot="trip-dates" className={cn("inline-flex items-center gap-1.5", className)}>
      <CalendarDays aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="tabular-nums">{formatTripDates(trip)}</span>
    </span>
  )
}

/** The gradient cover, standing in until trips have photos. */
function tripCoverStyle(color: string): CSSProperties {
  return {
    backgroundColor: color,
    backgroundImage: `radial-gradient(120% 90% at 85% 0%, rgb(255 255 255 / 0.22), transparent 55%), linear-gradient(160deg, ${color} 30%, color-mix(in oklab, ${color} 45%, #0b1020))`,
  }
}

export { StatusBadge, TripDates, formatTripDates, tripCoverStyle, tripDayCount }
