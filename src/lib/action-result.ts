export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

export const fail = (error: string) => ({ ok: false as const, error });

/** Turns a database refusal into a sentence; anything unexpected is logged. */
export function actionError(error: { code?: string; message: string }, fallback: string) {
  if (error.code === "42501") return fail("You don't have permission to do that.");
  console.error(`${fallback} ${error.code ?? ""} ${error.message}`);
  return fail(fallback);
}
