import { describe, it, expect } from "@jest/globals"
import { navItemsFor } from "@/utils/navItems"
import { agentProfileEditConstants as P, agentPropertiesConstants as A, navbarConstants as C } from "@/common/constants"

const labels = (role: string | null | undefined) => navItemsFor(role).map((item) => item.label)

const FOR_USERS = [C.NAV_SEARCH, C.NAV_FIND_AGENTS, C.NAV_MY_OPEN_HOUSES, C.NAV_SAVED_PROPERTIES]

describe("navItemsFor", () => {
  it("gives an agent the search, the agents, its own properties and its own profile", () => {
    expect(labels("AGENT")).toEqual([C.NAV_SEARCH, C.NAV_FIND_AGENTS, A.NAV_LABEL, P.NAV_LABEL])
  })

  it.each(["USER", "ADMIN"])("gives a %s account the links that there were", (role) => {
    expect(labels(role)).toEqual(FOR_USERS)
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
    expect(navItemsFor("AGENT").map((item) => item.end)).toEqual([true, false, false, false])
  })

  it("makes only the link to the search match exactly", () => {
    expect(navItemsFor("USER").map((item) => item.end)).toEqual([true, false, false, false])
  })
})
