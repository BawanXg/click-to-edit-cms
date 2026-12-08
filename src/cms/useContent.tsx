"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { content as baseContent, type SiteContent } from "@/content";
import { EditBridge } from "./EditBridge";
import { applyPatches, type Patches } from "./patches";
import { tagStrings } from "./stega";
import { loadPatches, STORAGE_KEY } from "./storage";

type ContentView = {
  content: SiteContent;

  editMode: boolean;

  fieldAttr: (path: string) => { "data-cms-path"?: string };
};

const ContentContext = createContext<ContentView>({
  content: baseContent,
  editMode: false,
  fieldAttr: () => ({}),
});

export function useContent(): ContentView {
  return useContext(ContentContext);
}

function isEditPreview(): boolean {
  const inFrame = window.parent !== window;
  return inFrame && new URLSearchParams(window.location.search).get("edit") === "1";
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [editMode, setEditMode] = useState(false);
  const [patches, setPatches] = useState<Patches>({});

  useEffect(() => {
    if (isEditPreview()) {
      setEditMode(true);
      return;
    }
    setPatches(loadPatches());

    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setPatches(loadPatches());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const view = useMemo<ContentView>(() => {
    const patched = applyPatches(baseContent, patches);
    return {
      content: editMode ? tagStrings(patched) : patched,
      editMode,
      fieldAttr: (path) => (editMode ? { "data-cms-path": path } : {}),
    };
  }, [editMode, patches]);

  return (
    <ContentContext.Provider value={view}>
      {children}
      {editMode && <EditBridge onPatches={setPatches} renderKey={patches} />}
    </ContentContext.Provider>
  );
}
