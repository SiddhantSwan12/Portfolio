import { education, route } from "@/lib/content";
import { Zebra } from "./Poster";
import { Scene } from "./Scene";

/** The degree as a college bus route. The bus calls at one stop a year. */
export function Education() {
  return (
    <Scene id="education" label="education-title" className="scene tone-limit campus">
      <Zebra />
      <div className="campus-pin">
        <div className="bleed grid items-end gap-x-[4vw] gap-y-5 pb-10 pt-24 lg:grid-cols-[auto_minmax(0,1fr)] lg:pb-0">
          <h2 id="education-title" className="shout campus-title">
            Education
          </h2>
          <div className="lg:pb-[1svh]">
            <p className="subtitle">{education.degree}</p>
            <p className="mt-1 lead">{education.school}</p>
            <p className="mt-1 lead">
              {education.period}. GPA {education.gpa}.
            </p>
          </div>
        </div>
        <div className="route max-lg:mx-[clamp(1rem,2.6vw,2.75rem)] max-lg:mb-24">
          <SideBus />
          <div className="route-road" aria-hidden>
            <TopBus />
          </div>
          <ol>
            {route.map((s, i) => (
              <li key={s.year} style={{ "--i": i } as React.CSSProperties}>
                <span className="route-year">{s.year}</span>
                <h3 className="mt-2.5 text-xl font-bold leading-tight">{s.title}</h3>
                <p className="mt-1 leading-snug">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Scene>
  );
}

/** Golden yellow, as college buses here must be. */
function SideBus() {
  return (
    <svg viewBox="0 0 440 176" aria-hidden className="route-bus-side">
      <path d="M22 6h366c20 0 30 10 36 34l12 52v52H10V18C10 11 15 6 22 6z" fill="#ffbe0b" stroke="#131418" strokeWidth="5" />
      <path d="M376 26h14c10 0 15 5 18 17l10 40h-42z" fill="#bfe0ee" stroke="#131418" strokeWidth="4" />
      {[28, 84, 140, 196, 252].map((x) => (
        <rect key={x} x={x} y="26" width="46" height="38" rx="5" fill="#bfe0ee" stroke="#131418" strokeWidth="4" />
      ))}
      <rect x="314" y="26" width="46" height="112" rx="4" fill="#bfe0ee" stroke="#131418" strokeWidth="4" />
      <path d="M337 26v112" stroke="#131418" strokeWidth="4" />
      <path d="M10 74h300" stroke="#131418" strokeWidth="5" />
      <text x="160" y="116" textAnchor="middle" fontSize="37" fontFamily="var(--font-road)" fill="#131418">
        COLLEGE BUS
      </text>
      <rect x="424" y="104" width="12" height="16" rx="3" fill="#fff3c4" />
      {[82, 268].map((x) => (
        <g key={x}>
          <circle cx={x} cy="146" r="27" fill="#131418" />
          <circle cx={x} cy="146" r="12" fill="#8b8d95" />
        </g>
      ))}
      <circle cx="398" cy="146" r="27" fill="#131418" />
      <circle cx="398" cy="146" r="12" fill="#8b8d95" />
    </svg>
  );
}

/** The same bus from above, heading down the page. */
function TopBus() {
  return (
    <svg viewBox="0 0 60 150" aria-hidden className="route-bus">
      <rect x="3" y="3" width="54" height="144" rx="10" fill="#ffbe0b" stroke="#131418" strokeWidth="4" />
      <path d="M9 122c10 6 32 6 42 0v14c-10 6-32 6-42 0z" fill="#131418" />
      <rect x="18" y="22" width="24" height="26" rx="3" fill="none" stroke="#131418" strokeWidth="4" />
      <rect x="18" y="68" width="24" height="26" rx="3" fill="none" stroke="#131418" strokeWidth="4" />
    </svg>
  );
}
