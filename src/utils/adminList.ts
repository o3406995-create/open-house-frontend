import { adminConstants as A } from "@/common/constants"
import type { AccountListParams } from "@/store/adminRequests"

const PAGE_PATTERN = /^[1-9]\d*$/
const ROLES = A.ROLE_OPTIONS.map((option) => option.value).filter((value) => value !== "")
const STATUSES = A.STATUS_OPTIONS.map((option) => option.value).filter((value) => value !== "")

// What the address of the page says: the search, the kind, the status and the page. What is missing or is not valid is read
// as "none" (and the first page), so that a link that was edited by hand never breaks the page.
export function readAccountListParams(params: URLSearchParams): AccountListParams {
  const q = (params.get(A.PARAM_Q) ?? "").trim().slice(0, A.SEARCH_MAX_LENGTH)
  const role = params.get(A.PARAM_ROLE) ?? ""
  const status = params.get(A.PARAM_STATUS) ?? ""
  const rawPage = params.get(A.PARAM_PAGE) ?? ""
  const page = PAGE_PATTERN.test(rawPage) && Number(rawPage) <= A.PAGE_MAX ? Number(rawPage) : 1

  return {
    q,
    role: ROLES.includes(role) ? role : "",
    status: STATUSES.includes(status) ? status : "",
    page,
  }
}

// The query of the address for what was chosen: only what is set, and no page for the first page
export function toAccountSearchParams(params: AccountListParams): Record<string, string> {
  const q = params.q.trim()

  return {
    ...(q === "" ? {} : { [A.PARAM_Q]: q }),
    ...(params.role === "" ? {} : { [A.PARAM_ROLE]: params.role }),
    ...(params.status === "" ? {} : { [A.PARAM_STATUS]: params.status }),
    ...(params.page <= 1 ? {} : { [A.PARAM_PAGE]: String(params.page) }),
  }
}
