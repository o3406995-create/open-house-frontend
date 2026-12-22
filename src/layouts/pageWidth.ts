import { matchPath } from "react-router-dom"
import {
  adminConstants as ADM,
  agentAnalyticsConstants as AN,
  agentDirectoryConstants as AD,
  agentProfileEditConstants as PE,
  loginPageConstants as L,
  notificationsConstants as N,
} from "@/common/constants"

// How wide the content of a page may be. Every page is inside a strip in the middle of the screen (see ContentLayout); this says
// how wide the strip is. A page that is not named here gets "wide", so a new page is inside the strip without doing anything.
//   narrow: one column (a profile, a detail, a form)
//   medium: a list with a little around it
//   wide:   several columns and grids of cards
//   plain:  no strip; the page lays itself out (the sign in and register pages are one card in the middle of the screen)
export type PageWidth = "narrow" | "medium" | "wide" | "plain"

export const DEFAULT_PAGE_WIDTH: PageWidth = "wide"

// These two routes have no constant yet; they are written the same way in src/main.tsx and have to match it
const REGISTER_ROUTE = "/register"
const CONTACT_ROUTE = "/contact-us"

// A route is written with or without the first slash in the constants; matchPath needs it
const absolute = (route: string) => (route.startsWith("/") ? route : `/${route}`)

// The pages that have no bar at the top of the screen: they are one card in the middle of the screen. This is not the
// same as "plain": a page can have the strip and no bar, or the bar and no strip. These pages also have to be listed
// as "plain" in PAGE_WIDTHS below, because they lay themselves out over the whole screen.
const NO_NAVBAR_ROUTES = [L.LOGIN_ROUTE, REGISTER_ROUTE]

// A new page that is not wide has to be added here. A page that is not listed gets "wide".
const PAGE_WIDTHS: ReadonlyArray<{ route: string; width: PageWidth }> = [
  { route: AD.DETAIL_ROUTE_PATTERN, width: "narrow" },
  { route: PE.ROUTE_PATTERN, width: "narrow" },
  { route: N.ROUTE_PATTERN, width: "narrow" },
  { route: ADM.AGENT_ROUTE_PATTERN, width: "narrow" },
  { route: CONTACT_ROUTE, width: "narrow" },

  { route: AD.LIST_ROUTE, width: "medium" },
  { route: ADM.ROUTE_PATTERN, width: "medium" },
  { route: AN.ROUTE_PATTERN, width: "medium" },

  { route: L.LOGIN_ROUTE, width: "plain" },
  { route: REGISTER_ROUTE, width: "plain" },
]

// The width of the page at this address: the whole address has to match a route that is named above
export function pageWidthFor(pathname: string): PageWidth {
  const found = PAGE_WIDTHS.find(({ route }) => matchPath({ path: absolute(route), end: true }, pathname) !== null)

  return found ? found.width : DEFAULT_PAGE_WIDTH
}

// True for the pages that are shown without the bar at the top. Every other address has the bar, also one that is not named.
export function hidesNavbar(pathname: string): boolean {
  return NO_NAVBAR_ROUTES.some((route) => matchPath({ path: absolute(route), end: true }, pathname) !== null)
}
