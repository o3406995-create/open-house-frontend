import { describe, it, expect } from "@jest/globals"
import { readAccountListParams, toAccountSearchParams } from "@/utils/adminList"
import { adminConstants as A } from "@/common/constants"

const read = (query: string) => readAccountListParams(new URLSearchParams(query))

describe("readAccountListParams", () => {
  it("is the first page, with no search and no filter, for an address that says nothing", () => {
    expect(read("")).toEqual({ q: "", role: "", status: "", page: 1 })
  })

  it("reads everything that the address says", () => {
    expect(read("q=alex&role=AGENT&status=DISABLED&page=3")).toEqual({
      q: "alex",
      role: "AGENT",
      status: "DISABLED",
      page: 3,
    })
  })

  it("takes the space away from the ends of the search, and cuts a search that is too long", () => {
    expect(read("q=%20%20alex%20%20").q).toBe("alex")
    expect(read(`q=${"a".repeat(A.SEARCH_MAX_LENGTH + 20)}`).q).toHaveLength(A.SEARCH_MAX_LENGTH)
  })

  it.each(["ADMIN", "agent", "OWNER", ""])("reads the kind %j as none: an administrator is never in the list", (role) => {
    expect(read(`role=${role}`).role).toBe("")
  })

  it.each(["DELETED", "active", "x", ""])("reads the status %j as none", (status) => {
    expect(read(`status=${status}`).status).toBe("")
  })

  it.each(["0", "-1", "1.5", "abc", "07", "1e2", "", "100001"])("reads the page %j as the first page", (page) => {
    expect(read(`page=${page}`).page).toBe(1)
  })

  it("reads the last page that is allowed", () => {
    expect(read(`page=${A.PAGE_MAX}`).page).toBe(A.PAGE_MAX)
  })
})

describe("toAccountSearchParams", () => {
  it("is empty for the first page with nothing chosen", () => {
    expect(toAccountSearchParams({ q: "", role: "", status: "", page: 1 })).toEqual({})
  })

  it("holds only what is set", () => {
    expect(toAccountSearchParams({ q: "alex", role: "", status: "DISABLED", page: 1 })).toEqual({
      q: "alex",
      status: "DISABLED",
    })
  })

  it("leaves a search that is only space out, and the space around a search", () => {
    expect(toAccountSearchParams({ q: "   ", role: "", status: "", page: 1 })).toEqual({})
    expect(toAccountSearchParams({ q: "  alex ", role: "", status: "", page: 1 })).toEqual({ q: "alex" })
  })

  it("writes the page only after the first", () => {
    expect(toAccountSearchParams({ q: "", role: "", status: "", page: 2 })).toEqual({ page: "2" })
    expect(Object.keys(toAccountSearchParams({ q: "", role: "", status: "", page: 1 }))).not.toContain("page")
  })

  it("is read back as what it was written from", () => {
    const params = { q: "alex", role: "AGENT", status: "ACTIVE", page: 4 }

    expect(read(new URLSearchParams(toAccountSearchParams(params)).toString())).toEqual(params)
  })
})
