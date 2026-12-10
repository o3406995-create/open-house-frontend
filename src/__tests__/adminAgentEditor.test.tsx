import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import AdminAgentEditor from "@/components/admin/adminAgentEditor"
import type { AdminAgentDTO, UpdateAdminAgentBody } from "@/store/adminRequests"
import { adminConstants as A, agentDirectoryConstants as D, agentProfileEditConstants as E } from "@/common/constants"

type UpdateArg = { agentId: number; body: UpdateAdminAgentBody }

// The request and the picker's search are replaced with fakes (the real boxes, areas and picker are used): what is checked is
// what the form shows, what it sends and what it does with the answers.
const mockUpdate = jest.fn<(arg: UpdateArg) => { unwrap: () => Promise<unknown> }>()
const mockSaving = jest.fn<() => boolean>()
const mockAgencies = jest.fn<(args: unknown, options: unknown) => unknown>()

jest.mock("@/store/adminApi", () => ({
  useUpdateAdminAgentMutation: () => [(arg: UpdateArg) => mockUpdate(arg), { isLoading: mockSaving() }],
}))

jest.mock("@/store/agentDirectoryApi", () => ({
  useGetAgenciesQuery: (args: unknown, options: unknown) => mockAgencies(args, options),
}))

const AGENT: AdminAgentDTO = {
  agentId: 5,
  userId: 12,
  name: "Alex Agent",
  email: "login@example.com",
  phone: "0400 123 456",
  contactEmail: "contact@example.com",
  bio: "Hello",
  profileImage: "https://example.com/a.jpg",
  website: "https://agent.example.com",
  licenseNumber: "LIC-1",
  published: true,
  status: "ACTIVE",
  createdAt: "2026-12-02T03:04:05.000Z",
  updatedAt: "2026-12-02T03:04:05.000Z",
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
const FULL_BODY: UpdateAdminAgentBody = {
  name: "Alex Agent",
  phone: "0400 123 456",
  contactEmail: "contact@example.com",
  bio: "Hello",
  profileImage: "https://example.com/a.jpg",
  website: "https://agent.example.com",
  serviceAreas: ["Toowong", "4101"],
  published: true,
  licenseNumber: "LIC-1",
}

const answers = (agent: AdminAgentDTO) => ({ unwrap: () => Promise.resolve(agent as unknown) })
const rejects = (error: unknown) => ({ unwrap: () => Promise.reject(error) })

beforeEach(() => {
  mockUpdate.mockReset()
  mockSaving.mockReset()
  mockAgencies.mockReset()
  mockUpdate.mockReturnValue(answers(AGENT))
  mockSaving.mockReturnValue(false)
  mockAgencies.mockReturnValue({ data: undefined, error: undefined, isLoading: false, refetch: () => undefined })
})

function show(agent: AdminAgentDTO = AGENT) {
  return render(
    <MemoryRouter>
      <AdminAgentEditor agent={agent} />
    </MemoryRouter>,
  )
}

const field = (label: string) => screen.getByLabelText(label)
const saveButton = () => screen.getByRole("button", { name: E.SAVE })

async function retype(label: string, text: string) {
  await userEvent.clear(field(label))
  if (text !== "") await userEvent.type(field(label), text)
}

describe("AdminAgentEditor: what it shows", () => {
  it("shows the login e-mail and the status, and lets nobody change them here", () => {
    show()

    expect(field(A.LOGIN_EMAIL_LABEL)).toHaveValue("login@example.com")
    expect(field(A.LOGIN_EMAIL_LABEL)).toHaveAttribute("readonly")
    expect(field(A.STATUS_LABEL)).toHaveValue("Active")
    expect(field(A.STATUS_LABEL)).toHaveAttribute("readonly")
  })

  it("shows the license number, and lets the administrator change it", () => {
    show()

    expect(field(A.LICENSE_LABEL)).toHaveValue("LIC-1")
    expect(field(A.LICENSE_LABEL)).not.toHaveAttribute("readonly")
  })

  it("fills the boxes with what the agent has", () => {
    show()

    expect(field(E.NAME_LABEL)).toHaveValue("Alex Agent")
    expect(field(E.PHONE_LABEL)).toHaveValue("0400 123 456")
    expect(field(E.CONTACT_EMAIL_LABEL)).toHaveValue("contact@example.com")
    expect(field(E.BIO_LABEL)).toHaveValue("Hello")
    expect(field(E.IMAGE_LABEL)).toHaveValue("https://example.com/a.jpg")
    expect(field(E.WEBSITE_LABEL)).toHaveValue("https://agent.example.com")
  })

  it("lists the areas and shows the agency", () => {
    show()

    expect(screen.getByRole("list", { name: E.AREAS_LIST_LABEL })).toHaveTextContent("Toowong")
    expect(screen.getByText("Riverside Realty")).toBeInTheDocument()
  })

  it("links to the public profile when the agent is published and active", () => {
    show()

    expect(screen.getByRole("link", { name: A.VIEW_PUBLIC })).toHaveAttribute("href", D.DETAIL_ROUTE(5))
  })

  it("has no link to the public profile when the agent is not published, or is disabled", () => {
    const { unmount } = show({ ...AGENT, published: false })

    expect(screen.queryByRole("link", { name: A.VIEW_PUBLIC })).not.toBeInTheDocument()
    unmount()

    show({ ...AGENT, status: "DISABLED" })

    expect(screen.queryByRole("link", { name: A.VIEW_PUBLIC })).not.toBeInTheDocument()
    expect(field(A.STATUS_LABEL)).toHaveValue("Disabled")
  })
})

describe("AdminAgentEditor: what it sends", () => {
  it("keeps the save button off while nothing was changed", () => {
    show()

    expect(saveButton()).toBeDisabled()
  })

  it("turns the save button on when the license number was changed", async () => {
    show()

    await retype(A.LICENSE_LABEL, "LIC-2")

    expect(saveButton()).toBeEnabled()
  })

  it("sends the id of the agent and the whole profile, with the change", async () => {
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate).toHaveBeenCalledTimes(1)
    expect(mockUpdate).toHaveBeenCalledWith({ agentId: 5, body: { ...FULL_BODY, name: "Blair Agent" } })
  })

  it("sends the new license number, without the space around it", async () => {
    show()

    await retype(A.LICENSE_LABEL, "  LIC-9  ")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate.mock.calls[0]?.[0].body.licenseNumber).toBe("LIC-9")
  })

  it("never sends the login e-mail or the status", async () => {
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    const keys = Object.keys(mockUpdate.mock.calls[0]?.[0].body ?? {})

    expect(keys).not.toContain("email")
    expect(keys).not.toContain("status")
  })

  it("sends nothing, and says what is wrong, when the license number is empty", async () => {
    show()

    await retype(A.LICENSE_LABEL, "")
    await userEvent.click(saveButton())

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.getByText(A.LICENSE_ERROR)).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent(E.CHECK_FIELDS)
  })

  it("sends nothing, and says which box is wrong, when the name is empty", async () => {
    show()

    await retype(E.NAME_LABEL, "")
    await userEvent.click(saveButton())

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.getByText(E.NAME_ERROR)).toBeInTheDocument()
  })

  it("sends the areas as they are after one was added", async () => {
    show()

    await userEvent.type(screen.getByRole("textbox", { name: E.AREA_INPUT_LABEL }), "West End")
    await userEvent.click(screen.getByRole("button", { name: E.AREA_ADD }))
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(mockUpdate.mock.calls[0]?.[0].body.serviceAreas).toEqual(["Toowong", "4101", "West End"])
  })

  it("sends a new agency, with the state in capitals, and no id", async () => {
    show()

    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHANGE }))
    await userEvent.click(screen.getByRole("checkbox", { name: E.AGENCY_NEW_TOGGLE }))
    await userEvent.type(screen.getByLabelText(E.AGENCY_NAME_LABEL), "Riverside Realty")
    await userEvent.type(screen.getByLabelText(E.AGENCY_SUBURB_LABEL), "West End")
    await userEvent.selectOptions(screen.getByLabelText(E.AGENCY_STATE_LABEL), "QLD")
    await userEvent.type(screen.getByLabelText(E.AGENCY_POSTCODE_LABEL), "4101")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    const body = mockUpdate.mock.calls[0]?.[0].body

    expect(body?.agency).toEqual({ name: "Riverside Realty", suburb: "West End", state: "QLD", postcode: "4101" })
    expect(Object.keys(body ?? {})).not.toContain("agencyId")
  })
})

describe("AdminAgentEditor: after the save", () => {
  it("says that the agent was saved, and has nothing left to save", async () => {
    mockUpdate.mockReturnValue(answers({ ...AGENT, name: "Blair Agent" }))
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())

    expect(await screen.findByRole("status")).toHaveTextContent(A.AGENT_SAVED)
    expect(saveButton()).toBeDisabled()
  })

  it("shows what the server answered, not what was typed, license number included", async () => {
    mockUpdate.mockReturnValue(answers({ ...AGENT, phone: "0400 999 999", licenseNumber: "LIC-SERVER" }))
    show()

    await retype(E.PHONE_LABEL, "0400 000 000")
    await userEvent.click(saveButton())
    await screen.findByRole("status")

    expect(field(E.PHONE_LABEL)).toHaveValue("0400 999 999")
    expect(field(A.LICENSE_LABEL)).toHaveValue("LIC-SERVER")
  })

  it("takes the message away when the administrator changes something again", async () => {
    show()

    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
    await screen.findByRole("status")
    await userEvent.type(field(E.NAME_LABEL), "x")

    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("locks the button and the boxes while the save goes on", () => {
    mockSaving.mockReturnValue(true)
    show()

    expect(screen.getByRole("button", { name: E.SAVING })).toBeDisabled()
    expect(field(A.LICENSE_LABEL)).toBeDisabled()
    expect(field(E.NAME_LABEL)).toBeDisabled()
  })
})

describe("AdminAgentEditor: when the save fails", () => {
  const tryToSave = async () => {
    await retype(E.NAME_LABEL, "Blair Agent")
    await userEvent.click(saveButton())
  }

  it("shows what the server says at the box that it is about, and keeps what was typed", async () => {
    mockUpdate.mockReturnValue(
      rejects({ status: 400, data: { message: "Validation failed", errors: { phone: ["Bad phone"] } } }),
    )
    show()

    await tryToSave()

    expect(await screen.findByText("Bad phone")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent(E.CHECK_FIELDS)
    expect(field(E.NAME_LABEL)).toHaveValue("Blair Agent")
  })

  it("shows what the server says about the license number", async () => {
    mockUpdate.mockReturnValue(
      rejects({ status: 400, data: { message: "Validation failed", errors: { licenseNumber: ["Bad license"] } } }),
    )
    show()

    await tryToSave()

    expect(await screen.findByText("Bad license")).toBeInTheDocument()
  })

  it("says that it could not save when the server refuses with no field named", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 400, data: { message: "Validation failed" } }))
    show()

    await tryToSave()

    expect(await screen.findByRole("alert")).toHaveTextContent(A.AGENT_SAVE_ERROR)
  })

  it("says that the agent does not exist any more when the server cannot find the agent", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 404, data: { message: "Agent not found" } }))
    show()

    await tryToSave()

    expect(await screen.findByRole("alert")).toHaveTextContent(A.AGENT_GONE)
  })

  it("says at the agency that it does not exist any more when it is the agency that the server cannot find", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 404, data: { message: "The agency does not exist." } }))
    show()

    // The server can only say that the agency does not exist when one was asked for, so the form asks for a new one
    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHANGE }))
    await userEvent.click(screen.getByRole("checkbox", { name: E.AGENCY_NEW_TOGGLE }))
    await userEvent.type(screen.getByLabelText(E.AGENCY_NAME_LABEL), "Riverside Realty")
    await userEvent.type(screen.getByLabelText(E.AGENCY_SUBURB_LABEL), "West End")
    await userEvent.selectOptions(screen.getByLabelText(E.AGENCY_STATE_LABEL), "QLD")
    await userEvent.type(screen.getByLabelText(E.AGENCY_POSTCODE_LABEL), "4101")
    await userEvent.click(saveButton())

    expect(await screen.findByText(A.AGENCY_NOT_FOUND)).toBeInTheDocument()
    expect(screen.queryByText(A.AGENT_GONE)).not.toBeInTheDocument()
  })

  it("says to try again when the agent was changed at the same time, and keeps what was typed", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 409 }))
    show()

    await tryToSave()

    expect(await screen.findByRole("alert")).toHaveTextContent(A.AGENT_CONFLICT)
    expect(field(E.NAME_LABEL)).toHaveValue("Blair Agent")
  })

  it.each([500, "FETCH_ERROR"])("says that it could not save for the failure %j", async (status) => {
    mockUpdate.mockReturnValue(rejects({ status }))
    show()

    await tryToSave()

    expect(await screen.findByRole("alert")).toHaveTextContent(A.AGENT_SAVE_ERROR)
    expect(field(E.NAME_LABEL)).toHaveValue("Blair Agent")
  })
})

// An automated check of the form as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("AdminAgentEditor: accessibility", () => {
  it("has no accessibility violations with an agent", async () => {
    const { container } = show()

    expect(await a11yViolations(container)).toEqual([])
  })
})
