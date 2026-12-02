import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import AccountList from "@/components/admin/accountList"
import type { AccountListParams, AdminAccountDTO, AdminAccountsPage } from "@/store/adminRequests"
import { adminConstants as A } from "@/common/constants"

// The requests are replaced with fakes (the real rows are used): what is checked is what the list asks for, what it shows
// for each state, and what it does when something was done to an account.
const mockList = jest.fn<(params: AccountListParams) => unknown>()
const mockRefetch = jest.fn<() => unknown>()
const mockUpdate = jest.fn<(arg: unknown) => { unwrap: () => Promise<unknown> }>()
const mockDelete = jest.fn<(userId: number) => { unwrap: () => Promise<unknown> }>()
const onPageChange = jest.fn<(page: number) => void>()

jest.mock("@/store/adminApi", () => ({
  useGetAdminAccountsQuery: (params: AccountListParams) => mockList(params),
  useUpdateAdminAccountMutation: () => [(arg: unknown) => mockUpdate(arg), { isLoading: false }],
  useDeleteAdminAccountMutation: () => [(userId: number) => mockDelete(userId), { isLoading: false }],
}))

function account(userId: number, name: string, status = "ACTIVE"): AdminAccountDTO {
  return {
    userId,
    name,
    email: `${name.toLowerCase()}@example.com`,
    phone: null,
    role: "USER",
    status,
    createdAt: "2026-12-02T03:04:05.000Z",
    agentId: null,
    agency: null,
  }
}

const ALEX = account(1, "Alex")
const BLAIR = account(2, "Blair")
const PARAMS: AccountListParams = { q: "", role: "", status: "", page: 1 }

const pageOf = (accounts: AdminAccountDTO[], total = accounts.length, page = 1): AdminAccountsPage => ({
  accounts,
  total,
  page,
  pageSize: A.PAGE_SIZE,
})

const ready = (data: AdminAccountsPage) => ({
  data,
  error: undefined,
  isLoading: false,
  isFetching: false,
  refetch: mockRefetch,
})
const loading = () => ({ data: undefined, error: undefined, isLoading: true, isFetching: true, refetch: mockRefetch })
const failed = () => ({ data: undefined, error: { status: 500 }, isLoading: false, isFetching: false, refetch: mockRefetch })

const answers = () => ({ unwrap: () => Promise.resolve({}) })
const rejects = (error: unknown) => ({ unwrap: () => Promise.reject(error) })

beforeEach(() => {
  mockList.mockReset()
  mockRefetch.mockReset()
  mockUpdate.mockReset()
  mockDelete.mockReset()
  onPageChange.mockReset()
  mockUpdate.mockReturnValue(answers())
  mockDelete.mockReturnValue(answers())
})

function show(result: unknown, params: AccountListParams = PARAMS) {
  mockList.mockReturnValue(result)

  return render(
    <MemoryRouter>
      <AccountList params={params} onPageChange={onPageChange} />
    </MemoryRouter>,
  )
}

const button = (name: string) => screen.getByRole("button", { name })

describe("AccountList: what it shows", () => {
  it("asks for the list with what it is given", () => {
    show(ready(pageOf([ALEX])), { q: "alex", role: "AGENT", status: "DISABLED", page: 2 })

    expect(mockList).toHaveBeenCalledWith({ q: "alex", role: "AGENT", status: "DISABLED", page: 2 })
  })

  it("shows a loading state first, and no list", () => {
    show(loading())

    expect(screen.getByRole("status", { name: A.LOADING_LABEL })).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: A.LIST_LABEL })).not.toBeInTheDocument()
  })

  it("shows each account of the page in a list", () => {
    show(ready(pageOf([ALEX, BLAIR])))

    const list = screen.getByRole("list", { name: A.LIST_LABEL })

    expect(within(list).getAllByRole("listitem")).toHaveLength(2)
    expect(within(list).getByText("Alex")).toBeInTheDocument()
    expect(within(list).getByText("Blair")).toBeInTheDocument()
  })

  it("says that it could not load the list, and asks again when the administrator tries again", async () => {
    show(failed())

    expect(screen.getByRole("alert")).toHaveTextContent(A.LOAD_ERROR_TITLE)

    await userEvent.click(button(A.RETRY))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("says that nothing was found, with no way to the first page, when the first page is empty", () => {
    show(ready(pageOf([], 0)))

    expect(screen.getByText(A.EMPTY_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: A.FIRST_PAGE })).not.toBeInTheDocument()
  })

  it("offers the first page when the page is after the end of a list that has accounts", async () => {
    show(ready(pageOf([], 45, 3)), { ...PARAMS, page: 3 })

    await userEvent.click(button(A.FIRST_PAGE))

    expect(onPageChange).toHaveBeenCalledWith(1)
  })
})

describe("AccountList: the pages", () => {
  it("has no way to turn the page when everything fits on one", () => {
    show(ready(pageOf([ALEX, BLAIR])))

    expect(screen.queryByRole("navigation", { name: A.PAGINATION_LABEL })).not.toBeInTheDocument()
  })

  it("says where the page is, and cannot go back from the first page", () => {
    show(ready(pageOf([ALEX, BLAIR], 45, 1)))

    expect(screen.getByText(A.PAGE_STATUS(1, 20, 45))).toBeInTheDocument()
    expect(button(A.PREVIOUS)).toBeDisabled()
    expect(button(A.NEXT)).toBeEnabled()
  })

  it("goes to the next page", async () => {
    show(ready(pageOf([ALEX, BLAIR], 45, 1)))

    await userEvent.click(button(A.NEXT))

    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it("goes back a page", async () => {
    show(ready(pageOf([ALEX, BLAIR], 45, 2)), { ...PARAMS, page: 2 })

    await userEvent.click(button(A.PREVIOUS))

    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it("cannot go on from the last page, and says that the last page is short", () => {
    show(ready(pageOf([ALEX], 45, 3)), { ...PARAMS, page: 3 })

    expect(screen.getByText(A.PAGE_STATUS(41, 45, 45))).toBeInTheDocument()
    expect(button(A.NEXT)).toBeDisabled()
  })

  it("waits, with both buttons off, while another page is loading", () => {
    show({ ...ready(pageOf([ALEX, BLAIR], 45, 2)), isFetching: true }, { ...PARAMS, page: 2 })

    expect(button(A.PREVIOUS)).toBeDisabled()
    expect(button(A.NEXT)).toBeDisabled()
  })
})
// ---- the test of the list, part 1 ends here

describe("AccountList: after something was done to an account", () => {
  const removeFirst = async (name: string) => {
    await userEvent.click(button(A.DELETE_LABEL(name)))
    await userEvent.click(button(A.CONFIRM_DELETE))
  }

  it("tells the administrator what was done, and asks for nothing more, when an account was changed", async () => {
    show(ready(pageOf([account(1, "Alex", "DISABLED")])))

    await userEvent.click(button(A.ENABLE_LABEL("Alex")))

    expect(await screen.findByRole("status")).toHaveTextContent(A.ENABLED_DONE("Alex"))
    expect(onPageChange).not.toHaveBeenCalled()
    expect(mockRefetch).not.toHaveBeenCalled()
  })

  it("tells the administrator, and reads the list again, when the account was gone already", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 404 }))
    show(ready(pageOf([account(1, "Alex", "DISABLED")])))

    await userEvent.click(button(A.ENABLE_LABEL("Alex")))

    expect(await screen.findByRole("status")).toHaveTextContent(A.ACCOUNT_GONE)
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("tells the administrator that the account was deleted", async () => {
    show(ready(pageOf([ALEX, BLAIR])))

    await removeFirst("Alex")

    expect(await screen.findByRole("status")).toHaveTextContent(A.DELETED_DONE("Alex"))
    expect(mockDelete).toHaveBeenCalledWith(1)
  })

  it("goes back a page when the last account of a page that is not the first was deleted", async () => {
    show(ready(pageOf([ALEX], 41, 3)), { ...PARAMS, page: 3 })

    await removeFirst("Alex")
    await screen.findByRole("status")

    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it("stays on the page when it still has accounts after one was deleted", async () => {
    show(ready(pageOf([ALEX, BLAIR], 45, 2)), { ...PARAMS, page: 2 })

    await removeFirst("Alex")
    await screen.findByRole("status")

    expect(onPageChange).not.toHaveBeenCalled()
  })

  it("stays on the first page when its last account was deleted", async () => {
    show(ready(pageOf([ALEX])))

    await removeFirst("Alex")
    await screen.findByRole("status")

    expect(onPageChange).not.toHaveBeenCalled()
  })
})
// ---- the test of the list, the end
