import { certifications } from "@/lib/content";
import { Zebra } from "./Poster";
import { Scene } from "./Scene";

/** Certificates as number plates: issued by someone else, and there to be looked up. */
export function Certificates() {
  return (
    <Scene id="certificates" label="certificates-title" className="scene tone-road">
      <Zebra />
      <div className="bleed pb-28 pt-24 lg:pb-40 lg:pt-28">
        <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[auto_minmax(0,1fr)]">
          <h2 id="certificates-title" className="shout">
            Certificates
          </h2>
          <p className="max-w-[34rem] lead lg:pb-2">Underlined ones open on the issuer’s own page. The amber plate is an award.</p>
        </div>
        <ul className="plates mt-10 lg:mt-14">
          {certifications.map((c) => (
            <Plate key={c.title} {...c} />
          ))}
        </ul>
      </div>
    </Scene>
  );
}

function Plate({ title, issuer, year, href, award }: (typeof certifications)[number]) {
  return (
    <Scene as="li" className="reg">
      <div className="reg-plate" data-award={award}>
        <span className="reg-year">{year}</span>
        <span>
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="reg-title link after:absolute after:inset-0">
              {title}
            </a>
          ) : (
            <span className="reg-title">{title}</span>
          )}
          <span className="block font-medium leading-snug">{issuer}</span>
        </span>
      </div>
    </Scene>
  );
}
