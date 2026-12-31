import { About } from "@/components/About";
import { Boards } from "@/components/Boards";
import { Certificates } from "@/components/Certificates";
import { Contributions } from "@/components/Contributions";
import { Education } from "@/components/Education";
import { Header } from "@/components/Header";
import { HeightLimit } from "@/components/HeightLimit";
import { Hoarding } from "@/components/Hoarding";
import { Junction } from "@/components/Junction";
import { Lanes } from "@/components/Lanes";
import { Milestones } from "@/components/Milestones";
import { Poster } from "@/components/Poster";
import { SilenceZone } from "@/components/SilenceZone";
import { TollGate } from "@/components/TollGate";
import { TrackerBoard } from "@/components/TrackerBoard";
import { TruckBack } from "@/components/TruckBack";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Junction>
          <About />
        </Junction>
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
          <p>It’s my Rust port of BetterWispr, an open-source Mac app. Next is its cleanup step, running here in your browser.</p>
        </Poster>
        <SilenceZone />

        <Boards />
        <Milestones />
        <Lanes />

        <Contributions />
        <Education />
        <Certificates />

        <TruckBack />
      </main>
    </>
  );
}
