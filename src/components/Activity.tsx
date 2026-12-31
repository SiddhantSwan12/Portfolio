import { getGitHubStats } from "@/lib/github";

const LEVEL = ["bg-tar/10", "bg-board/35", "bg-board/60", "bg-board/80", "bg-board"];

/** The last year on GitHub. Renders nothing when the calendar can't be fetched. */
export async function Activity() {
  const stats = await getGitHubStats();
  if (!stats.ok) return null;
  return (
    <div id="activity" className="scroll-mt-24">
      <h3 className="subtitle">{stats.totalContributions} contributions on GitHub this past year</h3>
      <div className="mt-6 overflow-x-auto pb-2" tabIndex={0} role="group" aria-label="Contribution calendar">
        <div className="flex min-w-[46rem] gap-1" aria-hidden>
          {stats.weeks.map((week, i) => (
            <div key={i} className="flex flex-1 flex-col gap-1">
              {week.map((d) => (
                <span key={d.date} title={`${d.date}: ${d.count}`} className={`aspect-square rounded-full ${LEVEL[d.level]}`} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-lg font-bold">
        {stats.repos === null ? "" : `${stats.repos} public repositories at `}
        <a href="https://github.com/SiddhantSwan12" target="_blank" rel="noopener noreferrer" className="link relative after:absolute after:-inset-2">
          github.com/SiddhantSwan12
        </a>
      </p>
    </div>
  );
}
