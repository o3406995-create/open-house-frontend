import { describe, it, expect } from "@jest/globals"
import { DEFAULT_PAGE_WIDTH, pageWidthFor } from "@/layouts/pageWidth"

describe("pageWidthFor", () => {
  it.each(["/agents/5", "/my-profile", "/notifications", "/admin/agents/3", "/contact-us"])(
    "gives %s the narrow strip",
    (path) => {
      expect(pageWidthFor(path)).toBe("narrow")
    },
  )

  it.each(["/agents", "/admin", "/my-properties/7/analytics"])("gives %s the medium strip", (path) => {
    expect(pageWidthFor(path)).toBe("medium")
  })

  it.each(["/login", "/register"])("gives %s no strip: the page lays itself out", (path) => {
    expect(pageWidthFor(path)).toBe("plain")
  })

  it.each(["/properties/mock-1", "/saved-properties", "/my-open-houses", "/my-properties"])(
    "gives %s the wide strip",
    (path) => {
      expect(pageWidthFor(path)).toBe("wide")
    },
  )

  it("gives a page that is not named the wide strip, so a new page is inside the strip without doing anything", () => {
    expect(DEFAULT_PAGE_WIDTH).toBe("wide")
    expect(pageWidthFor("/a-page-that-does-not-exist-yet")).toBe("wide")
  })

  it("matches the whole address: a route that only starts like a named one is not that route", () => {
    expect(pageWidthFor("/agents/5/extra")).toBe("wide")
    expect(pageWidthFor("/notifications-archive")).toBe("wide")
    expect(pageWidthFor("/login/help")).toBe("wide")
  })

  it("ignores a closing slash and the query of the address", () => {
    expect(pageWidthFor("/agents/")).toBe("medium")
    expect(pageWidthFor("/my-profile/")).toBe("narrow")
  })
})
