import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import ProfileEditor from "@/components/agentProfile/profileEditor"
import type { OwnAgentProfileDTO, UpdateProfileBody } from "@/store/agentProfileRequests"
import { agentDirectoryConstants as D, agentProfileEditConstants as E } from "@/common/constants"

// The requests, the store and the action that stores the user are replaced with fakes: what is checked is what the form
// shows, what it sends and what it does with the answers.
const mockUpdate = jest.fn<(body: UpdateProfileBody) => { unwrap: () => Promise<unknown> }>()
const mockDispatch = jest.fn<(action: unknown) => void>()
const mockUser = jest.fn<() => { user_id: number; name: string; role: string } | null>()
const mockSaving = jest.fn<() => boolean>()
const mockAgencies = jest.fn<(args: unknown, options: unknown) => unknown>()

jest.mock("@/store/agentProfileApi", () => ({
  useUpdateOwnProfileMutation: () => [(body: UpdateProfileBody) => mockUpdate(body), { isLoading: mockSaving() }],
}))

jest.mock("@/store/agentDirectoryApi", () => ({
  useGetAgenciesQuery: (args: unknown, options: unknown) => mockAgencies(args, options),
}))

jest.mock("@/store/hooks", () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (select: (state: unknown) => unknown) => select({ auth: { user: mockUser() } }),
}))

jest.mock("@/store/authSlice", () => ({
  setUser: (user: unknown) => ({ type: "test/setUser", payload: user }),
}))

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

// What is sent when nothing but the name is changed
const FULL_BODY: UpdateProfileBody = {
  name: "Alex Agent",
  phone: "0400 123 456",
  contactEmail: "contact@example.com",
  bio: "Hello",
  profileImage: "https://example.com/a.jpg",
  website: "https://agent.example.com",
  serviceAreas: ["Toowong", "4101"],
  published: true,
}

const answers = (profile: OwnAgentProfileDTO) => ({ unwrap: () => Promise.resolve(profile as unknown) })

beforeEach(() => {
  mockUpdate.mockReset()
  mockDispatch.mockReset()
  mockUser.mockReset()
  mockSaving.mockReset()
  mockAgencies.mockReset()
  mockUpdate.mockReturnValue(answers(PROFILE))
  mockUser.mockReturnValue({ user_id: 1, name: "Alex Agent", role: "AGENT" })
  mockSaving.mockReturnValue(false)
  mockAgencies.mockReturnValue({ data: undefined, error: undefined, isLoading: false, refetch: () => undefined })
})

function show(profile: OwnAgentProfileDTO = PROFILE) {
  return render(
    <MemoryRouter>
      <ProfileEditor profile={profile} />
    </MemoryRouter>,
  )
}

const field = (label: string) => screen.getByLabelText(label)
const saveButton = () => screen.getByRole("button", { name: E.SAVE })
const published = () => screen.getByRole("checkbox", { name: E.PUBLISHED_LABEL })

// Replaces what a box holds
async function retype(label: string, text: string) {
  await userEvent.clear(field(label))
  if (text !== "") await userEvent.type(field(label), text)
}

describe("ProfileEditor: what it shows", () => {
  it("shows the login e-mail and the license number, and lets nobody change them", () => {
    show()

    expect(field(E.LOGIN_EMAIL_LABEL)).toHaveValue("login@example.com")
    expect(field(E.LOGIN_EMAIL_LABEL)).toHaveAttribute("readonly")
    expect(field(E.LICENSE_LABEL)).toHaveValue("LIC-1")
    expect(field(E.LICENSE_LABEL)).toHaveAttribute("readonly")
  })

  it("fills the boxes with what the profile has", () => {
    show()

    expect(field(E.NAME_LABEL)).toHaveValue("Alex Agent")
    expect(field(E.PHONE_LABEL)).toHaveValue("0400 123 456")
    expect(field(E.CONTACT_EMAIL_LABEL)).toHaveValue("contact@example.com")
    expect(field(E.BIO_LABEL)).toHaveValue("Hello")
    expect(field(E.IMAGE_LABEL)).toHaveValue("https://example.com/a.jpg")
    expect(field(E.WEBSITE_LABEL)).toHaveValue("https://agent.example.com")
  })

  it("leaves a box empty for what the profile has not got", () => {
    show({ ...PROFILE, phone: null, contactEmail: null, bio: null, profileImage: null, website: null })

    expect(field(E.PHONE_LABEL)).toHaveValue("")
    expect(field(E.CONTACT_EMAIL_LABEL)).toHaveValue("")
    expect(field(E.BIO_LABEL)).toHaveValue("")
    expect(field(E.IMAGE_LABEL)).toHaveValue("")
    expect(field(E.WEBSITE_LABEL)).toHaveValue("")
  })

  it("lists the areas of the profile", () => {
    show()

    const list = screen.getByRole("list", { name: E.AREAS_LIST_LABEL })

    expect(list).toHaveTextContent("Toowong")
    expect(list).toHaveTextContent("4101")
  })

  it("shows the agency that the agent works at, and a way to change it", () => {
    show()

    expect(screen.getByText("Riverside Realty")).toBeInTheDocument()
    expect(screen.getByText("West End QLD 4101")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: E.AGENCY_CHANGE })).toBeInTheDocument()
  })

  it("has the switch on, and says what it means when it is turned off", async () => {
    show()

    expect(published()).toBeChecked()
    expect(screen.getByText(E.PUBLISHED_ON)).toBeInTheDocument()

    await userEvent.click(published())

    expect(published()).not.toBeChecked()
    expect(screen.getByText(E.PUBLISHED_OFF)).toBeInTheDocument()
  })

  it("links to the public profile when the profile is published", () => {
    show()

    expect(screen.getByRole("link", { name: E.VIEW_PUBLIC })).toHaveAttribute("href", D.DETAIL_ROUTE(5))
  })

  it("has no link to the public profile when the profile is not published", () => {
    show({ ...PROFILE, published: false })

    expect(screen.queryByRole("link", { name: E.VIEW_PUBLIC })).not.toBeInTheDocument()
  })
})

describe("ProfileEditor: what it sends", () => {
  it("keeps the save button off while nothing was changed", () => {
    show()

    expect(saveButton()).toBeDisabled()
  })

  it("turns the save button on when a box was changed", async () => {
    show()

    await retype(E.NAME_LABEL, "Blair Agent")

    expect(saveButton()).toBeEnabled()
  })

  it("sends the whole profile, with the change, when the agent saves", async () => {
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate).toHaveBeenCalledTimes(1)
    expect(mockUpdate).toHaveBeenCalledWith({ ...FULL_BODY, name: "Blair Agent" })
  })

  it("sends null for a box that was emptied", async () => {
    show()

    await retype(E.PHONE_LABEL, "")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate.mock.calls[0]?.[0]).toMatchObject({ phone: null })
  })

  it("sends nothing, and says which box is wrong, when the name is empty", async () => {
    show()

    await retype(E.NAME_LABEL, "")
    await userEvent.click(saveButton())

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.getByRole("alert")).toHaveTextContent(E.CHECK_FIELDS)
    expect(screen.getByText(E.NAME_ERROR)).toBeInTheDocument()
  })

  it("sends nothing when the website is a javascript: address, and says what a link must be", async () => {
    show()

    await retype(E.WEBSITE_LABEL, "javascript:alert(1)")
    await userEvent.click(saveButton())

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.getByText(E.LINK_ERROR)).toBeInTheDocument()
  })
})

const rejects = (error: unknown) => ({ unwrap: () => Promise.reject(error) })
const serverSays = (status: number, errors?: Record<string, string[]>) =>
  rejects({ status, data: { message: "Validation failed", ...(errors ? { errors } : {}) } })

const FOUND = {
  agencies: [
    {
      agencyId: 8,
      name: "Another Realty",
      address: null,
      suburb: "Toowong",
      state: "QLD",
      postcode: "4066",
      phone: null,
      email: null,
      website: null,
      agentCount: 1,
    },
  ],
  total: 1,
  page: 1,
  pageSize: E.AGENCY_PAGE_SIZE,
}

// The search of agencies answers only once an area was searched
function findsAgencies() {
  mockAgencies.mockImplementation((_args, options) => ({
    data: (options as { skip?: boolean }).skip ? undefined : FOUND,
    error: undefined,
    isLoading: false,
    refetch: () => undefined,
  }))
}

async function openNewAgency() {
  await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHANGE }))
  await userEvent.click(screen.getByRole("checkbox", { name: E.AGENCY_NEW_TOGGLE }))
}

async function fillNewAgency() {
  await userEvent.type(screen.getByLabelText(E.AGENCY_NAME_LABEL), "Riverside Realty")
  await userEvent.type(screen.getByLabelText(E.AGENCY_SUBURB_LABEL), "West End")
  await userEvent.selectOptions(screen.getByLabelText(E.AGENCY_STATE_LABEL), "QLD")
  await userEvent.type(screen.getByLabelText(E.AGENCY_POSTCODE_LABEL), "4101")
}

describe("ProfileEditor: after the save", () => {
  it("says that the profile was saved, and has nothing left to save", async () => {
    mockUpdate.mockReturnValue(answers({ ...PROFILE, name: "Blair Agent" }))
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())

    expect(await screen.findByRole("status")).toHaveTextContent(E.SAVED)
    expect(saveButton()).toBeDisabled()
  })

  it("shows what the server answered, not what was typed", async () => {
    mockUpdate.mockReturnValue(answers({ ...PROFILE, phone: "0400 999 999" }))
    show()

    await retype(E.PHONE_LABEL, "0400 000 000")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(field(E.PHONE_LABEL)).toHaveValue("0400 999 999")
  })

  it("puts the new name into the store, for the navigation bar", async () => {
    mockUpdate.mockReturnValue(answers({ ...PROFILE, name: "Blair Agent" }))
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockDispatch).toHaveBeenCalledTimes(1)
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "test/setUser",
      payload: { user_id: 1, name: "Blair Agent", role: "AGENT" },
    })
  })

  it("stores nothing when there is no user in the store", async () => {
    mockUser.mockReturnValue(null)
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it("takes the message away when the agent changes something again", async () => {
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("status")
    await userEvent.type(field(E.NAME_LABEL), "x")

    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("shows that it is saving, and locks the button and the boxes, while the save goes on", () => {
    mockSaving.mockReturnValue(true)
    show()

    expect(screen.getByRole("button", { name: E.SAVING })).toBeDisabled()
    expect(field(E.NAME_LABEL)).toBeDisabled()
    expect(field(E.BIO_LABEL)).toBeDisabled()
    expect(published()).toBeDisabled()
    expect(screen.getByRole("button", { name: E.AGENCY_CHANGE })).toBeDisabled()
  })
})

describe("ProfileEditor: when the save fails", () => {
  it("shows what the server says at the box that it is about, and keeps what was typed", async () => {
    mockUpdate.mockReturnValue(serverSays(400, { phone: ["The server does not like this phone"] }))
    show()

    await retype(E.PHONE_LABEL, "0400 000 000")
    await userEvent.click(saveButton())

    expect(await screen.findByText("The server does not like this phone")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent(E.CHECK_FIELDS)
    expect(field(E.PHONE_LABEL)).toHaveValue("0400 000 000")
  })

  it("says that it could not save when the server refuses with no field named", async () => {
    mockUpdate.mockReturnValue(serverSays(400))
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())

    expect(await screen.findByRole("alert")).toHaveTextContent(E.SAVE_ERROR)
  })

  it("says to try again when the profile was changed at the same time, and keeps what was typed", async () => {
    mockUpdate.mockReturnValue(serverSays(409))
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())

    expect(await screen.findByRole("alert")).toHaveTextContent(E.CONFLICT)
    expect(field(E.NAME_LABEL)).toHaveValue("Blair Agent")
  })

  it("says that the agency does not exist any more when the server answers 404", async () => {
    mockUpdate.mockReturnValue(serverSays(404))
    show()

    await openNewAgency()
    await fillNewAgency()
    await userEvent.click(saveButton())

    expect(await screen.findByText(E.AGENCY_NOT_FOUND)).toBeInTheDocument()
  })

  it.each([500, "FETCH_ERROR"])("says that it could not save for the failure %j", async (status) => {
    mockUpdate.mockReturnValue(rejects({ status }))
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())

    expect(await screen.findByRole("alert")).toHaveTextContent(E.SAVE_ERROR)
    expect(field(E.NAME_LABEL)).toHaveValue("Blair Agent")
  })

  it("does not touch the name in the store after a failure", async () => {
    mockUpdate.mockReturnValue(serverSays(500))
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("alert")

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it("takes the message about a box away when the agent types in it", async () => {
    show()

    await retype(E.NAME_LABEL, "")
    await userEvent.click(saveButton())
    expect(screen.getByText(E.NAME_ERROR)).toBeInTheDocument()

    await userEvent.type(field(E.NAME_LABEL), "A")

    expect(screen.queryByText(E.NAME_ERROR)).not.toBeInTheDocument()
  })
})

describe("ProfileEditor: the areas and the agency", () => {
  it("sends the areas as they are after one was added", async () => {
    show()

    await userEvent.type(screen.getByRole("textbox", { name: E.AREA_INPUT_LABEL }), "West End")
    await userEvent.click(screen.getByRole("button", { name: E.AREA_ADD }))
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate).toHaveBeenCalledWith({ ...FULL_BODY, serviceAreas: ["Toowong", "4101", "West End"] })
  })

  it("sends the id of the agency that was chosen, and shows the new agency after the save", async () => {
    findsAgencies()
    const moved = {
      ...PROFILE,
      agency: { ...PROFILE.agency, agencyId: 8, name: "Another Realty", suburb: "Toowong", postcode: "4066" },
    }
    mockUpdate.mockReturnValue(answers(moved))
    show()

    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHANGE }))
    await userEvent.type(screen.getByRole("textbox", { name: E.AGENCY_SEARCH_LABEL }), "4066")
    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_SEARCH_BUTTON }))
    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Another Realty") }))
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate).toHaveBeenCalledWith({ ...FULL_BODY, agencyId: 8 })
    expect(screen.getByText("Another Realty")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: E.AGENCY_CHANGE })).toBeInTheDocument()
  })

  it("sends a new agency, with the state in capitals, and no id", async () => {
    show()

    await openNewAgency()
    await fillNewAgency()
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate).toHaveBeenCalledWith({
      ...FULL_BODY,
      agency: { name: "Riverside Realty", suburb: "West End", state: "QLD", postcode: "4101" },
    })
  })

  it("sends nothing, and says what is wrong, when a new agency is not filled in", async () => {
    show()

    await openNewAgency()
    await userEvent.click(saveButton())

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.getByText(E.AGENCY_NAME_ERROR)).toBeInTheDocument()
  })
})

describe("ProfileEditor: the photo preview", () => {
  const photo = () => screen.getByRole("img", { name: D.AGENT_PHOTO_ALT("Alex Agent") })

  it("keeps the picture that there is while a new address is typed, and takes the new one when the box loses focus", async () => {
    show()

    await retype(E.IMAGE_LABEL, "https://example.com/b.jpg")
    expect(photo()).toHaveAttribute("src", "https://example.com/a.jpg")

    await userEvent.tab()

    expect(photo()).toHaveAttribute("src", "https://example.com/b.jpg")
  })

  it("shows the picture that the server answered after a save", async () => {
    mockUpdate.mockReturnValue(answers({ ...PROFILE, profileImage: "https://example.com/c.jpg" }))
    show()

    await retype(E.IMAGE_LABEL, "https://example.com/b.jpg")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(photo()).toHaveAttribute("src", "https://example.com/c.jpg")
  })
})

// An automated check of the form as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("ProfileEditor: accessibility", () => {
  it("has no accessibility violations with a profile", async () => {
    const { container } = show()

    expect(await a11yViolations(container)).toEqual([])
  })
})
