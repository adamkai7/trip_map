import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";

export default async function SignedInLayout({ children }: { children: ReactNode }) {
  await requireUser();
  return <div className="flex min-h-dvh flex-1 flex-col">{children}</div>;
}
