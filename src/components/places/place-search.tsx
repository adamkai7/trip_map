"use client";

import { Loader2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveGooglePlace } from "@/app/(app)/trips/[tripId]/places/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Suggestion = { placeId: string; label: string };

export function PlaceSearch({ tripId, disabled }: { tripId: string; disabled?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const sessionRef = useRef(crypto.randomUUID());
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function search(value: string) {
    setQuery(value);
    setTitle(value);
    if (value.trim().length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    startTransition(() => {
      void (async () => {
      const response = await fetch("/api/places/autocomplete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId,
          input: value,
          sessionToken: sessionRef.current,
        }),
      });
      if (!response.ok) {
        setSuggestions([]);
        return;
      }
      const json = (await response.json()) as { suggestions?: Suggestion[] };
      setSuggestions(json.suggestions ?? []);
      setOpen(true);
      })();
    });
  }

  function save(placeId: string, suggested: string) {
    const saveTitle = title.trim() || query.trim() || suggested.split("—")[0].trim();
    startTransition(() => {
      void (async () => {
      const result = await saveGooglePlace({
        tripId,
        title: saveTitle,
        googlePlaceId: placeId,
        category: "sight",
      });
      if (!result.ok) return toast.error(result.error);
      toast.success("Place saved");
      sessionRef.current = crypto.randomUUID();
      setQuery("");
      setTitle("");
      setSuggestions([]);
      setOpen(false);
      router.refresh();
      })();
    });
  }

  return (
    <div className="relative w-full max-w-md">
      <div className="flex items-center gap-2">
        <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <Input
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder="Search places"
          disabled={disabled || pending}
          value={query}
          onChange={(event) => search(event.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
        />
        {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
      </div>
      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="glass absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-2xl border p-1 text-sm shadow-elevated"
        >
          {suggestions.map((item) => (
            <li key={item.placeId} role="option" aria-selected={false}>
              <Button
                type="button"
                variant="ghost"
                className="h-auto w-full justify-start whitespace-normal px-3 py-2 text-left font-normal"
                onClick={() => save(item.placeId, item.label)}
              >
                {item.label}
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">Google</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}