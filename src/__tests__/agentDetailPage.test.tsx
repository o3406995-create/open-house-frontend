import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import AgentDetail from "@/pages/AgentDetail"
import type { AgentProfileDTO } from "@/store/agentDirectoryRequests"
import { agentDirectoryConstants as C } from "@/common/constants"

interface QueryOptions {
  skip?: boolean
}

// The request is replaced with a fake: what is checked is what the page shows, what it asks for and what it does with
// the answers. The fake is only read when it renders, so the factory below can be hoisted.
const mockProfile = jest.fn<(id: number, options: QueryOptions) => unknown>()
const mockRefetch = jest.fn<() => unknown>()

jest.mock("@/store/agentDirectoryApi", () => ({
  useGetAgentProfileQuery: (id: number, options: QueryOptions) => mockProfile(id, options),
}))

const AGENCY = {
  agencyId: 7,
  name: "Riverside Realty",
  address: "1 River Road",
  suburb: "West End",
  state: "QLD",
  postcode: "4101",
  phone: "07 3000 0000",
  email: "hello@riverside.example.com",
  website: "https://riverside.example.com",
}

function profile(extra: Partial<AgentProfileDTO> = {}): AgentProfileDTO {
  return {
    agentId: 5,
    name: "Alex Agent",
    bio: "Twenty years in West End.",
    profileImage: null,
    website: "https://agent.example.com",
    licenseNumber: "LIC-12345",
    phone: "0400 123 456",
    contactEmail: "contact@example.com",
    serviceAreas: ["Toowong", "4101"],
    agency: AGENCY,
    ...extra,
  }
}

const withAgency = (agency: Partial<AgentProfileDTO["agency"]>) => profile({ agency: { ...AGENCY, ...agency } })

const ready = (data: unknown) => ({ data, error: undefined, isLoading: false, refetch: mockRefetch })
const loading = () => ({ data: undefined, error: undefined, isLoading: true, refetch: mockRefetch })
const failed = (status: number | string) => ({
  data: undefined,
  error: { status },
  isLoading: false,
  refetch: mockRefetch,
})

beforeEach(() => {
  mockProfile.mockReset()
  mockRefetch.mockReset()
  mockProfile.mockReturnValue(ready(profile()))
})

function show(url = "/agents/5") {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path={`/${C.DETAIL_ROUTE_PATTERN}`} element={<AgentDetail />} />
      </Routes>
    </MemoryRouter>,
  )
}

// The links of the page whose address is a javascript: address, whatever the capitals
const scriptLinks = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("a")).filter((link) =>
    (link.getAttribute("href") ?? "").trim().toLowerCase().startsWith("javascript:"),
  )

describe("AgentDetail: the address", () => {
  it("asks for the profile with the id of the address, as a number", () => {
    show("/agents/5")

    expect(mockProfile).toHaveBeenCalledWith(5, { skip: false })
  })

  it.each(["abc", "0", "-1", "07", "1e2", "2147483648"])(
    "does not ask when the id is %j, and says that the agent was not found",
    (id) => {
      show(`/agents/${id}`)

      expect(mockProfile.mock.calls.every(([, options]) => options.skip === true)).toBe(true)
      expect(screen.getByText(C.DETAIL_NOT_FOUND_TITLE)).toBeInTheDocument()
    },
  )
})

describe("AgentDetail: the states", () => {
  it("shows a loading state first", () => {
    mockProfile.mockReturnValue(loading())
    show()

    expect(screen.getByRole("status", { name: C.DETAIL_LOADING_LABEL })).toBeInTheDocument()
  })

  it("says that the agent was not found when the server answers 404, with a way back", () => {
    mockProfile.mockReturnValue(failed(404))
    show()

    expect(screen.getByText(C.DETAIL_NOT_FOUND_TITLE)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: C.BACK_TO_LIST })).toHaveAttribute("href", "/agents")
  })

  it("offers to try again when the profile cannot be loaded", () => {
    mockProfile.mockReturnValue(failed(500))
    show()

    expect(screen.getByRole("alert")).toHaveTextContent(C.ERROR_TITLE)
  })

  it("asks again when the reader tries again", async () => {
    mockProfile.mockReturnValue(failed(500))
    show()

    await userEvent.click(screen.getByRole("button", { name: C.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("offers to try again for a failure that has no status, such as no network", () => {
    mockProfile.mockReturnValue(failed("FETCH_ERROR"))
    show()

    expect(screen.getByRole("alert")).toHaveTextContent(C.ERROR_TITLE)
    expect(screen.queryByText(C.DETAIL_NOT_FOUND_TITLE)).not.toBeInTheDocument()
  })
})

describe("AgentDetail: the profile", () => {
  it("has the name of the agent as the title", () => {
    show()

    expect(screen.getByRole("heading", { level: 1, name: "Alex Agent" })).toBeInTheDocument()
  })

  it("names the agency under the name and in the card of the agency", () => {
    show()

    expect(screen.getAllByText("Riverside Realty")).toHaveLength(2)
  })

  it("shows the license number", () => {
    show()

    expect(screen.getByText(C.LICENSE_LABEL)).toBeInTheDocument()
    expect(screen.getByText("LIC-12345")).toBeInTheDocument()
  })

  it("shows the bio", () => {
    show()

    expect(screen.getByText("Twenty years in West End.")).toBeInTheDocument()
  })

  it("says that there is no bio when there is none", () => {
    mockProfile.mockReturnValue(ready(profile({ bio: null })))
    show()

    expect(screen.getByText(C.NO_BIO)).toBeInTheDocument()
  })

  it("says that there is no bio when it is only space", () => {
    mockProfile.mockReturnValue(ready(profile({ bio: "   " })))
    show()

    expect(screen.getByText(C.NO_BIO)).toBeInTheDocument()
  })

  it("links the phone of the agent to a call", () => {
    show()

    expect(screen.getByRole("link", { name: "0400 123 456" }).getAttribute("href")).toMatch(/^tel:/)
  })

  it("links the contact e-mail of the agent to a message", () => {
    show()

    expect(screen.getByRole("link", { name: "contact@example.com" })).toHaveAttribute(
      "href",
      "mailto:contact@example.com",
    )
  })

  it("links the website of the agent, in a new tab that has no hold on this one", () => {
    show()

    const link = screen.getByRole("link", { name: "https://agent.example.com" })

    expect(link).toHaveAttribute("href", "https://agent.example.com")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link.getAttribute("rel")).toContain("noopener")
    expect(link.getAttribute("rel")).toContain("noreferrer")
  })

  it("leaves out the phone, the e-mail and the website when there are none, for the agent and the agency", () => {
    mockProfile.mockReturnValue(
      ready(profile({ phone: null, contactEmail: null, website: null, agency: { ...AGENCY, phone: null, email: null, website: null } })),
    )
    show()

    expect(screen.getByText(C.LICENSE_LABEL)).toBeInTheDocument()
    expect(screen.queryByText(C.PHONE_LABEL)).not.toBeInTheDocument()
    expect(screen.queryByText(C.EMAIL_LABEL)).not.toBeInTheDocument()
    expect(screen.queryByText(C.WEBSITE_LABEL)).not.toBeInTheDocument()
  })

  it("lists the areas that the agent also works in", () => {
    show()

    expect(screen.getByRole("region", { name: C.AREAS_TITLE })).toBeInTheDocument()
    expect(screen.getByText("Toowong")).toBeInTheDocument()
    expect(screen.getByText("4101")).toBeInTheDocument()
  })

  it("leaves out the list of areas when there are none", () => {
    mockProfile.mockReturnValue(ready(profile({ serviceAreas: [] })))
    show()

    expect(screen.queryByRole("region", { name: C.AREAS_TITLE })).not.toBeInTheDocument()
  })

  it("shows where the agency is", () => {
    show()

    expect(screen.getByRole("region", { name: C.AGENCY_TITLE })).toBeInTheDocument()
    expect(screen.getByText(C.ADDRESS_LABEL)).toBeInTheDocument()
    expect(screen.getByText("1 River Road, West End QLD 4101")).toBeInTheDocument()
  })

  it("links the phone, the e-mail and the website of the agency", () => {
    show()

    expect(screen.getByRole("link", { name: "07 3000 0000" }).getAttribute("href")).toMatch(/^tel:/)
    expect(screen.getByRole("link", { name: "hello@riverside.example.com" })).toHaveAttribute(
      "href",
      "mailto:hello@riverside.example.com",
    )
    expect(screen.getByRole("link", { name: "https://riverside.example.com" })).toHaveAttribute(
      "target",
      "_blank",
    )
  })

  it("leaves out the address when the agency has none of it", () => {
    mockProfile.mockReturnValue(ready(withAgency({ address: null, suburb: null, state: null, postcode: null })))
    show()

    expect(screen.queryByText(C.ADDRESS_LABEL)).not.toBeInTheDocument()
  })
})

describe("AgentDetail: what comes from outside", () => {
  it("makes no link of a website of the agent that is a javascript: address, and shows no text of it", () => {
    mockProfile.mockReturnValue(ready(profile({ website: "javascript:alert(1)" })))
    const { container } = show()

    expect(scriptLinks(container)).toHaveLength(0)
    expect(screen.queryByText("javascript:alert(1)")).not.toBeInTheDocument()
  })

  it("makes no link of a website of the agency that is a javascript: address, and shows no text of it", () => {
    mockProfile.mockReturnValue(ready(withAgency({ website: "JavaScript:alert(1)" })))
    const { container } = show()

    expect(scriptLinks(container)).toHaveLength(0)
    expect(screen.queryByText("JavaScript:alert(1)")).not.toBeInTheDocument()
  })

  it.each(["data:text/html,hi", "ftp://example.com/file"])("leaves out a website that is %j", (website) => {
    mockProfile.mockReturnValue(ready(profile({ website })))
    show()

    expect(screen.queryByText(website)).not.toBeInTheDocument()
  })

  it("shows a phone that is not a phone number as text, with no link", () => {
    mockProfile.mockReturnValue(ready(profile({ phone: "call me maybe" })))
    show()

    expect(screen.getByText("call me maybe")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "call me maybe" })).not.toBeInTheDocument()
  })

  it("shows a contact e-mail that is not an address as text, with no link", () => {
    mockProfile.mockReturnValue(ready(profile({ contactEmail: "not an email" })))
    show()

    expect(screen.getByText("not an email")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "not an email" })).not.toBeInTheDocument()
  })

  it("shows the letters of the name, and no picture, when the picture is a javascript: address", () => {
    mockProfile.mockReturnValue(ready(profile({ profileImage: "javascript:alert(1)" })))
    show()

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })

  it("shows the picture when its address is https", () => {
    mockProfile.mockReturnValue(ready(profile({ profileImage: "https://example.com/a.jpg" })))
    show()

    expect(screen.getByRole("img", { name: C.AGENT_PHOTO_ALT("Alex Agent") })).toHaveAttribute(
      "src",
      "https://example.com/a.jpg",
    )
  })

  it("shows the letters of the name when the picture cannot be loaded", () => {
    mockProfile.mockReturnValue(ready(profile({ profileImage: "https://example.com/missing.jpg" })))
    show()

    fireEvent.error(screen.getByRole("img", { name: C.AGENT_PHOTO_ALT("Alex Agent") }))

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })
})

describe("AgentDetail: the way back", () => {
  const back = () => screen.getByRole("link", { name: C.BACK_TO_LIST })

  it("goes back to the agents of the agency in its postcode", () => {
    show()

    expect(back()).toHaveAttribute("href", "/agents?area=4101&agencyId=7")
  })

  it("uses the postcode before the suburb", () => {
    mockProfile.mockReturnValue(ready(withAgency({ postcode: "4101", suburb: "Toowong" })))
    show()

    expect(back().getAttribute("href")).toContain("area=4101")
  })

  it("uses the suburb when the agency has no postcode", () => {
    mockProfile.mockReturnValue(ready(withAgency({ postcode: null })))
    show()

    expect(back()).toHaveAttribute("href", "/agents?area=West+End&agencyId=7")
  })

  it("uses the suburb when the postcode is not four digits", () => {
    mockProfile.mockReturnValue(ready(withAgency({ postcode: "12" })))
    show()

    expect(back()).toHaveAttribute("href", "/agents?area=West+End&agencyId=7")
  })

  it("goes to the search when the agency has neither", () => {
    mockProfile.mockReturnValue(ready(withAgency({ postcode: null, suburb: null })))
    show()

    expect(back()).toHaveAttribute("href", "/agents")
  })
})

// jsdom has no layout, so these check the classes that keep a long word inside its card on a phone (found in a real browser:
// a name or an agency name with no space in it stretched the whole page, and the label column of the contact details, 192px in
// this theme, left the value almost no room).
describe("AgentDetail: a phone", () => {
  it("lets the name, the agency, the bio and the areas break inside the card", () => {
    const { container } = show()

    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("break-words")
    expect(container.querySelector("h1 + p")).toHaveClass("break-words")
    expect(screen.getByText("Twenty years in West End.")).toHaveClass("break-words")
    expect(screen.getByText("Toowong")).toHaveClass("break-words", "max-w-full")
    expect(screen.getAllByText("Riverside Realty")[1]).toHaveClass("break-words")
  })

  it("puts the photo above the name on a phone and beside it from sm", () => {
    const { container } = show()

    const header = container.querySelector("h1")?.parentElement?.parentElement
    expect(header).toHaveClass("flex-col", "sm:flex-row")
    expect(container.querySelector("h1")?.parentElement).toHaveClass("min-w-0", "max-w-full")
  })

  it("puts the label of a contact detail above its value on a phone and beside it from sm", () => {
    show()

    const row = screen.getByText(C.LICENSE_LABEL).parentElement
    expect(row).toHaveClass("flex-col", "sm:flex-row")
    expect(screen.getByText(C.LICENSE_LABEL)).toHaveClass("sm:w-32", "sm:shrink-0")
    expect(screen.getByText(C.LICENSE_LABEL)).not.toHaveClass("w-32")
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("AgentDetail page: accessibility", () => {
  it("has no accessibility violations with a profile", async () => {
    const { container } = show()

    expect(await a11yViolations(container)).toEqual([])
  })
})
