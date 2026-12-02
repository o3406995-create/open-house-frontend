import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import AccountRow, { type Outcome } from "@/components/admin/accountRow"
import type { AdminAccountDTO, UpdateAccountBody } from "@/store/adminRequests"
import { formatDate } from "@/utils/adminAccounts"
import { adminConstants as A } from "@/common/constants"

type UpdateArg = { userId: number; body: UpdateAccountBody }

// The two requests are replaced with fakes: what is checked is what the row shows, what it sends and what it tells the list.
const mockUpdate = jest.fn<(arg: UpdateArg) => { unwrap: () => Promise<unknown> }>()
const mockDelete = jest.fn<(userId: number) => { unwrap: () => Promise<unknown> }>()
const mockBusy = jest.fn<() => boolean>()
const onDone = jest.fn<(message: string, outcome: Outcome) => void>()

jest.mock("@/store/adminApi", () => ({
  useUpdateAdminAccountMutation: () => [(arg: UpdateArg) => mockUpdate(arg), { isLoading: mockBusy() }],
  useDeleteAdminAccountMutation: () => [(userId: number) => mockDelete(userId), { isLoading: false }],
}))

const CREATED = "2026-12-02T03:04:05.000Z"

const USER: AdminAccountDTO = {
  userId: 12,
  name: "Alex User",
  email: "alex@example.com",
  phone: "0400 000 000",
  role: "USER",
  status: "ACTIVE",
  createdAt: CREATED,
  agentId: null,
  agency: null,
}

const AGENT: AdminAccountDTO = {
  ...USER,
  userId: 13,
  name: "Blair Agent",
  email: "blair@example.com",
  role: "AGENT",
  agentId: 5,
  agency: { agencyId: 3, name: "Riverside Realty" },
}

const answers = () => ({ unwrap: () => Promise.resolve({}) })
const rejects = (error: unknown) => ({ unwrap: () => Promise.reject(error) })

beforeEach(() => {
  mockUpdate.mockReset()
  mockDelete.mockReset()
  mockBusy.mockReset()
  onDone.mockReset()
  mockUpdate.mockReturnValue(answers())
  mockDelete.mockReturnValue(answers())
  mockBusy.mockReturnValue(false)
})

function show(account: AdminAccountDTO = USER) {
  return render(
    <MemoryRouter>
      <ul>
        <AccountRow account={account} onDone={onDone} />
      </ul>
    </MemoryRouter>,
  )
}

const button = (name: string) => screen.getByRole("button", { name })
const field = (label: string) => screen.getByLabelText(label)

async function retype(label: string, text: string) {
  await userEvent.clear(field(label))
  if (text !== "") await userEvent.type(field(label), text)
}

describe("AccountRow: what it shows", () => {
  it("shows the name, the kind, the status, the e-mail, the phone and the day of registration", () => {
    show()

    expect(screen.getByText("Alex User")).toBeInTheDocument()
    expect(screen.getByText("User")).toBeInTheDocument()
    expect(screen.getByText("Active")).toBeInTheDocument()
    expect(screen.getByText("alex@example.com")).toBeInTheDocument()
    expect(screen.getByText("0400 000 000")).toBeInTheDocument()
    expect(screen.getByText(A.JOINED_LABEL(formatDate(CREATED)))).toBeInTheDocument()
  })

  it("says that there is no phone when the account has none", () => {
    show({ ...USER, phone: null })

    expect(screen.getByText(A.NO_PHONE)).toBeInTheDocument()
  })

  it("shows the agency of an agent, and none for a user", () => {
    const { unmount } = show(AGENT)

    expect(screen.getByText(A.AGENCY_LABEL("Riverside Realty"))).toBeInTheDocument()
    unmount()

    show(USER)

    expect(screen.queryByText(/^Agency:/)).not.toBeInTheDocument()
  })

  it("offers a user to edit, to disable and to delete, and no profile", () => {
    show()

    expect(button(A.EDIT_LABEL("Alex User"))).toBeInTheDocument()
    expect(button(A.DISABLE_LABEL("Alex User"))).toBeInTheDocument()
    expect(button(A.DELETE_LABEL("Alex User"))).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: A.EDIT_PROFILE_LABEL("Alex User") })).not.toBeInTheDocument()
  })

  it("links an agent that has a profile to the editor of the profile", () => {
    show(AGENT)

    expect(screen.getByRole("link", { name: A.EDIT_PROFILE_LABEL("Blair Agent") })).toHaveAttribute(
      "href",
      A.AGENT_ROUTE(5),
    )
  })

  it("has no link to a profile for an agent account that has none yet", () => {
    show({ ...AGENT, agentId: null, agency: null })

    expect(screen.queryByRole("link", { name: A.EDIT_PROFILE_LABEL("Blair Agent") })).not.toBeInTheDocument()
  })

  it("offers to enable an account that is disabled, and not to disable it", () => {
    show({ ...USER, status: "DISABLED" })

    expect(screen.getByText("Disabled")).toBeInTheDocument()
    expect(button(A.ENABLE_LABEL("Alex User"))).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: A.DISABLE_LABEL("Alex User") })).not.toBeInTheDocument()
  })
})

describe("AccountRow: disabling and enabling", () => {
  it("asks first, and sends nothing until the administrator confirms", async () => {
    show()

    await userEvent.click(button(A.DISABLE_LABEL("Alex User")))

    expect(screen.getByText(A.DISABLE_CONFIRM("Alex User"))).toBeInTheDocument()
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it("closes the question, and sends nothing, when the administrator cancels", async () => {
    show()

    await userEvent.click(button(A.DISABLE_LABEL("Alex User")))
    await userEvent.click(button(A.CANCEL))

    expect(screen.queryByText(A.DISABLE_CONFIRM("Alex User"))).not.toBeInTheDocument()
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it("disables the account when the administrator confirms, and tells the list", async () => {
    show()

    await userEvent.click(button(A.DISABLE_LABEL("Alex User")))
    await userEvent.click(button(A.CONFIRM_DISABLE))

    expect(mockUpdate).toHaveBeenCalledTimes(1)
    expect(mockUpdate).toHaveBeenCalledWith({ userId: 12, body: { status: "DISABLED" } })
    expect(onDone).toHaveBeenCalledWith(A.DISABLED_DONE("Alex User"), "changed")
  })

  it("enables an account at once, without asking", async () => {
    show({ ...USER, status: "DISABLED" })

    await userEvent.click(button(A.ENABLE_LABEL("Alex User")))

    expect(mockUpdate).toHaveBeenCalledWith({ userId: 12, body: { status: "ACTIVE" } })
    expect(onDone).toHaveBeenCalledWith(A.ENABLED_DONE("Alex User"), "changed")
  })

  it("says that it could not do it when the request fails, and tells the list nothing", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 500 }))
    show()

    await userEvent.click(button(A.DISABLE_LABEL("Alex User")))
    await userEvent.click(button(A.CONFIRM_DISABLE))

    expect(await screen.findByRole("alert")).toHaveTextContent(A.ACTION_ERROR)
    expect(onDone).not.toHaveBeenCalled()
  })

  it("tells the list that the account is gone when the server cannot find it", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 404 }))
    show()

    await userEvent.click(button(A.DISABLE_LABEL("Alex User")))
    await userEvent.click(button(A.CONFIRM_DISABLE))

    expect(onDone).toHaveBeenCalledWith(A.ACCOUNT_GONE, "gone")
  })
})

describe("AccountRow: deleting", () => {
  it("asks first, and says that it cannot be undone", async () => {
    show()

    await userEvent.click(button(A.DELETE_LABEL("Alex User")))

    expect(screen.getByText(A.DELETE_CONFIRM("Alex User"))).toBeInTheDocument()
    expect(mockDelete).not.toHaveBeenCalled()
  })

  it("deletes the account when the administrator confirms, and tells the list that it is gone", async () => {
    show()

    await userEvent.click(button(A.DELETE_LABEL("Alex User")))
    await userEvent.click(button(A.CONFIRM_DELETE))

    expect(mockDelete).toHaveBeenCalledTimes(1)
    expect(mockDelete).toHaveBeenCalledWith(12)
    expect(onDone).toHaveBeenCalledWith(A.DELETED_DONE("Alex User"), "removed")
  })

  it("deletes nothing when the administrator cancels", async () => {
    show()

    await userEvent.click(button(A.DELETE_LABEL("Alex User")))
    await userEvent.click(button(A.CANCEL))

    expect(mockDelete).not.toHaveBeenCalled()
    expect(screen.queryByText(A.DELETE_CONFIRM("Alex User"))).not.toBeInTheDocument()
  })

  it("says that it could not delete when the request fails, and keeps the question open", async () => {
    mockDelete.mockReturnValue(rejects({ status: 500 }))
    show()

    await userEvent.click(button(A.DELETE_LABEL("Alex User")))
    await userEvent.click(button(A.CONFIRM_DELETE))

    expect(await screen.findByRole("alert")).toHaveTextContent(A.ACTION_ERROR)
    expect(onDone).not.toHaveBeenCalled()
  })

  it("tells the list that the account was gone already when the server cannot find it", async () => {
    mockDelete.mockReturnValue(rejects({ status: 404 }))
    show()

    await userEvent.click(button(A.DELETE_LABEL("Alex User")))
    await userEvent.click(button(A.CONFIRM_DELETE))

    expect(onDone).toHaveBeenCalledWith(A.ACCOUNT_GONE, "gone")
  })
})
// ---- the test of the row, part 1 ends here

describe("AccountRow: editing", () => {
  const open = async () => userEvent.click(button(A.EDIT_LABEL("Alex User")))

  it("opens a form with the name, the e-mail and the phone, and nothing to save yet", async () => {
    show()

    await open()

    expect(field(A.NAME_LABEL)).toHaveValue("Alex User")
    expect(field(A.EMAIL_LABEL)).toHaveValue("alex@example.com")
    expect(field(A.PHONE_LABEL)).toHaveValue("0400 000 000")
    expect(button(A.SAVE)).toBeDisabled()
  })

  it("sends only what changed, closes the form and tells the list", async () => {
    show()

    await open()
    await retype(A.NAME_LABEL, "Alex Renamed")
    await userEvent.click(button(A.SAVE))

    expect(mockUpdate).toHaveBeenCalledTimes(1)
    expect(mockUpdate).toHaveBeenCalledWith({ userId: 12, body: { name: "Alex Renamed" } })
    expect(onDone).toHaveBeenCalledWith(A.SAVED_DONE("Alex User"), "changed")
    expect(screen.queryByLabelText(A.NAME_LABEL)).not.toBeInTheDocument()
  })

  it("empties the phone with null when the box is emptied", async () => {
    show()

    await open()
    await retype(A.PHONE_LABEL, "")
    await userEvent.click(button(A.SAVE))

    expect(mockUpdate).toHaveBeenCalledWith({ userId: 12, body: { phone: null } })
  })

  it("sends nothing, and says which box is wrong, when the name is empty", async () => {
    show()

    await open()
    await retype(A.NAME_LABEL, "")
    await userEvent.click(button(A.SAVE))

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.getByRole("alert")).toHaveTextContent(A.CHECK_FIELDS)
    expect(screen.getByText(A.NAME_ERROR)).toBeInTheDocument()
  })

  it("closes the form without sending anything when the administrator cancels", async () => {
    show()

    await open()
    await retype(A.NAME_LABEL, "Alex Renamed")
    await userEvent.click(button(A.CANCEL))

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.queryByLabelText(A.NAME_LABEL)).not.toBeInTheDocument()
    expect(screen.getByText("Alex User")).toBeInTheDocument()
  })

  it("starts again from the account when the form is opened a second time", async () => {
    show()

    await open()
    await retype(A.NAME_LABEL, "Alex Renamed")
    await userEvent.click(button(A.CANCEL))
    await open()

    expect(field(A.NAME_LABEL)).toHaveValue("Alex User")
  })

  it("shows what the server says at the box that it is about, and keeps what was typed", async () => {
    mockUpdate.mockReturnValue(
      rejects({ status: 400, data: { message: "Validation failed", errors: { phone: ["Bad phone"] } } }),
    )
    show()

    await open()
    await retype(A.PHONE_LABEL, "0400 111 222")
    await userEvent.click(button(A.SAVE))

    expect(await screen.findByText("Bad phone")).toBeInTheDocument()
    expect(field(A.PHONE_LABEL)).toHaveValue("0400 111 222")
  })

  it("says at the e-mail that it belongs to another account, and keeps the form open", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 409, data: { message: "Email is already registered." } }))
    show()

    await open()
    await retype(A.EMAIL_LABEL, "taken@example.com")
    await userEvent.click(button(A.SAVE))

    expect(await screen.findByText(A.EMAIL_TAKEN)).toBeInTheDocument()
    expect(field(A.EMAIL_LABEL)).toHaveValue("taken@example.com")
    expect(onDone).not.toHaveBeenCalled()
  })

  it("says to try again when the account was changed at the same time", async () => {
    mockUpdate.mockReturnValue(
      rejects({ status: 409, data: { message: "The account was changed at the same time. Try again." } }),
    )
    show()

    await open()
    await retype(A.NAME_LABEL, "Alex Renamed")
    await userEvent.click(button(A.SAVE))

    expect(await screen.findByRole("alert")).toHaveTextContent(A.CONFLICT)
  })

  it("tells the list that the account is gone when the server cannot find it", async () => {
    mockUpdate.mockReturnValue(rejects({ status: 404 }))
    show()

    await open()
    await retype(A.NAME_LABEL, "Alex Renamed")
    await userEvent.click(button(A.SAVE))

    expect(onDone).toHaveBeenCalledWith(A.ACCOUNT_GONE, "gone")
  })

  it.each([500, "FETCH_ERROR"])("says that it could not save for the failure %j", async (status) => {
    mockUpdate.mockReturnValue(rejects({ status }))
    show()

    await open()
    await retype(A.NAME_LABEL, "Alex Renamed")
    await userEvent.click(button(A.SAVE))

    expect(await screen.findByRole("alert")).toHaveTextContent(A.SAVE_ERROR)
    expect(field(A.NAME_LABEL)).toHaveValue("Alex Renamed")
  })

  it("locks the boxes while the save goes on", async () => {
    mockBusy.mockReturnValue(true)
    show()

    await open()

    expect(field(A.NAME_LABEL)).toBeDisabled()
    expect(screen.getByRole("button", { name: A.SAVING })).toBeDisabled()
  })
})
// ---- the test of the row, the end
