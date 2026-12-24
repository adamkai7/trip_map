import { TriangleAlert } from "lucide-react";

/** Shown when env and database access lists are out of sync or cannot be applied. */
export function AccessSyncBanner({ message, detailed = false }: { message: string; detailed?: boolean }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 border-b border-amber-500/30 bg-amber-500/15 px-3 py-2 text-sm text-amber-950 dark:text-amber-100"
    >
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>
        <strong className="font-semibold">Access settings are not in sync.</strong> {message}
        {detailed && (
          <>
            {" "}
            Who can create trips or use super-user powers may not match this deployment&apos;s environment until
            this is fixed and the app restarts.
          </>
        )}
      </p>
    </div>
  );
}