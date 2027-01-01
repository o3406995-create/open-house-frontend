import {
  adminConstants as ADMIN,
  agentProfileEditConstants as P,
  agentPropertiesConstants as A,
  contactUsConstants as CU,
  navbarConstants as C,
} from "@/common/constants"
import { isAdmin } from "@/utils/adminAccounts"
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
const ADMIN_PAGE: NavItem = { to: ADMIN.ROUTE, label: ADMIN.NAV_LABEL, end: false }
// The page where anybody can write to us: the last link, for every kind of account
const CONTACT_US: NavItem = { to: CU.ROUTE, label: CU.NAV_LABEL, end: false }

// The links of the navigation bar for the kind of account. An agent has no saved properties and no
// My Open Houses (those pages are for users), and has the list of the properties that it tracks and its own profile.
export function navItemsFor(role: string | null | undefined): NavItem[] {
  // An administrator has no saved properties, no My Open Houses and no profile: it has the accounts, the search and the agents
  if (isAdmin(role)) return [ADMIN_PAGE, SEARCH, FIND_AGENTS, CONTACT_US]
  if (canTrackProperties(role)) return [SEARCH, FIND_AGENTS, MY_PROPERTIES, MY_PROFILE, CONTACT_US]

  return [SEARCH, FIND_AGENTS, MY_OPEN_HOUSES, SAVED_PROPERTIES, CONTACT_US]
}
