"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Patches } from "./patches";
import { readMessage, type ToEditor, type ToPreview } from "./protocol";
import { decodePath } from "./stega";

/**
 * Runs inside the preview iframe only. It:
 *  - outlines the field under the mouse,
 *  - on click, works out which content path was clicked and tells the editor,
 *  - receives the editor's patches and hands them to <ContentProvider>.
 */

type Box = { top: number; left: number; width: number; height: number };

type Props = {
  onPatches: (patches: Patches) => void;
  /** Changes whenever the content re-renders, so the outlines are re-measured. */
  renderKey: unknown;
};

/** Finds the nearest element (from `target` upwards) that belongs to a content field. */
function findField(target: EventTarget | null): { path: string; element: Element } | null {
  let element = target instanceof Element ? target : null;

  while (element && element !== document.body) {
    // 1. Values that cannot carry a tag are marked with an attribute.
    const attr = element.getAttribute("data-cms-path");
    if (attr) return { path: attr, element };

    // 2. Otherwise look for a tag in the element's own text.
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const path = decodePath(node.textContent ?? "");
      if (path) return { path, element };
    }
    element = element.parentElement;
  }
  return null;
}

function measure(element: Element | null): Box | null {
  if (!element || !element.isConnected) return null;
  const r = element.getBoundingClientRect();
  return { top: r.top - 4, left: r.left - 4, width: r.width + 8, height: r.height + 8 };
}

function sendToEditor(message: ToEditor) {
  window.parent.postMessage(message, window.location.origin);
}

export function EditBridge({ onPatches, renderKey }: Props) {
  const hovered = useRef<Element | null>(null);
  const selected = useRef<Element | null>(null);
  const [hoverBox, setHoverBox] = useState<Box | null>(null);
  const [selectBox, setSelectBox] = useState<Box | null>(null);

  useEffect(() => {
    const remeasure = () => {
      setHoverBox(measure(hovered.current));
      setSelectBox(measure(selected.current));
    };

    const onMouseOver = (event: MouseEvent) => {
      hovered.current = findField(event.target)?.element ?? null;
      remeasure();
    };

    const onClick = (event: MouseEvent) => {
      // In the preview, clicks select text instead of following links.
      event.preventDefault();
      event.stopPropagation();
      const field = findField(event.target);
      if (!field) return;
      selected.current = field.element;
      remeasure();
      sendToEditor({ type: "cms:select", path: field.path });
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      const message = readMessage<ToPreview>(event);
      if (message?.type === "cms:patches") onPatches(message.patches);
      if (message?.type === "cms:deselect") {
        selected.current = null;
        remeasure();
      }
    };

    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", remeasure, true);
    window.addEventListener("resize", remeasure);
    window.addEventListener("message", onMessage);
    sendToEditor({ type: "cms:ready" });

    return () => {
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", remeasure, true);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("message", onMessage);
    };
  }, [onPatches]);

  // After every content update the edited text may have changed size.
  useLayoutEffect(() => {
    setHoverBox(measure(hovered.current));
    setSelectBox(measure(selected.current));
  }, [renderKey]);

  return (
    <>
      {hoverBox && <Outline box={hoverBox} className="border-2 border-dashed border-sky-500" />}
      {selectBox && <Outline box={selectBox} className="border-2 border-sky-600 bg-sky-500/10" />}
    </>
  );
}

function Outline({ box, className }: { box: Box; className: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed z-50 rounded-md ${className}`}
      style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
    />
  );
}
