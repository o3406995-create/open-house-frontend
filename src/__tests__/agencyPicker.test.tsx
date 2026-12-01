import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { useState } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import AgencyPicker from "@/components/agentProfile/agencyPicker"
import type { AgenciesPageDTO, AgencyListItemDTO } from "@/store/agentDirectoryRequests"
import type { OwnAgencyDTO } from "@/store/agentProfileRequests"
import { EMPTY_AGENCY, KEEP_AGENCY, type AgencyChange } from "@/utils/agentProfileForm"
import { agentProfileEditConstants as E } from "@/common/constants"

interface Args {
  area: string
  page: number
  pageSize: number
}

interface Options {
  skip?: boolean
}

// The request is replaced with a fake: what is checked is what the picker shows, what it asks for and what it hands to
// the form. The fake is only read when it renders, so the factory below can be hoisted.
const mockAgencies = jest.fn<(args: Args, options: Options) => unknown>()
const mockRefetch = jest.fn<() => unknown>()

jest.mock("@/store/agentDirectoryApi", () => ({
  useGetAgenciesQuery: (args: Args, options: Options) => mockAgencies(args, options),
}))

const CURRENT: OwnAgencyDTO = {
  agencyId: 7,
  name: "Riverside Realty",
  address: null,
  suburb: "West End",
  state: "QLD",
  postcode: "4101",
  phone: null,
  email: null,
  website: null,
}

function agency(id: number, name: string): AgencyListItemDTO {
  return {
    agencyId: id,
    name,
    address: null,
    suburb: "Toowong",
    state: "QLD",
    postcode: "4066",
    phone: null,
    email: null,
    website: null,
    agentCount: 1,
  }
}

const TWO = [agency(8, "Another Realty"), agency(9, "Third Realty")]

const page = (items: AgencyListItemDTO[], total = items.length): AgenciesPageDTO => ({
  agencies: items,
  total,
  page: 1,
  pageSize: E.AGENCY_PAGE_SIZE,
})

const idle = () => ({ data: undefined, error: undefined, isLoading: false, refetch: mockRefetch })
const ready = (data: unknown) => ({ data, error: undefined, isLoading: false, refetch: mockRefetch })
const loading = () => ({ data: undefined, error: undefined, isLoading: true, refetch: mockRefetch })
const failed = () => ({ data: undefined, error: { status: 500 }, isLoading: false, refetch: mockRefetch })

// What the picker asked the form to change, in order
const changes: AgencyChange[] = []
const lastChange = () => changes[changes.length - 1]

// Answers the search by what it was asked: nothing until an area is searched
const answerWith = (answer: () => unknown) =>
  mockAgencies.mockImplementation((_args, options) => (options.skip ? idle() : answer()))

beforeEach(() => {
  mockAgencies.mockReset()
  mockRefetch.mockReset()
  changes.length = 0
  answerWith(() => ready(page(TWO)))
})

interface HarnessProps {
  initial?: AgencyChange
  error?: string
}

// The form that holds the choice, as the page does
function Harness({ initial = KEEP_AGENCY, error }: HarnessProps) {
  const [change, setChange] = useState<AgencyChange>(initial)

  return (
    <AgencyPicker
      current={CURRENT}
      change={change}
      onChange={(next) => {
        changes.push(next)
        setChange(next)
      }}
      error={error}
    />
  )
}

const show = (props: HarnessProps = {}) => render(<Harness {...props} />)

const searchBox = () => screen.getByRole("textbox", { name: E.AGENCY_SEARCH_LABEL })
const searchButton = () => screen.getByRole("button", { name: E.AGENCY_SEARCH_BUTTON })
const keepButton = () => screen.getByRole("button", { name: E.AGENCY_KEEP })
const newToggle = () => screen.getByRole("checkbox", { name: E.AGENCY_NEW_TOGGLE })

const openIt = () => userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHANGE }))

async function search(value: string) {
  await userEvent.type(searchBox(), value)
  await userEvent.click(searchButton())
}

describe("AgencyPicker", () => {
  it("shows the agency that the agent works at, where it is, and a way to change it, and no search yet", () => {
    show()

    expect(screen.getByText("Riverside Realty")).toBeInTheDocument()
    expect(screen.getByText("West End QLD 4101")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: E.AGENCY_CHANGE })).toBeInTheDocument()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })

  it("opens the search, with a way to keep the agency, when the agent wants to change it", async () => {
    show()

    await openIt()

    expect(searchBox()).toBeInTheDocument()
    expect(keepButton()).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: E.AGENCY_CHANGE })).not.toBeInTheDocument()
    expect(screen.getByText("Riverside Realty")).toBeInTheDocument()
  })

  it("says what an area must be when the text is not one, and asks for nothing", async () => {
    show()
    await openIt()

    await search("w")

    expect(screen.getByRole("alert")).toHaveTextContent(E.AREA_INVALID)
    expect(mockAgencies.mock.calls.every(([, options]) => options.skip === true)).toBe(true)
  })

  it("asks for the first page of the agencies of the area that was typed", async () => {
    show()
    await openIt()

    await search("4101")

    expect(mockAgencies).toHaveBeenLastCalledWith(
      { area: "4101", page: 1, pageSize: E.AGENCY_PAGE_SIZE },
      { skip: false },
    )
  })

  it("searches when the Enter key is pressed", async () => {
    show()
    await openIt()

    await userEvent.type(searchBox(), "4066{enter}")

    expect(mockAgencies).toHaveBeenLastCalledWith(
      { area: "4066", page: 1, pageSize: E.AGENCY_PAGE_SIZE },
      { skip: false },
    )
  })

  it("lists the agencies that were found, with where they are and a button to choose each", async () => {
    show()
    await openIt()

    await search("4066")

    const list = screen.getByRole("list", { name: E.AGENCY_LIST_LABEL })

    expect(list).toHaveTextContent("Another Realty")
    expect(list).toHaveTextContent("Third Realty")
    expect(list).toHaveTextContent("Toowong QLD 4066")
    expect(screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Another Realty") })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Third Realty") })).toBeInTheDocument()
  })

  it("hands the id of the agency that was chosen to the form, and says which one was chosen", async () => {
    show()
    await openIt()
    await search("4066")

    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Another Realty") }))

    expect(lastChange()).toEqual({ kind: "existing", agencyId: 8 })
    expect(screen.getByText(E.AGENCY_CHOSEN("Another Realty"))).toBeInTheDocument()

    const chosen = screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Another Realty") })

    expect(chosen).toBeDisabled()
    expect(chosen).toHaveTextContent(E.AGENCY_SELECTED)
    expect(screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Third Realty") })).toBeEnabled()
  })

  it("shows a loading state while the agencies are being searched", async () => {
    answerWith(loading)
    show()
    await openIt()

    await search("4066")

    expect(screen.getByRole("status", { name: E.AGENCY_LOADING_LABEL })).toBeInTheDocument()
  })

  it("offers to try again when the search fails, and does it", async () => {
    answerWith(failed)
    show()
    await openIt()
    await search("4066")

    expect(screen.getByRole("alert")).toHaveTextContent(E.AGENCY_SEARCH_ERROR)

    await userEvent.click(screen.getByRole("button", { name: E.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("says so when no agency was found", async () => {
    answerWith(() => ready(page([])))
    show()
    await openIt()

    await search("9999")

    expect(screen.getByText(E.AGENCY_EMPTY)).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: E.AGENCY_LIST_LABEL })).not.toBeInTheDocument()
  })

  it("says that there are more than the list shows, and to search a more exact area", async () => {
    answerWith(() => ready(page(TWO, 45)))
    show()
    await openIt()

    await search("4066")

    expect(screen.getByText(E.AGENCY_MORE(2, 45))).toBeInTheDocument()
  })

  it("goes back to the agency that the agent has, and tells the form to keep it", async () => {
    show()
    await openIt()
    await search("4066")
    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Another Realty") }))

    await userEvent.click(keepButton())

    expect(lastChange()).toEqual(KEEP_AGENCY)
    expect(screen.getByRole("button", { name: E.AGENCY_CHANGE })).toBeInTheDocument()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })

  it("shows the boxes of a new agency, and tells the form that there is one, when the agent says that theirs is not in the list", async () => {
    show()
    await openIt()

    await userEvent.click(newToggle())

    expect(lastChange()).toEqual({ kind: "new", agency: EMPTY_AGENCY })
    expect(screen.getByLabelText(E.AGENCY_NAME_LABEL)).toBeInTheDocument()
    expect(screen.getByLabelText(E.AGENCY_SUBURB_LABEL)).toBeInTheDocument()
    expect(screen.getByLabelText(E.AGENCY_STATE_LABEL)).toBeInTheDocument()
    expect(screen.getByLabelText(E.AGENCY_POSTCODE_LABEL)).toBeInTheDocument()
    expect(screen.queryByRole("textbox", { name: E.AGENCY_SEARCH_LABEL })).not.toBeInTheDocument()
  })

  it("hands what is typed in the boxes of a new agency to the form", async () => {
    show()
    await openIt()
    await userEvent.click(newToggle())

    await userEvent.type(screen.getByLabelText(E.AGENCY_NAME_LABEL), "Riverside Realty")
    await userEvent.type(screen.getByLabelText(E.AGENCY_SUBURB_LABEL), "West End")
    await userEvent.selectOptions(screen.getByLabelText(E.AGENCY_STATE_LABEL), "QLD")
    await userEvent.type(screen.getByLabelText(E.AGENCY_POSTCODE_LABEL), "4101")

    expect(lastChange()).toEqual({
      kind: "new",
      agency: { name: "Riverside Realty", suburb: "West End", state: "QLD", postcode: "4101" },
    })
  })

  it("goes back to the search when the agent takes the new agency back", async () => {
    show()
    await openIt()
    await userEvent.click(newToggle())

    await userEvent.click(newToggle())

    expect(lastChange()).toEqual(KEEP_AGENCY)
    expect(searchBox()).toBeInTheDocument()
    expect(screen.queryByLabelText(E.AGENCY_NAME_LABEL)).not.toBeInTheDocument()
  })

  it("shows the boxes of a new agency with what was already typed, when it starts with one", () => {
    show({ initial: { kind: "new", agency: { name: "X Realty", suburb: "Carlton", state: "VIC", postcode: "3053" } } })

    expect(screen.getByLabelText(E.AGENCY_NAME_LABEL)).toHaveValue("X Realty")
    expect(screen.getByLabelText(E.AGENCY_SUBURB_LABEL)).toHaveValue("Carlton")
    expect(screen.getByLabelText(E.AGENCY_STATE_LABEL)).toHaveValue("VIC")
    expect(screen.getByLabelText(E.AGENCY_POSTCODE_LABEL)).toHaveValue("3053")
    expect(newToggle()).toBeChecked()
  })

  it("shows what the page or the server says is wrong with the agency", async () => {
    show({ error: "Choose another agency" })
    await openIt()

    expect(screen.getByRole("alert")).toHaveTextContent("Choose another agency")
  })

  it("never sends the form that it is in", async () => {
    const submit = jest.fn<() => void>()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <Harness />
      </form>,
    )

    await openIt()
    await search("4066")
    await userEvent.click(screen.getByRole("button", { name: E.AGENCY_CHOOSE_LABEL("Another Realty") }))
    await userEvent.type(searchBox(), "{enter}")
    await userEvent.click(newToggle())
    await userEvent.click(keepButton())

    expect(submit).not.toHaveBeenCalled()
  })
})
