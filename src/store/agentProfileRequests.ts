import { agentProfileEditConstants as E } from "@/common/constants"

// What the profile of an agent is when the agent reads it. The e-mail is the login (read only), and the published
// switch is the one that the public profile does not show.
export interface OwnAgencyDTO {
  agencyId: number
  name: string
  address: string | null
  suburb: string | null
  state: string | null
  postcode: string | null
  phone: string | null
  email: string | null
  website: string | null
}

export interface OwnAgentProfileDTO {
  agentId: number
  name: string
  email: string
  phone: string | null
  contactEmail: string | null
  bio: string | null
  profileImage: string | null
  website: string | null
  licenseNumber: string
  published: boolean
  serviceAreas: string[]
  agency: OwnAgencyDTO
}

// A new agency, as the server asks for it: these four are the ones that it needs
export interface NewAgencyBody {
  name: string
  suburb: string
  state: string
  postcode: string
}

// What is sent to change the profile. Every field of the profile is in it, because what is left out is not kept: null
// and an empty list empty a field. The agency is changed by agencyId or by agency, never by both; neither keeps it.
export interface UpdateProfileBody {
  name: string
  phone: string | null
  contactEmail: string | null
  bio: string | null
  profileImage: string | null
  website: string | null
  serviceAreas: string[]
  published: boolean
  agencyId?: number
  agency?: NewAgencyBody
}

// The requests are plain functions of their input, so that they can be tested without the API (which reads the address
// of the server from the build)
export function ownProfileRequest(): string {
  return E.API_PATH
}

export function updateProfileRequest(body: UpdateProfileBody) {
  return { url: E.API_PATH, method: "PUT" as const, body }
}
