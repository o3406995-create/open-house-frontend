import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import SavedProperties from "@/pages/SavedProperties"
import type { SavedPropertiesPageDTO, SavedPropertyDTO } from "@/store/propertiesApi"
import {
  loginPageConstants as L,
  savedPropertiesConstants as C,
  searchPageConstants as S,
} from "@/common/constants"

interface QueryArgs {
  page: number
  pageSize: number
}

// The requests are replaced with fakes, and so is the editor of the notes (it makes requests of its own): what is
// checked is what the page shows, what it asks for and what it does with the answers. The fakes are only read
// when they render, so the factories below can be hoisted.
const mockQuery = jest.fn<(args: QueryArgs) => unknown>()
const mockRemove = jest.fn<(savedPropertyId: number) => { unwrap: () => Promise<unknown> }>()
const mockRefetch = jest.fn<() => unknown>()
const mockNote = () => <div data-testid="note-editor" />

jest.mock("@/store/propertiesApi", () => ({
  useGetSavedPropertiesQuery: (args: QueryArgs) => mockQuery(args),
  useRemoveSavedPropertyMutation: () => [(savedPropertyId: number) => mockRemove(savedPropertyId)],
}))

jest.mock("@/components/notes/noteEditor", () => ({
  __esModule: true,
  default: () => mockNote(),
}))

beforeEach(() => {
  mockQuery.mockReset()
  mockRemove.mockReset()
  mockRefetch.mockReset()
})

function saved(id: number): SavedPropertyDTO {
  return {
    savedPropertyId: id,
    savedAt: "2026-11-20T00:00:00.000Z",
    listingStatus: "AVAILABLE",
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
      carSpaces: 2,
      propertyType: "House",
      latitude: -27.4698,
      longitude: 153.0251,
      thumbnailUrl: null,
      openHouses: [],
    },
  }
}

function answer(items: SavedPropertyDTO[], overrides: Partial<SavedPropertiesPageDTO> = {}) {
  const data: SavedPropertiesPageDTO = {
    savedProperties: items,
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
  query?: (args: QueryArgs) => unknown
  remove?: () => { unwrap: () => Promise<unknown> }
}

function show({ query = () => answer([saved(1), saved(2)]), remove = removeWorks }: ShowOptions = {}) {
  mockQuery.mockImplementation((args) => query(args))
  mockRemove.mockImplementation(() => remove())

  return render(
    <MemoryRouter>
      <SavedProperties />
    </MemoryRouter>,
  )
}

// Three saved properties, two to a page, so that there is a next page
const pageOne = () => answer([saved(1), saved(2)], { total: 3, pageSize: 2 })
const pageTwo = () => answer([saved(3)], { total: 3, page: 2, pageSize: 2 })

describe("SavedProperties page: the states", () => {
  it("shows a loading state first", () => {
    show({ query: loading })

    expect(screen.getByRole("status", { name: C.LOADING_LABEL })).toBeInTheDocument()
  })

  it("has its title and its subtitle", () => {
    show()

    expect(screen.getByRole("heading", { name: C.PAGE_TITLE })).toBeInTheDocument()
    expect(screen.getByText(C.PAGE_SUBTITLE)).toBeInTheDocument()
  })

  it("asks for the first page, in pages of 10", () => {
    show()

    expect(mockQuery).toHaveBeenCalledWith({ page: 1, pageSize: 10 })
  })

  it("says so, with a way to search, when nothing is saved yet", () => {
    show({ query: () => answer([]) })

    expect(screen.getByText(C.EMPTY_TITLE)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: C.EMPTY_ACTION })).toHaveAttribute("href", S.SEARCH_ROUTE)
  })

  it("asks to log in when the server answers 401, with a way to do it", () => {
    show({ query: () => failed({ status: 401 }) })

    expect(screen.getByText(C.LOGIN_REQUIRED_TITLE)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: C.LOGIN_ACTION })).toHaveAttribute("href", L.LOGIN_ROUTE)
  })

  it("says that the page is for user accounts when the server answers 403", () => {
    show({ query: () => failed({ status: 403 }) })

    expect(screen.getByText(C.USER_ONLY_TITLE)).toBeInTheDocument()
    expect(screen.getByText(C.USER_ONLY_BODY)).toBeInTheDocument()
  })

  it("offers to try again when the list cannot be loaded, and does it", async () => {
    show({ query: () => failed({ status: 500 }) })

    expect(screen.getByRole("alert")).toHaveTextContent(C.ERROR_TITLE)
    await userEvent.click(screen.getByRole("button", { name: C.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})

describe("SavedProperties page: the list and the pages", () => {
  it("lists the saved properties, each with an editor of its note", () => {
    show()

    expect(screen.getByRole("list", { name: C.LIST_LABEL })).toBeInTheDocument()
    expect(screen.getByText("1 Example Street")).toBeInTheDocument()
    expect(screen.getByText("2 Example Street")).toBeInTheDocument()
    expect(screen.getAllByTestId("note-editor")).toHaveLength(2)
  })

  it("has no pagination when everything fits on a page", () => {
    show()

    expect(screen.queryByRole("navigation", { name: C.PAGINATION_LABEL })).not.toBeInTheDocument()
  })

  it("starts on the first page: no way back, and a way on when there is more", () => {
    show({ query: pageOne })

    expect(screen.getByText(C.PAGE_RANGE(1, 2, 3))).toBeInTheDocument()
    expect(screen.getByRole("button", { name: C.PREVIOUS })).toBeDisabled()
    expect(screen.getByRole("button", { name: C.NEXT })).toBeEnabled()
  })

  it("asks for the next page and stops at the last one", async () => {
    show({ query: ({ page }) => (page === 1 ? pageOne() : pageTwo()) })

    await userEvent.click(screen.getByRole("button", { name: C.NEXT }))

    expect(mockQuery).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 })
    expect(screen.getByText(C.PAGE_RANGE(3, 3, 3))).toBeInTheDocument()
    expect(screen.getByRole("button", { name: C.NEXT })).toBeDisabled()
    expect(screen.getByRole("button", { name: C.PREVIOUS })).toBeEnabled()
  })

  it("dims the list and locks the buttons while another page is being fetched", () => {
    show({ query: () => ({ ...pageOne(), isFetching: true }) })

    expect(screen.getByRole("list", { name: C.LIST_LABEL })).toHaveAttribute("aria-busy", "true")
    expect(screen.getByRole("button", { name: C.NEXT })).toBeDisabled()
  })
})

describe("SavedProperties page: removing", () => {
  const removeButton = (address: string) => screen.getByRole("button", { name: C.REMOVE_LABEL(address) })

  it("removes the saved property with its id", async () => {
    show()

    await userEvent.click(removeButton("1 Example Street"))

    expect(mockRemove).toHaveBeenCalledTimes(1)
    expect(mockRemove).toHaveBeenCalledWith(1)
  })

  it("says nothing when it worked", async () => {
    show()

    const button = removeButton("1 Example Street")
    await userEvent.click(button)
    await waitFor(() => expect(button).toBeEnabled())

    expect(screen.queryByText(C.REMOVE_ERROR)).not.toBeInTheDocument()
  })

  it("says so when removing fails", async () => {
    show({ remove: removeFails(500) })

    await userEvent.click(removeButton("1 Example Street"))

    expect(await screen.findByText(C.REMOVE_ERROR)).toBeInTheDocument()
  })

  it("disables the button while the saved property is being removed", async () => {
    show({ remove: () => ({ unwrap: () => new Promise(() => undefined) }) })

    const button = removeButton("1 Example Street")
    await userEvent.click(button)

    expect(button).toBeDisabled()
  })

  it("steps back a page when the last one of a page after the first is removed", async () => {
    show({ query: ({ page }) => (page === 1 ? pageOne() : pageTwo()) })

    await userEvent.click(screen.getByRole("button", { name: C.NEXT }))
    await userEvent.click(removeButton("3 Example Street"))

    await waitFor(() => expect(mockQuery).toHaveBeenLastCalledWith({ page: 1, pageSize: 10 }))
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("SavedProperties page: accessibility", () => {
  it("has no accessibility violations with a list of properties", async () => {
    const { container } = show()

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no accessibility violations when nothing is saved yet", async () => {
    const { container } = show({ query: () => answer([]) })

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no accessibility violations with a next page", async () => {
    const { container } = show({ query: pageOne })

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no accessibility violations while loading", async () => {
    const { container } = show({ query: loading })

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no accessibility violations when the list cannot be loaded", async () => {
    const { container } = show({ query: () => failed({ status: 500 }) })

    expect(await a11yViolations(container)).toEqual([])
  })
})
