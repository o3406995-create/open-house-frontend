import { useState } from "react"
import { Button } from "@/components/ui/button"
import ListSkeleton from "@/components/listSkeleton"
import MessageCard from "@/components/messageCard"
import PaginationBar from "@/components/paginationBar"
import AccountRow, { type Outcome } from "@/components/admin/accountRow"
import { useGetAdminAccountsQuery } from "@/store/adminApi"
import type { AccountListParams } from "@/store/adminRequests"
import { pageAfterRemoval, pageRange, totalPages } from "@/utils/adminAccounts"
import { adminConstants as A } from "@/common/constants"

interface AccountListProps {
  // What the list is asked with: the search, the kind, the status and the page
  params: AccountListParams
  onPageChange: (page: number) => void
}

// The accounts that match, a page at a time, each with what the administrator can do to it. What was done to an account is
// told above the list. The cache reads the list again after a change or a removal, so the rows never keep a copy.
export default function AccountList({ params, onPageChange }: AccountListProps) {
  const { data, error, isLoading, isFetching, refetch } = useGetAdminAccountsQuery(params)
  const [notice, setNotice] = useState<string | null>(null)

  const handleDone = (message: string, outcome: Outcome) => {
    setNotice(message)

    // An account that was gone already changes nothing in the cache, so the list is asked for again
    if (outcome === "gone") refetch()

    // The last account of a page that is not the first was removed: the list goes back a page
    if (outcome === "removed" && data) {
      const page = pageAfterRemoval(params.page, data.accounts.length)
      if (page !== params.page) onPageChange(page)
    }
  }

  if (isLoading) return <ListSkeleton label={A.LOADING_LABEL} leading="dot" />

  if (error || !data) {
    return (
      <MessageCard title={A.LOAD_ERROR_TITLE} body={A.LOAD_ERROR_BODY} alert>
        <Button type="button" onClick={() => refetch()}>
          {A.RETRY}
        </Button>
      </MessageCard>
    )
  }

  const pages = totalPages(data.total, A.PAGE_SIZE)
  const range = pageRange(data.page, A.PAGE_SIZE, data.total)

  return (
    <div>
      {notice && (
        <p role="status" className="mb-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-800">
          {notice}
        </p>
      )}

      {data.accounts.length === 0 ? (
        <MessageCard title={A.EMPTY_TITLE} body={A.EMPTY_BODY}>
          {data.page > 1 && data.total > 0 && (
            <Button type="button" onClick={() => onPageChange(1)}>
              {A.FIRST_PAGE}
            </Button>
          )}
        </MessageCard>
      ) : (
        <ul aria-label={A.LIST_LABEL} className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {data.accounts.map((account) => (
            <AccountRow key={account.userId} account={account} onDone={handleDone} />
          ))}
        </ul>
      )}

      {pages > 1 && (
        <PaginationBar
          label={A.PAGINATION_LABEL}
          status={A.PAGE_STATUS(range.from, range.to, data.total)}
          page={data.page}
          totalPages={pages}
          busy={isFetching}
          onPageChange={onPageChange}
          previousLabel={A.PREVIOUS}
          nextLabel={A.NEXT}
        />
      )}
    </div>
  )
}
