import { describe, expect, it } from "vitest";
import { decodePath, decodePaths, encodePath, strip, tag, tagStrings } from "@/cms/stega";

describe("stega", () => {
  it("round-trips a path through encode and decode", () => {
    const path = "menu.items.1.name";
    expect(decodePath(encodePath(path))).toBe(path);
  });

  it("round-trips non-ASCII paths", () => {
    const path = "café.ünïcode.名前";
    expect(decodePath(encodePath(path))).toBe(path);
  });

  it("produces only invisible characters", () => {
    const encoded = encodePath("hero.title");
    expect(encoded).toMatch(/^[⁢⁣​⁠﻿⁤]+$/);
  });

  it("finds a tag at the end of visible text", () => {
    const text = tag("Juniper Café", "hero.title");
    expect(text.startsWith("Juniper Café")).toBe(true);
    expect(decodePath(text)).toBe("hero.title");
  });

  it("decodes several tags in order", () => {
    const text = `${tag("Hello", "a.b")} and ${tag("world", "c.0.d")}`;
    expect(decodePaths(text)).toEqual(["a.b", "c.0.d"]);
  });

  it("returns null when there is no tag", () => {
    expect(decodePath("plain text")).toBeNull();
  });

  it("strips tags back to the visible text", () => {
    const text = `${tag("Hello", "a")} ${tag("world", "b")}`;
    expect(strip(text)).toBe("Hello world");
  });

  it("leaves empty strings empty", () => {
    expect(tag("", "hero.title")).toBe("");
  });

  it("tags every string in an object with its own path", () => {
    const doc = { title: "Hi", items: [{ name: "Tea", price: 2 }], email: "a@b.example" };
    const tagged = tagStrings(doc);

    expect(decodePath(tagged.title)).toBe("title");
    expect(decodePath(tagged.items[0].name)).toBe("items.0.name");
    expect(tagged.items[0].price).toBe(2); // numbers are untouched
    expect(tagged.email).toBe("a@b.example"); // email is never tagged
    expect(doc.title).toBe("Hi"); // the original is not mutated
  });
});
