import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import AdminAgent from "@/pages/AdminAgent"
import type { AdminAgentDTO } from "@/store/adminRequests"
import { adminConstants as A } from "@/common/constants"

interface Options {
  skip?: boolean
  refetchOnMountOrArgChange?: boolean
}

// The request and the editor are replaced with fakes: what is checked is what the page asks for and which of its states it
// shows. The editor is only a text with the name that it was given.
const mockAgent = jest.fn<(id: number, options: Options) => unknown>()
const mockRefetch = jest.fn<() => unknown>()

jest.mock("@/store/adminApi", () => ({
  useGetAdminAgentQuery: (id: number, options: Options) => mockAgent(id, options),
}))

jest.mock("@/components/admin/adminAgentEditor", () => ({
  __esModule: true,
  default: (props: { agent: { name: string } }) => `editor:${props.agent.name}`,
}))

const AGENT = { agentId: 5, name: "Alex Agent" } as AdminAgentDTO

const ready = (data: unknown) => ({ data, error: undefined, isLoading: false, refetch: mockRefetch })
const loading = () => ({ data: undefined, error: undefined, isLoading: true, refetch: mockRefetch })
const failed = (status: number | string) => ({
  data: undefined,
  error: { status },
  isLoading: false,
  refetch: mockRefetch,
})

beforeEach(() => {
  mockAgent.mockReset()
  mockRefetch.mockReset()
  mockAgent.mockReturnValue(ready(AGENT))
})

function showAt(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/admin/agents/:agentId" element={<AdminAgent />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe("AdminAgent: the page", () => {
  it("has the title, the line under it and the way back to the accounts", () => {
    showAt("/admin/agents/5")

    expect(screen.getByRole("heading", { level: 1, name: A.AGENT_PAGE_TITLE })).toBeInTheDocument()
    expect(screen.getByText(A.AGENT_PAGE_SUBTITLE)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: A.BACK })).toHaveAttribute("href", A.ROUTE)
  })

  it("asks for the agent of the address, again whenever the page opens", () => {
    showAt("/admin/agents/5")

    expect(mockAgent).toHaveBeenCalledWith(5, { skip: false, refetchOnMountOrArgChange: true })
  })

  it("shows the editor with the agent that the server has", () => {
    showAt("/admin/agents/5")

    expect(screen.getByText("editor:Alex Agent")).toBeInTheDocument()
  })

  it("shows a loading state first, and no editor", () => {
    mockAgent.mockReturnValue(loading())
    showAt("/admin/agents/5")

    expect(screen.getByRole("status", { name: A.AGENT_LOADING_LABEL })).toBeInTheDocument()
    expect(screen.queryByText(/^editor:/)).not.toBeInTheDocument()
  })
})

describe("AdminAgent: when there is no such agent", () => {
  it("says so when the server cannot find the agent, with no way to try again", () => {
    mockAgent.mockReturnValue(failed(404))
    showAt("/admin/agents/5")

    expect(screen.getByText(A.AGENT_NOT_FOUND_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: A.RETRY })).not.toBeInTheDocument()
  })

  it.each(["abc", "0", "07", "1e2", "2147483648"])("says so for the address %j, and does not ask the server", (value) => {
    showAt(`/admin/agents/${value}`)

    expect(screen.getByText(A.AGENT_NOT_FOUND_TITLE)).toBeInTheDocument()
    expect(mockAgent.mock.calls.every(([, options]) => options.skip === true)).toBe(true)
  })
})

describe("AdminAgent: when the agent cannot be loaded", () => {
  it.each([500, "FETCH_ERROR"])("offers to try again for the failure %j", (status) => {
    mockAgent.mockReturnValue(failed(status))
    showAt("/admin/agents/5")

    expect(screen.getByRole("alert")).toHaveTextContent(A.AGENT_LOAD_ERROR_TITLE)
    expect(screen.queryByText(A.AGENT_NOT_FOUND_TITLE)).not.toBeInTheDocument()
  })

  it("asks again when the administrator tries again", async () => {
    mockAgent.mockReturnValue(failed(500))
    showAt("/admin/agents/5")

    await userEvent.click(screen.getByRole("button", { name: A.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("AdminAgent page: accessibility", () => {
  it("has no accessibility violations with an agent", async () => {
    const { container } = showAt("/admin/agents/5")

    expect(await a11yViolations(container)).toEqual([])
  })
})
