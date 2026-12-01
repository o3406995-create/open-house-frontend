import { Link } from "react-router-dom"
import type { AgentListItemDTO } from "@/store/agentDirectoryRequests"
import AgentAvatar from "./agentAvatar"
import { agentDirectoryConstants as C } from "@/common/constants"

interface AgentRowProps {
  agent: AgentListItemDTO
}

export default function AgentRow({ agent }: AgentRowProps) {
  return (
    <li className="flex items-center gap-4 p-4">
      <AgentAvatar name={agent.name} imageUrl={agent.profileImage} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900">{agent.name}</p>
        <p className="truncate text-sm text-slate-500">{agent.agency.name}</p>
        {agent.bio && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{agent.bio}</p>}
      </div>
      <Link
        to={C.DETAIL_ROUTE(agent.agentId)}
        aria-label={C.VIEW_PROFILE_LABEL(agent.name)}
        className="shrink-0 text-sm font-medium text-blue-600 hover:underline"
      >
        {C.VIEW_PROFILE}
      </Link>
    </li>
  )
}
