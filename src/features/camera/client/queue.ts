"use client";

import { createClient } from "@/lib/supabase/client";

/** Foto tomada que todavía no se registra en el servidor. Vive en el celular (IndexedDB). */
export type PendingShot = {
  clientId: string;
  slug: string;
  token: string;
  takenAt: number;
  width: number;
  height: number;
  original: Blob;
  filtered: Blob | null;
};

const DB_NAME = "avc-camera";
const STORE = "pending";
const BUCKET = "camera-photos";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: "clientId" });
      store.createIndex("token", "token");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const savePending = (shot: PendingShot) => tx("readwrite", (s) => s.put(shot));
export const removePending = (clientId: string) => tx("readwrite", (s) => s.delete(clientId));
export const listPending = (token: string) =>
  tx<PendingShot[]>("readonly", (s) => s.index("token").getAll(token) as IDBRequest<PendingShot[]>).then((rows) =>
    rows.sort((a, b) => a.takenAt - b.takenAt),
  );

export type UploadResult =
  | { kind: "done"; used: number; limit: number }
  /** El servidor no la acepta (cerrada o rollo lleno): se descarta. */
  | { kind: "rejected"; code: string; used?: number; limit?: number }
  /** Sin señal o error temporal: se reintenta después. */
  | { kind: "retry" };

async function call(slug: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/public/camera/${encodeURIComponent(slug)}/photos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, json };
}

/** Sube una foto: pide URLs firmadas, sube directo a Storage y la registra. */
export async function uploadShot(shot: PendingShot): Promise<UploadResult> {
  const common = { t: shot.token, client_id: shot.clientId, filtered: Boolean(shot.filtered) };
  try {
    const signed = await call(shot.slug, { ...common, action: "sign" });
    const j = signed.json;
    if (j.done) return { kind: "done", used: Number(j.used), limit: Number(j.limit) };
    if (signed.status === 409 || signed.status === 403) {
      return { kind: "rejected", code: String(j.code ?? "rejected"), used: Number(j.used) || undefined, limit: Number(j.limit) || undefined };
    }
    if (!j.ok) return { kind: "retry" };

    const storage = createClient().storage.from(BUCKET);
    const original = j.original as { path: string; token: string };
    const filtered = j.filtered as { path: string; token: string } | null;
    const uploads = await Promise.all([
      storage.uploadToSignedUrl(original.path, original.token, shot.original, { contentType: "image/jpeg", upsert: true }),
      filtered && shot.filtered
        ? storage.uploadToSignedUrl(filtered.path, filtered.token, shot.filtered, { contentType: "image/jpeg", upsert: true })
        : Promise.resolve({ error: null }),
    ]);
    if (uploads.some((u) => u.error)) return { kind: "retry" };

    const committed = await call(shot.slug, {
      ...common,
      action: "commit",
      taken_at: shot.takenAt,
      width: shot.width,
      height: shot.height,
    });
    const c = committed.json;
    if (c.ok) return { kind: "done", used: Number(c.used), limit: Number(c.limit) };
    if (committed.status === 409 && c.code === "full") return { kind: "rejected", code: "full", used: Number(c.used), limit: Number(c.limit) };
    if (committed.status === 403) return { kind: "rejected", code: "closed" };
    return { kind: "retry" };
  } catch {
    return { kind: "retry" };
  }
}
