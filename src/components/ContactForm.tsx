"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { profile } from "@/lib/content";

type Field = "name" | "email" | "message";
type Draft = Record<Field, string>;

// Web3Forms access keys are public by design; the honeypot below is the spam guard.
const WEB3FORMS_KEY = "0df4f791-955a-4999-8691-30b59c50e1c8";
const DRAFT_KEY = "contact-draft";
const EMPTY: Draft = { name: "", email: "", message: "" };

function validate(d: Draft): Partial<Draft> {
  const errors: Partial<Draft> = {};
  if (!d.name.trim()) errors.name = "Please add your name.";
  if (!d.email.trim()) errors.email = "Please add an email address so I can reply.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) errors.email = "An email address needs an @ and a domain.";
  if (!d.message.trim()) errors.message = "Please write a message.";
  return errors;
}

export function ContactForm() {
  const id = useId();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [failure, setFailure] = useState<string | null>(null);
  const [bot, setBot] = useState(false);
  const errors = validate(draft);

  // A reload in the same tab never loses a half-written message.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null") as Partial<Draft> | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage can only be read after hydration
      if (saved) setDraft({ name: String(saved.name ?? ""), email: String(saved.email ?? ""), message: String(saved.message ?? "") });
    } catch {
      // Storage can be unavailable; the draft still works in memory.
    }
  }, []);

  const store = (next: Draft | null) => {
    try {
      if (next) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    setTouched({ name: true, email: true, message: true });
    const first = Object.keys(errors)[0];
    if (first) {
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setStatus("sending");
    setFailure(null);
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Portfolio inquiry from ${draft.name.trim()}`,
          from_name: draft.name.trim(),
          email: draft.email.trim(),
          message: draft.message.trim(),
          botcheck: bot ? "on" : "",
        }),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
      if (res.ok && data?.success) {
        store(null);
        setStatus("sent");
        return;
      }
      setFailure(`The mail service rejected the message${data?.message ? ` (${data.message})` : ""}.`);
    } catch {
      setFailure("The mail service couldn't be reached.");
    }
    setStatus("idle");
  };

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col items-start gap-4">
        <p className="subtitle">Message sent.</p>
        <p className="text-lg">Thanks, {draft.name.trim()}. I&apos;ll reply to {draft.email.trim()}.</p>
        <button
          type="button"
          onClick={() => {
            setDraft(EMPTY);
            setTouched({});
            setStatus("idle");
          }}
          className="btn border-3 border-tar hover:bg-tar hover:text-paint"
        >
          Send another
        </button>
      </div>
    );
  }

  const control = (field: Field) => ({
    id: `${id}-${field}`,
    name: field,
    value: draft[field],
    required: true,
    disabled: status === "sending",
    onChange: (e: { target: { value: string } }) => {
      const next = { ...draft, [field]: e.target.value };
      setDraft(next);
      store(next);
    },
    onBlur: () => draft[field] && setTouched((t) => ({ ...t, [field]: true })),
    "aria-invalid": touched[field] && errors[field] ? true : undefined,
    "aria-describedby": touched[field] && errors[field] ? `${id}-${field}-error` : undefined,
    className:
      "w-full rounded-lg border-3 border-tar bg-white px-3.5 pb-2 pt-2.5 font-semibold text-tar aria-invalid:border-stop disabled:opacity-60",
  });
  const error = (field: Field) =>
    touched[field] && errors[field] ? (
      <p id={`${id}-${field}-error`} className="text-[0.9375rem] font-bold text-[#b3140d]">
        {errors[field]}
      </p>
    ) : null;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-name`} className="font-extrabold">
            Name
          </label>
          <input {...control("name")} autoComplete="name" maxLength={120} />
          {error("name")}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-email`} className="font-extrabold">
            Email
          </label>
          <input {...control("email")} type="email" autoComplete="email" maxLength={254} />
          {error("email")}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-message`} className="font-extrabold">
          Message
        </label>
        <textarea {...control("message")} rows={4} maxLength={5000} />
        {error("message")}
      </div>
      {/* Honeypot: hidden from people, filled in by bots. */}
      <label className="hidden" aria-hidden="true">
        Leave this box empty
        <input type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" checked={bot} onChange={(e) => setBot(e.target.checked)} />
      </label>
      {failure ? (
        <p role="alert" className="leading-normal">
          <strong className="text-[#b3140d]">{failure}</strong> Your message is still here. Try again, or{" "}
          <a
            href={`mailto:${profile.email}?subject=${encodeURIComponent("Portfolio inquiry")}&body=${encodeURIComponent(draft.message)}`}
            className="link"
          >
            send it by email
          </a>
          .
        </p>
      ) : null}
      <button type="submit" disabled={status === "sending"} aria-busy={status === "sending"} className="btn w-fit bg-tar text-paint hover:bg-stop disabled:opacity-60">
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
