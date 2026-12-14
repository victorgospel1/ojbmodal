"use client";

import { useCallback } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export const MAX_BYTES = 5 * 1024 * 1024;
export const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Uploads an image to Convex file storage (admin only). Throws a readable Error for bad files. */
export function useUpload() {
  const generate = useMutation(api.admin.generateUploadUrl);
  return useCallback(
    async (file: File): Promise<Id<"_storage">> => {
      if (!ALLOWED.includes(file.type)) throw new Error("Use a JPG, PNG, WebP or AVIF image.");
      if (file.size > MAX_BYTES) throw new Error("Image is too large (max 5MB).");
      const url = await generate();
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": file.type }, body: file });
      if (!res.ok) throw new Error("Upload failed. Check your connection and try again.");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      return storageId;
    },
    [generate],
  );
}
