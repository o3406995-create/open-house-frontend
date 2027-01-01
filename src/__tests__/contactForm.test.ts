import { describe, it, expect } from "@jest/globals"
import { ApiError } from "@/api/client"
import { contactUsConstants as C } from "@/common/constants"
import {
  messageLength,
  sendErrorMessage,
  serverContactErrors,
  toContactRequest,
  validateContact,
} from "@/utils/contactForm"

const VALID = { name: "Sam", email: "sam@example.com", message: "Hello" }

describe("validateContact", () => {
  it("finds nothing wrong with a name, an address and a message", () => {
    expect(validateContact(VALID)).toEqual({})
  })

  it("asks for every field that is empty, or only spaces", () => {
    expect(validateContact({ name: "", email: "  ", message: "\n  " })).toEqual({
      name: C.NAME_REQUIRED,
      email: C.EMAIL_REQUIRED,
      message: C.MESSAGE_REQUIRED,
    })
  })

  it.each(["nope", "a@b", "a b@example.com", "@example.com"])("does not take %j as an address", (email) => {
    expect(validateContact({ ...VALID, email })).toEqual({ email: C.EMAIL_INVALID })
  })

  it("keeps the name and the message within the limits that the server has, counted without the spaces at the ends", () => {
    expect(validateContact({ ...VALID, name: `  ${"a".repeat(C.NAME_MAX_LENGTH)}  ` })).toEqual({})
    expect(validateContact({ ...VALID, name: "a".repeat(C.NAME_MAX_LENGTH + 1) })).toEqual({ name: C.NAME_TOO_LONG })
    expect(validateContact({ ...VALID, message: `${"a".repeat(C.MESSAGE_MAX_LENGTH)}   ` })).toEqual({})
    expect(validateContact({ ...VALID, message: "a".repeat(C.MESSAGE_MAX_LENGTH + 1) })).toEqual({
      message: C.MESSAGE_TOO_LONG,
    })
  })
})

describe("messageLength and toContactRequest", () => {
  it("count and send the text without the spaces at its ends", () => {
    expect(messageLength("  hi there \n")).toBe(8)
    expect(toContactRequest({ name: " Sam ", email: " sam@example.com ", message: "  Hello\nthere \n" })).toEqual({
      name: "Sam",
      email: "sam@example.com",
      message: "Hello\nthere",
    })
  })
})

describe("serverContactErrors", () => {
  it("takes the first message of each field that a 400 names", () => {
    const error = new ApiError(400, "Validation failed", {
      message: "Validation failed",
      errors: { email: ["Invalid email address", "second"], message: ["Message is required"], other: ["x"] },
    })

    expect(serverContactErrors(error)).toEqual({ email: "Invalid email address", message: "Message is required" })
  })

  it.each([
    ["a 400 with no fields", new ApiError(400, "Bad request.", { message: "Bad request." })],
    ["a 400 with no body", new ApiError(400, "Bad request.", null)],
    ["another status", new ApiError(429, "Too many", { message: "Too many", errors: { name: ["x"] } })],
    ["an error that is not from the server", new TypeError("Failed to fetch")],
    ["something that is not an error", "oops"],
  ])("gives nothing for %s", (_label, error) => {
    expect(serverContactErrors(error)).toEqual({})
  })
})

describe("sendErrorMessage", () => {
  it("says that there were too many messages for a 429", () => {
    expect(sendErrorMessage(new ApiError(429, "x", null))).toBe(C.ERROR_TOO_MANY)
  })

  it.each([502, 503, 504])("says that messages cannot be sent now for a %i", (status) => {
    expect(sendErrorMessage(new ApiError(status, "x", null))).toBe(C.ERROR_UNAVAILABLE)
  })

  it.each([400, 404, 500])("gives the general message for a %i", (status) => {
    expect(sendErrorMessage(new ApiError(status, "x", null))).toBe(C.ERROR_GENERIC)
  })

  it("says that the server could not be reached when there was no answer", () => {
    expect(sendErrorMessage(new TypeError("Failed to fetch"))).toBe(C.ERROR_NETWORK)
  })

  it("never shows the text that the server sent", () => {
    expect(sendErrorMessage(new ApiError(502, "secret detail", { message: "secret detail" }))).not.toContain("secret")
  })
})
