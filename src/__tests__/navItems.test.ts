import { describe, it, expect } from "@jest/globals"
import { navItemsFor } from "@/utils/navItems"
import {
  adminConstants as ADMIN,
  agentProfileEditConstants as P,
  agentPropertiesConstants as A,
  contactUsConstants as CU,
  navbarConstants as C,
} from "@/common/constants"

const labels = (role: string | null | undefined) => navItemsFor(role).map((item) => item.label)

const FOR_USERS = [C.NAV_SEARCH, C.NAV_FIND_AGENTS, C.NAV_MY_OPEN_HOUSES, C.NAV_SAVED_PROPERTIES, CU.NAV_LABEL]

describe("navItemsFor", () => {
  it("gives an agent the search, the agents, its own properties and its own profile", () => {
    expect(labels("AGENT")).toEqual([C.NAV_SEARCH, C.NAV_FIND_AGENTS, A.NAV_LABEL, P.NAV_LABEL, CU.NAV_LABEL])
  })

  it("gives a USER account the links that there were", () => {
    expect(labels("USER")).toEqual(FOR_USERS)
  })

  it.each([undefined, null])("gives the same links when nobody is logged in (%s)", (role) => {
    expect(labels(role)).toEqual(FOR_USERS)
  })

  it("does not give an agent the pages that are for users", () => {
    const paths = navItemsFor("AGENT").map((item) => item.to)

    expect(paths).not.toContain("/my-open-houses")
    expect(paths).not.toContain("/saved-properties")
  })

  it("sends the link of the agent to the page of its properties", () => {
    expect(navItemsFor("AGENT").find((item) => item.label === A.NAV_LABEL)).toEqual({
      to: A.ROUTE,
      label: A.NAV_LABEL,
      end: false,
    })
  })

  it("sends the profile link of the agent to the page of the profile", () => {
    expect(navItemsFor("AGENT").find((item) => item.label === P.NAV_LABEL)).toEqual({
      to: P.ROUTE,
      label: P.NAV_LABEL,
      end: false,
    })
  })

  it.each(["USER", "ADMIN", undefined, null])("does not give the profile link to %s", (role) => {
    expect(labels(role)).not.toContain(P.NAV_LABEL)
  })

  it("makes only the link to the search match exactly for an agent too", () => {
    expect(navItemsFor("AGENT").map((item) => item.end)).toEqual([true, false, false, false, false])
  })

  it("makes only the link to the search match exactly", () => {
    expect(navItemsFor("USER").map((item) => item.end)).toEqual([true, false, false, false, false])
  })
})

describe("navItemsFor: the link to Contact Us", () => {
  it.each(["USER", "AGENT", "ADMIN", undefined, null])("is the last link of %s, and goes to the contact page", (role) => {
    expect(navItemsFor(role).at(-1)).toEqual({ to: CU.ROUTE, label: CU.NAV_LABEL, end: false })
  })
})

describe("navItemsFor: an administrator", () => {
  it("gives the accounts first, then the search and the agents", () => {
    expect(labels("ADMIN")).toEqual([ADMIN.NAV_LABEL, C.NAV_SEARCH, C.NAV_FIND_AGENTS, CU.NAV_LABEL])
  })

  it("sends the link of the accounts to the page of the administrator", () => {
    expect(navItemsFor("ADMIN")[0]).toEqual({ to: ADMIN.ROUTE, label: ADMIN.NAV_LABEL, end: false })
  })

  it("does not give an administrator the pages that are for users or for agents", () => {
    const paths = navItemsFor("ADMIN").map((item) => item.to)

    for (const path of ["/my-open-houses", "/saved-properties", A.ROUTE, P.ROUTE]) {
      expect(paths).not.toContain(path)
    }
  })

  it.each(["USER", "AGENT", "admin", undefined, null])("does not give the link of the accounts to %s", (role) => {
    expect(labels(role)).not.toContain(ADMIN.NAV_LABEL)
  })

  it("makes only the link to the search match exactly", () => {
    expect(navItemsFor("ADMIN").map((item) => item.end)).toEqual([false, true, false, false])
  })
})
