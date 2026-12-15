import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import type { TrendBucketDTO, TrendGranularity } from "@/store/propertiesApi"
import { bucketTitle, isChartEmpty, tickLabels, toChartPoints, type ChartPoint } from "@/utils/agentAnalytics"
import { agentAnalyticsConstants as AN } from "@/common/constants"

interface DotProps {
  cx?: number
  cy?: number
  value?: number
  payload?: ChartPoint
  seriesColor: string
}

// A dot of a line: filled, and hollow for a week or month that is not complete
export function ChartDot({ cx, cy, value, payload, seriesColor }: DotProps) {
  if (cx === undefined || cy === undefined) return null
  // A week or month in which nothing happened has no dot (a row of them along the bottom is only noise),
  // unless it is not complete: the hollow dot is what says so
  if (value === 0 && !payload?.partial) return null

  return (
    <circle
      cx={cx}
      cy={cy}
      r={AN.DOT_RADIUS}
      stroke={seriesColor}
      strokeWidth={2}
      fill={payload?.partial ? AN.DOT_HOLLOW_FILL : seriesColor}
    />
  )
}

interface TooltipProps {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: ChartPoint }>
  granularity: TrendGranularity
}

// What is shown when a point is hovered or focused
export function ChartTooltip({ active, payload, granularity }: TooltipProps) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm">
      <p className="font-medium text-slate-900">{bucketTitle(point, granularity)}</p>
      <p style={{ color: AN.SAVES_COLOR }}>
        {AN.SERIES_SAVES}: {point.saves}
      </p>
      <p style={{ color: AN.INTEREST_COLOR }}>
        {AN.SERIES_INTEREST}: {point.interest}
      </p>
    </div>
  )
}

interface TrendChartProps {
  trend: { granularity: TrendGranularity; buckets: TrendBucketDTO[] }
}

export default function TrendChart({ trend }: TrendChartProps) {
  const points = toChartPoints(trend)
  const { granularity } = trend

  if (isChartEmpty(points)) {
    return (
      <p role="status" className="py-10 text-center text-sm text-slate-500">
        {AN.CHART_EMPTY}
      </p>
    )
  }

  const hasPartial = points.some((point) => point.partial)

  return (
    <div>
      <p className="text-xs text-slate-500">{granularity === "week" ? AN.BY_WEEK : AN.BY_MONTH}</p>

      {/* The drawing is hidden from screen readers: the table below says the same in words */}
      <div aria-hidden="true" className="mt-2" style={{ height: AN.CHART_HEIGHT }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={AN.GRID_COLOR} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              ticks={tickLabels(points)}
              interval={0}
              tickMargin={8}
              tickLine={false}
              axisLine={{ stroke: AN.GRID_COLOR }}
              tick={{ fontSize: 12, fill: AN.AXIS_COLOR }}
            />
            <YAxis
              allowDecimals={false}
              width={28}
              domain={[0, (max: number) => Math.max(max, AN.MIN_Y_MAX)]}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: AN.AXIS_COLOR }}
            />
            <Tooltip content={<ChartTooltip granularity={granularity} />} cursor={{ stroke: AN.GRID_COLOR }} />
            <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />
            <Line
              type="monotone"
              dataKey="saves"
              name={AN.SERIES_SAVES}
              stroke={AN.SAVES_COLOR}
              strokeWidth={2}
              dot={<ChartDot seriesColor={AN.SAVES_COLOR} />}
              activeDot={{ r: AN.ACTIVE_DOT_RADIUS }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="interest"
              name={AN.SERIES_INTEREST}
              stroke={AN.INTEREST_COLOR}
              strokeWidth={2}
              dot={<ChartDot seriesColor={AN.INTEREST_COLOR} />}
              activeDot={{ r: AN.ACTIVE_DOT_RADIUS }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {hasPartial && <p className="mt-2 text-xs text-slate-500">{AN.PARTIAL_NOTE}</p>}

      {/* The table is for screen readers. Its box is cut off here so it cannot widen the page */}
      <div className="relative h-px overflow-hidden">
        <table className="sr-only">
          <caption>{AN.CHART_LABEL}</caption>
          <thead>
            <tr>
              <th scope="col">{AN.TABLE_PERIOD}</th>
              <th scope="col">{AN.SERIES_SAVES}</th>
              <th scope="col">{AN.SERIES_INTEREST}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.start}>
                <th scope="row">{bucketTitle(point, granularity)}</th>
                <td>{point.saves}</td>
                <td>{point.interest}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
