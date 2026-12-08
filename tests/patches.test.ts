import { describe, expect, it } from "vitest";
import { applyPatches, getAt, readPatchFile, setAt, withPatch } from "@/cms/patches";
import { tag } from "@/cms/stega";

const base = {
  hero: { title: "Old title", subtitle: "Sub" },
  menu: { items: [{ name: "Tea", price: 2 }, { name: "Cake", price: 3 }] },
};

describe("getAt", () => {
  it("reads nested values and array indexes", () => {
    expect(getAt(base, "hero.title")).toBe("Old title");
    expect(getAt(base, "menu.items.1.price")).toBe(3);
  });

  it("returns undefined for a missing path", () => {
    expect(getAt(base, "hero.nope")).toBeUndefined();
    expect(getAt(base, "menu.items.9.name")).toBeUndefined();
  });
});

describe("setAt", () => {
  it("does not mutate the original and shares untouched branches", () => {
    const next = setAt(base, "menu.items.0.name", "Coffee");

    expect(next.menu.items[0].name).toBe("Coffee");
    expect(base.menu.items[0].name).toBe("Tea");
    expect(next.hero).toBe(base.hero); // same object, not a copy
    expect(next.menu.items[1]).toBe(base.menu.items[1]);
    expect(Array.isArray(next.menu.items)).toBe(true);
  });

  it("refuses to create paths that do not exist", () => {
    expect(setAt(base, "hero.newField", "x")).toBe(base);
  });

  it("refuses prototype-polluting paths", () => {
    setAt(base, "__proto__.polluted", "yes");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("applyPatches", () => {
  it("applies every patch immutably", () => {
    const result = applyPatches(base, { "hero.title": "New title", "menu.items.1.price": 4.5 });

    expect(result.hero.title).toBe("New title");
    expect(result.menu.items[1].price).toBe(4.5);
    expect(base.hero.title).toBe("Old title");
    expect(base.menu.items[1].price).toBe(3);
  });

  it("returns the same content for no patches", () => {
    expect(applyPatches(base, {})).toBe(base);
  });

  it("skips stale paths and values of the wrong type", () => {
    const result = applyPatches(base, {
      "hero.removed": "x",
      "menu.items.0.price": "free",
    });
    expect(result).toEqual(base);
  });
});

describe("withPatch", () => {
  it("adds a patch for a changed value", () => {
    expect(withPatch({}, base, "hero.title", "New")).toEqual({ "hero.title": "New" });
  });

  it("removes the patch when the value goes back to the original", () => {
    expect(withPatch({ "hero.title": "New" }, base, "hero.title", "Old title")).toEqual({});
  });
});

describe("readPatchFile", () => {
  it("accepts an exported file and a bare patch map", () => {
    expect(readPatchFile({ version: 1, patches: { "hero.title": "A" } })).toEqual({ "hero.title": "A" });
    expect(readPatchFile({ "hero.title": "A" })).toEqual({ "hero.title": "A" });
  });

  it("drops unsupported values and strips invisible tags", () => {
    const result = readPatchFile({
      "hero.title": tag("Clean", "hero.title"),
      "hero.subtitle": { nested: true },
      "menu.items.0.price": Number.NaN,
    });
    expect(result).toEqual({ "hero.title": "Clean" });
  });

  it("rejects non-objects", () => {
    expect(() => readPatchFile([1, 2])).toThrow();
    expect(() => readPatchFile("nope")).toThrow();
  });
});
