import { directoryHref, parseArea } from "@/utils/agentDirectory"
import { agentDirectoryConstants as C } from "@/common/constants"

// The id of an agent taken from the address of the page: a positive whole number that fits the column, or null
export function parseAgentId(value: string | undefined): number | null {
  if (value === undefined || !C.ID_PATTERN.test(value)) return null

  const id = Number(value)
  return id <= C.ID_MAX ? id : null
}

interface AgencyPlace {
  agencyId: number
  postcode: string | null
  suburb: string | null
}

// Where "back" goes from the profile of an agent: the agents of that agency in its area, found by the postcode and, when
// that is not there or is not valid, by the suburb. Without either, the page of the search.
export function backHref(agency: AgencyPlace): string {
  for (const candidate of [agency.postcode, agency.suburb]) {
    const area = candidate === null ? null : parseArea(candidate)

    if (area !== null) return directoryHref(area, agency.agencyId)
  }

  return C.LIST_ROUTE
}
