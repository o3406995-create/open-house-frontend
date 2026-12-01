import { describe, it, expect } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import FindAgentsLink from "@/components/search/findAgentsLink"
import { searchPageConstants as S } from "@/common/constants"

function show(href: string) {
  return render(
    <MemoryRouter>
      <FindAgentsLink href={href} />
    </MemoryRouter>,
  )
}

describe("FindAgentsLink", () => {
  it("is a link with the name of the button", () => {
    show("/agents")

    expect(screen.getByRole("link", { name: S.FIND_AGENTS_BUTTON })).toBeInTheDocument()
  })

  it("goes to the list for the area that it was given", () => {
    show("/agents?area=4000")

    expect(screen.getByRole("link", { name: S.FIND_AGENTS_BUTTON })).toHaveAttribute("href", "/agents?area=4000")
  })

  it("goes to the list with no area when it was given none", () => {
    show("/agents")

    expect(screen.getByRole("link", { name: S.FIND_AGENTS_BUTTON })).toHaveAttribute("href", "/agents")
  })
})
