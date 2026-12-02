import { describe, it, expect } from "@jest/globals"
import { isAgentNotFound, parseAgentId, serverLicenseError, toAdminAgentBody, validateLicense } from "@/utils/adminAgent"
import { KEEP_AGENCY, toUpdateBody, type ProfileForm } from "@/utils/agentProfileForm"
import { adminConstants as A } from "@/common/constants"

const FORM: ProfileForm = {
  name: " Alex Agent ",
  phone: "",
  contactEmail: "contact@example.com",
  bio: "Hello",
  profileImage: "",
  website: "https://agent.example.com",
  serviceAreas: ["Toowong", "4101"],
  published: true,
}

describe("validateLicense", () => {
  it("has no message for a license number that is fine, with or without space around it", () => {
    expect(validateLicense("LIC-1")).toBeNull()
    expect(validateLicense("  LIC-1  ")).toBeNull()
  })

  it.each(["", "   "])("refuses the license number %j", (value) => {
    expect(validateLicense(value)).toBe(A.LICENSE_ERROR)
  })

  it("accepts the longest license number, and refuses one that is longer", () => {
    expect(validateLicense("a".repeat(A.LICENSE_MAX_LENGTH))).toBeNull()
    expect(validateLicense("a".repeat(A.LICENSE_MAX_LENGTH + 1))).toBe(A.LICENSE_ERROR)
  })
})

describe("toAdminAgentBody", () => {
  it("is the body of the agent itself, with the license number without the space around it", () => {
    expect(toAdminAgentBody(FORM, KEEP_AGENCY, " LIC-9 ")).toEqual({ ...toUpdateBody(FORM, KEEP_AGENCY), licenseNumber: "LIC-9" })
  })

  it("sends the whole profile: the name trimmed, null for a box that is empty", () => {
    const body = toAdminAgentBody(FORM, KEEP_AGENCY, "LIC-9")

    expect(body.name).toBe("Alex Agent")
    expect(body.phone).toBeNull()
    expect(body.profileImage).toBeNull()
    expect(body.serviceAreas).toEqual(["Toowong", "4101"])
    expect(body.published).toBe(true)
  })

  it("moves the agent to an agency that exists, or to a new one, and never both", () => {
    const existing = toAdminAgentBody(FORM, { kind: "existing", agencyId: 7 }, "LIC-9")
    const made = toAdminAgentBody(
      FORM,
      { kind: "new", agency: { name: " Riverside Realty ", suburb: "West End", state: "qld", postcode: "4101" } },
      "LIC-9",
    )

    expect(existing.agencyId).toBe(7)
    expect(Object.keys(existing)).not.toContain("agency")
    expect(made.agency).toEqual({ name: "Riverside Realty", suburb: "West End", state: "QLD", postcode: "4101" })
    expect(Object.keys(made)).not.toContain("agencyId")
  })

  it("keeps the agency when it is told to, and sends neither of the two", () => {
    const body = toAdminAgentBody(FORM, KEEP_AGENCY, "LIC-9")

    expect(Object.keys(body)).not.toContain("agencyId")
    expect(Object.keys(body)).not.toContain("agency")
  })

  it("never sends the e-mail of the account, the status, the role or a password", () => {
    const keys = Object.keys(toAdminAgentBody(FORM, KEEP_AGENCY, "LIC-9"))

    for (const key of ["email", "status", "role", "password"]) expect(keys).not.toContain(key)
  })
})

describe("serverLicenseError", () => {
  it("reads the first message about the license number", () => {
    expect(serverLicenseError({ status: 400, data: { errors: { licenseNumber: ["too long", "x"] } } })).toBe("too long")
  })

  it("answers null when the server says nothing about it, or the error is not a body of errors", () => {
    expect(serverLicenseError({ status: 400, data: { errors: { name: ["bad"] } } })).toBeNull()
    expect(serverLicenseError(undefined)).toBeNull()
    expect(serverLicenseError({ status: 500 })).toBeNull()
    expect(serverLicenseError({ status: 400, data: { errors: { licenseNumber: "not a list" } } })).toBeNull()
  })
})

describe("parseAgentId", () => {
  it.each([["1", 1], ["5", 5], ["2147483647", 2147483647]] as const)("reads %j as %i", (value, id) => {
    expect(parseAgentId(value)).toBe(id)
  })

  it.each([undefined, "", "0", "-1", "07", "1e2", "abc", "2147483648"])("reads %j as no id", (value) => {
    expect(parseAgentId(value)).toBeNull()
  })
})

describe("isAgentNotFound", () => {
  it("is true for the 404 that says that the agent was not found", () => {
    expect(isAgentNotFound({ status: 404, data: { message: "Agent not found" } })).toBe(true)
  })

  it("is false for the 404 about the agency that was asked for", () => {
    expect(isAgentNotFound({ status: 404, data: { message: "The agency does not exist." } })).toBe(false)
  })

  it("is false for another status, and for something that is not an error", () => {
    expect(isAgentNotFound({ status: 400, data: { message: "Agent not found" } })).toBe(false)
    expect(isAgentNotFound(undefined)).toBe(false)
    expect(isAgentNotFound("boom")).toBe(false)
  })
})
