import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import FindAgents from "@/pages/FindAgents"
import type {
  AgenciesPageDTO,
  AgencyListItemDTO,
  AgentListItemDTO,
  AgentsPageDTO,
} from "@/store/agentDirectoryRequests"
import { agentDirectoryConstants as C } from "@/common/constants"

interface AgenciesArgs {
  area: string
  page: number
  pageSize: number
}

interface AgentsArgs extends AgenciesArgs {
  agencyId: number | null
}

// The requests are replaced with fakes: what is checked is what the page shows, what it asks for and what it does with
// the answers. The fakes are only read when they render, so the factory below can be hoisted.
const mockAgencies = jest.fn<(args: AgenciesArgs) => unknown>()
const mockAgents = jest.fn<(args: AgentsArgs) => unknown>()
const mockRefetch = jest.fn<() => unknown>()

jest.mock("@/store/agentDirectoryApi", () => ({
  useGetAgenciesQuery: (args: AgenciesArgs) => mockAgencies(args),
  useGetAgentsQuery: (args: AgentsArgs) => mockAgents(args),
}))

function agency(id: number, name: string, agentCount = 2): AgencyListItemDTO {
  return {
    agencyId: id,
    name,
    address: "1 River Road",
    suburb: "West End",
    state: "QLD",
    postcode: "4101",
    phone: null,
    email: null,
    website: null,
    agentCount,
  }
}

function agent(id: number, name: string, extra: Partial<AgentListItemDTO> = {}): AgentListItemDTO {
  return {
    agentId: id,
    name,
    bio: null,
    profileImage: null,
    website: null,
    agency: { agencyId: 7, name: "Riverside Realty", suburb: "West End", state: "QLD", postcode: "4101" },
    ...extra,
  }
}

const agenciesPage = (items: AgencyListItemDTO[], extra: Partial<AgenciesPageDTO> = {}): AgenciesPageDTO => ({
  agencies: items,
  total: items.length,
  page: 1,
  pageSize: C.PAGE_SIZE,
  ...extra,
})

const agentsPage = (items: AgentListItemDTO[], extra: Partial<AgentsPageDTO> = {}): AgentsPageDTO => ({
  agents: items,
  total: items.length,
  page: 1,
  pageSize: C.PAGE_SIZE,
  ...extra,
})

const ready = (data: unknown) => ({ data, error: undefined, isLoading: false, isFetching: false, refetch: mockRefetch })
const loading = () => ({ data: undefined, error: undefined, isLoading: true, isFetching: true, refetch: mockRefetch })
const failed = () => ({ data: undefined, error: { status: 500 }, isLoading: false, isFetching: false, refetch: mockRefetch })

const TWO_AGENCIES = [agency(7, "Riverside Realty"), agency(8, "Another Realty", 1)]
const TWO_AGENTS = [agent(5, "Alex Agent"), agent(6, "Blair Agent")]

beforeEach(() => {
  mockAgencies.mockReset()
  mockAgents.mockReset()
  mockRefetch.mockReset()
  mockAgencies.mockReturnValue(ready(agenciesPage(TWO_AGENCIES)))
  mockAgents.mockReturnValue(ready(agentsPage(TWO_AGENTS)))
})

function show(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <FindAgents />
    </MemoryRouter>,
  )
}

const searchBox = () => screen.getByRole("searchbox", { name: C.SEARCH_LABEL })
const searchButton = () => screen.getByRole("button", { name: C.SEARCH_BUTTON })

describe("FindAgents: before an area is chosen", () => {
  it("has the title, an empty search box and a card that says where to start", () => {
    show("/agents")

    expect(screen.getByRole("heading", { name: C.PAGE_TITLE })).toBeInTheDocument()
    expect(searchBox()).toHaveValue("")
    expect(screen.getByText(C.START_TITLE)).toBeInTheDocument()
  })

  it("asks for nothing", () => {
    show("/agents")

    expect(mockAgencies).not.toHaveBeenCalled()
    expect(mockAgents).not.toHaveBeenCalled()
  })
})

describe("FindAgents: an area in the address that is not valid", () => {
  it("says what an area can be, and shows the text that was in the address", () => {
    show("/agents?area=410")

    expect(screen.getByRole("alert")).toHaveTextContent(C.AREA_ERROR)
    expect(searchBox()).toHaveValue("410")
  })

  it("asks for nothing", () => {
    show("/agents?area=410")

    expect(mockAgencies).not.toHaveBeenCalled()
    expect(mockAgents).not.toHaveBeenCalled()
  })
})

describe("FindAgents: searching", () => {
  it("asks for the first page of the agencies of the area that was typed", async () => {
    show("/agents")

    await userEvent.type(searchBox(), "4000")
    await userEvent.click(searchButton())

    expect(mockAgencies).toHaveBeenLastCalledWith({ area: "4000", page: 1, pageSize: C.PAGE_SIZE })
  })

  it("shows the agencies after the search", async () => {
    show("/agents")

    await userEvent.type(searchBox(), "4000")
    await userEvent.click(searchButton())

    expect(await screen.findByText("Riverside Realty")).toBeInTheDocument()
    expect(screen.getByText("Another Realty")).toBeInTheDocument()
    expect(screen.queryByText(C.START_TITLE)).not.toBeInTheDocument()
  })

  it("searches when the reader presses Enter", async () => {
    show("/agents")

    await userEvent.type(searchBox(), "4000{enter}")

    expect(mockAgencies).toHaveBeenLastCalledWith({ area: "4000", page: 1, pageSize: C.PAGE_SIZE })
  })

  it("asks for a suburb as it was typed, with one space between the words", async () => {
    show("/agents")

    await userEvent.type(searchBox(), "  West   End ")
    await userEvent.click(searchButton())

    expect(mockAgencies).toHaveBeenLastCalledWith({ area: "West End", page: 1, pageSize: C.PAGE_SIZE })
  })

  it.each(["w", "410", "41011"])("says what an area can be for %j, and asks for nothing", async (value) => {
    show("/agents")

    await userEvent.type(searchBox(), value)
    await userEvent.click(searchButton())

    expect(screen.getByRole("alert")).toHaveTextContent(C.AREA_ERROR)
    expect(mockAgencies).not.toHaveBeenCalled()
  })

  it("takes the message away when the reader types again", async () => {
    show("/agents")

    await userEvent.type(searchBox(), "w")
    await userEvent.click(searchButton())
    await userEvent.type(searchBox(), "x")

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})

describe("FindAgents: the agencies of an area", () => {
  it("asks for the first page of this area, and does not ask for agents", () => {
    show("/agents?area=4000")

    expect(mockAgencies).toHaveBeenCalledWith({ area: "4000", page: 1, pageSize: C.PAGE_SIZE })
    expect(mockAgents).not.toHaveBeenCalled()
  })

  it("shows the area in the search box", () => {
    show("/agents?area=West+End")

    expect(searchBox()).toHaveValue("West End")
  })

  it("shows a loading state first", () => {
    mockAgencies.mockReturnValue(loading())
    show("/agents?area=4000")

    expect(screen.getByRole("status", { name: C.AGENCIES_LOADING_LABEL })).toBeInTheDocument()
  })

  it("offers to try again when the list cannot be loaded", () => {
    mockAgencies.mockReturnValue(failed())
    show("/agents?area=4000")

    expect(screen.getByRole("alert")).toHaveTextContent(C.ERROR_TITLE)
  })

  it("asks again when the reader tries again", async () => {
    mockAgencies.mockReturnValue(failed())
    show("/agents?area=4000")

    await userEvent.click(screen.getByRole("button", { name: C.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("says so when no agency works in the area", () => {
    mockAgencies.mockReturnValue(ready(agenciesPage([])))
    show("/agents?area=9999")

    expect(screen.getByText(C.AGENCIES_EMPTY_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: C.AGENCIES_LIST_LABEL })).not.toBeInTheDocument()
  })

  it("lists the agencies, with how many there are", () => {
    show("/agents?area=4000")

    expect(screen.getByText(C.AGENCIES_COUNT(2))).toBeInTheDocument()
    expect(screen.getByRole("list", { name: C.AGENCIES_LIST_LABEL })).toBeInTheDocument()
    expect(screen.getByText("Riverside Realty")).toBeInTheDocument()
    expect(screen.getByText("Another Realty")).toBeInTheDocument()
  })

  it("shows where each agency is and how many agents it has", () => {
    show("/agents?area=4000")

    expect(screen.getAllByText("1 River Road, West End QLD 4101")).toHaveLength(2)
    expect(screen.getByText(C.AGENT_COUNT(2))).toBeInTheDocument()
    expect(screen.getByText(C.AGENT_COUNT(1))).toBeInTheDocument()
  })

  it("links each agency to its agents, keeping the area", () => {
    show("/agents?area=4000")

    expect(screen.getByRole("link", { name: C.VIEW_AGENTS_LABEL("Riverside Realty") })).toHaveAttribute(
      "href",
      "/agents?area=4000&agencyId=7",
    )
    expect(screen.getByRole("link", { name: C.VIEW_AGENTS_LABEL("Another Realty") })).toHaveAttribute(
      "href",
      "/agents?area=4000&agencyId=8",
    )
  })

  it("has no pagination when everything fits on a page", () => {
    show("/agents?area=4000")

    expect(screen.queryByRole("navigation", { name: C.AGENCIES_PAGINATION_LABEL })).not.toBeInTheDocument()
  })

  it("asks for the next page when the reader goes on", async () => {
    mockAgencies.mockImplementation(({ page }) => ready(agenciesPage(TWO_AGENCIES, { total: 25, page })))
    show("/agents?area=4000")

    expect(screen.getByText(C.PAGE_RANGE(1, 2, 25))).toBeInTheDocument()
    expect(screen.getByRole("button", { name: C.PREVIOUS })).toBeDisabled()

    await userEvent.click(screen.getByRole("button", { name: C.NEXT }))

    expect(mockAgencies).toHaveBeenLastCalledWith({ area: "4000", page: 2, pageSize: C.PAGE_SIZE })
    expect(screen.getByText(C.PAGE_RANGE(11, 12, 25))).toBeInTheDocument()
  })

  it("dims the list and locks the buttons while another page is being fetched", () => {
    mockAgencies.mockReturnValue({ ...ready(agenciesPage(TWO_AGENCIES, { total: 25 })), isFetching: true })
    show("/agents?area=4000")

    expect(screen.getByRole("list", { name: C.AGENCIES_LIST_LABEL })).toHaveAttribute("aria-busy", "true")
    expect(screen.getByRole("button", { name: C.NEXT })).toBeDisabled()
  })
})

describe("FindAgents: the agents of an agency", () => {
  const URL = "/agents?area=4000&agencyId=7"

  it("asks for the agents of this agency in this area, and does not ask for agencies", () => {
    show(URL)

    expect(mockAgents).toHaveBeenCalledWith({ area: "4000", agencyId: 7, page: 1, pageSize: C.PAGE_SIZE })
    expect(mockAgencies).not.toHaveBeenCalled()
  })

  it("names the agency that the agents work for, and says how many there are", () => {
    show(URL)

    expect(screen.getByRole("heading", { name: C.AGENTS_OF("Riverside Realty") })).toBeInTheDocument()
    expect(screen.getByText(C.AGENTS_COUNT(2))).toBeInTheDocument()
  })

  it("lists the agents", () => {
    show(URL)

    expect(screen.getByRole("list", { name: C.AGENTS_LIST_LABEL })).toBeInTheDocument()
    expect(screen.getByText("Alex Agent")).toBeInTheDocument()
    expect(screen.getByText("Blair Agent")).toBeInTheDocument()
  })

  it("links each agent to the profile", () => {
    show(URL)

    expect(screen.getByRole("link", { name: C.VIEW_PROFILE_LABEL("Alex Agent") })).toHaveAttribute("href", "/agents/5")
    expect(screen.getByRole("link", { name: C.VIEW_PROFILE_LABEL("Blair Agent") })).toHaveAttribute("href", "/agents/6")
  })

  it("has a way back to the agencies of the area", () => {
    show(URL)

    expect(screen.getByRole("link", { name: C.BACK_TO_AGENCIES })).toHaveAttribute("href", "/agents?area=4000")
  })

  it("shows the bio of an agent that has one", () => {
    mockAgents.mockReturnValue(ready(agentsPage([agent(5, "Alex Agent", { bio: "Twenty years in West End." })])))
    show(URL)

    expect(screen.getByText("Twenty years in West End.")).toBeInTheDocument()
  })

  it("shows the picture of an agent when its address is https", () => {
    mockAgents.mockReturnValue(
      ready(agentsPage([agent(5, "Alex Agent", { profileImage: "https://example.com/a.jpg" })])),
    )
    show(URL)

    expect(screen.getByRole("img", { name: C.AGENT_PHOTO_ALT("Alex Agent") })).toHaveAttribute(
      "src",
      "https://example.com/a.jpg",
    )
  })

  it("shows the letters of the name, and no picture, when the address is not http or https", () => {
    mockAgents.mockReturnValue(
      ready(agentsPage([agent(5, "Alex Agent", { profileImage: "javascript:alert(1)" })])),
    )
    show(URL)

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })

  it("shows the letters of the name when the agent has no picture", () => {
    show(URL)

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("BA")).toBeInTheDocument()
  })

  it("shows a loading state first, with the way back", () => {
    mockAgents.mockReturnValue(loading())
    show(URL)

    expect(screen.getByRole("status", { name: C.AGENTS_LOADING_LABEL })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: C.BACK_TO_AGENCIES })).toBeInTheDocument()
  })

  it("offers to try again when the list cannot be loaded, and does it", async () => {
    mockAgents.mockReturnValue(failed())
    show(URL)

    expect(screen.getByRole("alert")).toHaveTextContent(C.ERROR_TITLE)
    await userEvent.click(screen.getByRole("button", { name: C.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("says so when the agency has no agent that can be listed, and keeps the way back", () => {
    mockAgents.mockReturnValue(ready(agentsPage([])))
    show(URL)

    expect(screen.getByText(C.AGENTS_EMPTY_TITLE)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: C.BACK_TO_AGENCIES })).toBeInTheDocument()
  })

  it("asks for the next page of this agency when the reader goes on", async () => {
    mockAgents.mockImplementation(({ page }) => ready(agentsPage(TWO_AGENTS, { total: 25, page })))
    show(URL)

    await userEvent.click(screen.getByRole("button", { name: C.NEXT }))

    expect(mockAgents).toHaveBeenLastCalledWith({ area: "4000", agencyId: 7, page: 2, pageSize: C.PAGE_SIZE })
  })

  it("shows the agencies of the area when the agency in the address is not valid", () => {
    show("/agents?area=4000&agencyId=abc")

    expect(mockAgents).not.toHaveBeenCalled()
    expect(mockAgencies).toHaveBeenCalledWith({ area: "4000", page: 1, pageSize: C.PAGE_SIZE })
  })
})

describe("FindAgents: more checks of the lists", () => {
  const URL = "/agents?area=4000&agencyId=7"

  it("shows the letters of the name when the picture of an agent cannot be loaded", () => {
    mockAgents.mockReturnValue(
      ready(agentsPage([agent(5, "Alex Agent", { profileImage: "https://example.com/missing.jpg" })])),
    )
    show(URL)

    fireEvent.error(screen.getByRole("img", { name: C.AGENT_PHOTO_ALT("Alex Agent") }))

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })

  it("has no pagination for the agents when everything fits on a page", () => {
    show(URL)

    expect(screen.queryByRole("navigation", { name: C.AGENTS_PAGINATION_LABEL })).not.toBeInTheDocument()
  })

  it("dims the list of agents and locks the buttons while another page is being fetched", () => {
    mockAgents.mockReturnValue({ ...ready(agentsPage(TWO_AGENTS, { total: 25 })), isFetching: true })
    show(URL)

    expect(screen.getByRole("list", { name: C.AGENTS_LIST_LABEL })).toHaveAttribute("aria-busy", "true")
    expect(screen.getByRole("button", { name: C.NEXT })).toBeDisabled()
  })

  it("starts again at the first page when another area is searched", async () => {
    mockAgencies.mockImplementation(({ page }) => ready(agenciesPage(TWO_AGENCIES, { total: 25, page })))
    show("/agents?area=4000")

    await userEvent.click(screen.getByRole("button", { name: C.NEXT }))
    await userEvent.clear(searchBox())
    await userEvent.type(searchBox(), "4101")
    await userEvent.click(searchButton())

    expect(mockAgencies).toHaveBeenLastCalledWith({ area: "4101", page: 1, pageSize: C.PAGE_SIZE })
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("FindAgents page: accessibility", () => {
  it("has no accessibility violations before an area is chosen", async () => {
    const { container } = show("/agents")

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no accessibility violations with the agencies of an area", async () => {
    const { container } = show("/agents?area=4000")

    expect(await a11yViolations(container)).toEqual([])
  })
})
