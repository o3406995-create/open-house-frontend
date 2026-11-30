export const AGENT_ANALYTICS_CONSTANTS = {
  // The route as a child of the app (see main.tsx), and the address of the page of one tracked property
  ROUTE_PATTERN: "my-properties/:trackedId/analytics",
  ROUTE: (trackedId: number) => `/my-properties/${trackedId}/analytics`,
  ROUTE_PARAM: "trackedId",

  PERIODS: ["3m", "6m", "1y"] as const,
  DEFAULT_PERIOD: "6m" as const,
  PERIOD_PARAM: "period",
  PERIOD_LABELS: { "3m": "3 months", "6m": "6 months", "1y": "1 year" } as Record<string, string>,
  PERIOD_GROUP_LABEL: "Period",

  STATUS_NOT_FOUND: 404,

  PAGE_TITLE: "Property analytics",
  BACK: "Back to My Properties",
  LOADING_LABEL: "Loading the figures",

  NOT_FOUND_TITLE: "We could not find that property",
  NOT_FOUND_BODY: "It may have been removed from the properties you track.",
  ERROR_TITLE: "We could not load the figures",
  ERROR_BODY: "Check your connection and try again.",
  RETRY: "Try again",

  SAVES_TITLE: "Saves",
  SAVES_HELP: "Users who saved the property",
  INTEREST_TITLE: "Open house interest",
  INTEREST_HELP: "Different users who added one of its open houses",
  IN_PERIOD: "In this period",
  ALL_TIME: "All time",

  CHART_TITLE: "Activity over time",
  CHART_LABEL: "Line chart of saves and open house interest over the period",
  SERIES_SAVES: "Saves",
  SERIES_INTEREST: "Users who added an open house",
  BY_WEEK: "By week (a week begins on Monday, UTC)",
  BY_MONTH: "By month (UTC)",
  PARTIAL_NOTE: "A hollow dot is a week or month that is not complete.",
  CHART_EMPTY: "Nothing happened in this period.",
  WEEK_OF: (label: string) => `Week of ${label}`,
  PARTIAL_SUFFIX: " (not complete)",
  CHART_HEIGHT: 288,
  SAVES_COLOR: "#2563eb",
  INTEREST_COLOR: "#f97316",
  DOT_RADIUS: 3,
  ACTIVE_DOT_RADIUS: 5,
  GRID_COLOR: "#e2e8f0",
  AXIS_COLOR: "#64748b",
  // At most this many labels under the line, so that they never crowd each other on a phone
  MAX_TICKS: 6,
  // The vertical axis goes up to at least this, so that a few small numbers are not a flat line at the top
  MIN_Y_MAX: 3,
  DOT_HOLLOW_FILL: "#ffffff",
  TABLE_PERIOD: "Week or month",

  RECORDS_NOTE:
    "The numbers count the records that exist now: when a user removes a save or an open house, the past numbers go down.",

  UPCOMING_TITLE: "Open houses to come",
  UPCOMING_EMPTY: "No open house to come.",
  HISTORY_TITLE: "Finished in this period",
  HISTORY_EMPTY: "No open house finished in this period.",
  ADDED_BY: (count: number) => `${count} ${count === 1 ? "user" : "users"} added it`,
}
