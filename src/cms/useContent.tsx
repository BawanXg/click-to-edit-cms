"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { content as baseContent, type SiteContent } from "@/content";
import { EditBridge } from "./EditBridge";
import { applyPatches, type Patches } from "./patches";
import { tagStrings } from "./stega";
import { loadPatches, STORAGE_KEY } from "./storage";

type ContentView = {
  /** The content to render: the base content with edits applied (and tagged in edit mode). */
  content: SiteContent;
  /** True inside the editor's preview iframe. */
  editMode: boolean;
  /**
   * Attributes for an element whose value cannot carry an invisible tag,
   * such as a number or an email used in a link. Empty outside edit mode.
   */
  fieldAttr: (path: string) => { "data-cms-path"?: string };
};

const ContentContext = createContext<ContentView>({
  content: baseContent,
  editMode: false,
  fieldAttr: () => ({}),
});

/** Read the site content from any component inside <ContentProvider>. */
export function useContent(): ContentView {
  return useContext(ContentContext);
}

/** True when this page was opened by the editor as its preview. */
function isEditPreview(): boolean {
  const inFrame = window.parent !== window;
  return inFrame && new URLSearchParams(window.location.search).get("edit") === "1";
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [editMode, setEditMode] = useState(false);
  const [patches, setPatches] = useState<Patches>({});

  // The prerendered HTML always shows the base content. After the page loads
  // we switch to edit mode, or pick up edits saved in this browser.
  useEffect(() => {
    if (isEditPreview()) {
      setEditMode(true); // patches will arrive from the editor
      return;
    }
    setPatches(loadPatches());

    // Keep an open tab of the site in sync with edits made in another tab.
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
