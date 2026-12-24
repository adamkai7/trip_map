"use client";

import { ImagePlus, Star, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { toast } from "sonner";
import {
  deletePhoto,
  registerPhoto,
  setTripCover,
  updatePhotoCaption,
} from "@/app/(app)/trips/[tripId]/media/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { preparePhoto } from "@/lib/media/resize";
import type { MediaPhoto } from "@/lib/media/types";
import type { PlacePin, TripRole } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";

export function PhotoGallery({
  tripId,
  role,
  pins,
  photos,
  thumbUrls,
  coverMediaId,
}: {
  tripId: string;
  role: TripRole;
  pins: PlacePin[];
  photos: MediaPhoto[];
  thumbUrls: Record<string, string>;
  coverMediaId: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const canEdit = role === "owner" || role === "editor";
  const targetPlaceId = pins[0]?.id;

  function upload(file: File) {
    if (!targetPlaceId) {
      toast.error("Add a place before uploading photos.");
      return;
    }
    startTransition(() => {
      void (async () => {
        try {
          const prepared = await preparePhoto(file);
          const registered = await registerPhoto({
            tripId,
            placeId: targetPlaceId,
            byteSize: prepared.byteSize,
            width: prepared.width,
            height: prepared.height,
          });
          if (!registered.ok) return toast.error(registered.error);
          const supabase = createClient();
          const full = await supabase.storage
            .from("media")
            .upload(registered.storagePath, prepared.full, {
              contentType: "image/jpeg",
              upsert: false,
            });
          if (full.error) return toast.error("Upload failed.");
          const thumb = await supabase.storage
            .from("media")
            .upload(registered.thumbPath, prepared.thumb, {
              contentType: "image/jpeg",
              upsert: false,
            });
          if (thumb.error) return toast.error("Thumbnail upload failed.");
          toast.success("Photo uploaded");
          router.refresh();
        } catch {
          toast.error("Could not process that photo.");
        }
      })();
    });
  }

  return (
    <section aria-labelledby="trip-photos-heading" className="rounded-4xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="trip-photos-heading" className="text-base font-bold">
          Photos
        </h2>
        {canEdit && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) upload(file);
                event.target.value = "";
              }}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus aria-hidden="true" className="size-4" />
              Add photo
            </Button>
          </>
        )}
      </div>
      {photos.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No photos yet.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.id} className="flex flex-col gap-1 rounded-xl border p-1">
              {thumbUrls[photo.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbUrls[photo.id]}
                  alt={photo.caption || "Trip photo"}
                  className="aspect-square w-full rounded-lg object-cover"
                />
              ) : (
                <div className="aspect-square rounded-lg bg-muted" />
              )}
              {canEdit && (
                <PhotoCardActions
                  tripId={tripId}
                  photo={photo}
                  isCover={coverMediaId === photo.id}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PhotoCardActions({
  tripId,
  photo,
  isCover,
}: {
  tripId: string;
  photo: MediaPhoto;
  isCover: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-1 px-1 pb-1">
      <Input
        defaultValue={photo.caption}
        placeholder="Caption"
        className="h-8 text-xs"
        disabled={pending}
        onBlur={(event) => {
          const caption = event.target.value;
          startTransition(() => {
            void (async () => {
              const result = await updatePhotoCaption(tripId, photo.id, caption);
              if (!result.ok) toast.error(result.error);
              else router.refresh();
            })();
          });
        }}
      />
      <div className="flex gap-1">
        <Button
          type="button"
          size="sm"
          variant={isCover ? "default" : "ghost"}
          className="h-7 flex-1 text-xs"
          disabled={pending || isCover}
          onClick={() => {
            startTransition(() => {
              void (async () => {
                const result = await setTripCover(tripId, photo.id);
                if (!result.ok) toast.error(result.error);
                else router.refresh();
              })();
            });
          }}
        >
          <Star aria-hidden="true" className="size-3.5" />
          Cover
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-7"
          disabled={pending}
          aria-label="Delete photo"
          onClick={() => {
            startTransition(() => {
              void (async () => {
                const result = await deletePhoto(tripId, photo.id);
                if (!result.ok) toast.error(result.error);
                else router.refresh();
              })();
            });
          }}
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}