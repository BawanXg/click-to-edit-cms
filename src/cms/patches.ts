/**
 * Path-level patches.
 *
 * Edits are not stored as a full copy of the content. They are stored as a
 * flat map from a dotted path to the new value:
 *
 *   { "hero.title": "Juniper Coffee", "menu.items.0.price": 4 }
 *
 * The real content in src/content.ts stays the source of truth, and the
 * patches are laid over it. If a developer later changes a field nobody has
 * edited, that change still reaches the site.
 *
 * Every function here is pure: it never mutates its input.
 */

import { strip } from "./stega";

export type Patches = Record<string, unknown>;

/** The shape of an exported / imported patch file. */
export type PatchFile = {
  version: 1;
  patches: Patches;
};

// Paths that could reach Object.prototype through a plain object.
const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);

function splitPath(path: string): string[] {
  return path === "" ? [] : path.split(".");
}

function isContainer(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

/** The value at `path`, or undefined if any part of the path is missing. */
export function getAt(root: unknown, path: string): unknown {
  let node: unknown = root;
  for (const key of splitPath(path)) {
    if (!isContainer(node) || !Object.hasOwn(node, key)) return undefined;
    node = node[key];
  }
  return node;
}

/**
 * Returns a new root with `value` written at `path`.
 *
 * Only the objects and arrays along the path are copied; every other branch
 * is shared with the original. If the path does not already exist the
 * original root is returned unchanged: a patch may replace a value, never
 * invent new structure.
 */
export function setAt<T>(root: T, path: string, value: unknown): T {
  const keys = splitPath(path);
  if (keys.length === 0 || keys.some((key) => UNSAFE_KEYS.has(key))) return root;
  if (getAt(root, path) === undefined) return root;

  const write = (node: unknown, depth: number): unknown => {
    const container = node as Record<string, unknown>;
    const copy = Array.isArray(container) ? [...container] : { ...container };
    const key = keys[depth];
    (copy as Record<string, unknown>)[key] =
      depth === keys.length - 1 ? value : write(container[key], depth + 1);
    return copy;
  };

  return write(root, 0) as T;
}

/**
 * Applies every patch to `base` and returns the result. `base` is untouched.
 *
 * A patch is skipped when its path no longer exists in the content, or when
 * its value has a different type from the original (a text field cannot
 * become a number). That keeps an old or hand-edited JSON file from breaking
 * the page.
 */
export function applyPatches<T>(base: T, patches: Patches): T {
  let doc = base;
  for (const [path, value] of Object.entries(patches)) {
    const current = getAt(doc, path);
    if (current === undefined || typeof current !== typeof value) continue;
    doc = setAt(doc, path, value);
  }
  return doc;
}

/**
 * Records an edit. Setting a field back to its original value removes the
 * patch, so the patch list only ever holds real changes.
 */
export function withPatch(patches: Patches, base: unknown, path: string, value: unknown): Patches {
  const next = { ...patches };
  if (getAt(base, path) === value) delete next[path];
  else next[path] = value;
  return next;
}

/**
 * Validates parsed JSON from an imported file. Accepts either a PatchFile
 * (`{ version: 1, patches: {...} }`) or a bare patch map. Throws a readable
 * error for anything else.
 */
export function readPatchFile(json: unknown): Patches {
  if (!isContainer(json) || Array.isArray(json)) {
    throw new Error("Expected a JSON object.");
  }
  const patches = "patches" in json ? json.patches : json;
  if (!isContainer(patches) || Array.isArray(patches)) {
    throw new Error('Expected "patches" to be an object of path → value.');
  }
  const out: Patches = {};
  for (const [path, value] of Object.entries(patches)) {
    // Only text and numbers are editable. Stray invisible tags are removed so
    // a value copied out of the preview cannot smuggle one into the content.
    if (typeof value === "string") out[path] = strip(value);
    else if (typeof value === "number" && Number.isFinite(value)) out[path] = value;
  }
  return out;
}
