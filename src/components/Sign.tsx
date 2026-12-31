type Kind = "toll" | "height" | "silence";

/** Mandatory signs from the Indian road code, each standing for what its project enforces. */
export function Sign({ kind, className = "" }: { kind: Kind; className?: string }) {
  if (kind === "toll")
    return (
      <svg viewBox="0 0 200 200" aria-hidden className={className}>
        <polygon points="59,4 141,4 196,59 196,141 141,196 59,196 4,141 4,59" fill="#f5f3eb" />
        <polygon points="63,14 137,14 186,63 186,137 137,186 63,186 14,137 14,63" fill="#d91f17" />
        <text x="100" y="120" textAnchor="middle" fontSize="54" fontWeight="900" letterSpacing="-2" fill="#f5f3eb">
          STOP
        </text>
      </svg>
    );
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className}>
      <circle cx="100" cy="100" r="97" fill="#f5f3eb" />
      <circle cx="100" cy="100" r="82" fill="none" stroke="#d91f17" strokeWidth="24" />
      {kind === "height" ? (
        <g fill="#131418">
          <path d="M82 32h36l-18 20zM82 168h36l-18-20z" />
          <text x="101" y="122" textAnchor="middle" fontSize="58" fontWeight="900" letterSpacing="-3">
            20%
          </text>
        </g>
      ) : (
        <>
          {/* A bulb horn. */}
          <g fill="#131418">
            <ellipse cx="54" cy="108" rx="18" ry="15" transform="rotate(-14 54 108)" />
            <path d="M68 97l34-8 8 21-37 7z" />
            <path d="M100 88c18-5 30-16 42-34l17 62c-18-10-32-10-50-6z" />
          </g>
          <path d="M44 44L156 156" stroke="#d91f17" strokeWidth="22" />
        </>
      )}
    </svg>
  );
}
