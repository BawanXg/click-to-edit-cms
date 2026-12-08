/**
 * Invisible path tags ("stega" is short for steganography: hiding data in
 * plain sight).
 *
 * In edit mode every string the site renders gets a short run of zero-width
 * characters appended to it. Those characters spell out the string's path in
 * the content object, for example "menu.items.1.name". The browser draws
 * nothing for them, but they are still in the DOM, so when you click some
 * text in the preview the editor can read the path back out of it and knows
 * exactly which field you clicked.
 *
 * Format of one tag:
 *
 *   START  +  4 digits per UTF-8 byte of the path  +  END
 *
 * Each digit is one of four zero-width characters, so every byte (0-255) is
 * written as four base-4 digits. The characters are non-joining on purpose:
 * a zero-width joiner/non-joiner would change how Arabic-script letters next
 * to it are drawn.
 */

const START = "⁢"; // INVISIBLE TIMES
const END = "⁣"; // INVISIBLE SEPARATOR
const DIGITS = ["​", "⁠", "﻿", "⁤"]; // ZWSP, WORD JOINER, ZWNBSP, INVISIBLE PLUS

const TAG_SOURCE = `${START}[${DIGITS.join("")}]+${END}`;

/** Turns a content path into an invisible tag. */
export function encodePath(path: string): string {
  const bytes = new TextEncoder().encode(path);
  let digits = "";
  for (const byte of bytes) {
    // most significant digit first: 0b11_10_01_00 -> 3, 2, 1, 0
    for (let shift = 6; shift >= 0; shift -= 2) {
      digits += DIGITS[(byte >> shift) & 0b11];
    }
  }
  return START + digits + END;
}

/** Reads one tag (START...END included) back into its path, or null if malformed. */
function decodeTag(tag: string): string | null {
  const digits = tag.slice(1, -1);
  if (digits.length % 4 !== 0) return null;

  const bytes = new Uint8Array(digits.length / 4);
  for (let i = 0; i < digits.length; i++) {
    const value = DIGITS.indexOf(digits[i]);
    bytes[Math.floor(i / 4)] = (bytes[Math.floor(i / 4)] << 2) | value;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Every path tagged into `text`, in the order they appear. */
export function decodePaths(text: string): string[] {
  const paths: string[] = [];
  // A new RegExp each call: a shared global regex keeps `lastIndex` between calls.
  for (const match of text.matchAll(new RegExp(TAG_SOURCE, "g"))) {
    const path = decodeTag(match[0]);
    if (path !== null) paths.push(path);
  }
  return paths;
}

/** The first path tagged into `text`, if any. */
export function decodePath(text: string): string | null {
  return decodePaths(text)[0] ?? null;
}

/** The text without any tags: what a visitor actually reads. */
export function strip(text: string): string {
  return text.replace(new RegExp(TAG_SOURCE, "g"), "");
}

/**
 * Appends the tag for `path` to `value`.
 *
 * An empty string stays empty, so `{value && <p>{value}</p>}` still hides an
 * empty field instead of rendering a paragraph of invisible characters.
 */
export function tag(value: string, path: string): string {
  return value ? value + encodePath(path) : value;
}

/**
 * Keys whose values end up in attributes (hrefs, ids, file paths) rather than
 * as visible text. A zero-width character inside a mailto: link would break
 * it, so these are never tagged. Components mark them with a
 * `data-cms-path` attribute instead (see src/cms/useContent.tsx).
 */
export const UNTAGGED_KEYS = new Set(["email"]);

/**
 * Returns a copy of `node` with every string tagged with its own path.
 * Numbers, booleans and untagged keys are left as they are.
 */
export function tagStrings<T>(node: T, path = ""): T {
  if (typeof node === "string") return tag(node, path) as T;

  if (Array.isArray(node)) {
    return node.map((item, i) => tagStrings(item, join(path, i))) as T;
  }

  if (node !== null && typeof node === "object") {
    const copy: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node)) {
      copy[key] = UNTAGGED_KEYS.has(key) ? value : tagStrings(value, join(path, key));
    }
    return copy as T;
  }

  return node;
}

function join(path: string, key: string | number): string {
  return path ? `${path}.${key}` : String(key);
}
