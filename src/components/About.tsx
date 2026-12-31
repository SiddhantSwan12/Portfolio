import { about, certifications, contributions, education, exhibits, experiences, moreProjects } from "@/lib/content";
import { Scene } from "./Scene";

const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const spell = (n: number) => words[n] ?? String(n);
const months = experiences.reduce((sum, e) => sum + e.stone.months, 0);

/** Where the road goes. Every figure is counted from the content, so the sign can't fall behind it. */
const destinations = [
  {
    href: "#traffic-intelligence",
    name: "Projects",
    gist: `${exhibits.map((p) => p.name).join(", ")} and ${spell(moreProjects.length)} earlier ones`,
    figure: String(exhibits.length + moreProjects.length),
    unit: "built",
  },
  {
    href: "#experience",
    name: "Experience",
    gist: `Python developer, SOC analyst and ${spell(experiences.length - 2)} earlier roles`,
    figure: String(months),
    unit: "months",
  },
  {
    href: "#contributions",
    name: "Contributions",
    gist: `Pull requests merged into ${contributions.map((c) => c.name).join(" and ")}`,
    figure: String(contributions.length),
    unit: "merged",
  },
  {
    href: "#education",
    name: "Education",
    gist: "B.Tech in Electronics & Telecommunication, VIT Pune",
    figure: education.gpa.split(" ")[0],
    unit: "GPA out of 10",
  },
  {
    href: "#certificates",
    name: "Certificates",
    gist: "McKinsey, IBM, NVIDIA, LinkedIn Learning and others",
    figure: String(certifications.length),
    unit: "earned",
  },
];

/** Who I am, on the sign the road passes under. Its figures roll up like an odometer. */
export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="gantry-sign">
      <div className="overhead">
        <div className="grid items-end gap-x-14 gap-y-6 lg:grid-cols-[auto_minmax(0,1fr)]">
          <h2 id="about-title" className="shout">
            About me
          </h2>
          <div className="flex max-w-[50rem] flex-col gap-3 lead lg:pb-2">
            {about.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
        <Scene as="div" className="destinations">
          <ul>
            {destinations.map((d, i) => (
              <li key={d.name} style={{ "--i": i } as React.CSSProperties}>
                <a href={d.href} className="destination">
                  <svg viewBox="0 0 100 100" aria-hidden className="destination-arrow">
                    <path d="M50 6l40 42H64v46H36V48H10z" fill="currentColor" />
                  </svg>
                  <span className="destination-name">{d.name}</span>
                  <span className="destination-gist">{d.gist}</span>
                  <span className="destination-figure">
                    <Odometer value={d.figure} />
                    <span className="destination-unit">{d.unit}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Scene>
      </div>
    </section>
  );
}

function Odometer({ value }: { value: string }) {
  return (
    <span className="odometer">
      <span className="sr-only">{value} </span>
      {[...value].map((c, i) =>
        /\d/.test(c) ? (
          <span key={i} className="drum" aria-hidden>
            <span style={{ "--to": Number(c) } as React.CSSProperties}>
              {Array.from({ length: Number(c) + 1 }, (_, n) => (
                <i key={n}>{n}</i>
              ))}
            </span>
          </span>
        ) : (
          <span key={i} aria-hidden>
            {c}
          </span>
        ),
      )}
    </span>
  );
}
