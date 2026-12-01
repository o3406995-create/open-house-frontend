import { agentProfileEditConstants as P, agentPropertiesConstants as A, navbarConstants as C } from "@/common/constants"
import { canTrackProperties } from "@/utils/agentProperties"

export interface NavItem {
  to: string
  label: string
  end: boolean
}

const SEARCH: NavItem = { to: "/", label: C.NAV_SEARCH, end: true }
const FIND_AGENTS: NavItem = { to: "/agents", label: C.NAV_FIND_AGENTS, end: false }
const MY_OPEN_HOUSES: NavItem = { to: "/my-open-houses", label: C.NAV_MY_OPEN_HOUSES, end: false }
const SAVED_PROPERTIES: NavItem = {
  to: "/saved-properties",
  label: C.NAV_SAVED_PROPERTIES,
  end: false,
}
const MY_PROPERTIES: NavItem = { to: A.ROUTE, label: A.NAV_LABEL, end: false }
const MY_PROFILE: NavItem = { to: P.ROUTE, label: P.NAV_LABEL, end: false }

// The links of the navigation bar for the kind of account. An agent has no saved properties and no
// My Open Houses (those pages are for users), and has the list of the properties that it tracks and its own profile.
export function navItemsFor(role: string | null | undefined): NavItem[] {
  if (canTrackProperties(role)) return [SEARCH, FIND_AGENTS, MY_PROPERTIES, MY_PROFILE]

  return [SEARCH, FIND_AGENTS, MY_OPEN_HOUSES, SAVED_PROPERTIES]
}
