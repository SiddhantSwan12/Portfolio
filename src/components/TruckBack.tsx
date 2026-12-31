"use client";

import { useRef, useState } from "react";
import { profile, socials } from "@/lib/content";
import { honk } from "@/lib/horn";
import { useScene } from "@/lib/scroll";
import { ContactForm } from "./ContactForm";
import { Painted } from "./Painted";

/** The page ends stuck behind a lorry, which is how most journeys here do. */
export function TruckBack() {
  const ref = useRef<HTMLElement>(null);
  const [honks, setHonks] = useState(0);
  useScene(ref);

  return (
    <section ref={ref} id="contact" aria-labelledby="contact-title" className="scene truck">
      <div className="truck-body">
        <Garland />
        <div className="truck-slogan">
          <Painted word="HORN" className="truck-word" />
          <button
            type="button"
            className="truck-horn"
            aria-label="Sound the horn"
            onClick={() => {
              honk();
              setHonks((n) => n + 1);
            }}
          >
            <Painted word="OK" className="truck-ok" />
          </button>
          <Painted word="PLEASE" className="truck-word" />
        </div>
        <Garland />

        <div className="bleed truck-panel">
          <Lamp key={`l${honks}`} lit={honks > 0} />
          <div className="flex flex-col items-start gap-6">
            <h2 id="contact-title" className="text-[clamp(2rem,3.7vw,4rem)] font-black leading-[0.94] tracking-[-0.05em]">
              I&apos;m looking for a full-time role in software, AI/ML or full-stack.
            </h2>
            <a href={`mailto:${profile.email}`} className="number-plate">
              {profile.email}
            </a>
            <p className="flex flex-wrap gap-2.5">
              <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="btn bg-paint text-tar hover:bg-tar hover:text-paint">
                Résumé (PDF)
              </a>
              {socials.map((s) => (
                <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="btn border-3 border-paint hover:bg-paint hover:text-tar">
                  {s.label}
                </a>
              ))}
            </p>
          </div>
          <div className="rounded-xl bg-paint p-5 text-tar sm:p-7">
            <ContactForm />
          </div>
          <Lamp key={`r${honks}`} lit={honks > 0} />
        </div>
      </div>
      <div className="truck-tape" aria-hidden />
      <footer className="bleed flex flex-wrap items-center justify-between gap-x-10 gap-y-2 bg-night py-6 font-semibold leading-snug">
        <p>
          The opening replays 844 of the 947 tracks from Traffic Intelligence, smoothed and eased apart so nobody drives through anybody.
          The long exposure has all 947. It is 160 KB of data, drawn in WebGL without a 3D library. The road markings and paint colours are
          mine.
        </p>
        <a href="https://github.com/SiddhantSwan12/Portfolio" target="_blank" rel="noopener noreferrer" className="link relative font-extrabold after:absolute after:-inset-2">
          See how it&apos;s built
        </a>
      </footer>
    </section>
  );
}

function Lamp({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="truck-lamp" data-lit={lit}>
      <circle cx="50" cy="50" r="49" fill="#131418" />
      <circle cx="50" cy="50" r="42" fill="#f5f3eb" />
      <circle className="truck-lamp-glass" cx="50" cy="50" r="36" fill="#d91f17" />
      <circle cx="50" cy="50" r="25" fill="none" stroke="#131418" strokeOpacity="0.28" strokeWidth="3" />
      <circle cx="50" cy="50" r="13" fill="none" stroke="#131418" strokeOpacity="0.28" strokeWidth="3" />
    </svg>
  );
}

/** A repeating lotus and diamond border, as painted along tailboards. */
function Garland() {
  return (
    <svg aria-hidden className="block h-[clamp(2.2rem,5.6vh,3.6rem)] w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="garland" width="120" height="60" patternUnits="userSpaceOnUse" patternTransform="scale(0.9)">
          <rect width="120" height="60" fill="#006b43" />
          <path d="M0 3h120M0 57h120" stroke="#ffbe0b" strokeWidth="5" />
          <path d="M30 12l17 18-17 18-17-18z" fill="#f5f3eb" />
          <path d="M30 20l9 10-9 10-9-10z" fill="#d91f17" />
          <path d="M90 14c9 8 9 22 0 34-9-12-9-26 0-34z" fill="#ffbe0b" />
          <path d="M88 48c-15 0-24-9-25-23 13 1 22 9 25 23zM92 48c15 0 24-9 25-23-13 1-22 9-25 23z" fill="#d91f17" />
          <circle cx="60" cy="30" r="4" fill="#ffbe0b" />
          <circle cx="0" cy="30" r="4" fill="#ffbe0b" />
          <circle cx="120" cy="30" r="4" fill="#ffbe0b" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#garland)" />
    </svg>
  );
}
