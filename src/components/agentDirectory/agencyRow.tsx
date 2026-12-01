import { Link } from "react-router-dom"
import type { AgencyListItemDTO } from "@/store/agentDirectoryRequests"
import { agentDirectoryConstants as C } from "@/common/constants"

interface AgencyRowProps {
  agency: AgencyListItemDTO
  // The page of the agents of this agency
  href: string
}

// "West End QLD 4101": what the agency has of the suburb, the state and the postcode
function place(agency: AgencyListItemDTO): string {
  return [agency.suburb, agency.state, agency.postcode].filter(Boolean).join(" ")
}

export default function AgencyRow({ agency, href }: AgencyRowProps) {
  const where = [agency.address, place(agency)].filter(Boolean).join(", ")

  return (
    <li className="flex items-center justify-between gap-4 p-4">
      <div className="min-w-0">
        <p className="truncate font-semibold text-slate-900">{agency.name}</p>
        {where && <p className="truncate text-sm text-slate-500">{where}</p>}
        <p className="text-sm text-slate-600">{C.AGENT_COUNT(agency.agentCount)}</p>
      </div>
      <Link
        to={href}
        aria-label={C.VIEW_AGENTS_LABEL(agency.name)}
        className="shrink-0 text-sm font-medium text-blue-600 hover:underline"
      >
        {C.VIEW_AGENTS}
      </Link>
    </li>
  )
}
