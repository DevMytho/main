"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import siteConfig from "@/site.config";

interface PaneFocusContextValue {
  focusPane: (index: number) => void;
}

const PaneFocusContext = createContext<PaneFocusContextValue>({
  focusPane: () => {},
});

/** Stable ids for the header tabs / footer hints / section anchors. */
export const paneSectionIds = siteConfig.panes.map((p) => `pane-${p.id}`);

export function usePaneFocus() {
  return useContext(PaneFocusContext);
}

/**
 * vim-style pane navigation: `1`/`2`/`3` jump straight to a pane, `h`/`l`
 * (and arrow keys) walk between them. Panes scroll into view on desktop and
 * are stacked top-to-bottom on mobile in whoami -> projects -> videos order,
 * so scrolling is the correct "focus" behavior there too.
 */
export default function PaneFocusProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const value = useMemo<PaneFocusContextValue>(
    () => ({
      focusPane: (index: number) => {
        const clamped = Math.max(0, Math.min(siteConfig.panes.length - 1, index));
        document
          .getElementById(paneSectionIds[clamped])
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    }),
    [],
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Don't hijack keys while typing in inputs/textareas.
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (key >= "1" && key <= String(siteConfig.panes.length)) {
        value.focusPane(Number(key) - 1);
      } else if (key === "h" || key === "ArrowLeft") {
        value.focusPane(0);
      } else if (key === "l" || key === "ArrowRight") {
        value.focusPane(siteConfig.panes.length - 1);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [value]);

  return <PaneFocusContext.Provider value={value}>{children}</PaneFocusContext.Provider>;
}
