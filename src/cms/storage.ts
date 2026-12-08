import { readPatchFile, type Patches } from "./patches";

/**
 * Saved edits live in this browser's localStorage. There is no server in
 * this demo: nothing you change is visible to anyone else.
 */
export const STORAGE_KEY = "click-to-edit-cms:patches";

export function loadPatches(): Patches {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? readPatchFile(JSON.parse(raw)) : {};
  } catch {
    // Corrupt or unreadable storage: start clean rather than crash the page.
    return {};
  }
}

export function savePatches(patches: Patches): void {
  try {
    if (Object.keys(patches).length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(patches));
  } catch {
    // Storage can be full or blocked (private mode); the edit still shows live.
  }
}
