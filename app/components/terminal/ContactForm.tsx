"use client";

import { useState } from "react";

type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "ok" }
  | { state: "error"; message: string };

/**
 * Terminal-styled contact form (`$ contact --send`) posting JSON to the
 * existing /api/contact route (Resend). Renders inline command output-style
 * feedback instead of toasts.
 */
export default function ContactForm() {
  const [status, setStatus] = useState<Status>({ state: "idle" });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);

    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
        }),
      });

      if (!res.ok) throw new Error(`server responded ${res.status}`);

      setStatus({ state: "ok" });
      form.reset();
    } catch (err) {
      setStatus({
        state: "error",
        message: err instanceof Error ? err.message : "unknown error",
      });
    }
  }

  const inputClasses =
    "w-full border border-border bg-card px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="mt-8 text-sm">
      <p className="mb-3 text-xs">
        <span className="text-primary">$</span> contact --send
      </p>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label htmlFor="contact-name" className="w-16 shrink-0 text-muted-foreground">
            --name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            minLength={2}
            placeholder="your name"
            className={inputClasses}
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="contact-email" className="w-16 shrink-0 text-muted-foreground">
            --email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            className={inputClasses}
          />
        </div>
        <div className="flex items-start gap-2">
          <label htmlFor="contact-message" className="w-16 shrink-0 pt-2 text-muted-foreground">
            --msg
          </label>
          <textarea
            id="contact-message"
            name="message"
            required
            minLength={10}
            rows={4}
            placeholder="what's on your mind?"
            className={inputClasses}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={status.state === "sending"}
        className="mt-3 border border-border px-3 py-1.5 text-xs hover:border-primary hover:bg-secondary disabled:opacity-50"
      >
        {status.state === "sending" ? "sending..." : "./send_message.sh"}
      </button>

      {/* command-output style feedback */}
      {status.state === "ok" && (
        <p className="mt-2 text-xs text-primary" role="status">
          [ok] message sent — thanks!
        </p>
      )}
      {status.state === "error" && (
        <p className="mt-2 text-xs text-destructive" role="alert">
          [err] failed to send ({status.message}) — try again later
        </p>
      )}
    </form>
  );
}
