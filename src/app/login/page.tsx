import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-redirect";
import { SignInButton } from "./sign-in-button";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  if (await getUser()) redirect(next);

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-3xl border bg-card p-8 text-center shadow-lg">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">Trip Map</h1>
          <p className="text-muted-foreground">Sign in to see your trips.</p>
        </div>
        {params.error && (
          <p role="alert" className="text-sm text-destructive">
            Sign-in did not finish. Try again.
          </p>
        )}
        <SignInButton next={next} />
      </div>
    </main>
  );
}
