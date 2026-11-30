import type { ComponentProps } from "react"
import { describe, it, expect } from "@jest/globals"
import { render, screen, within } from "@testing-library/react"
import FigureCard from "@/components/agentAnalytics/figureCard"
import { agentAnalyticsConstants as AN } from "@/common/constants"

const TITLE = "Saves"
const HELP = "Users who saved the property"

function show(extra: Partial<ComponentProps<typeof FigureCard>> = {}) {
  return render(<FigureCard title={TITLE} help={HELP} inPeriod={3} allTime={10} {...extra} />)
}

// The number that stands under a label of the card
const valueOf = (label: string) =>
  within(screen.getByRole("region", { name: TITLE })).getByText(label).nextElementSibling?.textContent

describe("FigureCard", () => {
  it("has its title as a heading, and is a region of that name", () => {
    show()

    expect(screen.getByRole("heading", { name: TITLE })).toBeInTheDocument()
    expect(screen.getByRole("region", { name: TITLE })).toBeInTheDocument()
  })

  it("shows the number of the period under its label", () => {
    show()

    expect(valueOf(AN.IN_PERIOD)).toBe("3")
  })

  it("shows the number of all time under its label", () => {
    show()

    expect(valueOf(AN.ALL_TIME)).toBe("10")
  })

  it("says what is counted", () => {
    show()

    expect(screen.getByText(HELP)).toBeInTheDocument()
  })

  it("shows 0 as a number and does not leave it blank", () => {
    show({ inPeriod: 0, allTime: 0 })

    expect([valueOf(AN.IN_PERIOD), valueOf(AN.ALL_TIME)]).toEqual(["0", "0"])
  })
})
