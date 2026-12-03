import { adminConstants as A } from "@/common/constants"
import type { OwnAgentProfileDTO, UpdateProfileBody } from "./agentProfileRequests"

// An account as the list of the administrator shows it. An agent has the id of its profile and its agency; every other
// account has null for both.
export interface AdminAccountDTO {
  userId: number
  name: string
  email: string
  phone: string | null
  role: string
  status: string
  createdAt: string
  agentId: number | null
  agency: { agencyId: number; name: string } | null
}

export interface AdminAccountsPage {
  accounts: AdminAccountDTO[]
  total: number
  page: number
  pageSize: number
}

// What the list is asked with: a search (empty for none), a kind and a status ("" for any), and the page
export interface AccountListParams {
  q: string
  role: string
  status: string
  page: number
}

// An agent as the administrator reads it: the profile as the agent reads it, and the state of the account
export interface AdminAgentDTO extends OwnAgentProfileDTO {
  userId: number
  status: string
  createdAt: string
  updatedAt: string
}

// What is sent to change an account: only what changed. null empties the phone.
export interface UpdateAccountBody {
  name?: string
  email?: string
  phone?: string | null
  status?: string
}

// What is sent to change an agent: the whole profile, as the agent sends it, and the license number
export interface UpdateAdminAgentBody extends UpdateProfileBody {
  licenseNumber: string
}

// The requests are plain functions of their input, so that they can be tested without the API (which reads the address
// of the server from the build)
export function accountListRequest(params: AccountListParams) {
  const q = params.q.trim()

  return {
    url: A.ACCOUNTS_API_PATH,
    params: {
      ...(q === "" ? {} : { q }),
      ...(params.role === "" ? {} : { role: params.role }),
      ...(params.status === "" ? {} : { status: params.status }),
      page: params.page,
      pageSize: A.PAGE_SIZE,
    },
  }
}

export function updateAccountRequest(userId: number, body: UpdateAccountBody) {
  return { url: `${A.ACCOUNTS_API_PATH}/${userId}`, method: "PUT" as const, body }
}

export function deleteAccountRequest(userId: number) {
  return { url: `${A.ACCOUNTS_API_PATH}/${userId}`, method: "DELETE" as const }
}

export function adminAgentRequest(agentId: number): string {
  return `${A.AGENTS_API_PATH}/${agentId}`
}

export function updateAdminAgentRequest(agentId: number, body: UpdateAdminAgentBody) {
  return { url: `${A.AGENTS_API_PATH}/${agentId}`, method: "PUT" as const, body }
}
