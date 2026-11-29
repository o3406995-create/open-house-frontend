import { useState, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import MessageCard from "@/components/messageCard"
import TrackedPropertyRow from "@/components/agentProperties/trackedPropertyRow"
import { useAppSelector } from "@/store/hooks"
import {
  useGetTrackedPropertiesQuery,
  useRemoveTrackedPropertyMutation,
} from "@/store/propertiesApi"
import {
  canTrackProperties,
  isNoProfile,
  shouldRefreshAfterRemoval,
  trackedParams,
} from "@/utils/agentProperties"
import { agentPropertiesConstants as A, searchPageConstants as S } from "@/common/constants"

const PRIMARY_LINK_CLASS =
  "inline-flex h-9 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"

function ListSkeleton() {
  return (
    <div
      role="status"
      aria-label={A.LOADING_LABEL}
      className="animate-pulse divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white"
    >
      {[0, 1, 2].map((key) => (
        <div key={key} className="flex items-center gap-4 p-4">
          <div className="h-14 w-20 rounded-lg bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/2 rounded bg-slate-200" />
            <div className="h-3 w-1/3 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function MyProperties() {
  const role = useAppSelector((state) => state.auth.user?.role)
  const allowed = canTrackProperties(role)

  const [page, setPage] = useState(1)
  const [nowMs] = useState(() => Date.now())
  const [removingId, setRemovingId] = useState<number | null>(null)
  const [removeFailed, setRemoveFailed] = useState(false)

  // For an account that does not track properties the query is skipped, not made. It is asked for again
  // whenever the page opens: a property that was tracked from its details page must show up.
  const { data, error, isLoading, isFetching, refetch } = useGetTrackedPropertiesQuery(
    trackedParams(page),
    { skip: !allowed, refetchOnMountOrArgChange: true },
  )
  const [removeTracked] = useRemoveTrackedPropertyMutation()

  const handleRemove = async (trackedId: number) => {
    setRemoveFailed(false)
    setRemovingId(trackedId)
    try {
      await removeTracked(trackedId).unwrap()
      // Removing the last row of a page would leave that page empty: step back one page
      if (data && data.trackedProperties.length === 1 && page > 1) {
        setPage(page - 1)
      }
    } catch (failure) {
      // A row that is gone already (404) needs no message: the list is asked for again
      if (!shouldRefreshAfterRemoval(failure)) {
        setRemoveFailed(true)
      }
    } finally {
      setRemovingId(null)
    }
  }

  let body: ReactNode
  if (!allowed) {
    body = <MessageCard title={A.NOT_AVAILABLE_TITLE} body={A.NOT_AVAILABLE_BODY} />
  } else if (isLoading) {
    body = <ListSkeleton />
  } else if (data) {
    if (data.total === 0) {
      body = (
        <MessageCard title={A.EMPTY_TITLE} body={A.EMPTY_BODY}>
          <Link to={S.SEARCH_ROUTE} className={PRIMARY_LINK_CLASS}>
            {A.EMPTY_ACTION}
          </Link>
        </MessageCard>
      )
    } else {
      const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize))
      const from = (data.page - 1) * data.pageSize + 1
      const to = from + data.trackedProperties.length - 1

      body = (
        <>
          <ul
            aria-label={A.LIST_LABEL}
            aria-busy={isFetching}
            className={`divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white ${
              isFetching ? "opacity-60" : ""
            }`}
          >
            {data.trackedProperties.map((item) => (
              <TrackedPropertyRow
                key={item.trackedId}
                item={item}
                nowMs={nowMs}
                removing={removingId === item.trackedId}
                onRemove={(id) => {
                  void handleRemove(id)
                }}
              />
            ))}
          </ul>

          {totalPages > 1 && (
            <nav
              aria-label={A.PAGINATION_LABEL}
              className="mt-4 flex items-center justify-between text-sm text-slate-600"
            >
              <span>{A.PAGE_RANGE(from, to, data.total)}</span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isFetching}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  {A.PREVIOUS}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || isFetching}
                  onClick={() => setPage(page + 1)}
                >
                  {A.NEXT}
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </nav>
          )}
        </>
      )
    }
  } else if (isNoProfile(error)) {
    body = <MessageCard title={A.NO_PROFILE_TITLE} body={A.NO_PROFILE_BODY} />
  } else {
    body = (
      <MessageCard alert title={A.ERROR_TITLE} body={A.ERROR_BODY}>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
          {A.RETRY}
        </Button>
      </MessageCard>
    )
  }

  return (
    <section className="mx-auto w-full max-w-7xl py-4">
      <h1 className="text-3xl font-semibold text-slate-900">{A.PAGE_TITLE}</h1>
      <p className="mt-1 text-sm text-slate-500">{A.PAGE_SUBTITLE}</p>
      {allowed && <p className="mt-1 text-xs text-slate-400">{A.FIGURES_NOTE}</p>}

      {removeFailed && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {A.REMOVE_ERROR}
        </p>
      )}

      <div className="mt-6">{body}</div>
    </section>
  )
}
