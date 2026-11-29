import { describe, it, expect } from "@jest/globals"
import {
  canTrackProperties,
  isNoProfile,
  shouldRefreshAfterRemoval,
  trackedParams,
} from "@/utils/agentProperties"

describe("canTrackProperties", () => {
  it("is true for an agent account", () => {
    expect(canTrackProperties("AGENT")).toBe(true)
  })

  it.each(["USER", "ADMIN", "agent", ""])("is false for the role %j", (role) => {
    expect(canTrackProperties(role)).toBe(false)
  })

  it.each([undefined, null])("is false when there is no role (%s)", (role) => {
    expect(canTrackProperties(role)).toBe(false)
  })
})

describe("trackedParams", () => {
  it("asks for the page that was given, in pages of 10", () => {
    expect(trackedParams(3)).toEqual({ page: 3, pageSize: 10 })
  })
})

describe("isNoProfile", () => {
  it("is true for a 409", () => {
    expect(isNoProfile({ status: 409 })).toBe(true)
  })

  it.each([
    [{ status: 404 }],
    [{ status: 500 }],
    [{ status: "FETCH_ERROR" }],
    [null],
    [undefined],
    [new Error("failed")],
  ])("is false for %j", (error) => {
    expect(isNoProfile(error)).toBe(false)
  })
})

describe("shouldRefreshAfterRemoval", () => {
  it.each([[undefined], [null], [{ status: 404 }]])(
    "is true when it worked or the row was gone already (%j)",
    (error) => {
      expect(shouldRefreshAfterRemoval(error)).toBe(true)
    },
  )

  it.each([[{ status: 500 }], [{ status: 403 }], [{ status: 409 }], [{ status: "FETCH_ERROR" }]])(
    "is false when nothing changed (%j)",
    (error) => {
      expect(shouldRefreshAfterRemoval(error)).toBe(false)
    },
  )
})
