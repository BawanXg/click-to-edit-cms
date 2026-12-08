import { readPatchFile, type Patches } from "./patches";

export const STORAGE_KEY = "click-to-edit-cms:patches";

export function loadPatches(): Patches {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? readPatchFile(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function savePatches(patches: Patches): void {
  try {
    if (Object.keys(patches).length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(patches));
  } catch {
  }
}
