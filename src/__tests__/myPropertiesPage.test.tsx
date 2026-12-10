import { describe, it, expect, jest } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import MyProperties from "@/pages/MyProperties"
import type { TrackedPropertiesPageDTO, TrackedPropertyDTO } from "@/store/propertiesApi"
import { agentPropertiesConstants as A } from "@/common/constants"

interface QueryArgs {
  page: number
  pageSize: number
}

interface QueryOptions {
  skip?: boolean
}

// The requests and the logged-in user are replaced with fakes: what is checked is what the page shows,
// what it asks for and what it does with the answers.
const mockQuery = jest.fn<(args: QueryArgs, options: QueryOptions) => unknown>()
const mockRemove = jest.fn<(trackedId: number) => { unwrap: () => Promise<unknown> }>()
const mockRefetch = jest.fn<() => unknown>()
const mockUser = jest.fn<() => { role: string } | null>()

jest.mock("@/store/propertiesApi", () => ({
  useGetTrackedPropertiesQuery: (args: QueryArgs, options: QueryOptions) => mockQuery(args, options),
  useRemoveTrackedPropertyMutation: () => [(trackedId: number) => mockRemove(trackedId)],
}))

jest.mock("@/store/hooks", () => ({
  useAppSelector: (select: (state: unknown) => unknown) => select({ auth: { user: mockUser() } }),
}))

function tracked(id: number): TrackedPropertyDTO {
  return {
    trackedId: id,
    addedAt: "2026-11-20T00:00:00.000Z",
    saveCount: id,
    openHouseInterestCount: 1,
    property: {
      externalId: `mock-${id}`,
      source: "mock",
      address: `${id} Example Street`,
      suburb: "Brisbane",
      state: "QLD",
      postcode: "4000",
      price: 650000,
      displayPrice: "$650,000",
      bedrooms: 3,
      bathrooms: 2,
      carSpaces: null,
      propertyType: "House",
      latitude: -27.4698,
      longitude: 153.0251,
      thumbnailUrl: null,
      openHouses: [],
    },
  }
}

function answer(items: TrackedPropertyDTO[], overrides: Partial<TrackedPropertiesPageDTO> = {}) {
  const data: TrackedPropertiesPageDTO = {
    trackedProperties: items,
    total: items.length,
    page: 1,
    pageSize: 10,
    ...overrides,
  }
  return { data, error: undefined, isLoading: false, isFetching: false, refetch: mockRefetch }
}

const loading = () => ({ data: undefined, error: undefined, isLoading: true, isFetching: true, refetch: mockRefetch })
const failed = (error: unknown) => ({ data: undefined, error, isLoading: false, isFetching: false, refetch: mockRefetch })

const removeWorks = () => ({ unwrap: () => Promise.resolve(undefined) })
const removeFails = (status: number) => () => ({
  unwrap: () => Promise.reject(Object.assign(new Error("failed"), { status })),
})

interface ShowOptions {
  role?: string | null
  query?: (args: QueryArgs) => unknown
  remove?: () => { unwrap: () => Promise<unknown> }
}

function show({
  role = "AGENT",
  query = () => answer([tracked(1), tracked(2)]),
  remove = removeWorks,
}: ShowOptions = {}) {
  mockUser.mockReturnValue(role === null ? null : { role })
  mockQuery.mockImplementation((args) => query(args))
  mockRemove.mockImplementation(() => remove())

  return render(
    <MemoryRouter>
      <MyProperties />
    </MemoryRouter>,
  )
}

describe("MyProperties page: who sees what", () => {
  it("shows a loading state first", () => {
    show({ query: loading })

    expect(screen.getByRole("status", { name: A.LOADING_LABEL })).toBeInTheDocument()
  })

  it("tells an account that is not an agent, and does not ask for the list", () => {
    show({ role: "USER" })

    expect(screen.getByText(A.NOT_AVAILABLE_TITLE)).toBeInTheDocument()
    expect(mockQuery).toHaveBeenCalledWith({ page: 1, pageSize: 10 }, expect.objectContaining({ skip: true }))
  })

  it("tells the same to an administrator", () => {
    show({ role: "ADMIN" })

    expect(screen.getByText(A.NOT_AVAILABLE_TITLE)).toBeInTheDocument()
  })

  it("asks for the first page, in pages of 10, for an agent, and again when the page opens", () => {
    show()

    expect(mockQuery).toHaveBeenCalledWith(
      { page: 1, pageSize: 10 },
      expect.objectContaining({ skip: false, refetchOnMountOrArgChange: true }),
    )
  })

  it("says that the account has no agent profile yet when the server answers 409", () => {
    show({ query: () => failed({ status: 409 }) })

    expect(screen.getByText(A.NO_PROFILE_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: A.RETRY })).not.toBeInTheDocument()
  })

  it("offers to try again when the list cannot be loaded, and does it", async () => {
    show({ query: () => failed({ status: 500 }) })

    expect(screen.getByRole("alert")).toHaveTextContent(A.ERROR_TITLE)
    await userEvent.click(screen.getByRole("button", { name: A.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("says so, with a way to search, when there is nothing tracked yet", () => {
    show({ query: () => answer([]) })

    expect(screen.getByText(A.EMPTY_TITLE)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: A.EMPTY_ACTION })).toBeInTheDocument()
  })
})

describe("MyProperties page: the list", () => {
  it("lists the tracked properties, each with the figures", () => {
    show()

    expect(screen.getByRole("list", { name: A.LIST_LABEL })).toBeInTheDocument()
    expect(screen.getByText("1 Example Street")).toBeInTheDocument()
    expect(screen.getByText("2 Example Street")).toBeInTheDocument()
    expect(screen.getByText(A.SAVED_BY(2))).toBeInTheDocument()
  })

  it("says what the figures are", () => {
    show()

    expect(screen.getByText(A.FIGURES_NOTE)).toBeInTheDocument()
  })

  it("has no pagination when everything fits on a page", () => {
    show()

    expect(screen.queryByRole("navigation", { name: A.PAGINATION_LABEL })).not.toBeInTheDocument()
  })

  it("starts on the first page: no way back, and a way on when there is more", () => {
    show({ query: () => answer([tracked(1), tracked(2)], { total: 3, pageSize: 2 }) })

    expect(screen.getByText(A.PAGE_RANGE(1, 2, 3))).toBeInTheDocument()
    expect(screen.getByRole("button", { name: A.PREVIOUS })).toBeDisabled()
    expect(screen.getByRole("button", { name: A.NEXT })).toBeEnabled()
  })

  it("asks for the next page and stops at the last one", async () => {
    show({
      query: ({ page }) =>
        page === 1
          ? answer([tracked(1), tracked(2)], { total: 3, pageSize: 2 })
          : answer([tracked(3)], { total: 3, page: 2, pageSize: 2 }),
    })

    await userEvent.click(screen.getByRole("button", { name: A.NEXT }))

    expect(mockQuery).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 }, expect.anything())
    expect(screen.getByText(A.PAGE_RANGE(3, 3, 3))).toBeInTheDocument()
    expect(screen.getByRole("button", { name: A.NEXT })).toBeDisabled()
    expect(screen.getByRole("button", { name: A.PREVIOUS })).toBeEnabled()
  })

  it("dims the list and locks the buttons while another page is being fetched", () => {
    show({
      query: () => ({
        ...answer([tracked(1), tracked(2)], { total: 3, pageSize: 2 }),
        isFetching: true,
      }),
    })

    expect(screen.getByRole("list", { name: A.LIST_LABEL })).toHaveAttribute("aria-busy", "true")
    expect(screen.getByRole("button", { name: A.NEXT })).toBeDisabled()
  })
})

describe("MyProperties page: removing", () => {
  it("removes the row with its id", async () => {
    show()

    await userEvent.click(screen.getByRole("button", { name: A.REMOVE_LABEL("1 Example Street") }))

    expect(mockRemove).toHaveBeenCalledTimes(1)
    expect(mockRemove).toHaveBeenCalledWith(1)
  })

  it("says nothing when it worked", async () => {
    show()

    const button = screen.getByRole("button", { name: A.REMOVE_LABEL("1 Example Street") })
    await userEvent.click(button)
    await waitFor(() => expect(button).toBeEnabled())

    expect(screen.queryByText(A.REMOVE_ERROR)).not.toBeInTheDocument()
  })

  it("says so when removing fails", async () => {
    show({ remove: removeFails(500) })

    await userEvent.click(screen.getByRole("button", { name: A.REMOVE_LABEL("1 Example Street") }))

    expect(await screen.findByText(A.REMOVE_ERROR)).toBeInTheDocument()
  })

  it("says nothing when the row is gone already (404): the list is asked for again", async () => {
    show({ remove: removeFails(404) })

    const button = screen.getByRole("button", { name: A.REMOVE_LABEL("1 Example Street") })
    await userEvent.click(button)
    await waitFor(() => expect(button).toBeEnabled())

    expect(screen.queryByText(A.REMOVE_ERROR)).not.toBeInTheDocument()
  })

  it("disables the button while the row is being removed", async () => {
    show({ remove: () => ({ unwrap: () => new Promise(() => undefined) }) })

    const button = screen.getByRole("button", { name: A.REMOVE_LABEL("1 Example Street") })
    await userEvent.click(button)

    expect(button).toBeDisabled()
  })

  it("steps back a page when the last row of a page after the first is removed", async () => {
    show({
      query: ({ page }) =>
        page === 1
          ? answer([tracked(1), tracked(2)], { total: 3, pageSize: 2 })
          : answer([tracked(3)], { total: 3, page: 2, pageSize: 2 }),
    })

    await userEvent.click(screen.getByRole("button", { name: A.NEXT }))
    await userEvent.click(screen.getByRole("button", { name: A.REMOVE_LABEL("3 Example Street") }))

    await waitFor(() => expect(mockQuery).toHaveBeenLastCalledWith({ page: 1, pageSize: 10 }, expect.anything()))
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("MyProperties page: accessibility", () => {
  it("has no accessibility violations with tracked properties", async () => {
    const { container } = show()

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no accessibility violations when nothing is tracked yet", async () => {
    const { container } = show({ query: () => answer([]) })

    expect(await a11yViolations(container)).toEqual([])
  })
})
