import { describe, it, expect } from "@jest/globals"
import { render, screen, within } from "@testing-library/react"
import OpenHouseList from "@/components/agentAnalytics/openHouseList"
import type { AnalyticsOpenHouseDTO } from "@/store/propertiesApi"
import { formatOpenHouseDate, formatOpenHouseTime } from "@/utils/formatOpenHouse"
import { agentAnalyticsConstants as AN } from "@/common/constants"

const TITLE = "Open houses to come"
const EMPTY = "No open house to come."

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

const FIRST = item("mock-1-0", 20, 1)
const SECOND = item("mock-1-1", 22, 4)

const show = (items: AnalyticsOpenHouseDTO[]) =>
  render(<OpenHouseList title={TITLE} emptyText={EMPTY} items={items} />)

describe("OpenHouseList", () => {
  it("has its title as a heading", () => {
    show([FIRST])

    expect(screen.getByRole("heading", { name: TITLE })).toBeInTheDocument()
  })

  it("says so, and has no list, when there is no open house", () => {
    show([])

    expect(screen.getByText(EMPTY)).toBeInTheDocument()
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  it("has a row for each open house, in the order that it was given", () => {
    show([FIRST, SECOND])

    const rows = within(screen.getByRole("list", { name: TITLE })).getAllByRole("listitem")

    expect(rows).toHaveLength(2)
    expect(within(rows[0] as HTMLElement).getByText(formatOpenHouseDate(FIRST))).toBeInTheDocument()
    expect(within(rows[1] as HTMLElement).getByText(formatOpenHouseDate(SECOND))).toBeInTheDocument()
  })

  it("shows the time of each open house", () => {
    show([FIRST])

    expect(screen.getByText(formatOpenHouseTime(FIRST))).toBeInTheDocument()
  })

  it("says how many users added each one, in the singular for one", () => {
    show([FIRST, SECOND])

    expect(screen.getByText(AN.ADDED_BY(1))).toHaveTextContent("1 user added it")
    expect(screen.getByText(AN.ADDED_BY(4))).toHaveTextContent("4 users added it")
  })

  it("says 0 users when nobody added it", () => {
    show([item("mock-1-2", 24, 0)])

    expect(screen.getByText("0 users added it")).toBeInTheDocument()
  })
})
