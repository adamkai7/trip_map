"use client";

import { cn } from "cn";
import { ChevronUp, PanelRightClose, PanelRightOpen } from "lucide-react";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { useMediaQuery } from "@/components/ui/use-client";

const PHONE = "(max-width: 767px)";
// Must match --sheet-peek, which keeps the map clear of the collapsed sheet.
const SNAPS = ["168px", 0.55, 1] as const;

/**
 * The map with its details beside it: a resizable, collapsible panel on tablet and
 * desktop, a bottom sheet on phones. The map stays mounted across both.
 */
export function TripShell({
  map,
  panel,
  panelLabel,
}: {
  map: ReactNode;
  panel: ReactNode;
  /** Names the panel for screen readers, such as the trip's name. */
  panelLabel: string;
}) {
  const isPhone = useMediaQuery(PHONE);
  const [panelOpen, setPanelOpen] = useState(true);

  return (
    <main className="h-[calc(100dvh-var(--header-h))] min-h-0 w-full">
      <ResizablePanelGroup orientation="horizontal" className="trip-shell">
        <ResizablePanel id="trip-map" minSize="40%">
          <div className="relative size-full">
            <div className="size-full max-md:h-[calc(100%-var(--sheet-peek))]">{map}</div>
            <Button
              variant="ghost"
              size="icon"
              className="glass absolute top-3 right-3 max-md:hidden"
              aria-label={panelOpen ? "Hide details panel" : "Show details panel"}
              aria-expanded={panelOpen}
              onClick={() => setPanelOpen((open) => !open)}
            >
              {panelOpen ? <PanelRightClose /> : <PanelRightOpen />}
            </Button>
          </div>
        </ResizablePanel>
        {!isPhone && panelOpen && (
          <>
            <ResizableHandle withHandle aria-label="Resize details panel" />
            <ResizablePanel id="trip-details" defaultSize="35%" minSize="320px" maxSize="55%">
              <aside aria-label={panelLabel} className="@container h-full overflow-y-auto bg-background">
                {panel}
              </aside>
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>
      {isPhone && <PhoneSheet label={panelLabel}>{panel}</PhoneSheet>}
    </main>
  );
}

function PhoneSheet({ label, children }: { label: string; children: ReactNode }) {
  const [snap, setSnap] = useState<number | string | null>(SNAPS[0]);
  const index = Math.max(0, SNAPS.findIndex((point) => point === snap));
  const atTop = index === SNAPS.length - 1;

  const onHandleKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    setSnap(SNAPS[Math.min(SNAPS.length - 1, Math.max(0, index + step))]);
  };

  return (
    <Drawer
      open
      modal={false}
      disablePointerDismissal
      snapPoints={[...SNAPS]}
      snapPoint={snap}
      onSnapPointChange={(point, details) => {
        // Base UI reports null when a hard swipe is about to dismiss the drawer.
        if (point === null) details.cancel();
        setSnap(point ?? SNAPS[0]);
      }}
      snapToSequentialPoints
      // The sheet is part of the page, so a swipe down or Escape only shrinks it.
      onOpenChange={(open, details) => {
        if (open) return;
        details.cancel();
        setSnap(SNAPS[0]);
      }}
    >
      <DrawerContent initialFocus={false} finalFocus={false} className="bg-background">
        <DrawerTitle className="sr-only">{label}</DrawerTitle>
        <button
          type="button"
          aria-label={atTop ? "Collapse details" : "Expand details"}
          aria-expanded={index > 0}
          onClick={() => setSnap(SNAPS[atTop ? 0 : index + 1])}
          onKeyDown={onHandleKey}
          className="focus-inset flex h-8 w-full shrink-0 cursor-pointer flex-col items-center justify-center rounded-t-3xl"
        >
          <span aria-hidden="true" className="h-1.5 w-11 rounded-full bg-input" />
          <ChevronUp
            aria-hidden="true"
            className={cn("size-3 text-muted-foreground transition-transform", atTop && "rotate-180")}
          />
        </button>
        {/* The sheet keeps its full height and slides down, so pad the hidden part
            to let the end of the content scroll into view. */}
        <div
          className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(var(--drawer-snap-point-offset,0px)+env(safe-area-inset-bottom,0px))]"
        >
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
