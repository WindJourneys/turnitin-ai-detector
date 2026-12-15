"use client";

import { useState, type FormEvent } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

export function ContactForm({ language = "en" }: { language?: string }) {
  const strings = uiStringsFor(language);
  const [state, setState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [status, setStatus] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setState("working");
    setStatus(strings.contactSending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), message: data.get("message"), company: data.get("company"), path: "/contact/" }),
      });
      const result = await response.json() as { ok?: boolean; stored?: boolean; error?: string };
      if (response.status === 429 || result.error === "rate_limited") {
        setState("error");
        setStatus(strings.contactRateLimited);
        return;
      }
      if (!response.ok || !result.ok || !result.stored) throw new Error(result.error || "request_failed");
      setState("success");
      setStatus(strings.contactSuccess);
      form.reset();
    } catch {
      setState("error");
      setStatus(strings.contactError);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={submit} aria-busy={state === "working"}>
      <div className="contact-field">
        <label htmlFor="contact-email">{strings.contactEmailLabel}</label>
        <input id="contact-email" type="email" name="email" autoComplete="email" required maxLength={320} placeholder={strings.contactEmailPlaceholder} />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">{strings.contactMessageLabel}</label>
        <textarea id="contact-message" name="message" required minLength={10} maxLength={10000} rows={7} placeholder={strings.contactMessagePlaceholder} />
      </div>
      <input className="contact-trap" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="ss-primary contact-submit" type="submit" disabled={state === "working"} aria-busy={state === "working"}>
        {state === "working" ? strings.contactSending : state === "success" ? strings.contactSendAnother : strings.contactSubmit}
      </button>
      <p className="contact-status" data-shipsite-status role="status" aria-live="polite" data-state={state}>{status}</p>
    </form>
  );
}
