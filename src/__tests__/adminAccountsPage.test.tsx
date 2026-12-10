import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"
import AdminAccounts from "@/pages/AdminAccounts"
import type { AccountListParams, AdminAccountDTO, AdminAccountsPage } from "@/store/adminRequests"
import { adminConstants as A } from "@/common/constants"

// The requests are replaced with fakes (the real filters, list and rows are used): what is checked is what the page asks the
// list for from the address, and what it writes to the address when the administrator searches, filters or turns the page.
const mockList = jest.fn<(params: AccountListParams) => unknown>()

jest.mock("@/store/adminApi", () => ({
  useGetAdminAccountsQuery: (params: AccountListParams) => mockList(params),
  useUpdateAdminAccountMutation: () => [() => undefined, { isLoading: false }],
  useDeleteAdminAccountMutation: () => [() => undefined, { isLoading: false }],
}))

function account(userId: number, name: string): AdminAccountDTO {
  return {
    userId,
    name,
    email: `${name.toLowerCase()}@example.com`,
    phone: null,
    role: "USER",
    status: "ACTIVE",
    createdAt: "2026-12-02T03:04:05.000Z",
    agentId: null,
    agency: null,
  }
}

const PAGE: AdminAccountsPage = {
  accounts: [account(1, "Alex"), account(2, "Blair")],
  total: 45,
  page: 1,
  pageSize: A.PAGE_SIZE,
}

beforeEach(() => {
  mockList.mockReset()
  mockList.mockReturnValue({ data: PAGE, error: undefined, isLoading: false, isFetching: false, refetch: () => undefined })
})

// Shows the address that the page has written
function Where() {
  const location = useLocation()

  return <p data-testid="where">{location.search}</p>
}

function showAt(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route
          path="/admin"
          element={
            <>
              <AdminAccounts />
              <Where />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

const where = () => screen.getByTestId("where").textContent

describe("AdminAccounts: what it reads from the address", () => {
  it("has the title and the line under it", () => {
    showAt("/admin")

    expect(screen.getByRole("heading", { level: 1, name: A.PAGE_TITLE })).toBeInTheDocument()
    expect(screen.getByText(A.PAGE_SUBTITLE)).toBeInTheDocument()
  })

  it("asks the list for the first page, with no search and no filter, when the address says nothing", () => {
    showAt("/admin")

    expect(mockList).toHaveBeenCalledWith({ q: "", role: "", status: "", page: 1 })
  })

  it("asks the list for what the address says", () => {
    showAt("/admin?q=alex&role=AGENT&status=DISABLED&page=2")

    expect(mockList).toHaveBeenCalledWith({ q: "alex", role: "AGENT", status: "DISABLED", page: 2 })
  })

  it("reads what is not valid as none: an administrator is never in the list, and a page that is not a number is the first", () => {
    showAt("/admin?role=ADMIN&status=DELETED&page=abc")

    expect(mockList).toHaveBeenCalledWith({ q: "", role: "", status: "", page: 1 })
  })

  it("shows the search of the address in the box", () => {
    showAt("/admin?q=alex")

    expect(screen.getByLabelText(A.SEARCH_LABEL)).toHaveValue("alex")
  })
})

describe("AdminAccounts: what it writes to the address", () => {
  it("writes the search, and goes back to the first page", async () => {
    showAt("/admin?page=3")

    await userEvent.type(screen.getByLabelText(A.SEARCH_LABEL), "alex{Enter}")

    expect(where()).toBe("?q=alex")
  })

  it("writes the kind that was chosen, and keeps the search", async () => {
    showAt("/admin?q=alex&page=2")

    await userEvent.selectOptions(screen.getByLabelText(A.ROLE_FILTER_LABEL), "AGENT")

    expect(where()).toBe("?q=alex&role=AGENT")
  })

  it("writes the page, and keeps the rest", async () => {
    showAt("/admin?q=alex")

    await userEvent.click(screen.getByRole("button", { name: A.NEXT }))

    expect(where()).toBe("?q=alex&page=2")
  })

  it("clears the search, the filters and the page", async () => {
    showAt("/admin?q=alex&role=AGENT&page=2")

    await userEvent.click(screen.getByRole("button", { name: A.SEARCH_CLEAR }))

    expect(where()).toBe("")
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("AdminAccounts page: accessibility", () => {
  it("has no accessibility violations with a list of accounts", async () => {
    const { container } = showAt("/admin")

    expect(await a11yViolations(container)).toEqual([])
  })
})
