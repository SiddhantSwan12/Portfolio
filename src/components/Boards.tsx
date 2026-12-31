import { moreProjects } from "@/lib/content";
import { Zebra } from "./Poster";
import { Scene } from "./Scene";

/** Earlier projects as direction boards on one pole. Each slides over the last and leaves its name showing. */
export function Boards() {
  return (
    <Scene as="section" label="more" className="scene tone-poles">
      <Zebra />
      <h2 id="more" className="shout bleed pb-10 pt-24 lg:pb-16 lg:pt-32">
        Earlier work
      </h2>
      <ul className="boards">
        {moreProjects.map((p, i) => (
          <li key={p.id} id={p.id} style={{ "--i": i } as React.CSSProperties}>
            <div className="info-board">
              <div className="flex items-start justify-between gap-4">
                <h3 className="info-name">{p.name}</h3>
                <svg viewBox="0 0 100 100" aria-hidden className="mt-[0.4vw] w-[clamp(2.4rem,6.4vw,6.5rem)] shrink-0" style={{ rotate: `${[0, 45, -45, 90][i]}deg` }}>
                  <path d="M50 4l40 42H64v50H36V46H10z" fill="currentColor" />
                </svg>
              </div>
              <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
                <p className="max-w-[46rem] text-[clamp(1.15rem,1.75vw,1.7rem)] font-bold leading-[1.22] tracking-[-0.02em]">{p.description}</p>
                <div>
                  <p className="font-semibold leading-snug">
                    {p.year}. {p.stack}.{p.note ? <span className="block">{p.note}</span> : null}
                  </p>
                  <p className="mt-4 flex flex-wrap gap-2.5">
                    {p.href ? (
                      <a href={p.href} target="_blank" rel="noopener noreferrer" aria-label={`${p.name}, live site`} className="btn bg-paint text-info hover:bg-amber hover:text-tar">
                        Live
                      </a>
                    ) : null}
                    <a href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={`${p.name}, source`} className="btn border-3 border-paint hover:bg-paint hover:text-info">
                      Source
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Scene>
  );
}
