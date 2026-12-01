import { useState, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { ChevronLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import ListSkeleton from "@/components/listSkeleton"
import MessageCard from "@/components/messageCard"
import PaginationBar from "@/components/paginationBar"
import { useGetAgentsQuery } from "@/store/agentDirectoryApi"
import { directoryHref } from "@/utils/agentDirectory"
import { agentDirectoryConstants as C } from "@/common/constants"
import AgentRow from "./agentRow"

interface AgentListProps {
  area: string
  agencyId: number
}

// The agents of one agency in an area, a page at a time, with the way back to the agencies
export default function AgentList({ area, agencyId }: AgentListProps) {
  const [page, setPage] = useState(1)
  const { data, error, isLoading, isFetching, refetch } = useGetAgentsQuery({
    area,
    agencyId,
    page,
    pageSize: C.PAGE_SIZE,
  })

  let body: ReactNode

  if (isLoading) {
    body = <ListSkeleton label={C.AGENTS_LOADING_LABEL} leading="dot" />
  } else if (error || !data) {
    body = (
      <MessageCard title={C.ERROR_TITLE} body={C.ERROR_BODY} alert>
        <Button type="button" onClick={() => refetch()}>
          {C.RETRY}
        </Button>
      </MessageCard>
    )
  } else if (data.total === 0) {
    body = <MessageCard title={C.AGENTS_EMPTY_TITLE} body={C.AGENTS_EMPTY_BODY} />
  } else {
    const totalPages = Math.max(1, Math.ceil(data.total / C.PAGE_SIZE))
    const from = (page - 1) * C.PAGE_SIZE + 1
    const to = from + data.agents.length - 1
    const agencyName = data.agents[0]?.agency.name

    body = (
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          {agencyName ? C.AGENTS_OF(agencyName) : C.AGENTS_LIST_LABEL}
        </h2>
        <p className="mb-3 text-sm text-slate-600">{C.AGENTS_COUNT(data.total)}</p>
        <ul
          aria-label={C.AGENTS_LIST_LABEL}
          aria-busy={isFetching}
          className={`divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white ${isFetching ? "opacity-60" : ""}`}
        >
          {data.agents.map((agent) => (
            <AgentRow key={agent.agentId} agent={agent} />
          ))}
        </ul>
        {totalPages > 1 && (
          <PaginationBar
            label={C.AGENTS_PAGINATION_LABEL}
            status={C.PAGE_RANGE(from, to, data.total)}
            page={page}
            totalPages={totalPages}
            busy={isFetching}
            onPageChange={setPage}
            previousLabel={C.PREVIOUS}
            nextLabel={C.NEXT}
          />
        )}
      </div>
    )
  }

  return (
    <div>
      <Link
        to={directoryHref(area)}
        className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        {C.BACK_TO_AGENCIES}
      </Link>
      {body}
    </div>
  )
}
