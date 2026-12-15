import { describe, it, expect } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import ListingAgentCard from "@/components/property/listingAgentCard"
import type { AgentDTO } from "@/store/propertiesApi"
import { propertyDetailsConstants as D } from "@/common/constants"

const AGENT: AgentDTO = {
  name: "Sarah Mitchell",
  agencyName: "Harbour Realty",
  phone: "0400 123 456",
  email: "sarah@example.com",
  photoUrl: null,
}

function show(agent: Partial<AgentDTO> = {}, suburb = "Brisbane", postcode = "4000") {
  return render(
    <MemoryRouter>
      <ListingAgentCard agent={{ ...AGENT, ...agent }} suburb={suburb} postcode={postcode} />
    </MemoryRouter>,
  )
}

describe("ListingAgentCard: the way to more about the agent", () => {
  it("links to the profile of the agent when the agent is on this platform", () => {
    show({ agentId: 12 })

    expect(screen.getByRole("link", { name: D.VIEW_AGENT_PROFILE })).toHaveAttribute("href", "/agents/12")
    expect(screen.queryByRole("link", { name: /find agents/i })).not.toBeInTheDocument()
  })

  it.each([undefined, null])("links to the agents of the postcode of the property when agentId is %s", (agentId) => {
    show({ agentId })

    expect(screen.getByRole("link", { name: D.FIND_AGENTS_IN("Brisbane 4000") })).toHaveAttribute("href", "/agents?area=4000")
    expect(screen.queryByRole("link", { name: D.VIEW_AGENT_PROFILE })).not.toBeInTheDocument()
  })

  it("uses the suburb when the postcode is not four digits", () => {
    show({}, "New Farm", "")

    expect(screen.getByRole("link", { name: D.FIND_AGENTS_IN("New Farm") })).toHaveAttribute("href", "/agents?area=New+Farm")
  })

  it("no longer shows a button that says coming soon", () => {
    show({ agentId: 12 })

    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument()
  })

  it("keeps the contact details of the listing agent", () => {
    show()

    expect(screen.getByText("Sarah Mitchell")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "sarah@example.com" })).toBeInTheDocument()
  })

  it("lets a long name break inside the card", () => {
    show({ name: "demoagentdemoagentdemoagent", agencyName: "demorealtydemorealtydemorealty" })

    expect(screen.getByText("demoagentdemoagentdemoagent")).toHaveClass("break-words")
    expect(screen.getByText("demorealtydemorealtydemorealty")).toHaveClass("break-words")
  })
})
