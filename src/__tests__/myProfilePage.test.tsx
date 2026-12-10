import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { a11yViolations } from "@/test/a11y"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import MyProfile from "@/pages/MyProfile"
import type { OwnAgentProfileDTO } from "@/store/agentProfileRequests"
import { agentProfileEditConstants as E } from "@/common/constants"

interface Options {
  skip?: boolean
  refetchOnMountOrArgChange?: boolean
}

// The request, the store and the editor are replaced with fakes: what is checked is what the page asks for and which of its
// states it shows. The editor is only a text with the name that it was given.
const mockProfile = jest.fn<(arg: unknown, options: Options) => unknown>()
const mockRefetch = jest.fn<() => unknown>()
const mockUser = jest.fn<() => { role: string } | null>()

jest.mock("@/store/agentProfileApi", () => ({
  useGetOwnProfileQuery: (arg: unknown, options: Options) => mockProfile(arg, options),
}))

jest.mock("@/store/hooks", () => ({
  useAppSelector: (select: (state: unknown) => unknown) => select({ auth: { user: mockUser() } }),
}))

jest.mock("@/components/agentProfile/profileEditor", () => ({
  __esModule: true,
  default: (props: { profile: { name: string } }) => `editor:${props.profile.name}`,
}))

const PROFILE: OwnAgentProfileDTO = {
  agentId: 5,
  name: "Alex Agent",
  email: "login@example.com",
  phone: null,
  contactEmail: null,
  bio: null,
  profileImage: null,
  website: null,
  licenseNumber: "LIC-1",
  published: true,
  serviceAreas: [],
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
  mockUser.mockReset()
  mockUser.mockReturnValue({ role: "AGENT" })
  mockProfile.mockReturnValue(ready(PROFILE))
})

const skipped = () => mockProfile.mock.calls.every(([, options]) => options.skip === true)

describe("MyProfile: an agent", () => {
  it("has the title and the line under it", () => {
    render(<MyProfile />)

    expect(screen.getByRole("heading", { level: 1, name: E.PAGE_TITLE })).toBeInTheDocument()
    expect(screen.getByText(E.PAGE_SUBTITLE)).toBeInTheDocument()
  })

  it("shows the editor with the profile that the server has", () => {
    render(<MyProfile />)

    expect(screen.getByText("editor:Alex Agent")).toBeInTheDocument()
  })

  it("asks for the profile again whenever the page opens", () => {
    render(<MyProfile />)

    expect(mockProfile).toHaveBeenCalledWith(undefined, { skip: false, refetchOnMountOrArgChange: true })
  })

  it("shows a loading state first, and no editor", () => {
    mockProfile.mockReturnValue(loading())
    render(<MyProfile />)

    expect(screen.getByRole("status", { name: E.LOADING_LABEL })).toBeInTheDocument()
    expect(screen.queryByText(/^editor:/)).not.toBeInTheDocument()
  })

  it("says that the account has no agent profile when the server answers 409", () => {
    mockProfile.mockReturnValue(failed(409))
    render(<MyProfile />)

    expect(screen.getByText(E.NO_PROFILE_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: E.RETRY })).not.toBeInTheDocument()
  })

  it.each([500, "FETCH_ERROR"])("offers to try again when the profile cannot be loaded (%j)", (status) => {
    mockProfile.mockReturnValue(failed(status))
    render(<MyProfile />)

    expect(screen.getByRole("alert")).toHaveTextContent(E.LOAD_ERROR_TITLE)
    expect(screen.queryByText(E.NO_PROFILE_TITLE)).not.toBeInTheDocument()
  })

  it("asks again when the reader tries again", async () => {
    mockProfile.mockReturnValue(failed(500))
    render(<MyProfile />)

    await userEvent.click(screen.getByRole("button", { name: E.RETRY }))

    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})

describe("MyProfile: an account that is not an agent", () => {
  it.each(["USER", "ADMIN"])("does not ask for a profile for a %s, and says that only agents have one", (role) => {
    mockUser.mockReturnValue({ role })
    render(<MyProfile />)

    expect(skipped()).toBe(true)
    expect(screen.getByText(E.NOT_AGENT_TITLE)).toBeInTheDocument()
    expect(screen.queryByText(/^editor:/)).not.toBeInTheDocument()
  })

  it("does not ask for a profile when nobody is logged in", () => {
    mockUser.mockReturnValue(null)
    render(<MyProfile />)

    expect(skipped()).toBe(true)
    expect(screen.getByText(E.NOT_AGENT_TITLE)).toBeInTheDocument()
  })
})

// An automated check of the page as it is read by a screen reader (axe-core). Layout and colour need a real browser: see the manual checklist.
describe("MyProfile page: accessibility", () => {
  it("has no accessibility violations for an agent", async () => {
    const { container } = render(<MyProfile />)

    expect(await a11yViolations(container)).toEqual([])
  })
})
