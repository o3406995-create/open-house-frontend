import { describe, it, expect } from "@jest/globals"
import {
  bucketLabel,
  bucketTitle,
  isChartEmpty,
  readPeriod,
  readTrackedId,
  tickLabels,
  toChartPoints,
  type ChartPoint,
} from "@/utils/agentAnalytics"
import { agentAnalyticsConstants as AN } from "@/common/constants"

describe("readPeriod", () => {
  it.each(["3m", "6m", "1y"])("accepts %j", (value) => {
    expect(readPeriod(value)).toBe(value)
  })

  it.each([null, undefined, "", "2y", "6M", " 6m", "1m"])("falls back to the default for %j", (value) => {
    expect(readPeriod(value)).toBe(AN.DEFAULT_PERIOD)
  })
})

describe("readTrackedId", () => {
  it.each([
    ["12", 12],
    ["1", 1],
  ] as const)("reads %j as %i", (value, expected) => {
    expect(readTrackedId(value)).toBe(expected)
  })

  it.each([undefined, "", "0", "-3", "abc", "12abc", "1.5", " 12", "012", "99999999999999999999"])(
    "is null for %j",
    (value) => {
      expect(readTrackedId(value)).toBeNull()
    },
  )
})

describe("bucketLabel", () => {
  it("names a week by its day and month", () => {
    const label = bucketLabel("2026-11-23T00:00:00.000Z", "week")

    expect(label).toMatch(/23/)
    expect(label).toMatch(/Nov/)
  })

  it("reads a week in UTC whatever the time zone of the machine is: the evening of the 23rd", () => {
    expect(bucketLabel("2026-11-23T20:00:00.000Z", "week")).toMatch(/23/)
  })

  it("reads a week in UTC whatever the time zone of the machine is: the morning of the 23rd", () => {
    expect(bucketLabel("2026-11-23T04:00:00.000Z", "week")).toMatch(/23/)
  })

  it("names a month by its name and the year", () => {
    const label = bucketLabel("2025-11-01T00:00:00.000Z", "month")

    expect(label).toMatch(/Nov/)
    expect(label).toMatch(/25/)
  })

  it("reads a month in UTC: the first of January at midnight is not December", () => {
    expect(bucketLabel("2026-01-01T00:00:00.000Z", "month")).toMatch(/Jan/)
  })

  it("reads a month in UTC: the evening of the 30th of November is not December", () => {
    expect(bucketLabel("2025-11-30T20:00:00.000Z", "month")).toMatch(/Nov/)
  })
})

const BUCKETS = [
  { start: "2026-11-16T00:00:00.000Z", partial: false, saves: 2, openHouseInterest: 1 },
  { start: "2026-11-23T00:00:00.000Z", partial: true, saves: 0, openHouseInterest: 3 },
]

describe("toChartPoints", () => {
  it("makes a point for each bucket, in the same order", () => {
    const points = toChartPoints({ granularity: "week", buckets: BUCKETS })

    expect(points.map((point) => point.start)).toEqual(BUCKETS.map((bucket) => bucket.start))
  })

  it("puts the saves and the users who added an open house in their own series, and keeps partial", () => {
    const points = toChartPoints({ granularity: "week", buckets: BUCKETS })

    expect(points.map((point) => point.saves)).toEqual([2, 0])
    expect(points.map((point) => point.interest)).toEqual([1, 3])
    expect(points.map((point) => point.partial)).toEqual([false, true])
  })

  it("answers exactly these fields for a point", () => {
    const points = toChartPoints({ granularity: "week", buckets: BUCKETS })

    expect(Object.keys(points[0] ?? {}).sort()).toEqual(["interest", "label", "partial", "saves", "start"])
  })
})

const point = (overrides: Partial<ChartPoint> = {}): ChartPoint => ({
  start: "2026-11-23T00:00:00.000Z",
  label: "23 Nov",
  partial: false,
  saves: 1,
  interest: 1,
  ...overrides,
})

describe("isChartEmpty", () => {
  it("is true when there is no point", () => {
    expect(isChartEmpty([])).toBe(true)
  })

  it("is true when every point is 0 in both series", () => {
    expect(isChartEmpty([point({ saves: 0, interest: 0 }), point({ saves: 0, interest: 0 })])).toBe(true)
  })

  it("is false when there is a save", () => {
    expect(isChartEmpty([point({ saves: 1, interest: 0 })])).toBe(false)
  })

  it("is false when there is a user who added an open house", () => {
    expect(isChartEmpty([point({ saves: 0, interest: 2 })])).toBe(false)
  })
})

describe("bucketTitle", () => {
  it("names a week", () => {
    expect(bucketTitle(point(), "week")).toBe("Week of 23 Nov")
  })

  it("names a month by its label alone", () => {
    expect(bucketTitle(point(), "month")).toBe("23 Nov")
  })

  it("says that a bucket is not complete", () => {
    expect(bucketTitle(point({ partial: true }), "week")).toBe(`Week of 23 Nov${AN.PARTIAL_SUFFIX}`)
  })

  it("says nothing about a bucket that is complete", () => {
    expect(bucketTitle(point(), "week")).not.toContain(AN.PARTIAL_SUFFIX)
  })
})

describe("tickLabels", () => {
  const pointsOf = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      point({ start: `2026-01-01T00:00:${String(index).padStart(2, "0")}.000Z`, label: `label-${index}` }),
    )
  const labelsOf = (indexes: number[]) => indexes.map((index) => `label-${index}`)

  it.each([
    [0, []],
    [1, [0]],
    [3, [0, 1, 2]],
    [6, [0, 1, 2, 3, 4, 5]],
    [7, [0, 2, 4, 6]],
    [13, [0, 3, 6, 9, 12]],
    [14, [1, 4, 7, 10, 13]],
    [27, [1, 6, 11, 16, 21, 26]],
  ])("for %i points it shows the labels of the points %j, evenly spaced", (count, indexes) => {
    expect(tickLabels(pointsOf(count))).toEqual(labelsOf(indexes))
  })

  it.each([1, 2, 5, 6, 7, 13, 14, 27, 40])(
    "for %i points there are at most 6 labels, and the latest point is one of them",
    (count) => {
      const labels = tickLabels(pointsOf(count))

      expect(labels.length).toBeLessThanOrEqual(AN.MAX_TICKS)
      expect(labels[labels.length - 1]).toBe(`label-${count - 1}`)
    },
  )
})
