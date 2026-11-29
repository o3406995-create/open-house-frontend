import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import TrackPropertyButton from "@/components/agentProperties/trackPropertyButton"
import { agentPropertiesConstants as A } from "@/common/constants"

interface ListArgs {
  page: number
  pageSize: number
}

// The three hooks are replaced with fakes, so no store or network is needed. The factory only calls the
// mock*() functions when the component renders, so it is safe to hoist.
const mockUseGetTrackedPropertiesQuery = jest.fn<(args: ListArgs) => { data?: unknown; isLoading: boolean }>()
const mockTrackTrigger = jest.fn<(externalId: string) => { unwrap: () => Promise<unknown> }>()
const mockRemoveTrigger = jest.fn<(trackedId: number) => { unwrap: () => Promise<unknown> }>()

jest.mock("@/store/propertiesApi", () => ({
  useGetTrackedPropertiesQuery: (args: ListArgs) => mockUseGetTrackedPropertiesQuery(args),
  useTrackPropertyMutation: () => [(externalId: string) => mockTrackTrigger(externalId), { isLoading: false }],
  useRemoveTrackedPropertyMutation: () => [(trackedId: number) => mockRemoveTrigger(trackedId), { isLoading: false }],
}))

beforeEach(() => {
  mockUseGetTrackedPropertiesQuery.mockReset()
  mockTrackTrigger.mockReset()
  mockRemoveTrigger.mockReset()
})

const ok = (value: unknown) => ({ unwrap: () => Promise.resolve(value) })
const failWith = (status: number) => ({
  unwrap: () => Promise.reject(Object.assign(new Error("request failed"), { status })),
})

// The tracked properties get the ids 7, 8, ... in the order given
function givenList(trackedExternalIds: string[]) {
  mockUseGetTrackedPropertiesQuery.mockReturnValue({
    isLoading: false,
    data: {
      trackedProperties: trackedExternalIds.map((externalId, index) => ({
        trackedId: index + 7,
        property: { externalId },
      })),
    },
  })
}

describe("TrackPropertyButton", () => {
  it("offers to track a property that is not tracked yet", () => {
    givenList([])

    render(<TrackPropertyButton externalId="mock-1" />)

    expect(screen.getByRole("button", { name: A.TRACK })).toBeEnabled()
  })

  it("shows a property that is tracked already as Tracked", () => {
    givenList(["mock-1"])

    render(<TrackPropertyButton externalId="mock-1" />)

    expect(screen.getByRole("button", { name: A.TRACKED })).toBeInTheDocument()
  })

  it("is disabled while the list is loading", () => {
    mockUseGetTrackedPropertiesQuery.mockReturnValue({ isLoading: true })

    render(<TrackPropertyButton externalId="mock-1" />)

    expect(screen.getByRole("button")).toBeDisabled()
  })

  it("asks the list for the first page, as big as the server allows", () => {
    givenList([])

    render(<TrackPropertyButton externalId="mock-1" />)

    expect(mockUseGetTrackedPropertiesQuery).toHaveBeenCalledWith({ page: 1, pageSize: 50 })
  })

  it("tracks the property and then shows Tracked, even when the list does not contain it", async () => {
    const user = userEvent.setup()
    givenList([])
    mockTrackTrigger.mockReturnValue(ok({ trackedId: 42 }))
    render(<TrackPropertyButton externalId="mock-1" />)

    await user.click(screen.getByRole("button", { name: A.TRACK }))

    expect(mockTrackTrigger).toHaveBeenCalledWith("mock-1")
    expect(await screen.findByRole("button", { name: A.TRACKED })).toBeInTheDocument()
  })

  it("stops tracking by the id of the row and shows Track Property again", async () => {
    const user = userEvent.setup()
    givenList(["mock-1"])
    mockRemoveTrigger.mockReturnValue(ok(undefined))
    render(<TrackPropertyButton externalId="mock-1" />)

    await user.click(screen.getByRole("button", { name: A.TRACKED }))

    expect(mockRemoveTrigger).toHaveBeenCalledWith(7)
    expect(await screen.findByRole("button", { name: A.TRACK })).toBeInTheDocument()
  })

  it("can stop tracking what it has just tracked, using the id from the answer", async () => {
    const user = userEvent.setup()
    givenList([])
    mockTrackTrigger.mockReturnValue(ok({ trackedId: 42 }))
    mockRemoveTrigger.mockReturnValue(ok(undefined))
    render(<TrackPropertyButton externalId="mock-1" />)

    await user.click(screen.getByRole("button", { name: A.TRACK }))
    await user.click(await screen.findByRole("button", { name: A.TRACKED }))

    expect(mockRemoveTrigger).toHaveBeenCalledWith(42)
  })

  it("says so and keeps the state when tracking fails", async () => {
    const user = userEvent.setup()
    givenList([])
    mockTrackTrigger.mockReturnValue(failWith(500))
    render(<TrackPropertyButton externalId="mock-1" />)

    await user.click(screen.getByRole("button", { name: A.TRACK }))

    expect(await screen.findByRole("alert")).toHaveTextContent(A.TRACK_ERROR)
    expect(screen.getByRole("button", { name: A.TRACK })).toBeInTheDocument()
  })

  it("says that the account has no agent profile when the server answers 409", async () => {
    const user = userEvent.setup()
    givenList([])
    mockTrackTrigger.mockReturnValue(failWith(409))
    render(<TrackPropertyButton externalId="mock-1" />)

    await user.click(screen.getByRole("button", { name: A.TRACK }))

    expect(await screen.findByRole("alert")).toHaveTextContent(A.TRACK_NO_PROFILE)
  })
})
