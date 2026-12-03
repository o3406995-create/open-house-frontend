import type { ReactNode } from "react"
import { Link, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import ListSkeleton from "@/components/listSkeleton"
import MessageCard from "@/components/messageCard"
import AdminAgentEditor from "@/components/admin/adminAgentEditor"
import { useGetAdminAgentQuery } from "@/store/adminApi"
import { errorStatus } from "@/utils/errorStatus"
import { parseAgentId } from "@/utils/adminAgent"
import { adminConstants as A, agentProfileEditConstants as E } from "@/common/constants"

// The page where an administrator edits the profile of an agent: /admin/agents/:agentId. An id that is not a number, and an
// agent that the server cannot find, both say that there is no such agent. Who may open the page is for AdminRoute to say (see
// main.tsx); for an id that is not valid the request is skipped, not made.
export default function AdminAgent() {
  const { agentId } = useParams()
  const id = parseAgentId(agentId)

  // Asked again whenever the page opens, so that the form always starts from what the server has
  const { data, error, isLoading, refetch } = useGetAdminAgentQuery(id ?? 0, {
    skip: id === null,
    refetchOnMountOrArgChange: true,
  })

  let body: ReactNode

  if (id === null || errorStatus(error) === A.STATUS_NOT_FOUND) {
    body = <MessageCard title={A.AGENT_NOT_FOUND_TITLE} body={A.AGENT_NOT_FOUND_BODY} />
  } else if (isLoading) {
    body = <ListSkeleton label={A.AGENT_LOADING_LABEL} rows={1} />
  } else if (error || !data) {
    body = (
      <MessageCard title={A.AGENT_LOAD_ERROR_TITLE} body={E.LOAD_ERROR_BODY} alert>
        <Button type="button" onClick={() => refetch()}>
          {A.RETRY}
        </Button>
      </MessageCard>
    )
  } else {
    body = <AdminAgentEditor key={data.agentId} agent={data} />
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link to={A.ROUTE} className="text-sm font-medium text-blue-600 hover:underline">
        {A.BACK}
      </Link>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">{A.AGENT_PAGE_TITLE}</h1>
      <p className="mt-2 text-sm text-slate-500">{A.AGENT_PAGE_SUBTITLE}</p>
      <div className="mt-6">{body}</div>
    </div>
  )
}
