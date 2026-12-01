import { describe, it, expect } from "@jest/globals"
import { agenciesRequest, agentProfileRequest, agentsRequest } from "@/store/agentDirectoryRequests"

describe("agenciesRequest", () => {
  it("asks for the agencies, with the area and the page", () => {
    expect(agenciesRequest({ area: "4000", page: 2, pageSize: 10 })).toEqual({
      url: "/agencies",
      params: { area: "4000", page: 2, pageSize: 10 },
    })
  })

  it("passes a suburb as it is: the request encodes it", () => {
    expect(agenciesRequest({ area: "West End", page: 1, pageSize: 10 }).params.area).toBe("West End")
  })
})

describe("agentsRequest", () => {
  it("asks for the agents of an area, with no agency when there is none", () => {
    const request = agentsRequest({ area: "4000", agencyId: null, page: 1, pageSize: 10 })

    expect(request).toEqual({ url: "/agents", params: { area: "4000", page: 1, pageSize: 10 } })
    expect(Object.keys(request.params)).not.toContain("agencyId")
  })

  it("asks for the agents of one agency when there is one", () => {
    expect(agentsRequest({ area: "4000", agencyId: 7, page: 1, pageSize: 10 }).params).toEqual({
      area: "4000",
      agencyId: 7,
      page: 1,
      pageSize: 10,
    })
  })

  it("keeps the page and the page size when there is an agency", () => {
    const { params } = agentsRequest({ area: "4000", agencyId: 7, page: 3, pageSize: 5 })

    expect([params.page, params.pageSize]).toEqual([3, 5])
  })
})

describe("agentProfileRequest", () => {
  it("is the address of the profile with the id of the agent", () => {
    expect(agentProfileRequest(12)).toBe("/agents/12")
  })
})
