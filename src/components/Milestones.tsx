import { experiences } from "@/lib/content";
import { Painted } from "./Painted";
import { Scene } from "./Scene";

/** Jobs as kilometre stones. On a wide screen you drive past them; on a phone they stand in a line. */
export function Milestones() {
  return (
    <Scene id="experience" label="experience-title" className="scene tone-road miles">
      <div className="miles-pin">
        <h2 id="experience-title" aria-label="Experience" className="bleed miles-title">
          <Painted word="EXPERIENCE" />
        </h2>
        <ol className="miles-track">
          {experiences.map((e) => (
            <li key={e.org}>
              <div className="stone" aria-hidden>
                <span className="stone-top">{e.stone.year}</span>
                <span className="stone-count">{e.stone.months}</span>
                <span className="stone-unit">{e.stone.months === 1 ? "month" : "months"}</span>
                <span className="stone-place">{e.location}</span>
              </div>
              <div className="mile-copy">
                <h3 className="subtitle">{e.role}</h3>
                <p className="mt-1.5 text-lg font-bold leading-snug">{e.org}</p>
                <p className="font-semibold text-amber">
                  {e.period}, {e.location}
                </p>
                <ul className="mt-3.5 flex flex-col gap-2.5 leading-snug">
                  {e.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
        <div className="miles-road" aria-hidden />
      </div>
    </Scene>
  );
}
