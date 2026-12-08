"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { content as baseContent } from "@/content";
import { applyPatches, getAt, readPatchFile, withPatch, type PatchFile, type Patches } from "./patches";
import { readMessage, type ToEditor, type ToPreview } from "./protocol";
import { loadPatches, savePatches } from "./storage";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PREVIEW_URL = `${BASE_PATH}/?edit=1`;

/** A readable name for a path: "menu.items.1.price" -> "Menu › #2 › Price" */
export function labelFor(path: string): string {
  return path
    .split(".")
    .filter((part, i, parts) => !(part === "items" || part === "rows") || i === parts.length - 1)
    .map((part) => (/^\d+$/.test(part) ? `#${Number(part) + 1}` : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" › ");
}

/**
 * The /admin page: the site in an iframe on the left, the field you clicked
 * on the right.
 */
export function Editor() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [patches, setPatches] = useState<Patches>({});
  const [loaded, setLoaded] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  // Bumped when a field changes from outside its input (undo, reset, import),
  // so the input re-reads its value.
  const [revision, setRevision] = useState(0);
  const [importError, setImportError] = useState<string | null>(null);

  const doc = useMemo(() => applyPatches(baseContent, patches), [patches]);

  const sendToPreview = useCallback((message: ToPreview) => {
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  // Load saved edits once, on the client.
  useEffect(() => {
    setPatches(loadPatches());
    setLoaded(true);
  }, []);

  // Every change: save it and show it in the preview.
  useEffect(() => {
    if (!loaded) return;
    savePatches(patches);
    sendToPreview({ type: "cms:patches", patches });
  }, [loaded, patches, sendToPreview]);

  // Messages from the preview.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const message = readMessage<ToEditor>(event);
      if (message?.type === "cms:ready") sendToPreview({ type: "cms:patches", patches });
      if (message?.type === "cms:select") setSelectedPath(message.path);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [patches, sendToPreview]);

  const updateField = (path: string, value: string | number) => {
    setPatches((current) => withPatch(current, baseContent, path, value));
  };

  const undoField = (path: string) => {
    updateField(path, getAt(baseContent, path) as string | number);
    setRevision((r) => r + 1);
  };

  const closePanel = () => {
    setSelectedPath(null);
    sendToPreview({ type: "cms:deselect" });
  };

  const exportJson = () => {
    const file: PatchFile = { version: 1, patches };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "content.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow importing the same file twice
    if (!file) return;
    try {
      setPatches(readPatchFile(JSON.parse(await file.text())));
      setRevision((r) => r + 1);
      setImportError(null);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Could not read that file.");
    }
  };

  const reset = () => {
    if (!window.confirm("Discard all your edits and go back to the original content?")) return;
    setPatches({});
    setRevision((r) => r + 1);
    closePanel();
  };

  const changedPaths = Object.keys(patches);

  return (
    <div className="flex h-screen flex-col bg-stone-100 text-stone-800 lg:flex-row">
      <div className="flex min-h-0 flex-1 flex-col p-3">
        <p className="mb-2 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">
          <strong>Demo:</strong> click any text in the preview to edit it. Your edits are stored in this
          browser only (localStorage) and are not sent anywhere.
        </p>
        <iframe
          ref={frame}
          src={PREVIEW_URL}
          title="Site preview"
          className="min-h-0 w-full flex-1 rounded-lg border border-stone-300 bg-white shadow-sm"
        />
      </div>

      <aside className="flex w-full flex-col gap-6 overflow-y-auto border-t border-stone-300 bg-white p-5 lg:w-96 lg:border-t-0 lg:border-l">
        <header>
          <h1 className="text-lg font-bold">Click-to-edit CMS</h1>
          <p className="text-sm text-stone-500">
            {changedPaths.length === 0
              ? "No changes yet."
              : `${changedPaths.length} field${changedPaths.length === 1 ? "" : "s"} changed.`}
          </p>
        </header>

        {selectedPath ? (
          <FieldPanel
            key={`${selectedPath}:${revision}`}
            path={selectedPath}
            value={getAt(doc, selectedPath)}
            isChanged={selectedPath in patches}
            onChange={(value) => updateField(selectedPath, value)}
            onUndo={() => undoField(selectedPath)}
            onClose={closePanel}
          />
        ) : (
          <p className="rounded-lg border border-dashed border-stone-300 p-4 text-sm text-stone-500">
            Nothing selected. Hover over the preview and click a heading, a price or any other text.
          </p>
        )}

        {changedPaths.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Changed fields</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {changedPaths.map((path) => (
                <li key={path}>
                  <button className="text-left text-sky-700 hover:underline" onClick={() => setSelectedPath(path)}>
                    {labelFor(path)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-auto flex flex-wrap gap-2">
          <button className={buttonClass} onClick={exportJson}>
            Export JSON
          </button>
          <label className={`${buttonClass} cursor-pointer`}>
            Import JSON
            <input type="file" accept="application/json,.json" className="sr-only" onChange={importJson} />
          </label>
          <button className={`${buttonClass} text-red-700`} onClick={reset}>
            Reset
          </button>
          <a className={buttonClass} href={`${BASE_PATH}/`} target="_blank" rel="noreferrer">
            Open site ↗
          </a>
          {importError && <p className="w-full text-sm text-red-700">Import failed: {importError}</p>}
        </section>
      </aside>
    </div>
  );
}

const buttonClass =
  "rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-stone-50";

type FieldPanelProps = {
  path: string;
  value: unknown;
  isChanged: boolean;
  onChange: (value: string | number) => void;
  onUndo: () => void;
  onClose: () => void;
};

/** The input for one field. Text gets a text box, numbers a number box. */
function FieldPanel({ path, value, isChanged, onChange, onUndo, onClose }: FieldPanelProps) {
  // The input's own text, so a half-typed number like "3." is not lost.
  const [draft, setDraft] = useState(String(value ?? ""));
  const isNumber = typeof value === "number";
  const isLong = typeof value === "string" && value.length > 60;

  const handleChange = (text: string) => {
    setDraft(text);
    if (!isNumber) return onChange(text);
    const number = Number(text);
    if (text.trim() !== "" && Number.isFinite(number)) onChange(number);
  };

  const inputClass =
    "mt-2 w-full rounded-md border border-stone-300 px-3 py-2 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200";

  return (
    <section>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">{labelFor(path)}</h2>
          <code className="text-xs text-stone-500">{path}</code>
        </div>
        <button className="text-stone-400 hover:text-stone-700" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      {isLong ? (
        <textarea
          className={inputClass}
          rows={6}
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          autoFocus
        />
      ) : (
        <input
          className={inputClass}
          type={isNumber ? "number" : "text"}
          step={isNumber ? "0.1" : undefined}
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          autoFocus
        />
      )}

      {isChanged && (
        <button className="mt-2 text-sm text-sky-700 hover:underline" onClick={onUndo}>
          Undo this change
        </button>
      )}
    </section>
  );
}
