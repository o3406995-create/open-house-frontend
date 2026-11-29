import { agentPropertiesConstants as A } from "@/common/constants"
import { errorStatus } from "@/utils/errorStatus"

// Only some kinds of account track properties; the others must not ask for them
export function canTrackProperties(role: string | null | undefined): boolean {
  return typeof role === "string" && A.ROLES.includes(role)
}

// What the list is asked with
export function trackedParams(page: number) {
  return { page, pageSize: A.PAGE_SIZE }
}

// What the button on the details page asks the list with, to find out whether a property is tracked
export function trackedLookupParams() {
  return { page: 1, pageSize: A.LOOKUP_PAGE_SIZE }
}

// An agent account that has no agent profile yet: the server answers 409, and the account cannot fix
// that by itself
export function isNoProfile(error: unknown): boolean {
  return errorStatus(error) === A.STATUS_NO_PROFILE
}

// Removing changes something when it worked, and when the row was gone already (404), so the list is
// asked for again then. Any other failure changes nothing.
export function shouldRefreshAfterRemoval(error: unknown): boolean {
  return error === undefined || error === null || errorStatus(error) === A.STATUS_NOT_FOUND
}
