import { useSearchParams } from "react-router-dom"
import AccountFilters from "@/components/admin/accountFilters"
import AccountList from "@/components/admin/accountList"
import { readAccountListParams, toAccountSearchParams } from "@/utils/adminList"
import { adminConstants as A } from "@/common/constants"

// The accounts for the administrator. What was searched, the filters and the page live in the address
// (/admin?q=alex&role=AGENT&status=DISABLED&page=2), so a refresh, a shared link and the back button all land in the same
// place. Who may open the page is for AdminRoute to say (see main.tsx); the server refuses everyone else with 403 anyway.
export default function AdminAccounts() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = readAccountListParams(searchParams)

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-xl font-semibold text-slate-900">{A.PAGE_TITLE}</h1>
      <p className="mt-2 text-sm text-slate-500">{A.PAGE_SUBTITLE}</p>

      <div className="mt-6">
        {/* A new search from the address (a link, the clear button) is what the box shows */}
        <AccountFilters
          key={params.q}
          value={{ q: params.q, role: params.role, status: params.status }}
          onChange={(next) => setSearchParams(toAccountSearchParams({ ...next, page: 1 }))}
        />
      </div>

      <div className="mt-6">
        {/* The list starts again (and drops what it told about the last change) when the search or a filter changes, not when the page does */}
        <AccountList
          key={`${params.q}|${params.role}|${params.status}`}
          params={params}
          onPageChange={(page) => setSearchParams(toAccountSearchParams({ ...params, page }))}
        />
      </div>
    </div>
  )
}
