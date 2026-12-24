import { MapPinOff, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function MapPlaceholder({
  title,
  children,
  icon: Icon = MapPinOff,
}: {
  title: string;
  children: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div role="status" className="map-backdrop grid size-full place-items-center overflow-y-auto p-6">
      <div className="glass flex max-w-sm flex-col items-center gap-3 rounded-4xl px-6 py-7 text-center">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Icon aria-hidden="true" className="size-6" />
        </span>
        <p className="text-base font-bold">{title}</p>
        <div className="text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}
