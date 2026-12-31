import { Activity } from "@/components/Activity";
import { Boards } from "@/components/Boards";
import { Header } from "@/components/Header";
import { HeightLimit } from "@/components/HeightLimit";
import { Hoarding } from "@/components/Hoarding";
import { Junction } from "@/components/Junction";
import { Lanes } from "@/components/Lanes";
import { Milestones } from "@/components/Milestones";
import { Poster, Zebra } from "@/components/Poster";
import { Scene } from "@/components/Scene";
import { SilenceZone } from "@/components/SilenceZone";
import { TollGate } from "@/components/TollGate";
import { TrackerBoard } from "@/components/TrackerBoard";
import { TruckBack } from "@/components/TruckBack";
import { certifications, education } from "@/lib/content";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Junction />
        <TrackerBoard />

        <Poster
          id="securewallet"
          tone="tone-toll"
          title="SecureWallet"
          words={["SECURE", "WALLET"]}
          sign="toll"
          links={[
            { label: "Source", href: "https://github.com/SiddhantSwan12/AppSec" },
            { label: "All 11 findings", href: "https://github.com/SiddhantSwan12/AppSec/blob/main/docs/FINDINGS.md" },
          ]}
          stack="TypeScript, Node.js, PostgreSQL, Docker, Playwright, Semgrep, OWASP ZAP, GitHub Actions"
        >
          <p>
            A digital wallet where money follows rules a test can check: no balance goes negative, no transfer is half-applied, and a retried
            request never pays twice.
          </p>
          <p>Beside it is a lab with eight flaws I planted, exploited and fixed. Reviewing my own finished code turned up three more.</p>
        </Poster>
        <TollGate />

        <Poster
          id="quorum"
          tone="tone-limit"
          title="Quorum"
          words={["QUORUM"]}
          sign="height"
          links={[
            { label: "Live demo", href: "https://quorum-terminal.vercel.app" },
            { label: "Source", href: "https://github.com/SiddhantSwan12/quorum-trading-terminal" },
          ]}
          stack="React, Vite, Tailwind CSS, FastAPI, Python, SQLite, TradingAgents"
        >
          <p>
            A paper-trading terminal for US and Indian stocks, with live charts, backtests that include Indian delivery charges, and a risk check
            before every buy.
          </p>
          <p>
            Company pages connect to TradingAgents, an open-source multi-agent pipeline: four analysts report, a bull and a bear argue, and a
            portfolio manager decides.
          </p>
        </Poster>
        <HeightLimit />
        <Hoarding />

        <Poster
          id="opendictate"
          tone="tone-silence"
          title="OpenDictate"
          words={["OPEN", "DICTATE"]}
          sign="silence"
          links={[
            { label: "Download for Windows", href: "https://github.com/SiddhantSwan12/openDictate/releases/latest" },
            { label: "Source", href: "https://github.com/SiddhantSwan12/openDictate" },
          ]}
          stack="Rust, Tauri, React, TypeScript, Parakeet, Whisper, Ollama"
        >
          <p>
            Hold a shortcut, speak, let go, and the text lands in whatever app you were using. Speech recognition runs on your own PC, so your
            voice never has to leave it.
          </p>
          <p>It&apos;s my Rust port of BetterWispr, an open-source Mac app. Next is its cleanup step, running here in your browser.</p>
        </Poster>
        <SilenceZone />

        <Boards />
        <Milestones />
        <Lanes />

        <Scene className="scene tone-limit">
          <Zebra />
          <div className="bleed flex flex-col gap-20 pb-28 pt-28 lg:gap-28 lg:pb-40 lg:pt-36">
            <div id="education" className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
              <div>
                <h2 className="shout">Education</h2>
                <p className="mt-8 text-[clamp(1.25rem,1.75vw,1.7rem)] font-bold leading-[1.22] tracking-[-0.02em]">
                  {education.degree}
                  <span className="block font-semibold">{education.school}</span>
                </p>
                <p className="mt-3 text-lg font-semibold">
                  {education.period}. GPA {education.gpa}.
                </p>
              </div>
              <div>
                <h3 className="subtitle">Certificates and awards</h3>
                <ul className="mt-5 border-t-3 border-tar">
                  {certifications.map((c) => (
                    <li key={c.title} className="flex justify-between gap-6 border-b-3 border-tar pb-2.5 pt-3.5 leading-snug">
                      <span>
                        {c.href ? (
                          <a href={c.href} target="_blank" rel="noopener noreferrer" className="link relative text-lg font-extrabold after:absolute after:-inset-2">
                            {c.title}
                          </a>
                        ) : (
                          <span className="text-lg font-extrabold">{c.title}</span>
                        )}
                        <span className="block font-semibold">{c.issuer}</span>
                      </span>
                      <span className="text-lg font-extrabold tabular-nums">{c.year}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Activity />
          </div>
        </Scene>

        <TruckBack />
      </main>
    </>
  );
}
