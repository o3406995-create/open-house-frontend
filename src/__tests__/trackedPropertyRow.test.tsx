import type { ComponentProps } from "react"
import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import TrackedPropertyRow from "@/components/agentProperties/trackedPropertyRow"
import type { OpenHouseDTO, TrackedPropertyDTO } from "@/store/propertiesApi"
import { agentPropertiesConstants as A, savedPropertiesConstants as S } from "@/common/constants"

// Local-time dates, so the tests do not depend on the machine's time zone
const NOW = new Date(2026, 10, 20, 8, 0).getTime()
const at = (day: number, hour: number) => new Date(2026, 10, day, hour, 0).toISOString()

const ADDRESS = "12 Example Street, Brisbane"

const house = (
  id: string,
  day: number,
  hour: number,
  status: OpenHouseDTO["status"] = "SCHEDULED",
): OpenHouseDTO => ({
  externalId: id,
  startDatetime: at(day, hour),
  endDatetime: at(day, hour + 1),
  status,
})

interface BuildOptions {
  openHouses?: OpenHouseDTO[]
  thumbnailUrl?: string | null
  carSpaces?: number | null
  saveCount?: number
  interestCount?: number
}

function build({
  openHouses = [house("mock-12-0", 20, 10), house("mock-12-1", 22, 10)],
  thumbnailUrl = null,
  carSpaces = 2,
  saveCount = 3,
  interestCount = 2,
}: BuildOptions = {}): TrackedPropertyDTO {
  return {
    trackedId: 12,
    addedAt: at(17, 9),
    saveCount,
    openHouseInterestCount: interestCount,
    property: {
      externalId: "mock-12",
      source: "mock",
      address: ADDRESS,
      suburb: "Brisbane",
      state: "QLD",
      postcode: "4000",
      price: 650000,
      displayPrice: "$650,000",
      bedrooms: 3,
      bathrooms: 2,
      carSpaces,
      propertyType: "House",
      latitude: -27.4698,
      longitude: 153.0251,
      thumbnailUrl,
      openHouses,
    },
  }
}

const onRemove = jest.fn<(trackedId: number) => void>()

beforeEach(() => {
  onRemove.mockReset()
})

function renderRow(extra: Partial<ComponentProps<typeof TrackedPropertyRow>> = {}) {
  return render(
    <MemoryRouter>
      <ul>
        <TrackedPropertyRow item={build()} nowMs={NOW} removing={false} onRemove={onRemove} {...extra} />
      </ul>
    </MemoryRouter>,
  )
}

describe("TrackedPropertyRow", () => {
  it("shows the address and the price and links to the details of the property", () => {
    renderRow()

    expect(screen.getByText(ADDRESS)).toBeInTheDocument()
    expect(screen.getByText("$650,000")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: A.VIEW_DETAILS })).toHaveAttribute("href", "/properties/mock-12")
  })

  it("shows how many users saved the property and how many added an open house", () => {
    renderRow()

    expect(screen.getByText(A.SAVED_BY(3))).toBeInTheDocument()
    expect(screen.getByText(A.ADDED_OPEN_HOUSE(2))).toBeInTheDocument()
  })

  it.each([
    [0, "0 users saved it"],
    [1, "1 user saved it"],
    [2, "2 users saved it"],
  ])("says it right for %i users", (count, text) => {
    renderRow({ item: build({ saveCount: count }) })

    expect(screen.getByText(text)).toBeInTheDocument()
  })

  it("marks an open house that is today and counts the others", () => {
    renderRow()

    expect(screen.getByText(S.TODAY)).toBeInTheDocument()
    expect(screen.getByText(S.MORE_OPEN_HOUSES(1))).toBeInTheDocument()
  })

  it("does not mark an open house on another day", () => {
    renderRow({ item: build({ openHouses: [house("mock-12-1", 22, 10)] }) })

    expect(screen.queryByText(S.TODAY)).not.toBeInTheDocument()
    expect(screen.queryByText(S.MORE_OPEN_HOUSES(1))).not.toBeInTheDocument()
  })

  it("says so when there is no open house to come", () => {
    renderRow({ item: build({ openHouses: [] }) })

    expect(screen.getByText(S.NO_UPCOMING_OPEN_HOUSE)).toBeInTheDocument()
  })

  it("ignores open houses that are over or cancelled", () => {
    renderRow({
      item: build({ openHouses: [house("old", 19, 10), house("cancelled", 21, 10, "CANCELLED")] }),
    })

    expect(screen.getByText(S.NO_UPCOMING_OPEN_HOUSE)).toBeInTheDocument()
  })

  it("shows the car spaces when there are some", () => {
    renderRow()

    expect(screen.getByText(S.CAR_SPACES)).toBeInTheDocument()
  })

  it("shows no car spaces when the snapshot has none", () => {
    renderRow({ item: build({ carSpaces: null }) })

    expect(screen.queryByText(S.CAR_SPACES)).not.toBeInTheDocument()
  })

  it("shows the thumbnail when there is one", () => {
    const { container } = renderRow({ item: build({ thumbnailUrl: "https://example.com/a.jpg" }) })

    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/a.jpg")
  })

  it("shows a placeholder when there is no thumbnail", () => {
    const { container } = renderRow()

    expect(container.querySelector("img")).toBeNull()
  })

  it("links to the analytics of the row", () => {
    renderRow()

    expect(screen.getByRole("link", { name: A.ANALYTICS })).toHaveAttribute("href", "/my-properties/12/analytics")
  })

  it("calls onRemove with the id of the row", async () => {
    const user = userEvent.setup()
    renderRow()

    await user.click(screen.getByRole("button", { name: A.REMOVE_LABEL(ADDRESS) }))

    expect(onRemove).toHaveBeenCalledWith(12)
  })

  it("disables the button while the row is being removed", () => {
    renderRow({ removing: true })

    expect(screen.getByRole("button", { name: A.REMOVE_LABEL(ADDRESS) })).toBeDisabled()
    expect(screen.getByText(A.REMOVING)).toBeInTheDocument()
  })
})
