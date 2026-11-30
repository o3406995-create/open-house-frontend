import { useId } from "react"
import { agentAnalyticsConstants as AN } from "@/common/constants"

interface FigureCardProps {
  title: string
  // What is counted, in words
  help: string
  inPeriod: number
  allTime: number
}

// One figure: the number for the period that was asked for, and the number for all time
export default function FigureCard({ title, help, inPeriod, allTime }: FigureCardProps) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 id={headingId} className="text-sm font-medium text-slate-500">
        {title}
      </h2>
      <dl className="mt-2">
        <dt className="text-xs text-slate-500">{AN.IN_PERIOD}</dt>
        <dd className="text-3xl font-semibold text-slate-900">{inPeriod}</dd>
        <dt className="mt-3 text-xs text-slate-500">{AN.ALL_TIME}</dt>
        <dd className="text-sm font-medium text-slate-700">{allTime}</dd>
      </dl>
      <p className="mt-2 text-xs text-slate-400">{help}</p>
    </section>
  )
}
