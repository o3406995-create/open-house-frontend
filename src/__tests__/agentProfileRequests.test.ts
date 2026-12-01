import { describe, it, expect } from "@jest/globals"
import { ownProfileRequest, updateProfileRequest, type UpdateProfileBody } from "@/store/agentProfileRequests"

const BODY: UpdateProfileBody = {
  name: "Alex Agent",
  phone: null,
  contactEmail: null,
  bio: null,
  profileImage: null,
  website: null,
  serviceAreas: [],
  published: true,
}

describe("ownProfileRequest", () => {
  it("is the address of the profile of the agent that is logged in", () => {
    expect(ownProfileRequest()).toBe("/agent/profile")
  })
})

describe("updateProfileRequest", () => {
  it("replaces the profile at the same address, with the body that it was given", () => {
    expect(updateProfileRequest(BODY)).toEqual({ url: "/agent/profile", method: "PUT", body: BODY })
  })

  it("sends the body as it is: nothing is added or taken away", () => {
    expect(updateProfileRequest(BODY).body).toBe(BODY)
  })
})
