import { describe, it, expect } from "@jest/globals"
import {
  formatDate,
  hasAccountChanges,
  isAdmin,
  isEmailTaken,
  pageAfterRemoval,
  pageRange,
  roleLabel,
  serverAccountErrors,
  statusLabel,
  targetStatus,
  toAccountBody,
  toAccountForm,
  totalPages,
  validateAccount,
  type AccountForm,
} from "@/utils/adminAccounts"
import { adminConstants as A, agentProfileEditConstants as E } from "@/common/constants"

const FORM: AccountForm = { name: "Alex Agent", email: "alex@example.com", phone: "0400 000 000" }

describe("isAdmin", () => {
  it("is true for an administrator", () => {
    expect(isAdmin("ADMIN")).toBe(true)
  })

  it.each(["USER", "AGENT", "admin", " ADMIN", "", null, undefined])("is false for %j", (role) => {
    expect(isAdmin(role)).toBe(false)
  })
})

describe("the labels", () => {
  it("names the kinds and the states", () => {
    expect(roleLabel("USER")).toBe("User")
    expect(roleLabel("AGENT")).toBe("Agent")
    expect(statusLabel("ACTIVE")).toBe("Active")
    expect(statusLabel("DISABLED")).toBe("Disabled")
  })

  it("shows a word that it does not know as it is", () => {
    expect(roleLabel("OWNER")).toBe("OWNER")
    expect(statusLabel("PAUSED")).toBe("PAUSED")
  })
})

describe("targetStatus", () => {
  it("disables an account that is active", () => {
    expect(targetStatus("ACTIVE")).toBe("DISABLED")
  })

  it("enables an account that is disabled, and one whose state it does not know", () => {
    expect(targetStatus("DISABLED")).toBe("ACTIVE")
    expect(targetStatus("PAUSED")).toBe("ACTIVE")
  })
})

describe("the pages", () => {
  it.each([
    [0, 1],
    [1, 1],
    [20, 1],
    [21, 2],
    [41, 3],
  ])("has %i accounts on %i pages of 20", (total, pages) => {
    expect(totalPages(total, 20)).toBe(pages)
  })

  it("says where the page is", () => {
    expect(pageRange(1, 20, 0)).toEqual({ from: 0, to: 0 })
    expect(pageRange(1, 20, 5)).toEqual({ from: 1, to: 5 })
    expect(pageRange(2, 20, 45)).toEqual({ from: 21, to: 40 })
    expect(pageRange(3, 20, 45)).toEqual({ from: 41, to: 45 })
  })

  it("goes back a page when the last account of a page that is not the first was removed", () => {
    expect(pageAfterRemoval(3, 1)).toBe(2)
    expect(pageAfterRemoval(2, 1)).toBe(1)
  })

  it("stays on the page when it still has accounts, and on the first page", () => {
    expect(pageAfterRemoval(2, 2)).toBe(2)
    expect(pageAfterRemoval(1, 1)).toBe(1)
  })
})

describe("formatDate", () => {
  it("writes the day, in the time zone that it is given", () => {
    expect(formatDate("2026-12-02T03:04:05.000Z", "UTC")).toBe("2 Dec 2026")
  })

  it("takes the time zone into account: the same moment is the next day in Brisbane", () => {
    expect(formatDate("2026-12-02T20:00:00.000Z", "Australia/Brisbane")).toBe("3 Dec 2026")
  })

  it("answers an empty text for a date that is not one", () => {
    expect(formatDate("not a date")).toBe("")
    expect(formatDate("")).toBe("")
  })
})

describe("toAccountForm", () => {
  it("copies the name, the e-mail and the phone, with an empty text for a phone that is not there", () => {
    expect(toAccountForm({ name: "Alex", email: "alex@example.com", phone: null })).toEqual({
      name: "Alex",
      email: "alex@example.com",
      phone: "",
    })
    expect(toAccountForm({ name: "Alex", email: "alex@example.com", phone: "0400 000 000" }).phone).toBe("0400 000 000")
  })
})

describe("validateAccount", () => {
  it("has no message for an account that is fine", () => {
    expect(validateAccount(FORM)).toEqual({})
  })

  it("lets the phone be empty or only space", () => {
    expect(validateAccount({ ...FORM, phone: "" })).toEqual({})
    expect(validateAccount({ ...FORM, phone: "   " })).toEqual({})
  })

  it.each(["", "   "])("refuses the name %j", (name) => {
    expect(validateAccount({ ...FORM, name })).toEqual({ name: A.NAME_ERROR })
  })

  it("accepts the longest name, and refuses one that is longer", () => {
    expect(validateAccount({ ...FORM, name: "a".repeat(E.NAME_MAX_LENGTH) })).toEqual({})
    expect(validateAccount({ ...FORM, name: "a".repeat(E.NAME_MAX_LENGTH + 1) })).toEqual({ name: A.NAME_ERROR })
  })

  it.each(["", "not-an-email", "a@", "@b.com"])("refuses the e-mail %j", (email) => {
    expect(validateAccount({ ...FORM, email })).toEqual({ email: A.EMAIL_ERROR })
  })

  it("refuses an e-mail that is too long", () => {
    expect(validateAccount({ ...FORM, email: "a".repeat(E.EMAIL_MAX_LENGTH) + "@example.com" })).toEqual({
      email: A.EMAIL_ERROR,
    })
  })

  it.each(["abc", "123", "0".repeat(31)])("refuses the phone %j", (phone) => {
    expect(validateAccount({ ...FORM, phone })).toEqual({ phone: A.PHONE_ERROR })
  })

  it("names every field that is wrong, and no other", () => {
    expect(Object.keys(validateAccount({ name: "", email: "x", phone: "0400 000 000" })).sort()).toEqual(["email", "name"])
  })
})

describe("toAccountBody", () => {
  it("is empty when nothing changed", () => {
    expect(toAccountBody(FORM, FORM)).toEqual({})
  })

  it("holds only what changed, without the space at the ends", () => {
    expect(toAccountBody({ ...FORM, name: "  Blair  " }, FORM)).toEqual({ name: "Blair" })
    expect(toAccountBody({ ...FORM, email: " blair@example.com " }, FORM)).toEqual({ email: "blair@example.com" })
    expect(toAccountBody({ ...FORM, phone: "0400 111 222" }, FORM)).toEqual({ phone: "0400 111 222" })
  })

  it("does not send an e-mail that only changed in capitals", () => {
    expect(toAccountBody({ ...FORM, email: "ALEX@Example.com" }, FORM)).toEqual({})
  })

  it("empties the phone with null when the box was emptied", () => {
    expect(toAccountBody({ ...FORM, phone: "  " }, FORM)).toEqual({ phone: null })
  })

  it("does not send a phone that was empty and still is", () => {
    const original = { ...FORM, phone: "" }

    expect(toAccountBody({ ...original, phone: "   " }, original)).toEqual({})
  })

  it("holds everything that changed", () => {
    expect(toAccountBody({ name: "Blair", email: "blair@example.com", phone: "" }, FORM)).toEqual({
      name: "Blair",
      email: "blair@example.com",
      phone: null,
    })
  })

  it("never holds the status, the role or a password", () => {
    expect(Object.keys(toAccountBody({ name: "Blair", email: "blair@example.com", phone: "" }, FORM)).sort()).toEqual([
      "email",
      "name",
      "phone",
    ])
  })
})

describe("hasAccountChanges", () => {
  it("is false when nothing changed, and true when something did", () => {
    expect(hasAccountChanges(FORM, FORM)).toBe(false)
    expect(hasAccountChanges({ ...FORM, name: "Blair" }, FORM)).toBe(true)
  })
})

describe("isEmailTaken", () => {
  it("is true for the 409 that says that the e-mail belongs to another account", () => {
    expect(isEmailTaken({ status: 409, data: { message: "Email is already registered." } })).toBe(true)
  })

  it("is false for the 409 of a change at the same moment", () => {
    expect(isEmailTaken({ status: 409, data: { message: "The account was changed at the same time. Try again." } })).toBe(false)
  })

  it("is false for another status, and for something that is not an error", () => {
    expect(isEmailTaken({ status: 400, data: { message: "Email is already registered." } })).toBe(false)
    expect(isEmailTaken(undefined)).toBe(false)
    expect(isEmailTaken("boom")).toBe(false)
  })
})

describe("serverAccountErrors", () => {
  it("reads the first message of each field of the form", () => {
    const error = {
      status: 400,
      data: { message: "Validation failed", errors: { name: ["bad name"], email: ["bad e-mail", "x"], phone: ["bad phone"] } },
    }

    expect(serverAccountErrors(error)).toEqual({ name: "bad name", email: "bad e-mail", phone: "bad phone" })
  })

  it("leaves out a field that is not on the form", () => {
    expect(serverAccountErrors({ status: 400, data: { errors: { role: ["x"], body: ["y"] } } })).toEqual({})
  })

  it("answers nothing for something that is not a body of errors", () => {
    expect(serverAccountErrors(undefined)).toEqual({})
    expect(serverAccountErrors({ status: 500 })).toEqual({})
    expect(serverAccountErrors({ status: 400, data: { errors: { name: "not a list" } } })).toEqual({})
  })
})
