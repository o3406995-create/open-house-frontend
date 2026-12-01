// What the public directory sends and answers. No login is needed for any of it. The requests are plain functions of
// their input, so that they can be tested without the API (which reads the address of the server from the build).

const AGENCIES_PATH = "/agencies"
const AGENTS_PATH = "/agents"

export interface AgencyListItemDTO {
  agencyId: number
  name: string
  address: string | null
  suburb: string | null
  state: string | null
  postcode: string | null
  phone: string | null
  email: string | null
  website: string | null
  agentCount: number
}

export interface AgenciesPageDTO {
  agencies: AgencyListItemDTO[]
  total: number
  page: number
  pageSize: number
}

export interface AgenciesParams {
  area: string
  page: number
  pageSize: number
}

export interface AgentAgencyDTO {
  agencyId: number
  name: string
  suburb: string | null
  state: string | null
  postcode: string | null
}

export interface AgentListItemDTO {
  agentId: number
  name: string
  bio: string | null
  profileImage: string | null
  website: string | null
  agency: AgentAgencyDTO
}

export interface AgentsPageDTO {
  agents: AgentListItemDTO[]
  total: number
  page: number
  pageSize: number
}

export interface AgentsParams {
  area: string
  agencyId: number | null
  page: number
  pageSize: number
}

export interface AgentProfileDTO {
  agentId: number
  name: string
  bio: string | null
  profileImage: string | null
  website: string | null
  licenseNumber: string
  phone: string | null
  contactEmail: string | null
  serviceAreas: string[]
  agency: AgentAgencyDTO & {
    address: string | null
    phone: string | null
    email: string | null
    website: string | null
  }
}

export function agenciesRequest({ area, page, pageSize }: AgenciesParams) {
  return { url: AGENCIES_PATH, params: { area, page, pageSize } }
}

// The agency is part of the request only when there is one
export function agentsRequest({ area, agencyId, page, pageSize }: AgentsParams) {
  const params: Record<string, string | number> = { area, page, pageSize }

  if (agencyId !== null) params.agencyId = agencyId

  return { url: AGENTS_PATH, params }
}

export function agentProfileRequest(agentId: number) {
  return `${AGENTS_PATH}/${agentId}`
}
