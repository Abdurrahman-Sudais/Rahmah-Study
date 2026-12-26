/** The blue tick next to whoever is first on this week's leaderboard. It moves when someone else takes the top spot. */
export function VerifiedBadge({ size = 18 }: { size?: number }) {
  return (
    <svg
      role="img"
      aria-label="Number 1 this week"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className="ml-1 inline-block shrink-0 align-[-0.15em]"
    >
      <title>Number 1 on the leaderboard this week</title>
      {/* A scalloped rosette with a white tick. */}
      <path
        fill="#1D9BF0"
        d="M12 1.5l2.39 1.74 2.95-.07.92 2.8 2.42 1.7-.9 2.81.9 2.81-2.42 1.7-.92 2.8-2.95-.07L12 21.5l-2.39-1.74-2.95.07-.92-2.8-2.42-1.7.9-2.81-.9-2.81 2.42-1.7.92-2.8 2.95.07z"
      />
      <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M7.8 11.9l2.8 2.8 5.6-5.6" />
    </svg>
  )
}
