"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/**
 * Terminal-style theme toggle: black/#8ba3c5 (dark) <-> #f0ecdd/#02122f
 * (light). Renders a placeholder until mounted to avoid hydration mismatch.
 */
export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme !== "light";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      className="shrink-0 border border-border px-2 py-1 text-xs hover:bg-secondary"
    >
      {mounted ? (
        <>
          <span aria-hidden="true" className="mr-1">
            {isDark ? "☀" : "☾"}
          </span>
          :{isDark ? "light" : "dark"}
        </>
      ) : (
        ":theme"
      )}
    </button>
  );
}
