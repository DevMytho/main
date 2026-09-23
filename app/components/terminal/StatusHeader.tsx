"use client";

import siteConfig from "@/site.config";
import { usePaneFocus } from "./PaneFocusProvider";
import ThemeToggle from "./ThemeToggle";

/**
 * tmux/vim-style top status line: numbered pane tabs with the highlighted
 * window styled as the tmux "active" one. Tabs are real links so they work
 * without JS; keyboard nav comes from PaneFocusProvider.
 */
export default function StatusHeader() {
  const { focusPane } = usePaneFocus();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-10 max-w-shell items-center gap-4 overflow-x-auto px-4 text-xs sm:text-sm">
        <span className="shrink-0 text-muted-foreground">
          <span className="text-primary">❯</span> {siteConfig.identity.host}
        </span>
        <nav aria-label="Panes" className="flex items-center">
          {siteConfig.panes.map((pane, i) => (
            <a
              key={pane.id}
              href={`#pane-${pane.id}`}
              onClick={(e) => {
                e.preventDefault();
                focusPane(i);
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1 hover:bg-secondary"
              aria-label={`Jump to ${pane.label} pane (press ${i + 1})`}
            >
              <span className="text-primary">{i + 1}</span>
              <span className="text-muted-foreground">:</span>
              <span className="underline-offset-4 hover:underline">{pane.label}</span>
            </a>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <div className="hidden text-muted-foreground lg:block">
            <span className="text-accent-amber">[</span> security · appsec · rls · infra{" "}
            <span className="text-accent-amber">]</span>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
