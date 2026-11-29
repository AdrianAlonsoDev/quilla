"use client";
import { useEffect, type MutableRefObject } from "react";
export function useEditorNavigation({
  dirty,
  saving,
  setContinueAfterSave,
  mode,
  leaving,
  setAllowSaveOnLeave,
  setPendingSwitch,
}: {
  dirty: boolean;
  saving: boolean;
  setContinueAfterSave: (value: boolean) => void;
  mode: string;
  leaving: MutableRefObject<boolean>;
  setAllowSaveOnLeave: (value: boolean) => void;
  setPendingSwitch: (value: () => () => void) => void;
}) {
  useEffect(() => {
    leaving.current = false;
    if (!dirty || mode !== "editor") return;
    const before = (event: BeforeUnloadEvent) => {
      if (!leaving.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const click = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = (event.target as Element).closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (!link || link.hasAttribute("download") || link.target === "_blank")
        return;
      const url = new URL(link.href, location.href);
      if (!/^https?:$/.test(url.protocol)) return;
      if (url.pathname === location.pathname && url.search === location.search)
        return;
      event.preventDefault();
      event.stopPropagation();
      setAllowSaveOnLeave(true);
      setContinueAfterSave(saving);
      setPendingSwitch(() => () => {
        leaving.current = true;
        location.assign(url.href);
      });
    };
    window.addEventListener("beforeunload", before);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", before);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, mode, saving, setContinueAfterSave]);
}
