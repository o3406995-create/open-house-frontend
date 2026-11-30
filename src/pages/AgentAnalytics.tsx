import type { ReactNode } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import MessageCard from "@/components/messageCard"
import FigureCard from "@/components/agentAnalytics/figureCard"
import OpenHouseList from "@/components/agentAnalytics/openHouseList"
import TrendChart from "@/components/agentAnalytics/trendChart"
import { useAppSelector } from "@/store/hooks"
import { useGetTrackedAnalyticsQuery, type AnalyticsPeriod } from "@/store/propertiesApi"
import { canTrackProperties, isNoProfile } from "@/utils/agentProperties"
import { readPeriod, readTrackedId } from "@/utils/agentAnalytics"
import { errorStatus } from "@/utils/errorStatus"
import { agentAnalyticsConstants as AN, agentPropertiesConstants as A } from "@/common/constants"

interface PeriodSwitchProps {
  period: AnalyticsPeriod
  onChange: (period: AnalyticsPeriod) => void
}

// Three buttons, one of them pressed: the period of the figures
function PeriodSwitch({ period, onChange }: PeriodSwitchProps) {
  return (
    <div role="group" aria-label={AN.PERIOD_GROUP_LABEL} className="inline-flex gap-1 rounded-lg bg-slate-100 p-1">
      {AN.PERIODS.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === period}
          onClick={() => onChange(value)}
          className={`rounded-md px-3 py-1 text-sm font-medium ${
            value === period ? "bg-white text-blue-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {AN.PERIOD_LABELS[value]}
        </button>
      ))}
    </div>
  )
}

function Skeleton() {
  return (
    <div role="status" aria-label={AN.LOADING_LABEL} className="animate-pulse space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-32 rounded-xl bg-slate-200" />
        <div className="h-32 rounded-xl bg-slate-200" />
      </div>
      <div className="h-72 rounded-xl bg-slate-200" />
    </div>
  )
}

export default function AgentAnalytics() {
  const role = useAppSelector((state) => state.auth.user?.role)
  const allowed = canTrackProperties(role)

  const params = useParams()
  const [searchParams, setSearchParams] = useSearchParams()

  // The row and the period are in the address: it can be shared, and it is still there after a reload
  const trackedId = readTrackedId(params[AN.ROUTE_PARAM])
  const period = readPeriod(searchParams.get(AN.PERIOD_PARAM))

  // For an account that does not track properties, or an address with no valid id, the query is skipped
  const { data, currentData, error, isLoading, isFetching, refetch } = useGetTrackedAnalyticsQuery(
    { trackedId: trackedId ?? 0, period },
    { skip: !allowed || trackedId === null, refetchOnMountOrArgChange: true },
  )

  // True while the figures of another period are loading (those of the period before are still shown)
  const changingPeriod = isFetching && currentData === undefined

  // Replaces the entry of the history: choosing a period three times does not take three steps to go back
  const handlePeriod = (next: AnalyticsPeriod) => {
    setSearchParams({ [AN.PERIOD_PARAM]: next }, { replace: true })
  }

  let body: ReactNode
  if (!allowed) {
    body = <MessageCard title={A.NOT_AVAILABLE_TITLE} body={A.NOT_AVAILABLE_BODY} />
  } else if (trackedId === null || errorStatus(error) === AN.STATUS_NOT_FOUND) {
    body = <MessageCard title={AN.NOT_FOUND_TITLE} body={AN.NOT_FOUND_BODY} />
  } else if (isLoading) {
    body = <Skeleton />
  } else if (data) {
    body = (
      <div aria-busy={changingPeriod} className={changingPeriod ? "opacity-60" : ""}>
        <p className="text-sm text-slate-500">{data.basis}</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <FigureCard
            title={AN.SAVES_TITLE}
            help={AN.SAVES_HELP}
            inPeriod={data.saves.inPeriod}
            allTime={data.saves.allTime}
          />
          <FigureCard
            title={AN.INTEREST_TITLE}
            help={AN.INTEREST_HELP}
            inPeriod={data.openHouseInterest.inPeriod}
            allTime={data.openHouseInterest.allTime}
          />
        </div>

        <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-base font-semibold text-slate-900">{AN.CHART_TITLE}</h2>
          <TrendChart trend={data.trend} />
        </section>

        <p className="mt-3 text-xs text-slate-500">{AN.RECORDS_NOTE}</p>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <OpenHouseList title={AN.UPCOMING_TITLE} emptyText={AN.UPCOMING_EMPTY} items={data.upcoming} />
          <OpenHouseList title={AN.HISTORY_TITLE} emptyText={AN.HISTORY_EMPTY} items={data.history} />
        </div>
      </div>
    )
  } else if (isNoProfile(error)) {
    body = <MessageCard title={A.NO_PROFILE_TITLE} body={A.NO_PROFILE_BODY} />
  } else {
    body = (
      <MessageCard alert title={AN.ERROR_TITLE} body={AN.ERROR_BODY}>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
          {AN.RETRY}
        </Button>
      </MessageCard>
    )
  }

  return (
    <section className="mx-auto w-full max-w-5xl py-4">
      <Link to={A.ROUTE} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {AN.BACK}
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">{AN.PAGE_TITLE}</h1>
          {data && (
            <p className="mt-1 text-sm text-slate-500">
              {data.property.address}, {data.property.suburb}
            </p>
          )}
        </div>
        {allowed && trackedId !== null && <PeriodSwitch period={period} onChange={handlePeriod} />}
      </div>

      <div className="mt-6">{body}</div>
    </section>
  )
}
