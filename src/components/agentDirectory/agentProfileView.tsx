import { Link } from "react-router-dom"
import { ChevronLeft } from "lucide-react"
import type { AgentProfileDTO } from "@/store/agentDirectoryRequests"
import { toMailtoHref, toTelHref } from "@/utils/contactLinks"
import { toSafeWebHref } from "@/utils/agentDirectory"
import { backHref } from "@/utils/agentProfile"
import { agentDirectoryConstants as C } from "@/common/constants"
import AgentAvatar from "./agentAvatar"
import ContactItem from "./contactItem"

interface AgentProfileViewProps {
  agent: AgentProfileDTO
}

const CARD = "rounded-xl border border-slate-200 bg-white p-6"
const HEADING = "text-sm font-semibold text-slate-900"

function place(agency: AgentProfileDTO["agency"]): string {
  return [agency.suburb, agency.state, agency.postcode].filter(Boolean).join(" ")
}

// The public profile of an agent. Everything here came from outside, so a web address becomes a link only when it is an
// http or https address (a website that is anything else is left out), and the bio is shown as text.
export default function AgentProfileView({ agent }: AgentProfileViewProps) {
  const agency = agent.agency
  const where = [agency.address, place(agency)].filter(Boolean).join(", ")
  const hasBio = Boolean(agent.bio && agent.bio.trim())
  const websiteHref = toSafeWebHref(agent.website)
  const agencyWebsiteHref = toSafeWebHref(agency.website)

  return (
    <div>
      <Link
        to={backHref(agency)}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        {C.BACK_TO_LIST}
      </Link>

      <div className="space-y-6">
        <section className={CARD}>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
            <AgentAvatar name={agent.name} imageUrl={agent.profileImage} size="lg" />
            <div className="min-w-0 max-w-full">
              <h1 className="break-words text-xl font-semibold text-slate-900">{agent.name}</h1>
              <p className="break-words text-sm text-slate-500">{agency.name}</p>
            </div>
          </div>
          <h2 className={`mt-6 ${HEADING}`}>{C.BIO_TITLE}</h2>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-700">{hasBio ? agent.bio : C.NO_BIO}</p>
        </section>

        <section aria-label={C.CONTACT_TITLE} className={CARD}>
          <h2 className={HEADING}>{C.CONTACT_TITLE}</h2>
          <dl className="mt-3 space-y-2">
            <ContactItem label={C.LICENSE_LABEL} value={agent.licenseNumber} />
            {agent.phone && <ContactItem label={C.PHONE_LABEL} value={agent.phone} href={toTelHref(agent.phone)} />}
            {agent.contactEmail && (
              <ContactItem label={C.EMAIL_LABEL} value={agent.contactEmail} href={toMailtoHref(agent.contactEmail)} />
            )}
            {websiteHref && <ContactItem label={C.WEBSITE_LABEL} value={websiteHref} href={websiteHref} external />}
          </dl>
        </section>

        {agent.serviceAreas.length > 0 && (
          <section aria-label={C.AREAS_TITLE} className={CARD}>
            <h2 className={HEADING}>{C.AREAS_TITLE}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {agent.serviceAreas.map((area) => (
                <li key={area} className="max-w-full break-words rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">
                  {area}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label={C.AGENCY_TITLE} className={CARD}>
          <h2 className={HEADING}>{C.AGENCY_TITLE}</h2>
          <p className="mt-2 break-words font-semibold text-slate-900">{agency.name}</p>
          <dl className="mt-3 space-y-2">
            {where && <ContactItem label={C.ADDRESS_LABEL} value={where} />}
            {agency.phone && <ContactItem label={C.PHONE_LABEL} value={agency.phone} href={toTelHref(agency.phone)} />}
            {agency.email && <ContactItem label={C.EMAIL_LABEL} value={agency.email} href={toMailtoHref(agency.email)} />}
            {agencyWebsiteHref && (
              <ContactItem label={C.WEBSITE_LABEL} value={agencyWebsiteHref} href={agencyWebsiteHref} external />
            )}
          </dl>
        </section>
      </div>
    </div>
  )
}
