import { toUpdateBody, type AgencyChange, type ProfileForm } from "@/utils/agentProfileForm"
import type { UpdateAdminAgentBody } from "@/store/adminRequests"
import { adminConstants as A, agentDirectoryConstants as D } from "@/common/constants"
import { errorStatus } from "@/utils/errorStatus"

// A message when the license number is not one that the server accepts, null when it is fine
export function validateLicense(value: string): string | null {
  const license = value.trim()

  return license.length < 1 || license.length > A.LICENSE_MAX_LENGTH ? A.LICENSE_ERROR : null
}

// What is sent when the administrator saves an agent: the whole profile, as the agent would send it, and the license number
export function toAdminAgentBody(form: ProfileForm, change: AgencyChange, license: string): UpdateAdminAgentBody {
  return { ...toUpdateBody(form, change), licenseNumber: license.trim() }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

// What the server says about the license number in a 400, or null
export function serverLicenseError(error: unknown): string | null {
  if (!isRecord(error) || !isRecord(error.data) || !isRecord(error.data.errors)) return null

  const messages = error.data.errors.licenseNumber

  return Array.isArray(messages) && typeof messages[0] === "string" ? messages[0] : null
}

// An id taken from the address: a positive whole number that fits the column, or null
export function parseAgentId(value: string | undefined): number | null {
  if (value === undefined || !D.ID_PATTERN.test(value)) return null

  const id = Number(value)

  return id <= D.ID_MAX ? id : null
}

// Whether the server said that there is no such agent. A 404 can also be about the agency that was asked for, and that
// one is told apart by what it says.
export function isAgentNotFound(error: unknown): boolean {
  return (
    errorStatus(error) === A.STATUS_NOT_FOUND &&
    isRecord(error) &&
    isRecord(error.data) &&
    error.data.message === A.AGENT_NOT_FOUND_MESSAGE
  )
}
