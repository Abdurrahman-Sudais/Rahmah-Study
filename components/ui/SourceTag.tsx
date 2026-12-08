/** Figma "Source Tag": mint pill, Caption, primary text. */
export function SourceTag({ source }: { source: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-mint px-2 py-1 text-caption text-primary">
      <span className="sr-only">Source: </span>
      {source}
    </span>
  )
}
