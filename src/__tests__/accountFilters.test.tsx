import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import AccountFilters, { type Filters } from "@/components/admin/accountFilters"
import { adminConstants as A } from "@/common/constants"

const onChange = jest.fn<(next: Filters) => void>()
const NONE: Filters = { q: "", role: "", status: "" }

beforeEach(() => {
  onChange.mockReset()
})

const show = (value: Filters = NONE) => render(<AccountFilters value={value} onChange={onChange} />)
const box = () => screen.getByLabelText(A.SEARCH_LABEL)
const lastCall = () => onChange.mock.calls[onChange.mock.calls.length - 1]?.[0]

describe("AccountFilters: what it shows", () => {
  it("has a search box, the two filters and the button", () => {
    show()

    expect(box()).toHaveValue("")
    expect(screen.getByLabelText(A.ROLE_FILTER_LABEL)).toHaveValue("")
    expect(screen.getByLabelText(A.STATUS_FILTER_LABEL)).toHaveValue("")
    expect(screen.getByRole("button", { name: A.SEARCH_BUTTON })).toBeInTheDocument()
  })

  it("shows what is applied", () => {
    show({ q: "alex", role: "AGENT", status: "DISABLED" })

    expect(box()).toHaveValue("alex")
    expect(screen.getByLabelText(A.ROLE_FILTER_LABEL)).toHaveValue("AGENT")
    expect(screen.getByLabelText(A.STATUS_FILTER_LABEL)).toHaveValue("DISABLED")
  })

  it("offers every kind and every status, and never the administrator", () => {
    show()

    const shown = screen.getAllByRole("option").map((option) => option.textContent)

    expect(shown).toEqual([...A.ROLE_OPTIONS, ...A.STATUS_OPTIONS].map((option) => option.label))
    expect(screen.queryByRole("option", { name: /admin/i })).not.toBeInTheDocument()
  })

  it("has no clear button while nothing is applied, and has one when something is", () => {
    const { unmount } = show()

    expect(screen.queryByRole("button", { name: A.SEARCH_CLEAR })).not.toBeInTheDocument()
    unmount()

    show({ q: "", role: "USER", status: "" })

    expect(screen.getByRole("button", { name: A.SEARCH_CLEAR })).toBeInTheDocument()
  })
})

describe("AccountFilters: what it hands on", () => {
  it("applies the search without the space around it when the button is pressed, and keeps the filters", async () => {
    show({ q: "", role: "AGENT", status: "ACTIVE" })

    await userEvent.type(box(), "  alex ")
    await userEvent.click(screen.getByRole("button", { name: A.SEARCH_BUTTON }))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith({ q: "alex", role: "AGENT", status: "ACTIVE" })
  })

  it("applies the search when Enter is pressed", async () => {
    show()

    await userEvent.type(box(), "alex{Enter}")

    expect(onChange).toHaveBeenCalledWith({ q: "alex", role: "", status: "" })
  })

  it("does not apply the search while it is typed", async () => {
    show()

    await userEvent.type(box(), "alex")

    expect(onChange).not.toHaveBeenCalled()
  })

  it("applies the kind when it is chosen, with the search that was typed", async () => {
    show({ q: "", role: "", status: "DISABLED" })

    await userEvent.type(box(), "alex")
    await userEvent.selectOptions(screen.getByLabelText(A.ROLE_FILTER_LABEL), "AGENT")

    expect(lastCall()).toEqual({ q: "alex", role: "AGENT", status: "DISABLED" })
  })

  it("applies the status when it is chosen, and can go back to any status", async () => {
    show({ q: "", role: "USER", status: "ACTIVE" })

    await userEvent.selectOptions(screen.getByLabelText(A.STATUS_FILTER_LABEL), "DISABLED")
    expect(lastCall()).toEqual({ q: "", role: "USER", status: "DISABLED" })

    await userEvent.selectOptions(screen.getByLabelText(A.STATUS_FILTER_LABEL), "")
    expect(lastCall()).toEqual({ q: "", role: "USER", status: "" })
  })

  it("applies the status when it is chosen, with the search that was typed", async () => {
    show({ q: "", role: "USER", status: "" })

    await userEvent.type(box(), "alex")
    await userEvent.selectOptions(screen.getByLabelText(A.STATUS_FILTER_LABEL), "DISABLED")

    expect(lastCall()).toEqual({ q: "alex", role: "USER", status: "DISABLED" })
  })

  it("clears the search and the filters, and empties the box", async () => {
    show({ q: "alex", role: "AGENT", status: "DISABLED" })

    await userEvent.click(screen.getByRole("button", { name: A.SEARCH_CLEAR }))

    expect(onChange).toHaveBeenCalledWith({ q: "", role: "", status: "" })
    expect(box()).toHaveValue("")
  })
})
