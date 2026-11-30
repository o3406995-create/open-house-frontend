import { agentAnalyticsConstants as AN, propertyDetailsConstants as D } from "@/common/constants"
import type { AnalyticsPeriod, TrendBucketDTO, TrendGranularity } from "@/store/propertiesApi"

// The period of the address, or the default when there is none or it is not one of the three
export function readPeriod(value: string | null | undefined): AnalyticsPeriod {
  return (AN.PERIODS as readonly string[]).includes(value ?? "")
    ? (value as AnalyticsPeriod)
    : AN.DEFAULT_PERIOD
}

// The id of the row from the address: a whole number above 0, or null for anything else
export function readTrackedId(value: string | undefined): number | null {
  if (value === undefined || !/^[1-9]\d*$/.test(value)) return null

  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}

// The weeks and the months are those of UTC (a week begins on Monday at 00:00 UTC), so they are named in UTC
// too: in the time zone of the browser a week could be named after the Sunday before.
const DAY_MONTH = new Intl.DateTimeFormat(D.LOCALE, { day: "numeric", month: "short", timeZone: "UTC" })
const MONTH_YEAR = new Intl.DateTimeFormat(D.LOCALE, { month: "short", year: "2-digit", timeZone: "UTC" })

export function bucketLabel(start: string, granularity: TrendGranularity): string {
  return (granularity === "week" ? DAY_MONTH : MONTH_YEAR).format(new Date(start))
}

// A point of the chart: the two series have the names that the chart shows
export interface ChartPoint {
  start: string
  label: string
  partial: boolean
  saves: number
  interest: number
}

export function toChartPoints(trend: {
  granularity: TrendGranularity
  buckets: TrendBucketDTO[]
}): ChartPoint[] {
  return trend.buckets.map((bucket) => ({
    start: bucket.start,
    label: bucketLabel(bucket.start, trend.granularity),
    partial: bucket.partial,
    saves: bucket.saves,
    interest: bucket.openHouseInterest,
  }))
}

// True when there is nothing to draw: no point, or every point is 0 in both series
export function isChartEmpty(points: ChartPoint[]): boolean {
  return points.every((point) => point.saves === 0 && point.interest === 0)
}

// What the tooltip calls a point, and whether it says that the week or the month is not complete
export function bucketTitle(point: ChartPoint, granularity: TrendGranularity): string {
  const title = granularity === "week" ? AN.WEEK_OF(point.label) : point.label

  return point.partial ? `${title}${AN.PARTIAL_SUFFIX}` : title
}

// The labels that the horizontal axis shows: evenly spaced, counted back from the latest point so that the
// latest is always one of them, and no more than MAX_TICKS (a label for each of 27 weeks would not fit)
export function tickLabels(points: ChartPoint[]): string[] {
  const step = Math.max(1, Math.ceil(points.length / AN.MAX_TICKS))
  const labels: string[] = []

  for (let index = points.length - 1; index >= 0; index -= step) {
    labels.unshift((points[index] as ChartPoint).label)
  }

  return labels
}
