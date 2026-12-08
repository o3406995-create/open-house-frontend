import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import SearchPage from "@/pages/SearchPage"
import type { PropertySearchParams } from "@/store/propertiesApi"
import type { SearchBarValues } from "@/components/search/searchBar"
import type { FilterValues } from "@/components/search/searchFilterBar"

// Only what the page does with the date range is checked here: the bar of the search, its filters and the map are replaced with
// stand-ins that hand the page what the real ones would, and the request is a fake that keeps what it is asked. Only the clock
// is faked (the page waits with real timers), and it is moved forward between two searches, since the page ignores a search that
// comes less than a second after the one before.
const mockSearch = jest.fn<(params: PropertySearchParams) => unknown>()

jest.mock("@/store/propertiesApi", () => ({
  useSearchPropertiesMutation: () => [(params: PropertySearchParams) => mockSearch(params), { data: [] }],
}))
jest.mock("@/components/search/mapPlaceholder", () => ({ __esModule: true, default: () => null }))
jest.mock("@/services/addressService", () => ({ geocodeFreeTextAddress: () => Promise.resolve({ latitude: 0, longitude: 0 }) }))

jest.mock("@/components/search/searchBar", () => {
  const { createElement } = jest.requireActual<typeof import("react")>("react")
  const choices = ["any", "today", "weekend", "week"]
  return {
    __esModule: true,
    default: ({ onSearch }: { onSearch: (values: SearchBarValues) => void }) =>
      createElement(
        "div",
        null,
        ...choices.map((dateRange) =>
          createElement(
            "button",
            {
              key: dateRange,
              onClick: () =>
                onSearch({ address: "1 Test Street, Brisbane", latitude: -27.47, longitude: 153.02, radiusMeters: 2000, dateRange }),
            },
            `search ${dateRange}`,
          ),
        ),
      ),
  }
})
jest.mock("@/components/search/searchFilterBar", () => {
  const { createElement } = jest.requireActual<typeof import("react")>("react")
  return {
    __esModule: true,
    default: ({ onChange }: { onChange: (filters: FilterValues) => void }) =>
      createElement("button", { onClick: () => onChange({ maxPrice: 500000, auctionOnly: true }) }, "set filters"),
  }
})

// Wednesday 9 December 2026, 15:30 in the time of the machine
const NOW = new Date(2026, 11, 9, 15, 30)
const endOf = (day: number) => new Date(2026, 11, day, 23, 59, 59, 999).toISOString()
const startOf = (day: number) => new Date(2026, 11, day).toISOString()

function lastParams(): PropertySearchParams {
  const params = mockSearch.mock.calls.at(-1)?.[0]
  if (!params) throw new Error("no search was made")
  return params
}

function renderPage() {
  render(
    <MemoryRouter>
      <SearchPage />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  mockSearch.mockReturnValue({ unwrap: () => Promise.resolve([]) })
  // Only the clock: the timers of the page and of the test stay real
  jest.useFakeTimers({
    now: NOW,
    doNotFake: [
      "nextTick",
      "setImmediate",
      "clearImmediate",
      "setInterval",
      "clearInterval",
      "setTimeout",
      "clearTimeout",
      "queueMicrotask",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "requestIdleCallback",
      "cancelIdleCallback",
      "performance",
      "hrtime",
    ],
  })
})

afterEach(() => {
  jest.useRealTimers()
})

describe("SearchPage: the date range of the search", () => {
  it("sends no dates for any date", async () => {
    const user = renderPage()

    await user.click(screen.getByText("search any"))

    const params = lastParams()
    expect(params).toMatchObject({ latitude: -27.47, longitude: 153.02, radiusMeters: 2000 })
    expect(params).not.toHaveProperty("startDate")
    expect(params).not.toHaveProperty("endDate")
  })

  it("sends the rest of today for today", async () => {
    const user = renderPage()

    await user.click(screen.getByText("search today"))

    expect(lastParams()).toMatchObject({ startDate: NOW.toISOString(), endDate: endOf(9) })
  })

  it("sends the coming Saturday and Sunday for this weekend", async () => {
    const user = renderPage()

    await user.click(screen.getByText("search weekend"))

    expect(lastParams()).toMatchObject({ startDate: startOf(12), endDate: endOf(13) })
  })

  it("sends the next seven days for this week", async () => {
    const user = renderPage()

    await user.click(screen.getByText("search week"))

    expect(lastParams()).toMatchObject({ startDate: NOW.toISOString(), endDate: endOf(15) })
  })

  it("sends the filters together with the dates", async () => {
    const user = renderPage()

    await user.click(screen.getByText("set filters"))
    await user.click(screen.getByText("search weekend"))

    expect(lastParams()).toMatchObject({ startDate: startOf(12), endDate: endOf(13), maxPrice: 500000, auctionOnly: true })
  })

  it("keeps the date range of the last search when a filter is changed", async () => {
    const user = renderPage()

    await user.click(screen.getByText("search weekend"))
    jest.setSystemTime(new Date(NOW.getTime() + 60_000))
    await user.click(screen.getByText("set filters"))

    expect(mockSearch).toHaveBeenCalledTimes(2)
    expect(lastParams()).toMatchObject({ startDate: startOf(12), endDate: endOf(13), maxPrice: 500000 })
  })
})
