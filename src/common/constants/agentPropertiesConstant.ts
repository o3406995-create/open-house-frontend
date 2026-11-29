export const AGENT_PROPERTIES_CONSTANTS = {
  ROUTE: "/my-properties",
  // The route as a child of the app (see main.tsx)
  ROUTE_PATTERN: "my-properties",

  // Only these accounts track properties. The others never ask for them (the server answers 403).
  ROLES: ["AGENT"] as readonly string[],

  PAGE_SIZE: 10,

  // The cache tag that every request about the watchlist shares
  API_TAG: "TrackedProperties" as const,

  STATUS_NOT_FOUND: 404,
  // An agent account that has no agent profile yet
  STATUS_NO_PROFILE: 409,

  NAV_LABEL: "My Properties",
  PAGE_TITLE: "My Properties",
  PAGE_SUBTITLE: "Properties you track, and the interest they get on Open House.",
  FIGURES_NOTE:
    "The figures are for all time and for Open House only: they are not total market demand.",

  LIST_LABEL: "Tracked properties",
  LOADING_LABEL: "Loading your tracked properties",

  EMPTY_TITLE: "You are not tracking any property yet",
  EMPTY_BODY: "Open a property and track it, and it will show up here with its figures.",
  EMPTY_ACTION: "Search properties",

  ERROR_TITLE: "We could not load your properties",
  ERROR_BODY: "Check your connection and try again.",
  RETRY: "Try again",

  NO_PROFILE_TITLE: "Your account has no agent profile yet",
  NO_PROFILE_BODY: "Ask an administrator to set up your agent profile, then come back.",
  NOT_AVAILABLE_TITLE: "My Properties is for agent accounts",
  NOT_AVAILABLE_BODY: "Agents can track properties and see how much interest they get.",

  PREVIOUS: "Previous",
  NEXT: "Next",
  PAGINATION_LABEL: "Tracked properties pages",
  PAGE_RANGE: (from: number, to: number, total: number) => `${from}-${to} of ${total}`,

  VIEW_DETAILS: "View Details",
  ANALYTICS: "Analytics",
  REMOVE: "Remove",
  REMOVING: "Removing...",
  REMOVE_LABEL: (address: string) => `Stop tracking ${address}`,
  REMOVE_ERROR: "Could not remove that property. Please try again.",

  SAVED_BY: (count: number) => `${count} ${count === 1 ? "user" : "users"} saved it`,
  ADDED_OPEN_HOUSE: (count: number) =>
    `${count} ${count === 1 ? "user" : "users"} added an open house`,

  // The button on the details page asks the list for this many (the server answers 50 at most)
  LOOKUP_PAGE_SIZE: 50,
  TRACK: "Track Property",
  TRACKED: "Tracked",
  TRACKED_HINT: "Stop tracking this property",
  TRACK_ERROR: "Could not update your tracked properties. Please try again.",
  TRACK_NO_PROFILE: "Your account has no agent profile yet. Ask an administrator to set it up.",
}
