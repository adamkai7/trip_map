import { Lock } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

/** Shown instead of a trip. It names no trip and loads no map. */
export function NoAccess({
  email,
  homeHref = "/trips",
  signOutAction,
}: {
  email?: string;
  homeHref?: string;
  /** A route to POST to, or a server action. */
  signOutAction?: ComponentProps<"form">["action"];
}) {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-4xl border bg-card p-8 text-center shadow-elevated">
        <span className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Lock aria-hidden="true" className="size-7" />
        </span>
        <h1 className="text-2xl font-bold">No access</h1>
        <p className="text-sm text-muted-foreground">
          This trip has not been shared with{" "}
          {email ? <strong className="font-semibold break-words text-foreground">{email}</strong> : "you"}.
          Ask its owner to invite this Google account.
        </p>
        <div className="mt-2 flex w-full flex-col gap-2">
          <Link href={homeHref} className={buttonVariants({ size: "lg" })}>
            Go to your trips
          </Link>
          {signOutAction && (
            <form
              action={signOutAction}
              method={typeof signOutAction === "string" ? "post" : undefined}
            >
              <Button type="submit" variant="outline" size="lg" className="w-full">
                Sign out
              </Button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
