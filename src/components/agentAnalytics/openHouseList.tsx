import type { AnalyticsOpenHouseDTO } from "@/store/propertiesApi"
import { formatOpenHouseDate, formatOpenHouseTime } from "@/utils/formatOpenHouse"
import { agentAnalyticsConstants as AN } from "@/common/constants"

interface OpenHouseListProps {
  title: string
  emptyText: string
  items: AnalyticsOpenHouseDTO[]
}

// The open houses of the property, each with how many users added it to My Open Houses
export default function OpenHouseList({ title, emptyText, items }: OpenHouseListProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul aria-label={title} className="mt-3 divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.externalId} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div>
                <p className="font-medium text-slate-900">{formatOpenHouseDate(item)}</p>
                <p className="text-slate-500">{formatOpenHouseTime(item)}</p>
              </div>
              <span className="shrink-0 text-slate-600">{AN.ADDED_BY(item.interestCount)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
