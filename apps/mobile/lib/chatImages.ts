import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const BUCKET = "chat-images";

// The bucket refuses anything over 5 MB or not JPEG (0023). Every photo is shrunk
// and re-encoded to JPEG here until it is under TARGET_BYTES, far below that cap,
// so a send never fails on size or format whatever the phone's camera produces
// (HEIC, PNG, 48 MP). Re-encoding from pixels also drops the original's metadata,
// including where it was taken.
const TARGET_BYTES = 1.5 * 1024 * 1024;
const STEPS: { edge: number; quality: number }[] = [
  { edge: 1600, quality: 0.7 },
  { edge: 1600, quality: 0.55 },
  { edge: 1280, quality: 0.5 },
  { edge: 1024, quality: 0.45 },
  { edge: 800, quality: 0.4 },
  { edge: 640, quality: 0.35 },
];

export type PreparedPhoto = { uri: string; bytes: Uint8Array; width: number; height: number };
// What a message stores about its photo: where it is and its size in pixels.
export type SentPhoto = { path: string; width: number; height: number };

// Asks for the camera when needed (the library needs no permission to pick one).
// Returns the picked photo's local uri, or null if he backed out.
export async function pickPhoto(source: "camera" | "library"): Promise<string | null | { denied: true }> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: "images", quality: 1, exif: false, allowsEditing: false };
  if (source === "camera") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { denied: true };
  }
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return null;
  return result.assets[0].uri;
}

// Shrinks the photo (longest side at most 1600 px, smaller if needed) and re-encodes
// it as JPEG until it fits. Throws only if even the smallest step is too big.
export async function preparePhoto(uri: string): Promise<PreparedPhoto> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const longest = Math.max(original.width, original.height);
  for (const step of STEPS) {
    const context = ImageManipulator.manipulate(uri);
    if (longest > step.edge) {
      context.resize(original.width >= original.height ? { width: step.edge, height: null } : { width: null, height: step.edge });
    }
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: step.quality, base64: true });
    if (!saved.base64) continue;
    const bytes = decodeBase64(saved.base64);
    if (bytes.byteLength <= TARGET_BYTES) return { uri: saved.uri, bytes, width: saved.width, height: saved.height };
  }
  throw new Error("That photo is too large to send. Try another one.");
}

// Uploads into his own folder for this room: {ministry}/{room}/{scope}/{me}/{uuid}.jpg.
// Storage RLS (0023) allows only a room he can post in. Retries once on a dropped
// connection. Returns the object path to attach to the message.
export async function uploadPhoto(folder: string, photo: PreparedPhoto): Promise<string> {
  const path = `${folder}/${uuidV4()}.jpg`;
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await supabase.storage.from(BUCKET).upload(path, photo.bytes, { contentType: "image/jpeg", upsert: false });
    if (!error) return path;
    lastError = error.message;
  }
  throw new Error(lastError || "Could not upload the photo.");
}

// The on-screen size of a photo in a bubble: its own shape, fitted inside
// MAX_W x MAX_H. Very wide or very tall photos stop at MIN on the short side (and are
// trimmed a little there). Photos with no stored size show as a square.
const MAX_W = 240;
const MAX_H = 300;
const MIN = 120;
export function photoSize(width: number | null, height: number | null) {
  if (!width || !height) return { width: 230, height: 230 };
  const scale = Math.min(MAX_W / width, MAX_H / height);
  return { width: Math.round(Math.max(width * scale, MIN)), height: Math.round(Math.max(height * scale, MIN)) };
}

// The message columns for a photo (or none).
export const photoColumns = (photo: SentPhoto | null) =>
  photo ? { image_path: photo.path, image_width: photo.width, image_height: photo.height } : { image_path: null };

// The folder a man uploads into for a room.
export const photoFolder = (ministryId: string, room: "group" | "ministry" | "leaders", scopeId: string, me: string) =>
  `${ministryId}/${room}/${scopeId}/${me}`;

// ---------- Showing photos ----------
// Signed URLs for private photos, shared across screens and refreshed before they
// expire. Storage RLS signs only photos whose message he can read.
const SIGN_FOR = 60 * 60; // seconds
const cache = new Map<string, { url: string; expires: number }>();

export function useSignedPhotos(paths: string[]) {
  const key = [...new Set(paths)].sort().join("|");
  const [, setVersion] = useState(0);

  useEffect(() => {
    const wanted = key ? key.split("|") : [];
    const now = Date.now();
    const missing = wanted.filter((p) => (cache.get(p)?.expires ?? 0) < now + 5 * 60 * 1000);
    if (!missing.length) return;
    let live = true;
    void supabase.storage.from(BUCKET).createSignedUrls(missing, SIGN_FOR).then(({ data }) => {
      for (const s of data ?? []) {
        if (s.path && s.signedUrl) cache.set(s.path, { url: s.signedUrl, expires: Date.now() + SIGN_FOR * 1000 });
      }
      if (live) setVersion((v) => v + 1);
    });
    return () => {
      live = false;
    };
  }, [key]);

  return (path: string) => cache.get(path)?.url ?? null;
}

// ---------- Helpers ----------
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const LOOKUP = (() => {
  const t = new Uint8Array(256);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

function decodeBase64(input: string): Uint8Array {
  const clean = input.replace(/[^A-Za-z0-9+/]/g, "");
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = LOOKUP[clean.charCodeAt(i)]!;
    const b = LOOKUP[clean.charCodeAt(i + 1)]!;
    const c = LOOKUP[clean.charCodeAt(i + 2)] ?? 0;
    const d = LOOKUP[clean.charCodeAt(i + 3)] ?? 0;
    out[o++] = (a << 2) | (b >> 4);
    if (i + 2 < clean.length) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (i + 3 < clean.length) out[o++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, o);
}

// Lowercase v4 uuid for the file name (the database checks the shape). Uniqueness
// is all it needs: who can read the photo is decided by RLS, not by the name.
function uuidV4() {
  const hex = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) s += "-";
    else if (i === 14) s += "4";
    else if (i === 19) s += hex[8 + Math.floor(Math.random() * 4)];
    else s += hex[Math.floor(Math.random() * 16)];
  }
  return s;
}
