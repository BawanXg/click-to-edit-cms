const START = "\u2062";
const END = "\u2063";
const DIGITS = ["\u200b", "\u2060", "\ufeff", "\u2064"];

const TAG_SOURCE = `${START}[${DIGITS.join("")}]+${END}`;

export function encodePath(path: string): string {
  const bytes = new TextEncoder().encode(path);
  let digits = "";
  for (const byte of bytes) {
    for (let shift = 6; shift >= 0; shift -= 2) {
      digits += DIGITS[(byte >> shift) & 0b11];
    }
  }
  return START + digits + END;
}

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

export function decodePaths(text: string): string[] {
  const paths: string[] = [];

  for (const match of text.matchAll(new RegExp(TAG_SOURCE, "g"))) {
    const path = decodeTag(match[0]);
    if (path !== null) paths.push(path);
  }
  return paths;
}

export function decodePath(text: string): string | null {
  return decodePaths(text)[0] ?? null;
}

export function strip(text: string): string {
  return text.replace(new RegExp(TAG_SOURCE, "g"), "");
}

export function tag(value: string, path: string): string {
  return value ? value + encodePath(path) : value;
}

export const UNTAGGED_KEYS = new Set(["email"]);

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
