export const AGENT_DIRECTORY_CONSTANTS = {
  // The addresses of the pages (see main.tsx) and the parts of the query of the list
  LIST_ROUTE: "/agents",
  AREA_PARAM: "area",
  AGENCY_PARAM: "agencyId",
  DETAIL_ROUTE_PATTERN: "agents/:agentId",
  DETAIL_ROUTE_PARAM: "agentId",
  DETAIL_ROUTE: (agentId: number) => `/agents/${agentId}`,

  // What an area can be: the same rules as the server. A postcode of four digits, or the beginning of the name of a
  // suburb of at least two letters. Other runs of digits (41, 410, 41011) are neither.
  AREA_MIN_LENGTH: 2,
  AREA_MAX_LENGTH: 100,
  POSTCODE_PATTERN: /^\d{4}$/,
  DIGITS_PATTERN: /^\d+$/,
  // Every run of exactly four digits in a text: the postcode at the end of an address
  POSTCODE_IN_TEXT_PATTERN: /\b\d{4}\b/g,
  // An id taken from the address: plain digits, no leading zero, that fit the column of the server
  ID_PATTERN: /^[1-9]\d*$/,
  ID_MAX: 2147483647,

  // Only these kinds of address become a link: anything else (javascript:, data:) could run code in the page
  WEB_PROTOCOLS: ["http:", "https:"],

  PAGE_SIZE: 10,
  INITIALS_MAX: 2,
  STATUS_NOT_FOUND: 404,

  PAGE_TITLE: "Find Agents",
  PAGE_SUBTITLE: "Search a suburb or a postcode to see the agencies and the agents who work there.",
  SEARCH_LABEL: "Suburb or postcode",
  SEARCH_PLACEHOLDER: "Suburb or postcode, for example 4000",
  SEARCH_BUTTON: "Search",
  AREA_ERROR: "Enter a suburb (at least 2 letters) or a postcode of 4 digits.",

  START_TITLE: "Where do you want an agent?",
  START_BODY: "Search a suburb or a postcode to see the agencies that work there.",

  ERROR_TITLE: "We could not load the list",
  ERROR_BODY: "Check your connection and try again.",
  RETRY: "Try again",
  PREVIOUS: "Previous",
  NEXT: "Next",
  PAGE_RANGE: (from: number, to: number, total: number) => `Showing ${from}-${to} of ${total}`,

  AGENCIES_LOADING_LABEL: "Loading the agencies",
  AGENCIES_LIST_LABEL: "Agencies",
  AGENCIES_PAGINATION_LABEL: "Agencies pages",
  AGENCIES_EMPTY_TITLE: "No agencies found",
  AGENCIES_EMPTY_BODY: "No agency with an agent works in that area. Try a nearby suburb or another postcode.",
  AGENCIES_COUNT: (total: number) => `${total} ${total === 1 ? "agency" : "agencies"} in this area`,
  AGENT_COUNT: (count: number) => `${count} ${count === 1 ? "agent" : "agents"}`,
  VIEW_AGENTS: "View agents",
  VIEW_AGENTS_LABEL: (agency: string) => `View the agents of ${agency}`,

  AGENTS_LOADING_LABEL: "Loading the agents",
  AGENTS_LIST_LABEL: "Agents",
  AGENTS_PAGINATION_LABEL: "Agents pages",
  AGENTS_EMPTY_TITLE: "No agents found",
  AGENTS_EMPTY_BODY: "This agency has no agent that can be listed in that area.",
  AGENTS_COUNT: (total: number) => `${total} ${total === 1 ? "agent" : "agents"}`,
  AGENTS_OF: (agency: string) => `Agents of ${agency}`,
  BACK_TO_AGENCIES: "Back to the agencies",
  VIEW_PROFILE: "View profile",
  VIEW_PROFILE_LABEL: (name: string) => `View the profile of ${name}`,
  AGENT_PHOTO_ALT: (name: string) => `Photo of ${name}`,

  DETAIL_LOADING_LABEL: "Loading the profile",
  DETAIL_NOT_FOUND_TITLE: "We could not find that agent",
  DETAIL_NOT_FOUND_BODY: "The profile may have been removed, or it is not public.",
  BACK_TO_LIST: "Back to Find Agents",
  BIO_TITLE: "About",
  NO_BIO: "This agent has not written a bio yet.",
  CONTACT_TITLE: "Contact",
  LICENSE_LABEL: "License number",
  PHONE_LABEL: "Phone",
  EMAIL_LABEL: "E-mail",
  WEBSITE_LABEL: "Website",
  AREAS_TITLE: "Also works in",
  AGENCY_TITLE: "Agency",
  ADDRESS_LABEL: "Address",
}
