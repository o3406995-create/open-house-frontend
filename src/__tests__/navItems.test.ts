import { describe, it, expect } from "@jest/globals"
import { navItemsFor } from "@/utils/navItems"
import { agentPropertiesConstants as A, navbarConstants as C } from "@/common/constants"

const labels = (role: string | null | undefined) => navItemsFor(role).map((item) => item.label)

const FOR_USERS = [C.NAV_SEARCH, C.NAV_FIND_AGENTS, C.NAV_MY_OPEN_HOUSES, C.NAV_SAVED_PROPERTIES]

describe("navItemsFor", () => {
  it("gives an agent the search, the agents and its own properties", () => {
    expect(labels("AGENT")).toEqual([C.NAV_SEARCH, C.NAV_FIND_AGENTS, A.NAV_LABEL])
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

  it("makes only the link to the search match exactly", () => {
    expect(navItemsFor("USER").map((item) => item.end)).toEqual([true, false, false, false])
  })
})
