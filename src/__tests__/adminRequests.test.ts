import { describe, it, expect } from "@jest/globals"
import {
  accountListRequest,
  adminAgentRequest,
  deleteAccountRequest,
  updateAccountRequest,
  updateAdminAgentRequest,
  type UpdateAdminAgentBody,
} from "@/store/adminRequests"

describe("accountListRequest", () => {
  it("asks for the page and the page size only when there is no search and no filter", () => {
    expect(accountListRequest({ q: "", role: "", status: "", page: 1 })).toEqual({
      url: "/admin/accounts",
      params: { page: 1, pageSize: 20 },
    })
  })

  it("adds the search without the space around it", () => {
    expect(accountListRequest({ q: "  alex ", role: "", status: "", page: 1 }).params).toEqual({
      q: "alex",
      page: 1,
      pageSize: 20,
    })
  })

  it("leaves a search that is only space out", () => {
    expect(Object.keys(accountListRequest({ q: "   ", role: "", status: "", page: 1 }).params)).not.toContain("q")
  })

  it("adds the kind and the status when they are chosen, and leaves them out when they are not", () => {
    const chosen = accountListRequest({ q: "", role: "AGENT", status: "DISABLED", page: 1 }).params
    const any = accountListRequest({ q: "", role: "", status: "", page: 1 }).params

    expect(chosen).toEqual({ role: "AGENT", status: "DISABLED", page: 1, pageSize: 20 })
    expect(Object.keys(any).sort()).toEqual(["page", "pageSize"])
  })

  it("asks for the page that it is given", () => {
    expect(accountListRequest({ q: "", role: "", status: "", page: 3 }).params.page).toBe(3)
  })

  it("asks for everything at once", () => {
    expect(accountListRequest({ q: "alex", role: "USER", status: "ACTIVE", page: 2 }).params).toEqual({
      q: "alex",
      role: "USER",
      status: "ACTIVE",
      page: 2,
      pageSize: 20,
    })
  })
})

describe("updateAccountRequest", () => {
  it("is a PUT to the account with the body that it was given", () => {
    const body = { name: "Blair", phone: null }

    expect(updateAccountRequest(12, body)).toEqual({ url: "/admin/accounts/12", method: "PUT", body })
  })
})

describe("deleteAccountRequest", () => {
  it("is a DELETE of the account, with no body", () => {
    const request = deleteAccountRequest(12)

    expect(request).toEqual({ url: "/admin/accounts/12", method: "DELETE" })
    expect(Object.keys(request)).not.toContain("body")
  })
})

describe("the requests about an agent", () => {
  it("reads the agent at the address of the agent", () => {
    expect(adminAgentRequest(5)).toBe("/admin/agents/5")
  })

  it("is a PUT to the agent with the body that it was given", () => {
    const body: UpdateAdminAgentBody = {
      name: "Alex",
      phone: null,
      contactEmail: null,
      bio: null,
      profileImage: null,
      website: null,
      serviceAreas: [],
      published: true,
      licenseNumber: "LIC-1",
    }

    expect(updateAdminAgentRequest(5, body)).toEqual({ url: "/admin/agents/5", method: "PUT", body })
  })
})
