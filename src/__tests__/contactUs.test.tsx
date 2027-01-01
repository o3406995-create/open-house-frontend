import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import ContactUs from "@/pages/ContactUs"
import { ApiError } from "@/api/client"
import type { ContactRequest, ContactResponse } from "@/api/types"
import { contactUsConstants as C } from "@/common/constants"
import { a11yViolations } from "@/test/a11y"

const mockSend = jest.fn<(body: ContactRequest) => Promise<ContactResponse>>()

jest.mock("@/api/contact", () => ({
  contactApi: { send: (body: ContactRequest) => mockSend(body) },
}))

const nameBox = () => screen.getByLabelText(C.NAME_LABEL)
const emailBox = () => screen.getByLabelText(C.EMAIL_LABEL)
const messageBox = () => screen.getByLabelText(C.MESSAGE_LABEL)
const sendButton = () => screen.getByRole("button", { name: new RegExp(`^(${C.SUBMIT}|${C.SENDING})$`) })

async function fillIn(user: ReturnType<typeof userEvent.setup>, values = { name: "Sam", email: "sam@example.com", message: "Hello there" }) {
  await user.type(nameBox(), values.name)
  await user.type(emailBox(), values.email)
  await user.type(messageBox(), values.message)
}

beforeEach(() => {
  mockSend.mockResolvedValue({ message: "Your message was sent." })
})

describe("ContactUs: the form", () => {
  it("shows the title, the words that explain it, and a box for each thing that is asked", () => {
    render(<ContactUs />)

    expect(screen.getByRole("heading", { level: 1, name: C.TITLE })).toBeInTheDocument()
    expect(screen.getByText(C.INTRO)).toBeInTheDocument()
    expect(nameBox()).toHaveValue("")
    expect(emailBox()).toHaveValue("")
    expect(messageBox()).toHaveValue("")
    expect(sendButton()).toBeEnabled()
  })

  it("counts the message as it is typed, without the spaces at its ends", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    expect(screen.getByText(C.COUNT(0, C.MESSAGE_MAX_LENGTH))).toBeInTheDocument()
    await user.type(messageBox(), "  hi ")

    expect(screen.getByText(C.COUNT(2, C.MESSAGE_MAX_LENGTH))).toBeInTheDocument()
  })

  it("has no accessibility problem that can be found without a screen", async () => {
    const { container } = render(<ContactUs />)

    expect(await a11yViolations(container)).toEqual([])
  })
})

describe("ContactUs: a form that is not right", () => {
  it("names every box that is empty, and sends nothing", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    await user.click(sendButton())

    expect(screen.getByText(C.NAME_REQUIRED)).toBeInTheDocument()
    expect(screen.getByText(C.EMAIL_REQUIRED)).toBeInTheDocument()
    expect(screen.getByText(C.MESSAGE_REQUIRED)).toBeInTheDocument()
    expect(nameBox()).toBeInvalid()
    expect(mockSend).not.toHaveBeenCalled()
  })

  it("says that the address is not one, and sends nothing", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    await fillIn(user, { name: "Sam", email: "not-an-address", message: "Hello" })
    await user.click(sendButton())

    expect(screen.getByText(C.EMAIL_INVALID)).toBeInTheDocument()
    expect(screen.queryByText(C.NAME_REQUIRED)).not.toBeInTheDocument()
    expect(mockSend).not.toHaveBeenCalled()
  })

  it("says that the message is too long, and sends nothing", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    await user.type(nameBox(), "Sam")
    await user.type(emailBox(), "sam@example.com")
    await user.click(messageBox())
    await user.paste("a".repeat(C.MESSAGE_MAX_LENGTH + 1))
    await user.click(sendButton())

    expect(screen.getByText(C.MESSAGE_TOO_LONG)).toBeInTheDocument()
    expect(mockSend).not.toHaveBeenCalled()
  })

  it("takes the message about a box away as soon as the box is changed", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    await user.click(sendButton())
    expect(screen.getByText(C.NAME_REQUIRED)).toBeInTheDocument()

    await user.type(nameBox(), "S")

    expect(screen.queryByText(C.NAME_REQUIRED)).not.toBeInTheDocument()
    expect(screen.getByText(C.EMAIL_REQUIRED)).toBeInTheDocument()
  })
})

describe("ContactUs: sending", () => {
  it("sends the trimmed fields, once", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    await fillIn(user, { name: "  Sam ", email: " sam@example.com ", message: "  Hello there  " })
    await user.click(sendButton())

    await waitFor(() => expect(mockSend).toHaveBeenCalledTimes(1))
    expect(mockSend).toHaveBeenCalledWith({ name: "Sam", email: "sam@example.com", message: "Hello there" })
  })

  it("shows that it is sending and cannot be pressed again while it does", async () => {
    const user = userEvent.setup()
    let finish: (value: ContactResponse) => void = () => undefined
    mockSend.mockReturnValue(new Promise<ContactResponse>((resolve) => (finish = resolve)))
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())

    expect(sendButton()).toHaveTextContent(C.SENDING)
    expect(sendButton()).toBeDisabled()

    finish({ message: "Your message was sent." })
    expect(await screen.findByText(C.SUCCESS_TITLE)).toBeInTheDocument()
    expect(mockSend).toHaveBeenCalledTimes(1)
  })

  it("thanks the visitor, and takes the form away, when the message was sent", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())

    expect(await screen.findByRole("status")).toHaveTextContent(C.SUCCESS_TEXT)
    expect(screen.queryByLabelText(C.NAME_LABEL)).not.toBeInTheDocument()
  })

  it("moves the focus to the thanks after a send, and to the first box when the form comes back", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    // The first visit does not take the focus
    expect(nameBox()).not.toHaveFocus()

    await fillIn(user)
    await user.click(sendButton())
    expect(await screen.findByRole("heading", { name: C.SUCCESS_TITLE })).toHaveFocus()

    await user.click(screen.getByRole("button", { name: C.SEND_ANOTHER }))
    expect(nameBox()).toHaveFocus()
  })

  it("gives an empty form again when the visitor wants to send another message", async () => {
    const user = userEvent.setup()
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())
    await user.click(await screen.findByRole("button", { name: C.SEND_ANOTHER }))

    expect(nameBox()).toHaveValue("")
    expect(emailBox()).toHaveValue("")
    expect(messageBox()).toHaveValue("")
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})

describe("ContactUs: a message that was not sent", () => {
  it.each([
    [429, "Too many messages were sent. Try again later."],
    [503, "Messages cannot be received right now."],
    [502, "Your message could not be sent. Try again later."],
  ])("says what the server said for a %i, and keeps what was written", async (status, text) => {
    const user = userEvent.setup()
    mockSend.mockRejectedValue(new ApiError(status, text, { message: text }))
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())

    expect(await screen.findByRole("alert")).toHaveTextContent(text)
    expect(nameBox()).toHaveValue("Sam")
    expect(emailBox()).toHaveValue("sam@example.com")
    expect(messageBox()).toHaveValue("Hello there")
    expect(sendButton()).toBeEnabled()
  })

  it("gives the general message when the server sent no words", async () => {
    const user = userEvent.setup()
    mockSend.mockRejectedValue(new ApiError(500, "x", null))
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())

    expect(await screen.findByRole("alert")).toHaveTextContent(C.ERROR_GENERIC)
  })

  it("says that the server could not be reached when there is no answer", async () => {
    const user = userEvent.setup()
    mockSend.mockRejectedValue(new TypeError("Failed to fetch"))
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())

    expect(await screen.findByRole("alert")).toHaveTextContent(C.ERROR_NETWORK)
  })

  it("lets the visitor try again, and the message about the last try goes away", async () => {
    const user = userEvent.setup()
    mockSend.mockRejectedValueOnce(new ApiError(503, "x", null))
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())
    expect(await screen.findByRole("alert")).toBeInTheDocument()

    await user.click(sendButton())

    expect(await screen.findByText(C.SUCCESS_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    expect(mockSend).toHaveBeenCalledTimes(2)
  })

  it("shows what the server says is wrong at the box that it is about", async () => {
    const user = userEvent.setup()
    mockSend.mockRejectedValue(
      new ApiError(400, "Validation failed", {
        message: "Validation failed",
        errors: { email: ["Invalid email address"] },
      }),
    )
    render(<ContactUs />)

    await fillIn(user)
    await user.click(sendButton())

    expect(await screen.findByText("Invalid email address")).toBeInTheDocument()
    expect(emailBox()).toBeInvalid()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})
