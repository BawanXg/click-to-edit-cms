import type { Patches } from "./patches";

/**
 * The messages the editor (/admin) and the preview iframe send each other
 * with window.postMessage. Both pages are on the same origin, and both
 * sides check that before trusting a message.
 */

/** Editor -> preview */
export type ToPreview =
  | { type: "cms:patches"; patches: Patches }
  | { type: "cms:deselect" };

/** Preview -> editor */
export type ToEditor =
  | { type: "cms:ready" }
  | { type: "cms:select"; path: string };

/** A message from `event` if it came from our own origin and looks like ours. */
export function readMessage<T extends { type: string }>(event: MessageEvent): T | null {
  if (event.origin !== window.location.origin) return null;
  const data: unknown = event.data;
  if (data === null || typeof data !== "object") return null;
  const type = (data as { type?: unknown }).type;
  return typeof type === "string" && type.startsWith("cms:") ? (data as T) : null;
}
