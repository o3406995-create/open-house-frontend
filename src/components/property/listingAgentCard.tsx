import { useState } from "react"
import { Mail, Phone } from "lucide-react"
import type { AgentDTO } from "@/store/propertiesApi"
import { toMailtoHref, toTelHref } from "@/utils/contactLinks"
import { Link } from "react-router-dom"
import { directoryHref } from "@/utils/agentDirectory"
import { agentDirectoryConstants as AD, propertyDetailsConstants as D } from "@/common/constants"

interface ListingAgentCardProps {
  agent: AgentDTO
  // Where the property is: the way to the agents of the area when the listing agent has no profile here
  suburb: string
  postcode: string
}

const LINK_CLASS =
  "flex min-h-9 w-full items-center justify-center rounded-md border border-blue-200 px-3 py-2 text-center text-sm font-medium text-blue-600 hover:bg-blue-50"

// The profile of the listing agent when the agent is on this platform; otherwise the agents of the area of the property
function agentsLink(agent: AgentDTO, suburb: string, postcode: string): { to: string; label: string } {
  if (typeof agent.agentId === "number") return { to: AD.DETAIL_ROUTE(agent.agentId), label: D.VIEW_AGENT_PROFILE }

  const code = postcode.trim()
  const area = AD.POSTCODE_PATTERN.test(code) ? code : suburb.trim()

  return { to: directoryHref(area), label: D.FIND_AGENTS_IN(suburb.trim() || code) }
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, D.INITIALS_MAX)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("")
}

export default function ListingAgentCard({ agent, suburb, postcode }: ListingAgentCardProps) {
  const [photoFailed, setPhotoFailed] = useState(false)
  const phoneHref = toTelHref(agent.phone)
  const emailHref = toMailtoHref(agent.email)
  const link = agentsLink(agent, suburb, postcode)

  return (
    <section aria-label={D.LISTING_AGENT} className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-3 text-sm font-semibold text-slate-900">{D.LISTING_AGENT}</p>

      <div className="flex items-center gap-4">
        {agent.photoUrl && !photoFailed ? (
          <img
            src={agent.photoUrl}
            alt={D.AGENT_PHOTO_ALT(agent.name)}
            className="h-16 w-16 shrink-0 rounded-full object-cover"
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-semibold text-blue-700"
          >
            {getInitials(agent.name)}
          </div>
        )}

        <div className="min-w-0 space-y-1 text-sm">
          <p className="break-words font-semibold text-slate-900">{agent.name}</p>
          {agent.agencyName && <p className="break-words text-slate-500">{agent.agencyName}</p>}
          {agent.phone && (
            <p className="flex items-center gap-1.5 text-slate-700">
              <Phone className="h-3.5 w-3.5 shrink-0 text-blue-600" aria-hidden="true" />
              {phoneHref ? (
                <a href={phoneHref} className="hover:underline">
                  {agent.phone}
                </a>
              ) : (
                agent.phone
              )}
            </p>
          )}
          {agent.email && (
            <p className="flex items-center gap-1.5 text-slate-700">
              <Mail className="h-3.5 w-3.5 shrink-0 text-blue-600" aria-hidden="true" />
              {emailHref ? (
                <a href={emailHref} className="truncate hover:underline">
                  {agent.email}
                </a>
              ) : (
                <span className="truncate">{agent.email}</span>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Link to={link.to} className={LINK_CLASS}>
          {link.label}
        </Link>
      </div>
    </section>
  )
}