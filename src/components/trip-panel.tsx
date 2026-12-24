import { Eye, MapPin, Pencil, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, formatTripDates, tripCoverStyle, tripDayCount } from "@/components/ui/trip-meta";
import type { PlacePin, TripRole, TripSummary } from "@/lib/types";

const ROLES: Record<TripRole, { label: string; detail: string; icon: typeof Eye }> = {
  owner: { label: "Owner", detail: "You can edit and share this trip.", icon: ShieldCheck },
  editor: { label: "Editor", detail: "You can edit this trip.", icon: Pencil },
  viewer: { label: "Viewer", detail: "You can look, but not change anything.", icon: Eye },
};

export function TripPanel({
  trip,
  role,
  color,
  pins = [],
  actions,
  children,
}: {
  trip: TripSummary;
  role: TripRole;
  color: string;
  /** This trip's saved places. */
  pins?: PlacePin[];
  /** Buttons such as edit and delete. Leave out what the role cannot do. */
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const days = tripDayCount(trip);
  const { label, detail, icon: RoleIcon } = ROLES[role];

  return (
    <div className="flex flex-col gap-4 p-3 md:p-4">
      <div
        className="flex flex-col justify-end gap-2 rounded-4xl p-4 text-white shadow-card md:min-h-36 md:p-5"
        style={tripCoverStyle(color)}
      >
        <StatusBadge status={trip.status} className="bg-black/50 text-white" />
        <h1 className="text-2xl leading-tight font-bold break-words md:text-3xl">{trip.name}</h1>
      </div>

      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}

      <dl className="grid grid-cols-[1fr_auto] gap-2">
        <div className="rounded-2xl border bg-card p-3">
          <dt className="text-xs font-medium text-muted-foreground">Dates</dt>
          <dd className="text-sm font-semibold tabular-nums">{formatTripDates(trip)}</dd>
        </div>
        <div className="min-w-20 rounded-2xl border bg-card p-3 text-center">
          <dt className="text-xs font-medium text-muted-foreground">
            {days === 1 ? "Day" : "Days"}
          </dt>
          <dd className="text-sm font-semibold tabular-nums">{days ?? "–"}</dd>
        </div>
      </dl>

      <p className="flex items-center gap-3 rounded-2xl border bg-card p-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
          <RoleIcon aria-hidden="true" className="size-4" />
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-semibold">{label}</span>
          <span className="text-xs text-muted-foreground">{detail}</span>
        </span>
      </p>

      {children}

      <section aria-labelledby="trip-places-heading" className="rounded-4xl border bg-card p-4">
        <h2 id="trip-places-heading" className="text-base font-bold">
          Places
        </h2>
        {pins.length === 0 ? (
          <EmptyState icon={MapPin} title="No places yet" className="py-5" />
        ) : (
          <ul className="mt-2 flex flex-col divide-y">
            {pins.map((pin) => (
              <li key={pin.id} className="flex items-center gap-3 py-2.5 text-sm font-medium">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full ring-1 ring-white/70"
                  style={{ background: color }}
                />
                <span className="min-w-0 break-words">{pin.title}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
