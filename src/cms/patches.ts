import { strip } from "./stega";

export type Patches = Record<string, unknown>;

export type PatchFile = {
  version: 1;
  patches: Patches;
};

const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);

function splitPath(path: string): string[] {
  return path === "" ? [] : path.split(".");
}

function isContainer(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

export function getAt(root: unknown, path: string): unknown {
  let node: unknown = root;
  for (const key of splitPath(path)) {
    if (!isContainer(node) || !Object.hasOwn(node, key)) return undefined;
    node = node[key];
  }
  return node;
}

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

export function applyPatches<T>(base: T, patches: Patches): T {
  let doc = base;
  for (const [path, value] of Object.entries(patches)) {
    const current = getAt(doc, path);
    if (current === undefined || typeof current !== typeof value) continue;
    doc = setAt(doc, path, value);
  }
  return doc;
}

export function withPatch(patches: Patches, base: unknown, path: string, value: unknown): Patches {
  const next = { ...patches };
  if (getAt(base, path) === value) delete next[path];
  else next[path] = value;
  return next;
}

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
    if (typeof value === "string") out[path] = strip(value);
    else if (typeof value === "number" && Number.isFinite(value)) out[path] = value;
  }
  return out;
}
