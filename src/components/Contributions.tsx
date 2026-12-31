import { contributions } from "@/lib/content";
import { Activity } from "./Activity";
import { MergeRoad } from "./MergeRoad";
import { Zebra } from "./Poster";
import { Scene } from "./Scene";

/** Merged pull requests, as traffic joining the main road. */
export function Contributions() {
  return (
    <Scene id="contributions" label="contributions-title" className="scene tone-road">
      <Zebra />
      <div className="bleed grid items-end gap-x-14 gap-y-5 pb-8 pt-24 lg:grid-cols-[auto_minmax(0,1fr)] lg:pb-10 lg:pt-28">
        <h2 id="contributions-title" className="shout">
          Contributions
        </h2>
        <p className="max-w-[34rem] lead lg:pb-2">Work of mine that other people reviewed and merged into their main branch.</p>
      </div>
      <MergeRoad />
      <div className="bleed flex flex-col gap-20 pb-28 pt-12 lg:gap-24 lg:pb-36 lg:pt-14">
        <ul className="merge-list">
          {contributions.map((c) => (
            <li key={c.href} className="flex flex-col items-start gap-3">
              <span className="plate text-lg">#{c.number}</span>
              <h3 className="subtitle">{c.title}</h3>
              <p className="lead">{c.description}</p>
              <p>
                Merged into {c.repo} in {c.merged}.
              </p>
              <a href={c.href} target="_blank" rel="noopener noreferrer" className="btn mt-1 border-3 border-paint hover:bg-paint hover:text-tar">
                Pull request #{c.number}
              </a>
            </li>
          ))}
        </ul>
        <Activity />
      </div>
    </Scene>
  );
}
