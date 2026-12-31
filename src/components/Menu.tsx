"use client";

import { useMemo, useState, type KeyboardEvent, type Ref } from "react";
import { exhibits, moreProjects, profile, socials } from "@/lib/content";

type Item = { group: string; label: string; href?: string; run?: () => void; keep?: boolean };

/** Accent-insensitive, so "resume" finds "Résumé". */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

export function Menu({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);

  const items = useMemo<Item[]>(
    () => [
      ...exhibits.map((p) => ({ group: "Work", label: p.name, href: `#${p.id}` })),
      ...moreProjects.map((p) => ({ group: "Work", label: p.name, href: `#${p.id}` })),
      { group: "About", label: "Experience", href: "#experience" },
      { group: "About", label: "Skills", href: "#skills" },
      { group: "About", label: "GitHub activity", href: "#activity" },
      { group: "About", label: "Education and certificates", href: "#education" },
      { group: "About", label: "Résumé", href: profile.resumeUrl },
      { group: "Contact", label: "Send a message", href: "#contact" },
      {
        group: "Contact",
        label: copied ? "Email copied" : "Copy email address",
        keep: true,
        run: () => {
          navigator.clipboard?.writeText(profile.email).then(
            () => setCopied(true),
            () => (window.location.href = `mailto:${profile.email}`),
          );
        },
      },
      ...socials.map((s) => ({ group: "Contact", label: s.label, href: s.href })),
    ],
    [copied],
  );

  const q = fold(query.trim());
  const found = q ? items.filter((i) => fold(`${i.label} ${i.group}`).includes(q)) : items;

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step && found.length) {
      e.preventDefault();
      const next = (active + step + found.length) % found.length;
      setActive(next);
      e.currentTarget.querySelectorAll("[data-item]")[next]?.scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
      e.currentTarget.querySelectorAll<HTMLElement>("[data-item]")[active]?.click();
    }
  };

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      onKeyDown={onKeyDown}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      onClose={() => {
        setQuery("");
        setActive(0);
        setCopied(false);
      }}
      className="menu"
    >
      <div className="flex max-h-[82svh] flex-col">
        <div className="flex items-center border-b-3 border-amber">
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            aria-label="Search the page"
            placeholder="Search projects, sections, links"
            className="h-16 min-w-0 flex-1 bg-transparent px-5 pt-1 text-xl font-bold outline-none placeholder:text-paint/60"
          />
          <form method="dialog">
            <button className="min-h-11 px-5 pt-1 font-extrabold hover:text-amber">Close</button>
          </form>
        </div>
        <div className="overflow-y-auto p-2">
          {found.length === 0 ? <p className="px-3 py-8 font-semibold">Nothing on this page matches “{query}”.</p> : null}
          {found.map((item, i) => {
            const external = item.href && !item.href.startsWith("#");
            const row = `flex min-h-11 w-full items-center justify-between gap-4 rounded-lg px-3 pt-1 text-left ${i === active ? "bg-amber text-tar" : ""}`;
            const inner = (
              <>
                <span className="text-[1.35rem] font-extrabold leading-tight tracking-[-0.02em]">{item.label}</span>
                <span className="text-[0.9375rem] font-semibold">{q || found[i - 1]?.group !== item.group ? item.group : ""}</span>
              </>
            );
            return item.href ? (
              <a
                key={item.href + item.label}
                data-item
                href={item.href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                onMouseMove={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={(e) => e.currentTarget.closest("dialog")?.close()}
                className={row}
              >
                {inner}
              </a>
            ) : (
              <button key={item.group + i} type="button" data-item onMouseMove={() => setActive(i)} onFocus={() => setActive(i)} onClick={item.run} className={row}>
                {inner}
              </button>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
