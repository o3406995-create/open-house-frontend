interface ListSkeletonProps {
  // What a screen reader says while the list is loading
  label: string
  // What each row begins with: a picture (properties) or a dot (notifications)
  leading?: "image" | "dot"
  rows?: number
}

const DEFAULT_ROWS = 3

// Whole class names, so that Tailwind finds them
const VARIANTS = {
  image: {
    leading: "h-14 w-20 rounded-lg bg-slate-200",
    firstBar: "h-4 w-1/2 rounded bg-slate-200",
    secondBar: "h-3 w-1/3 rounded bg-slate-200",
  },
  dot: {
    leading: "h-4 w-4 rounded-full bg-slate-200",
    firstBar: "h-4 w-2/3 rounded bg-slate-200",
    secondBar: "h-3 w-1/3 rounded bg-slate-200",
  },
} as const

// What a list shows while it is loading
export default function ListSkeleton({ label, leading = "image", rows = DEFAULT_ROWS }: ListSkeletonProps) {
  const variant = VARIANTS[leading]

  return (
    <div
      role="status"
      aria-label={label}
      className="animate-pulse divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white"
    >
      {Array.from({ length: rows }, (_, key) => (
        <div key={key} className="flex items-center gap-4 p-4">
          <div className={variant.leading} />
          <div className="flex-1 space-y-2">
            <div className={variant.firstBar} />
            <div className={variant.secondBar} />
          </div>
        </div>
      ))}
    </div>
  )
}
