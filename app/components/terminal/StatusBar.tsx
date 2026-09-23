"use client";

import { useEffect, useState } from "react";
import siteConfig from "@/site.config";
import { paneSectionIds, usePaneFocus } from "./PaneFocusProvider";

/**
 * Footer status line: location, local time (timezone from site.config.ts,
 * rendered client-side to avoid SSR/CSR mismatch), "currently building" line
 * from the central config, and vim-style pane nav hints.
 */
export default function StatusBar() {
  const { focusPane } = usePaneFocus();
  const [now, setNow] = useState<string>("--:--");

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: siteConfig.identity.timezone,
    });

    const update = () => setNow(formatter.format(new Date()));
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <footer className="sticky bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-9 max-w-shell items-center gap-x-4 overflow-x-auto px-4 text-xs text-muted-foreground">
        <span className="shrink-0">
          <span aria-hidden="true" className="mr-1">📍</span>
          {siteConfig.identity.location}
        </span>
        <span className="shrink-0 tabular-nums">{now}</span>
        <span className="min-w-0 truncate">
          <span className="text-accent-amber">currently building:</span>{" "}
          {siteConfig.identity.currentlyBuilding}
        </span>
        <nav aria-label="Pane navigation hints" className="ml-auto hidden shrink-0 items-center gap-3 sm:flex">
          {siteConfig.panes.map((pane, i) => (
            <button
              key={pane.id}
              type="button"
              onClick={() => focusPane(i)}
              className="hover:text-primary"
              aria-label={`Jump to ${pane.label} pane (press ${i + 1})`}
            >
              <kbd className="border border-border px-1 text-primary">{i + 1}</kbd>{" "}
              {pane.label}
            </button>
          ))}
          <span className="hidden md:inline">
            <kbd className="border border-border px-1 text-primary">h</kbd>/
            <kbd className="border border-border px-1 text-primary">l</kbd> panes
          </span>
        </nav>
      </div>
    </footer>
  );
}

// Keep the section-id export referenced so tree-shaking never drops the
// provider before the header/footer import it in other entry chunks.
void paneSectionIds;
