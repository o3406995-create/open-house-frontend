import type { ComponentProps } from "react"
import { describe, it, expect, jest } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import PropertyActions from "@/components/property/propertyActions"
import { propertyDetailsConstants as D } from "@/common/constants"

// The three buttons are replaced with stubs that only show their name: each makes requests of its own and has
// tests of its own. What is checked here is which of them the actions show for which kind of account. A stub is
// only read when it renders, so the factories below can be hoisted.
const mockStub = (label: string) => <button type="button">{label}</button>

jest.mock("@/components/property/addOpenHouseButton", () => ({
  __esModule: true,
  default: () => mockStub("add-open-house"),
}))

jest.mock("@/components/property/savePropertyButton", () => ({
  __esModule: true,
  default: () => mockStub("save-property"),
}))

jest.mock("@/components/agentProperties/trackPropertyButton", () => ({
  __esModule: true,
  default: (props: { externalId: string }) => mockStub(`track-property:${props.externalId}`),
}))

function show(extra: Partial<ComponentProps<typeof PropertyActions>> = {}) {
  return render(
    <PropertyActions
      externalId="mock-1"
      listingUrl={null}
      canSave={false}
      openHouseExternalId="mock-1-0"
      {...extra}
    />,
  )
}

// The names of the buttons that are shown, in the order they are shown
const buttons = () => screen.queryAllByRole("button").map((button) => button.textContent)

describe("PropertyActions", () => {
  it("gives an agent the Track button, and neither Add nor Save", () => {
    show({ canSave: false, canTrack: true })

    expect(buttons()).toEqual(["track-property:mock-1"])
  })

  it("gives a user Add and Save, and no Track button when canTrack is not given", () => {
    show({ canSave: true })

    expect(buttons()).toEqual(["add-open-house", "save-property"])
  })

  it("gives an administrator none of them", () => {
    show({ canSave: false, canTrack: false })

    expect(buttons()).toEqual([])
  })

  it("hands the id of the property to the Track button", () => {
    show({ externalId: "mock-77", canTrack: true })

    expect(screen.getByText("track-property:mock-77")).toBeInTheDocument()
  })

  it("keeps the link to the listing for an agent", () => {
    show({ canTrack: true, listingUrl: "https://example.com/listing" })

    expect(screen.getByRole("link", { name: D.OPEN_EXTERNAL })).toHaveAttribute(
      "href",
      "https://example.com/listing",
    )
  })

  it("has no link when there is no listing url", () => {
    show({ canTrack: true })

    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })
})
