import { describe, it, expect } from "@jest/globals"
import {
  agentInitials,
  agentsLinkFor,
  areaFromSearch,
  directoryHref,
  parseArea,
  readDirectoryParams,
  toDirectoryParams,
  toSafeWebHref,
} from "@/utils/agentDirectory"
import { agentDirectoryConstants as C } from "@/common/constants"

const inPostcodes = (...codes: string[]) => codes.map((postcode) => ({ postcode }))

describe("parseArea", () => {
  it("accepts a postcode of four digits", () => {
    expect(parseArea("4000")).toBe("4000")
  })

  it("ignores the space around the text", () => {
    expect(parseArea("  4000 ")).toBe("4000")
  })

  it("keeps a suburb as it was typed, with one space between the words", () => {
    expect(parseArea("  West   End ")).toBe("West End")
  })

  it("accepts a name of two letters", () => {
    expect(parseArea("st")).toBe("st")
  })

  it.each(["", " ", "w", "  x "])("is null for %j: it is too short", (value) => {
    expect(parseArea(value)).toBeNull()
  })

  it.each(["41", "410", "41011", "0"])("is null for the digits %j: they are not a postcode", (value) => {
    expect(parseArea(value)).toBeNull()
  })

  it("is null for a text that is too long", () => {
    expect(parseArea("a".repeat(C.AREA_MAX_LENGTH + 1))).toBeNull()
  })

  it("accepts a text of the longest length", () => {
    expect(parseArea("a".repeat(C.AREA_MAX_LENGTH))).toBe("a".repeat(C.AREA_MAX_LENGTH))
  })
})

describe("readDirectoryParams", () => {
  const read = (query: string) => readDirectoryParams(new URLSearchParams(query))

  it("has neither when the address says nothing", () => {
    expect(read("")).toEqual({ area: null, agencyId: null })
  })

  it("reads the area and the agency", () => {
    expect(read("area=4000&agencyId=7")).toEqual({ area: "4000", agencyId: 7 })
  })

  it("reads a suburb with a space in it", () => {
    expect(read("area=West+End")).toEqual({ area: "West End", agencyId: null })
  })

  it("has no area when it is not valid", () => {
    expect(read("area=410").area).toBeNull()
  })

  it.each(["abc", "0", "-1", "07", "1e2", "2147483648", ""])("has no agency for the id %j", (id) => {
    expect(read(`area=4000&agencyId=${id}`).agencyId).toBeNull()
  })

  it("reads the largest id that fits", () => {
    expect(read("area=4000&agencyId=2147483647").agencyId).toBe(2147483647)
  })
})

describe("toDirectoryParams and directoryHref", () => {
  it("has the area alone when there is no agency", () => {
    expect(toDirectoryParams("4000")).toEqual({ area: "4000" })
  })

  it("has the agency as text when there is one", () => {
    expect(toDirectoryParams("4000", 7)).toEqual({ area: "4000", agencyId: "7" })
  })

  it("writes a link with the area encoded", () => {
    expect(directoryHref("West End")).toBe("/agents?area=West+End")
  })

  it("writes a link with the agency", () => {
    expect(directoryHref("4000", 7)).toBe("/agents?area=4000&agencyId=7")
  })

  it("writes a link that reads back as what it was made of", () => {
    const href = directoryHref("West End", 7)

    expect(readDirectoryParams(new URL(href, "http://localhost").searchParams)).toEqual({
      area: "West End",
      agencyId: 7,
    })
  })
})

describe("areaFromSearch", () => {
  it("takes the postcode that was typed when there are no results", () => {
    expect(areaFromSearch("Brisbane QLD 4000", [])).toBe("4000")
  })

  it("takes the last four digits of an address: the street number comes first", () => {
    expect(areaFromSearch("1234 Example Street, Brisbane QLD 4000, Australia", [])).toBe("4000")
  })

  it("keeps the postcode that was typed when it is among the results, even if another one is more common", () => {
    expect(areaFromSearch("Brisbane 4000", inPostcodes("4101", "4101", "4000"))).toBe("4000")
  })

  it("gives way to the most common postcode of the results when the number that was typed is not among them", () => {
    expect(areaFromSearch("1234 Example Street", inPostcodes("4101", "4101", "4000"))).toBe("4101")
  })

  it("takes the most common postcode of the results when none was typed", () => {
    expect(areaFromSearch("Brisbane", inPostcodes("4101", "4000", "4101"))).toBe("4101")
  })

  it("takes the smaller postcode when two are as common", () => {
    expect(areaFromSearch("Brisbane", inPostcodes("4101", "4000"))).toBe("4000")
  })

  it("leaves out the postcodes of the results that are not four digits", () => {
    expect(areaFromSearch("Brisbane", inPostcodes("", "ABC", " 4000 ", "40001"))).toBe("4000")
  })

  it("does not take five digits for a postcode", () => {
    expect(areaFromSearch("12345 Example Road", [])).toBeNull()
  })

  it("does not take four digits that are stuck to letters", () => {
    expect(areaFromSearch("Brisbane QLD4000", [])).toBeNull()
  })

  it("is null when there is nothing to go by", () => {
    expect(areaFromSearch("", [])).toBeNull()
  })
})

describe("agentsLinkFor", () => {
  it("links to the list for the area of the search", () => {
    expect(agentsLinkFor("Brisbane QLD 4000", [])).toBe("/agents?area=4000")
  })

  it("links to the list for the area of the results when the address has none", () => {
    expect(agentsLinkFor("Brisbane", inPostcodes("4101"))).toBe("/agents?area=4101")
  })

  it("links to the list with no area when there is nothing to go by", () => {
    expect(agentsLinkFor("", [])).toBe("/agents")
  })
})

describe("toSafeWebHref", () => {
  it.each([
    ["https://example.com", "https://example.com"],
    ["http://example.com/a?b=1", "http://example.com/a?b=1"],
    ["  https://example.com  ", "https://example.com"],
  ])("makes a link of %j", (value, expected) => {
    expect(toSafeWebHref(value)).toBe(expected)
  })

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    " javascript:alert(1)",
    "data:text/html,hi",
    "ftp://example.com",
    "example.com",
    "//example.com",
    "https://",
    "",
    "   ",
  ])("makes no link of %j", (value) => {
    expect(toSafeWebHref(value)).toBeNull()
  })

  it("makes no link of nothing", () => {
    expect(toSafeWebHref(null)).toBeNull()
  })
})

describe("agentInitials", () => {
  it("is the first letter of each of two words, in capitals", () => {
    expect(agentInitials("alex agent")).toBe("AA")
  })

  it("keeps the first two words only", () => {
    expect(agentInitials("Alex van der Berg")).toBe("AV")
  })

  it("is one letter for one word", () => {
    expect(agentInitials("Alex")).toBe("A")
  })

  it("ignores extra space", () => {
    expect(agentInitials("  Alex   Agent ")).toBe("AA")
  })

  it("is empty for an empty name", () => {
    expect(agentInitials("")).toBe("")
  })
})
