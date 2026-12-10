import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"
import AgentAnalytics from "@/pages/AgentAnalytics"
import type { AgentAnalyticsDTO, AnalyticsOpenHouseDTO } from "@/store/propertiesApi"
import { agentAnalyticsConstants as AN, agentPropertiesConstants as A } from "@/common/constants"

interface QueryArgs {
  trackedId: number
  period: string
}

interface QueryOptions {
  skip?: boolean
  refetchOnMountOrArgChange?: boolean
}

interface ChartStubProps {
  trend: { granularity: string; buckets: unknown[] }
}

// The request, the logged-in user and the chart are replaced with fakes: what is checked is what the page shows,
// what it asks for and what it does with the address. The chart has tests of its own. The fakes are only read when
// they render, so the factories below can be hoisted.
const mockQuery = jest.fn<(args: QueryArgs, options: QueryOptions) => unknown>()
const mockRefetch = jest.fn<() => unknown>()
const mockUser = jest.fn<() => { role: string } | null>()
const mockChart = ({ trend }: ChartStubProps) => (
  <div data-testid="trend-chart" data-granularity={trend.granularity} data-buckets={trend.buckets.length} />
)

jest.mock("@/store/propertiesApi", () => ({
  useGetTrackedAnalyticsQuery: (args: QueryArgs, options: QueryOptions) => mockQuery(args, options),
}))

jest.mock("@/store/hooks", () => ({
  useAppSelector: (select: (state: unknown) => unknown) => select({ auth: { user: mockUser() } }),
}))

jest.mock("@/components/agentAnalytics/trendChart", () => ({
  __esModule: true,
  default: (props: ChartStubProps) => mockChart(props),
}))

beforeEach(() => {
  mockQuery.mockReset()
  mockRefetch.mockReset()
})

const BASIS = "Open House platform activity, not total market demand. Based on the records that still exist."

// Local-time dates, so the tests do not depend on the machine's time zone
const item = (
  id: string,
  day: number,
  interestCount: number,
  status: AnalyticsOpenHouseDTO["status"] = "SCHEDULED",
): AnalyticsOpenHouseDTO => ({
  externalId: id,
  startDatetime: new Date(2026, 10, day, 10, 0).toISOString(),
  endDatetime: new Date(2026, 10, day, 11, 0).toISOString(),
  status,
  interestCount,
})

function analytics(overrides: Partial<AgentAnalyticsDTO> = {}): AgentAnalyticsDTO {
  return {
    trackedId: 12,
    period: "6m",
    from: "2026-05-29T10:00:00.000Z",
    to: "2026-11-29T10:00:00.000Z",
    basis: BASIS,
    property: {
      externalId: "mock-12",
      source: "mock",
      address: "12 Example Street",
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
    saves: { inPeriod: 3, allTime: 10 },
    openHouseInterest: { inPeriod: 2, allTime: 7 },
    upcoming: [item("mock-12-0", 30, 4)],
    history: [item("mock-12-9", 10, 1, "COMPLETED")],
    trend: {
      granularity: "week",
      buckets: [
        { start: "2026-11-16T00:00:00.000Z", partial: false, saves: 2, openHouseInterest: 1 },
        { start: "2026-11-23T00:00:00.000Z", partial: true, saves: 1, openHouseInterest: 1 },
      ],
    },
    ...overrides,
  }
}

// What the hook gives back in each state
const ok = (data: AgentAnalyticsDTO = analytics(), overrides: Record<string, unknown> = {}) => ({
  data,
  currentData: data,
  error: undefined,
  isLoading: false,
  isFetching: false,
  refetch: mockRefetch,
  ...overrides,
})
const loading = () => ({
  data: undefined,
  currentData: undefined,
  error: undefined,
  isLoading: true,
  isFetching: true,
  refetch: mockRefetch,
})
const failed = (error: unknown) => ({
  data: undefined,
  currentData: undefined,
  error,
  isLoading: false,
  isFetching: false,
  refetch: mockRefetch,
})

// Shows the query part of the address, so that a test can see what choosing a period did to it
function Where() {
  return <p data-testid="where">{useLocation().search}</p>
}

interface ShowOptions {
  role?: string | null
  path?: string
  query?: (args: QueryArgs) => unknown
}

function show({ role = "AGENT", path = "/my-properties/12/analytics", query = () => ok() }: ShowOptions = {}) {
  mockUser.mockReturnValue(role === null ? null : { role })
  mockQuery.mockImplementation((args) => query(args))

  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path={`/${AN.ROUTE_PATTERN}`}
          element={
            <>
              <AgentAnalytics />
              <Where />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

// The number that stands under a label of a card of figures
const valueOf = (title: string, label: string) =>
  within(screen.getByRole("region", { name: title })).getByText(label).nextElementSibling?.textContent

const label = (period: string) => AN.PERIOD_LABELS[period] ?? period

describe("AgentAnalytics page: who sees what", () => {
  it("shows a loading state first", () => {
    show({ query: loading })

    expect(screen.getByRole("status", { name: AN.LOADING_LABEL })).toBeInTheDocument()
  })

  it("tells an account that is not an agent, does not ask for the figures and has no period buttons", () => {
    show({ role: "USER" })

    expect(screen.getByText(A.NOT_AVAILABLE_TITLE)).toBeInTheDocument()
    expect(mockQuery).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ skip: true }))
    expect(screen.queryByRole("group", { name: AN.PERIOD_GROUP_LABEL })).not.toBeInTheDocument()
  })

  it("says that the property was not found for an address with no valid id, and does not ask", () => {
    show({ path: "/my-properties/abc/analytics" })

    expect(screen.getByText(AN.NOT_FOUND_TITLE)).toBeInTheDocument()
    expect(mockQuery).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ skip: true }))
    expect(screen.queryByRole("group", { name: AN.PERIOD_GROUP_LABEL })).not.toBeInTheDocument()
  })

  it("says that the property was not found when the server answers 404", () => {
    show({ query: () => failed({ status: 404 }) })

    expect(screen.getByText(AN.NOT_FOUND_TITLE)).toBeInTheDocument()
  })

  it("says that the account has no agent profile yet when the server answers 409", () => {
    show({ query: () => failed({ status: 409 }) })

    expect(screen.getByText(A.NO_PROFILE_TITLE)).toBeInTheDocument()
  })

  it("offers to try again when the figures cannot be loaded, and does it", async () => {
    show({ query: () => failed({ status: 500 }) })

    expect(screen.getByRole("alert")).toHaveTextContent(AN.ERROR_TITLE)
    await userEvent.click(screen.getByRole("button", { name: AN.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("has a way back to the properties of the agent", () => {
    show()

    expect(screen.getByRole("link", { name: AN.BACK })).toHaveAttribute("href", A.ROUTE)
  })
})

describe("AgentAnalytics page: the figures", () => {
  it("shows what the figures are, and which property they are of", () => {
    show()

    expect(screen.getByText(BASIS)).toBeInTheDocument()
    expect(screen.getByText("12 Example Street, Brisbane")).toBeInTheDocument()
  })

  it("shows the saves of the period and of all time", () => {
    show()

    expect([valueOf(AN.SAVES_TITLE, AN.IN_PERIOD), valueOf(AN.SAVES_TITLE, AN.ALL_TIME)]).toEqual(["3", "10"])
  })

  it("shows the users who added an open house, of the period and of all time", () => {
    show()

    expect([valueOf(AN.INTEREST_TITLE, AN.IN_PERIOD), valueOf(AN.INTEREST_TITLE, AN.ALL_TIME)]).toEqual(["2", "7"])
  })

  it("gives the chart the trend that came with the figures", () => {
    show()

    expect(screen.getByTestId("trend-chart")).toHaveAttribute("data-granularity", "week")
    expect(screen.getByTestId("trend-chart")).toHaveAttribute("data-buckets", "2")
  })

  it("says that the numbers count the records that exist now", () => {
    show()

    expect(screen.getByText(AN.RECORDS_NOTE)).toBeInTheDocument()
  })

  it("lists the open houses to come and the ones that finished, each with how many users added it", () => {
    show()

    const upcoming = within(screen.getByRole("list", { name: AN.UPCOMING_TITLE })).getAllByRole("listitem")
    const history = within(screen.getByRole("list", { name: AN.HISTORY_TITLE })).getAllByRole("listitem")

    expect(upcoming).toHaveLength(1)
    expect(within(upcoming[0] as HTMLElement).getByText(AN.ADDED_BY(4))).toBeInTheDocument()
    expect(history).toHaveLength(1)
    expect(within(history[0] as HTMLElement).getByText(AN.ADDED_BY(1))).toBeInTheDocument()
  })

  it("says so when there is no open house to come, and none that finished", () => {
    show({ query: () => ok(analytics({ upcoming: [], history: [] })) })

    expect(screen.getByText(AN.UPCOMING_EMPTY)).toBeInTheDocument()
    expect(screen.getByText(AN.HISTORY_EMPTY)).toBeInTheDocument()
  })
})

describe("AgentAnalytics page: the period", () => {
  it("asks for the six months of the default, and again when the page opens", () => {
    show()

    expect(mockQuery).toHaveBeenCalledWith(
      { trackedId: 12, period: "6m" },
      expect.objectContaining({ skip: false, refetchOnMountOrArgChange: true }),
    )
  })

  it("takes the period from the address", () => {
    show({ path: "/my-properties/12/analytics?period=1y" })

    expect(mockQuery).toHaveBeenLastCalledWith({ trackedId: 12, period: "1y" }, expect.anything())
    expect(screen.getByRole("button", { name: label("1y") })).toHaveAttribute("aria-pressed", "true")
  })

  it("falls back to the default for a period that is not one of the three", () => {
    show({ path: "/my-properties/12/analytics?period=2y" })

    expect(mockQuery).toHaveBeenLastCalledWith({ trackedId: 12, period: "6m" }, expect.anything())
    expect(screen.getByRole("button", { name: label("6m") })).toHaveAttribute("aria-pressed", "true")
  })

  it("has the three periods, one of them pressed", () => {
    show()

    const buttons = within(screen.getByRole("group", { name: AN.PERIOD_GROUP_LABEL })).getAllByRole("button")

    expect(buttons.map((button) => button.textContent)).toEqual(AN.PERIODS.map((period) => label(period)))
    expect(buttons.filter((button) => button.getAttribute("aria-pressed") === "true")).toHaveLength(1)
  })

  it("puts the chosen period in the address and asks for the figures of that period", async () => {
    show()

    await userEvent.click(screen.getByRole("button", { name: label("3m") }))

    expect(screen.getByTestId("where")).toHaveTextContent("?period=3m")
    expect(mockQuery).toHaveBeenLastCalledWith({ trackedId: 12, period: "3m" }, expect.anything())
    expect(screen.getByRole("button", { name: label("3m") })).toHaveAttribute("aria-pressed", "true")
  })

  it("dims the figures while those of another period are loading", () => {
    show({ query: () => ok(analytics(), { isFetching: true, currentData: undefined }) })

    expect(screen.getByText(BASIS).closest("[aria-busy]")).toHaveAttribute("aria-busy", "true")
  })

  it("does not dim them while they are refreshed in the background", () => {
    show({ query: () => ok(analytics(), { isFetching: true }) })

    expect(screen.getByText(BASIS).closest("[aria-busy]")).toHaveAttribute("aria-busy", "false")
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("AgentAnalytics page: accessibility", () => {
  it("has no accessibility violations with the figures", async () => {
    const { container } = show()

    expect(await a11yViolations(container)).toEqual([])
  })
})
