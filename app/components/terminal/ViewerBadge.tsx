"use client";

import { useState, useEffect } from "react";

/**
 * Live viewer count badge.
 * Polls /api/viewers every 8s and shows `$ viewers --live`.
 * Falls back gracefully on SSR (starts from idle).
 */
export default function ViewerBadge() {
  const [count, setCount] = useState<number | undefined>(undefined);
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      if (cancelled) return;
      setStatus("loading");
      try {
        const res = await fetch("/api/viewers");
        if (!res.ok) throw new Error(`status ${res.status}`);
        const json = (await res.json()) as { count?: number };
        if (cancelled) return;
        setCount(json.count ?? 0);
        setStatus("ok");
      } catch {
        if (cancelled) return;
        setStatus("err");
      }
    }

    poll();
    const id = setInterval(poll, 8000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (status === "idle") {
    return (
      <div className="mt-8 border-t border-border pt-6">
        <div className="mb-2 flex items-baseline gap-2 text-xs text-muted-foreground">
          <span className="text-primary">03</span>
          <span>:</span>
          <span>viewers</span>
        </div>
        <pre className="select-none text-xs text-muted-foreground">
          {`$ viewers --live`}
        </pre>
      </div>
    );
  }

  return (
    <div className="mt-8 border-t border-border pt-6">
      <div className="mb-2 flex items-baseline gap-2 text-xs text-muted-foreground">
        <span className="text-primary">03</span>
        <span>:</span>
        <span>viewers</span>
      </div>
      <pre className="select-none text-xs">
        $ viewers --live
        {" "}
        <span className="text-accent-cyan">
          {count === undefined ? "..." : String(count)}
        </span>
        {" "}
        {count === 0 ? "(be the first)" : count === 1 ? "person" : "people"}
      </pre>
    </div>
  );
}
