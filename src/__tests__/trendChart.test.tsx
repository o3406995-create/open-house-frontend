import type { ReactNode } from "react"
import { describe, it, expect, jest } from "@jest/globals"
import { render, screen, within } from "@testing-library/react"
import TrendChart, { ChartDot, ChartTooltip } from "@/components/agentAnalytics/trendChart"
import type { TrendBucketDTO } from "@/store/propertiesApi"
import type { ChartPoint } from "@/utils/agentAnalytics"
import { agentAnalyticsConstants as AN } from "@/common/constants"

// Recharts draws by measuring the page, and in the test environment the page has no size, so it is replaced with
// stubs that only show what the chart is given: how many points, which series, in which color. How it looks is
// checked in the browser. The stubs are only read when they render, so the factory can be hoisted.
interface StubProps {
  children?: ReactNode
}
interface ChartStubProps extends StubProps {
  data: unknown[]
}
interface LineStubProps {
  dataKey: string
  name: string
  stroke: string
}

const mockContainer = ({ children }: StubProps) => <div data-testid="container">{children}</div>
const mockLineChart = ({ data, children }: ChartStubProps) => (
  <div data-testid="line-chart" data-points={data.length}>
    {children}
  </div>
)
const mockLine = ({ dataKey, name, stroke }: LineStubProps) => (
  <div data-testid={`line-${dataKey}`} data-name={name} data-stroke={stroke} />
)

jest.mock("recharts", () => ({
  ResponsiveContainer: (props: StubProps) => mockContainer(props),
  LineChart: (props: ChartStubProps) => mockLineChart(props),
  Line: (props: LineStubProps) => mockLine(props),
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  Legend: () => null,
}))

const BUCKETS: TrendBucketDTO[] = [
  { start: "2026-11-16T00:00:00.000Z", partial: false, saves: 2, openHouseInterest: 1 },
  { start: "2026-11-23T00:00:00.000Z", partial: true, saves: 0, openHouseInterest: 3 },
]

const show = (buckets: TrendBucketDTO[] = BUCKETS, granularity: "week" | "month" = "week") =>
  render(<TrendChart trend={{ granularity, buckets }} />)

describe("TrendChart", () => {
  it("says so, and draws nothing, when nothing happened in the period", () => {
    show(BUCKETS.map((bucket) => ({ ...bucket, saves: 0, openHouseInterest: 0 })))

    expect(screen.getByText(AN.CHART_EMPTY)).toBeInTheDocument()
    expect(screen.queryByTestId("line-chart")).not.toBeInTheDocument()
  })

  it("draws a point for each bucket", () => {
    show()

    expect(screen.getByTestId("line-chart")).toHaveAttribute("data-points", String(BUCKETS.length))
  })

  it("draws the two series, each with its name and its color", () => {
    show()

    expect(screen.getByTestId("line-saves")).toHaveAttribute("data-name", AN.SERIES_SAVES)
    expect(screen.getByTestId("line-saves")).toHaveAttribute("data-stroke", AN.SAVES_COLOR)
    expect(screen.getByTestId("line-interest")).toHaveAttribute("data-name", AN.SERIES_INTEREST)
    expect(screen.getByTestId("line-interest")).toHaveAttribute("data-stroke", AN.INTEREST_COLOR)
  })

  it("says whether it is by week or by month", () => {
    const { unmount } = show(BUCKETS, "week")
    expect(screen.getByText(AN.BY_WEEK)).toBeInTheDocument()
    unmount()

    show(BUCKETS, "month")
    expect(screen.getByText(AN.BY_MONTH)).toBeInTheDocument()
  })

  it("explains the hollow dot when a bucket is not complete", () => {
    show()

    expect(screen.getByText(AN.PARTIAL_NOTE)).toBeInTheDocument()
  })

  it("does not explain it when every bucket is complete", () => {
    show(BUCKETS.map((bucket) => ({ ...bucket, partial: false })))

    expect(screen.queryByText(AN.PARTIAL_NOTE)).not.toBeInTheDocument()
  })

  it("gives screen readers a table with a row for each bucket", () => {
    show()

    const rows = within(screen.getByRole("table")).getAllByRole("row")
    const cells = rows.slice(1).map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent))

    expect(rows).toHaveLength(BUCKETS.length + 1)
    expect(cells).toEqual([
      ["2", "1"],
      ["0", "3"],
    ])
  })

  it("says in the table which bucket is not complete", () => {
    show()

    expect(screen.getAllByRole("rowheader", { name: /not complete/ })).toHaveLength(1)
  })

  it("hides the drawing from screen readers", () => {
    show()

    expect(screen.getByTestId("container").closest('[aria-hidden="true"]')).not.toBeNull()
  })
})

const point = (overrides: Partial<ChartPoint> = {}): ChartPoint => ({
  start: "2026-11-23T00:00:00.000Z",
  label: "23 Nov",
  partial: false,
  saves: 4,
  interest: 2,
  ...overrides,
})

// A dot is a piece of a drawing, so it is shown inside an svg
const dot = (props: Parameters<typeof ChartDot>[0]) => render(<svg><ChartDot {...props} /></svg>)

describe("ChartDot", () => {
  it("is filled with the color of its series", () => {
    const { container } = dot({ cx: 10, cy: 20, payload: point(), seriesColor: "#2563eb" })

    const circle = container.querySelector("circle")
    expect(circle).toHaveAttribute("fill", "#2563eb")
    expect(circle).toHaveAttribute("stroke", "#2563eb")
    expect([circle?.getAttribute("cx"), circle?.getAttribute("cy")]).toEqual(["10", "20"])
  })

  it("is hollow for a bucket that is not complete, with the color of its series around it", () => {
    const { container } = dot({ cx: 10, cy: 20, payload: point({ partial: true }), seriesColor: "#2563eb" })

    const circle = container.querySelector("circle")
    expect(circle).toHaveAttribute("fill", AN.DOT_HOLLOW_FILL)
    expect(circle).toHaveAttribute("stroke", "#2563eb")
  })

  it("is not drawn when it has no place", () => {
    const { container } = dot({ payload: point(), seriesColor: "#2563eb" })

    expect(container.querySelector("circle")).toBeNull()
  })
})

describe("ChartTooltip", () => {
  it("shows the name of the week and the two numbers", () => {
    render(<ChartTooltip active payload={[{ payload: point() }]} granularity="week" />)

    expect(screen.getByText("Week of 23 Nov")).toBeInTheDocument()
    expect(screen.getByText(`${AN.SERIES_SAVES}: 4`)).toBeInTheDocument()
    expect(screen.getByText(`${AN.SERIES_INTEREST}: 2`)).toBeInTheDocument()
  })

  it("says that the week is not complete", () => {
    render(<ChartTooltip active payload={[{ payload: point({ partial: true }) }]} granularity="week" />)

    expect(screen.getByText(/not complete/)).toBeInTheDocument()
  })

  it("shows nothing when it is not active", () => {
    const { container } = render(<ChartTooltip active={false} payload={[{ payload: point() }]} granularity="week" />)

    expect(container).toBeEmptyDOMElement()
  })

  it("shows nothing when there is no point", () => {
    const { container } = render(<ChartTooltip active payload={[]} granularity="week" />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe("ChartDot: a week or month in which nothing happened", () => {
  it("has no dot when the value is 0", () => {
    const { container } = dot({ cx: 10, cy: 20, value: 0, payload: point(), seriesColor: "#2563eb" })

    expect(container.querySelector("circle")).toBeNull()
  })

  it("has a hollow dot when the value is 0 and the bucket is not complete", () => {
    const { container } = dot({ cx: 10, cy: 20, value: 0, payload: point({ partial: true }), seriesColor: "#2563eb" })

    expect(container.querySelector("circle")).toHaveAttribute("fill", AN.DOT_HOLLOW_FILL)
  })

  it("has a dot when the value is above 0", () => {
    const { container } = dot({ cx: 10, cy: 20, value: 3, payload: point(), seriesColor: "#2563eb" })

    expect(container.querySelector("circle")).not.toBeNull()
  })
})
