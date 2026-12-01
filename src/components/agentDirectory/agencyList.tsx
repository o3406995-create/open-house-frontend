import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import ListSkeleton from "@/components/listSkeleton"
import MessageCard from "@/components/messageCard"
import PaginationBar from "@/components/paginationBar"
import { useGetAgenciesQuery } from "@/store/agentDirectoryApi"
import { directoryHref } from "@/utils/agentDirectory"
import { agentDirectoryConstants as C } from "@/common/constants"
import AgencyRow from "./agencyRow"

interface AgencyListProps {
  area: string
}

// The agencies of an area, a page at a time. The page number starts again when the area changes, because the page
// gives this a new key for each area.
export default function AgencyList({ area }: AgencyListProps) {
  const [page, setPage] = useState(1)
  const { data, error, isLoading, isFetching, refetch } = useGetAgenciesQuery({
    area,
    page,
    pageSize: C.PAGE_SIZE,
  })

  if (isLoading) return <ListSkeleton label={C.AGENCIES_LOADING_LABEL} />

  if (error || !data) {
    return (
      <MessageCard title={C.ERROR_TITLE} body={C.ERROR_BODY} alert>
        <Button type="button" onClick={() => refetch()}>
          {C.RETRY}
        </Button>
      </MessageCard>
    )
  }

  if (data.total === 0) {
    return <MessageCard title={C.AGENCIES_EMPTY_TITLE} body={C.AGENCIES_EMPTY_BODY} />
  }

  const totalPages = Math.max(1, Math.ceil(data.total / C.PAGE_SIZE))
  const from = (page - 1) * C.PAGE_SIZE + 1
  const to = from + data.agencies.length - 1

  const bar: ReactNode =
    totalPages > 1 ? (
      <PaginationBar
        label={C.AGENCIES_PAGINATION_LABEL}
        status={C.PAGE_RANGE(from, to, data.total)}
        page={page}
        totalPages={totalPages}
        busy={isFetching}
        onPageChange={setPage}
        previousLabel={C.PREVIOUS}
        nextLabel={C.NEXT}
      />
    ) : null

  return (
    <div>
      <p className="mb-3 text-sm text-slate-600">{C.AGENCIES_COUNT(data.total)}</p>
      <ul
        aria-label={C.AGENCIES_LIST_LABEL}
        aria-busy={isFetching}
        className={`divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white ${isFetching ? "opacity-60" : ""}`}
      >
        {data.agencies.map((agency) => (
          <AgencyRow key={agency.agencyId} agency={agency} href={directoryHref(area, agency.agencyId)} />
        ))}
      </ul>
      {bar}
    </div>
  )
}
