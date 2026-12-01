import { describe, it, expect } from "@jest/globals"
import {
  KEEP_AGENCY,
  addArea,
  canEditProfile,
  hasChanges,
  removeArea,
  serverFieldErrors,
  toProfileForm,
  toUpdateBody,
  validateAgency,
  validateProfile,
  type AgencyChange,
  type ProfileForm,
} from "@/utils/agentProfileForm"
import type { OwnAgentProfileDTO } from "@/store/agentProfileRequests"
import { agentProfileEditConstants as E } from "@/common/constants"

const PROFILE: OwnAgentProfileDTO = {
  agentId: 5,
  name: "Alex Agent",
  email: "login@example.com",
  phone: "0400 123 456",
  contactEmail: "contact@example.com",
  bio: "Hello",
  profileImage: "https://example.com/a.jpg",
  website: "https://agent.example.com",
  licenseNumber: "LIC-1",
  published: true,
  serviceAreas: ["Toowong", "4101"],
  agency: {
    agencyId: 7,
    name: "Riverside Realty",
    address: null,
    suburb: "West End",
    state: "QLD",
    postcode: "4101",
    phone: null,
    email: null,
    website: null,
  },
}

const FORM: ProfileForm = toProfileForm(PROFILE)

// The form with one box changed
const withField = (field: keyof ProfileForm, value: string | boolean | string[]): ProfileForm => ({
  ...FORM,
  [field]: value,
})

const NEW_AGENCY = { name: "Riverside Realty", suburb: "West End", state: "QLD", postcode: "4101" }
const asNew = (extra: Partial<typeof NEW_AGENCY> = {}): AgencyChange => ({
  kind: "new",
  agency: { ...NEW_AGENCY, ...extra },
})

const areas = (count: number) => Array.from({ length: count }, (_unused, index) => `Area ${index}`)

describe("canEditProfile", () => {
  it("is true for an agent", () => {
    expect(canEditProfile("AGENT")).toBe(true)
  })

  it.each(["USER", "ADMIN", ""])("is false for the role %j", (role) => {
    expect(canEditProfile(role)).toBe(false)
  })

  it.each([undefined, null])("is false when nobody is logged in (%s)", (role) => {
    expect(canEditProfile(role)).toBe(false)
  })
})

describe("toProfileForm", () => {
  it("copies what the profile has into the boxes", () => {
    expect(FORM).toEqual({
      name: "Alex Agent",
      phone: "0400 123 456",
      contactEmail: "contact@example.com",
      bio: "Hello",
      profileImage: "https://example.com/a.jpg",
      website: "https://agent.example.com",
      serviceAreas: ["Toowong", "4101"],
      published: true,
    })
  })

  it("makes an empty box of what the profile has not got", () => {
    const form = toProfileForm({
      ...PROFILE,
      phone: null,
      contactEmail: null,
      bio: null,
      profileImage: null,
      website: null,
      serviceAreas: [],
    })

    expect([form.phone, form.contactEmail, form.bio, form.profileImage, form.website]).toEqual(["", "", "", "", ""])
    expect(form.serviceAreas).toEqual([])
  })

  it("has these boxes and no others: not the login, not the license number, not the agency", () => {
    expect(Object.keys(FORM).sort()).toEqual([
      "bio",
      "contactEmail",
      "name",
      "phone",
      "profileImage",
      "published",
      "serviceAreas",
      "website",
    ])
  })

  it("makes a copy of the list of areas", () => {
    expect(FORM.serviceAreas).not.toBe(PROFILE.serviceAreas)
  })

  it("keeps published as it is", () => {
    expect(toProfileForm({ ...PROFILE, published: false }).published).toBe(false)
  })
})

describe("validateProfile: what is fine", () => {
  it("has no message for a profile as the server gave it", () => {
    expect(validateProfile(FORM)).toEqual({})
  })

  it("has no message when every box that may be empty is empty", () => {
    expect(
      validateProfile({ ...FORM, phone: "", contactEmail: "", bio: "", profileImage: "", website: "", serviceAreas: [] }),
    ).toEqual({})
  })

  it("has no message for boxes that hold only space: they are empty too", () => {
    expect(
      validateProfile({ ...FORM, phone: "  ", contactEmail: " ", bio: "   ", profileImage: " ", website: "  " }),
    ).toEqual({})
  })
})

describe("validateProfile: the name", () => {
  it.each(["", "   ", "a".repeat(E.NAME_MAX_LENGTH + 1)])("says what a name must be for %j", (name) => {
    expect(validateProfile(withField("name", name)).name).toBe(E.NAME_ERROR)
  })

  it("accepts a name of the longest length", () => {
    expect(validateProfile(withField("name", "a".repeat(E.NAME_MAX_LENGTH))).name).toBeUndefined()
  })

  it("does not count the space at the ends", () => {
    expect(validateProfile(withField("name", ` ${"a".repeat(E.NAME_MAX_LENGTH)} `)).name).toBeUndefined()
  })
})

describe("validateProfile: the phone and the contact e-mail", () => {
  it("accepts a phone with a country code, brackets and hyphens", () => {
    expect(validateProfile(withField("phone", "+61 (400) 000-000")).phone).toBeUndefined()
  })

  it.each(["abc", "123", "0".repeat(31), "0400 000 000 ext"])("says what a phone must be for %j", (phone) => {
    expect(validateProfile(withField("phone", phone)).phone).toBe(E.PHONE_ERROR)
  })

  it.each(["not-an-email", "a@", "@b.com", "a b@c.com", "a@b"])("says what an e-mail must be for %j", (value) => {
    expect(validateProfile(withField("contactEmail", value)).contactEmail).toBe(E.EMAIL_ERROR)
  })

  it("says what an e-mail must be when it is too long", () => {
    expect(validateProfile(withField("contactEmail", `${"a".repeat(E.EMAIL_MAX_LENGTH)}@example.com`)).contactEmail).toBe(
      E.EMAIL_ERROR,
    )
  })
})

describe("validateProfile: the bio", () => {
  it("accepts a bio of the longest length", () => {
    expect(validateProfile(withField("bio", "a".repeat(E.BIO_MAX_LENGTH))).bio).toBeUndefined()
  })

  it("says what a bio must be when it is too long", () => {
    expect(validateProfile(withField("bio", "a".repeat(E.BIO_MAX_LENGTH + 1))).bio).toBe(E.BIO_ERROR)
  })
})

describe.each(["profileImage", "website"] as const)("validateProfile: %s", (field) => {
  it.each(["https://example.com/x?y=1", "http://example.com"])("accepts %j", (value) => {
    expect(validateProfile(withField(field, value))[field]).toBeUndefined()
  })

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,hi",
    "ftp://example.com/file",
    "example.com",
    "//example.com",
    "https://",
  ])("says what a link must be for %j", (value) => {
    expect(validateProfile(withField(field, value))[field]).toBe(E.LINK_ERROR)
  })

  it("says what a link must be when it is too long", () => {
    expect(validateProfile(withField(field, `https://example.com/${"a".repeat(E.LINK_MAX_LENGTH)}`))[field]).toBe(
      E.LINK_ERROR,
    )
  })
})

describe("validateProfile: the areas", () => {
  it("accepts the largest number of areas", () => {
    expect(validateProfile(withField("serviceAreas", areas(E.AREAS_MAX))).serviceAreas).toBeUndefined()
  })

  it("says what the areas must be when there are too many", () => {
    expect(validateProfile(withField("serviceAreas", areas(E.AREAS_MAX + 1))).serviceAreas).toBe(E.AREAS_ERROR)
  })

  // Each row is a label and the whole list (a row that held the list itself would be spread into several arguments)
  it.each([
    ["a suburb of one letter", ["w"]],
    ["three digits", ["410"]],
    ["an empty text", [""]],
    ["one that is fine and one that is not", ["Toowong", "x"]],
  ])("says what the areas must be for %s", (_label, list) => {
    expect(validateProfile(withField("serviceAreas", list)).serviceAreas).toBe(E.AREAS_ERROR)
  })

  it("does not change the form that it was given", () => {
    const form = withField("serviceAreas", ["w"])

    validateProfile(form)

    expect(form.serviceAreas).toEqual(["w"])
  })
})

describe("validateProfile: several at once", () => {
  it("has a message for each field that is wrong, and for no other", () => {
    const errors = validateProfile({ ...FORM, name: "", phone: "abc", website: "javascript:alert(1)" })

    expect(Object.keys(errors).sort()).toEqual(["name", "phone", "website"])
  })
})

describe("validateAgency", () => {
  it.each([KEEP_AGENCY, { kind: "existing", agencyId: 7 } as AgencyChange])("has nothing to say for %j", (change) => {
    expect(validateAgency(change)).toBeNull()
  })

  it("has nothing to say for a new agency that has all four", () => {
    expect(validateAgency(asNew())).toBeNull()
  })

  it("accepts the state in small letters and the space around the texts", () => {
    expect(validateAgency(asNew({ name: " Riverside ", suburb: " West End ", state: " qld ", postcode: " 4101 " }))).toBeNull()
  })

  it.each(["", "   ", "a".repeat(E.AGENCY_NAME_MAX_LENGTH + 1)])("says what a name must be for %j", (name) => {
    expect(validateAgency(asNew({ name }))).toBe(E.AGENCY_NAME_ERROR)
  })

  it.each(["", "  ", "a".repeat(E.AGENCY_SUBURB_MAX_LENGTH + 1)])("says what a suburb must be for %j", (suburb) => {
    expect(validateAgency(asNew({ suburb }))).toBe(E.AGENCY_SUBURB_ERROR)
  })

  it.each(["", "XX", "Queensland"])("says what a state must be for %j", (state) => {
    expect(validateAgency(asNew({ state }))).toBe(E.AGENCY_STATE_ERROR)
  })

  it.each(["", "41", "abcd", "41011"])("says what a postcode must be for %j", (postcode) => {
    expect(validateAgency(asNew({ postcode }))).toBe(E.AGENCY_POSTCODE_ERROR)
  })
})

describe("toUpdateBody", () => {
  it("sends all eight fields, and no agency, when the agency stays", () => {
    const body = toUpdateBody(FORM, KEEP_AGENCY)

    expect(Object.keys(body).sort()).toEqual([
      "bio",
      "contactEmail",
      "name",
      "phone",
      "profileImage",
      "published",
      "serviceAreas",
      "website",
    ])
  })

  it("sends what the form holds", () => {
    expect(toUpdateBody(FORM, KEEP_AGENCY)).toEqual({
      name: "Alex Agent",
      phone: "0400 123 456",
      contactEmail: "contact@example.com",
      bio: "Hello",
      profileImage: "https://example.com/a.jpg",
      website: "https://agent.example.com",
      serviceAreas: ["Toowong", "4101"],
      published: true,
    })
  })

  it("takes the space away from the ends of the texts", () => {
    const body = toUpdateBody(
      { ...FORM, name: "  Alex  ", phone: " 0400 123 456 ", bio: " Hello ", website: " https://agent.example.com " },
      KEEP_AGENCY,
    )

    expect([body.name, body.phone, body.bio, body.website]).toEqual([
      "Alex",
      "0400 123 456",
      "Hello",
      "https://agent.example.com",
    ])
  })

  it("sends null for a box that is empty or holds only space, so that the field is emptied", () => {
    const body = toUpdateBody(
      { ...FORM, phone: "", contactEmail: "  ", bio: "", profileImage: " ", website: "" },
      KEEP_AGENCY,
    )

    expect([body.phone, body.contactEmail, body.bio, body.profileImage, body.website]).toEqual([
      null,
      null,
      null,
      null,
      null,
    ])
  })

  it("sends an empty list of areas as an empty list", () => {
    expect(toUpdateBody(withField("serviceAreas", []), KEEP_AGENCY).serviceAreas).toEqual([])
  })

  it("sends published = false as false", () => {
    expect(toUpdateBody(withField("published", false), KEEP_AGENCY).published).toBe(false)
  })

  it("sends a copy of the list of areas", () => {
    expect(toUpdateBody(FORM, KEEP_AGENCY).serviceAreas).not.toBe(FORM.serviceAreas)
  })

  it("sends the id of the agency to move to, and no new agency", () => {
    const body = toUpdateBody(FORM, { kind: "existing", agencyId: 9 })

    expect(body.agencyId).toBe(9)
    expect(Object.keys(body)).not.toContain("agency")
  })

  it("sends a new agency, with the texts cleaned and the state in capitals, and no id", () => {
    const body = toUpdateBody(FORM, asNew({ name: " Riverside Realty ", state: " qld ", postcode: " 4101 " }))

    expect(body.agency).toEqual({ name: "Riverside Realty", suburb: "West End", state: "QLD", postcode: "4101" })
    expect(Object.keys(body)).not.toContain("agencyId")
  })
})

describe("addArea", () => {
  it("adds an area at the end", () => {
    expect(addArea(["Toowong"], "4101")).toEqual({ list: ["Toowong", "4101"], error: null })
  })

  it("reads the text the way the search does: one space between the words, the capitals as they were typed", () => {
    expect(addArea([], "  West   End ")).toEqual({ list: ["West End"], error: null })
  })

  it.each(["", "w", "410", "41011"])("says what an area must be for %j, and leaves the list as it was", (text) => {
    const list = ["Toowong"]
    const result = addArea(list, text)

    expect(result.error).toBe(E.AREA_INVALID)
    expect(result.list).toBe(list)
  })

  it("says so when the area is already there, whatever the capitals", () => {
    const list = ["Toowong"]
    const result = addArea(list, "  TOOWONG ")

    expect(result.error).toBe(E.AREA_DUPLICATE)
    expect(result.list).toBe(list)
  })

  it("adds the last area that fits", () => {
    const result = addArea(areas(E.AREAS_MAX - 1), "Toowong")

    expect(result.error).toBeNull()
    expect(result.list).toHaveLength(E.AREAS_MAX)
  })

  it("says so when the list is full, and leaves it as it was", () => {
    const list = areas(E.AREAS_MAX)
    const result = addArea(list, "Toowong")

    expect(result.error).toBe(E.AREAS_FULL)
    expect(result.list).toBe(list)
  })

  it("does not change the list that it was given", () => {
    const list = ["Toowong"]

    addArea(list, "4101")

    expect(list).toEqual(["Toowong"])
  })
})

describe("removeArea", () => {
  it("takes the area out and keeps the order of the others", () => {
    expect(removeArea(["Toowong", "4101", "West End"], "4101")).toEqual(["Toowong", "West End"])
  })

  it("leaves the list as it is when the area is not there", () => {
    expect(removeArea(["Toowong"], "4101")).toEqual(["Toowong"])
  })

  it("does not change the list that it was given", () => {
    const list = ["Toowong", "4101"]

    removeArea(list, "4101")

    expect(list).toEqual(["Toowong", "4101"])
  })
})

describe("hasChanges", () => {
  it("is false when nothing was changed", () => {
    expect(hasChanges(FORM, FORM, KEEP_AGENCY)).toBe(false)
  })

  it("is false when only the space at the ends was changed", () => {
    expect(hasChanges({ ...FORM, name: "Alex Agent ", bio: " Hello" }, FORM, KEEP_AGENCY)).toBe(false)
  })

  it.each([
    ["name", "Another Name"],
    ["phone", "0400 999 999"],
    ["contactEmail", "other@example.com"],
    ["bio", "Another bio"],
    ["profileImage", "https://example.com/b.jpg"],
    ["website", "https://other.example.com"],
    ["published", false],
  ] as const)("is true when %s was changed", (field, value) => {
    expect(hasChanges(withField(field, value), FORM, KEEP_AGENCY)).toBe(true)
  })

  it("is true when an area was added, taken away or moved", () => {
    expect(hasChanges(withField("serviceAreas", ["Toowong", "4101", "West End"]), FORM, KEEP_AGENCY)).toBe(true)
    expect(hasChanges(withField("serviceAreas", ["Toowong"]), FORM, KEEP_AGENCY)).toBe(true)
    expect(hasChanges(withField("serviceAreas", ["4101", "Toowong"]), FORM, KEEP_AGENCY)).toBe(true)
  })

  it("is true when the agency is to change, even if every box is as it was", () => {
    expect(hasChanges(FORM, FORM, { kind: "existing", agencyId: 9 })).toBe(true)
    expect(hasChanges(FORM, FORM, asNew())).toBe(true)
  })
})

describe("serverFieldErrors", () => {
  const bad = (errors: unknown) => ({ status: 400, data: { message: "Validation failed", errors } })

  it("reads the first message of each field", () => {
    expect(serverFieldErrors(bad({ name: ["Too short", "Another"], phone: ["Not a phone"] }))).toEqual({
      name: "Too short",
      phone: "Not a phone",
    })
  })

  it.each([
    "name",
    "phone",
    "contactEmail",
    "bio",
    "profileImage",
    "website",
    "serviceAreas",
    "published",
  ])("reads the message of %s", (field) => {
    expect(serverFieldErrors(bad({ [field]: ["Wrong"] }))).toEqual({ [field]: "Wrong" })
  })

  it("puts what is said about the id of the agency and about a new agency under the agency", () => {
    expect(serverFieldErrors(bad({ agencyId: ["Give one"] }))).toEqual({ agency: "Give one" })
    expect(serverFieldErrors(bad({ agency: ["Wrong"] }))).toEqual({ agency: "Wrong" })
  })

  it("takes what is said about the id of the agency before what is said about a new agency", () => {
    expect(serverFieldErrors(bad({ agencyId: ["By id"], agency: ["By agency"] }))).toEqual({ agency: "By id" })
  })

  it("leaves out a field that is not on the form", () => {
    expect(serverFieldErrors(bad({ role: ["Wrong"], name: ["Wrong"] }))).toEqual({ name: "Wrong" })
  })

  it("leaves out a message that is not a list of texts", () => {
    expect(serverFieldErrors(bad({ name: "Wrong", phone: [], bio: [5] }))).toEqual({})
  })

  it.each([
    ["no error", undefined],
    ["null", null],
    ["a text", "boom"],
    ["an error with no data", { status: 500 }],
    ["an error with data that has no errors", { status: 500, data: { message: "boom" } }],
    ["errors that are not an object", { status: 400, data: { errors: "x" } }],
  ])("is empty for %s", (_label, error) => {
    expect(serverFieldErrors(error)).toEqual({})
  })
})
