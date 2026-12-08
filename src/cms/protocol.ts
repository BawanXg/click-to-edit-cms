import type { Patches } from "./patches";

export type ToPreview =
  | { type: "cms:patches"; patches: Patches }
  | { type: "cms:deselect" };

export type ToEditor =
  | { type: "cms:ready" }
  | { type: "cms:select"; path: string };

export function readMessage<T extends { type: string }>(event: MessageEvent): T | null {
  if (event.origin !== window.location.origin) return null;
  const data: unknown = event.data;
  if (data === null || typeof data !== "object") return null;
  const type = (data as { type?: unknown }).type;
  return typeof type === "string" && type.startsWith("cms:") ? (data as T) : null;
}
