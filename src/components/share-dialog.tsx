"use client";

// Derived from liketrek/TREK client/src/components/Trips/TripShareDialog.tsx (layout: invite row,
// member list, copy link) @ b97d3b49, AGPL-3.0. Modified 2026-12-24.

import { Link2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { changeRole, inviteMember, removeMember } from "@/app/(app)/trips/[tripId]/members/actions";
import type { ActionResult } from "@/lib/action-result";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TripMember } from "@/lib/trips";
import type { TripSummary } from "@/lib/types";

type InviteRole = "editor" | "viewer";

const ROLE_LABELS = { owner: "Owner", editor: "Editor", viewer: "Viewer" } as const;

const selectClass =
  "h-9 rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export function ShareDialog({
  trip,
  members,
  canManage,
  open,
  onOpenChange,
}: {
  trip: TripSummary;
  members: TripMember[];
  /** Only the owner (and the super user) can change who has access. */
  canManage: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, done: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setError(result.error);
      done();
      router.refresh();
    });
  }

  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const input = { email: String(form.get("email") ?? ""), role: String(form.get("role")) as InviteRole };
    run(
      () => inviteMember(trip.id, input),
      () => {
        element.reset();
        toast.success("Added. Send them the trip link.");
      },
    );
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/trips/${trip.id}`);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy. Copy the address bar instead.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share “{trip.name}”</DialogTitle>
          <DialogDescription>
            Only the people listed here can open the link, after signing in with that Google account.
          </DialogDescription>
        </DialogHeader>

        {canManage && (
          <form onSubmit={invite} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="invite-email">Google email</Label>
              <Input id="invite-email" name="email" type="email" required autoComplete="off" />
            </div>
            <div className="flex gap-2">
              <select name="role" aria-label="Role" defaultValue="editor" className={`${selectClass} flex-1`}>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <Button type="submit" disabled={pending}>
                Invite
              </Button>
            </div>
          </form>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <ul className="flex flex-col divide-y" aria-label="People with access">
          {members.map((member) => (
            <li key={member.email} className="flex items-center gap-2 py-2">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold uppercase"
              >
                {member.email[0]}
              </span>
              <span className="min-w-0 flex-1 truncate" title={member.email}>
                {member.email}
              </span>
              {canManage && member.role !== "owner" ? (
                <>
                  <select
                    aria-label={`Role for ${member.email}`}
                    value={member.role}
                    disabled={pending}
                    className={selectClass}
                    onChange={(event) => {
                      const role = event.target.value as InviteRole;
                      run(
                        () => changeRole(trip.id, { email: member.email, role }),
                        () => toast.success("Role changed"),
                      );
                    }}
                  >
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${member.email}`}
                    disabled={pending}
                    onClick={() =>
                      run(
                        () => removeMember(trip.id, member.email),
                        () => toast.success("Removed"),
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                </>
              ) : (
                <Badge variant="secondary">{ROLE_LABELS[member.role]}</Badge>
              )}
            </li>
          ))}
        </ul>

        <Button variant="outline" onClick={copyLink}>
          <Link2 /> Copy link
        </Button>
        <p className="text-xs text-muted-foreground">The site&apos;s administrator can also see this trip.</p>
      </DialogContent>
    </Dialog>
  );
}
