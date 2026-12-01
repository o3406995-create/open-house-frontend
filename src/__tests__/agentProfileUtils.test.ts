import { describe, it, expect } from "@jest/globals"
import { backHref, parseAgentId } from "@/utils/agentProfile"

describe("parseAgentId", () => {
  it("reads plain digits as the number", () => {
    expect(parseAgentId("5")).toBe(5)
  })

  it("reads the largest id that fits", () => {
    expect(parseAgentId("2147483647")).toBe(2147483647)
  })

  it("is null when the address has no id", () => {
    expect(parseAgentId(undefined)).toBeNull()
  })

  it.each(["0", "-1", "abc", "1e2", "07", " 7", "2147483648", ""])("is null for the id %j", (value) => {
    expect(parseAgentId(value)).toBeNull()
  })
})

describe("backHref", () => {
  const agency = (postcode: string | null, suburb: string | null) => ({ agencyId: 7, postcode, suburb })

  it("goes back to the agents of the agency in its postcode", () => {
    expect(backHref(agency("4101", "West End"))).toBe("/agents?area=4101&agencyId=7")
  })

  it("uses the postcode before the suburb when both are valid", () => {
    expect(backHref(agency("4101", "Toowong"))).toContain("area=4101")
  })

  it("uses the suburb when the agency has no postcode", () => {
    expect(backHref(agency(null, "West End"))).toBe("/agents?area=West+End&agencyId=7")
  })

  it("uses the suburb when the postcode is not four digits", () => {
    expect(backHref(agency("12", "West End"))).toBe("/agents?area=West+End&agencyId=7")
  })

  it("goes to the search when there is neither", () => {
    expect(backHref(agency(null, null))).toBe("/agents")
  })
})
