import type { ReactNode } from "react"
import { Link, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import AgentProfileView from "@/components/agentDirectory/agentProfileView"
import ListSkeleton from "@/components/listSkeleton"
import MessageCard from "@/components/messageCard"
import { useGetAgentProfileQuery } from "@/store/agentDirectoryApi"
import { errorStatus } from "@/utils/errorStatus"
import { parseAgentId } from "@/utils/agentProfile"
import { agentDirectoryConstants as C } from "@/common/constants"

// The public profile of one agent: /agents/:agentId. No login is checked here: nothing on the page is private.
export default function AgentDetail() {
  const params = useParams()
  const agentId = parseAgentId(params[C.DETAIL_ROUTE_PARAM])
  const { data, error, isLoading, refetch } = useGetAgentProfileQuery(agentId ?? 0, { skip: agentId === null })

  let body: ReactNode

  if (agentId === null || errorStatus(error) === C.STATUS_NOT_FOUND) {
    body = (
      <MessageCard title={C.DETAIL_NOT_FOUND_TITLE} body={C.DETAIL_NOT_FOUND_BODY}>
        <Link to={C.LIST_ROUTE} className="text-sm font-medium text-blue-600 hover:underline">
          {C.BACK_TO_LIST}
        </Link>
      </MessageCard>
    )
  } else if (isLoading) {
    body = <ListSkeleton label={C.DETAIL_LOADING_LABEL} rows={1} />
  } else if (error || !data) {
    body = (
      <MessageCard title={C.ERROR_TITLE} body={C.ERROR_BODY} alert>
        <Button type="button" onClick={() => refetch()}>
          {C.RETRY}
        </Button>
      </MessageCard>
    )
  } else {
    body = <AgentProfileView agent={data} />
  }

  return <div className="mx-auto max-w-3xl px-6 py-10">{body}</div>
}
