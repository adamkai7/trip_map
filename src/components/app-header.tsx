"use client";

import { Download, LogOut } from "lucide-react";
import Link from "next/link";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { ThemeMenuItems, ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Trip Map's own mark: a dashed route ending at a pin. */
export function AppMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M7.5 25c4.5 0 3-5 8.5-5"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="0.5 4"
        className="stroke-primary-foreground"
      />
      <path
        d="M20.5 5.5a6 6 0 0 0-6 6c0 4.3 6 10 6 10s6-5.7 6-10a6 6 0 0 0-6-6Zm0 8.3a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z"
        fillRule="evenodd"
        className="fill-primary-foreground"
      />
    </svg>
  );
}

export function AppHeader({
  user,
  switcher,
  actions,
  homeHref = "/trips",
  sourceHref,
  signOutAction,
}: {
  user?: { email: string; name?: string | null };
  switcher?: ReactNode;
  /** Page actions, such as the Share button. */
  actions?: ReactNode;
  homeHref?: string;
  /** The deployed version's source download. */
  sourceHref?: string;
  /** A route to POST to, or a server action. */
  signOutAction?: ComponentProps<"form">["action"];
}) {
  return (
    <header className="glass sticky top-0 z-40 flex h-(--header-h) shrink-0 items-center gap-2 border-x-0 border-t-0 px-3 pt-[env(safe-area-inset-top,0px)] sm:gap-3 sm:px-4">
      <Link href={homeHref} className="flex shrink-0 items-center gap-2.5 rounded-md">
        <AppMark className="size-8" />
        <span className="text-base font-bold tracking-tight max-sm:sr-only">Trip Map</span>
      </Link>
      {switcher}
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {actions}
        <ThemeToggle className={user ? "max-sm:hidden" : undefined} />
        {user && <UserMenu user={user} sourceHref={sourceHref} signOutAction={signOutAction} />}
      </div>
    </header>
  );
}

function UserMenu({
  user,
  sourceHref,
  signOutAction,
}: {
  user: { email: string; name?: string | null };
  sourceHref?: string;
  signOutAction?: ComponentProps<"form">["action"];
}) {
  const form = useRef<HTMLFormElement>(null);
  const initial = Array.from((user.name || user.email).trim())[0]?.toUpperCase();

  return (
    <>
      {signOutAction && (
        // Outside the menu, which unmounts as soon as an item is chosen.
        <form
          ref={form}
          hidden
          action={signOutAction}
          method={typeof signOutAction === "string" ? "post" : undefined}
        />
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" className="rounded-full" aria-label="Account" />}
        >
          <span
            aria-hidden="true"
            className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground ring-1 ring-border"
          >
            {initial}
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="break-all">
              {user.name && <span className="block text-sm text-foreground">{user.name}</span>}
              {user.email}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <ThemeMenuItems />
          {(sourceHref || signOutAction) && <DropdownMenuSeparator />}
          {sourceHref && (
            <DropdownMenuItem render={<a href={sourceHref} />}>
              <Download aria-hidden="true" />
              Source code
            </DropdownMenuItem>
          )}
          {signOutAction && (
            <DropdownMenuItem onClick={() => form.current?.requestSubmit()}>
              <LogOut aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
