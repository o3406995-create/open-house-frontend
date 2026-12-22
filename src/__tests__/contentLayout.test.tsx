import { describe, it, expect } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import ContentLayout from "@/layouts/contentLayout"

// jsdom has no layout, so these check the classes that make the strip: its width, its place in the middle, and that it keeps the
// side space of the grid. How it looks at each width was checked in a real browser.
// The text is the child of the strip itself, so the element that holds it is the strip
const strip = () => screen.getByText("content")

describe("ContentLayout: the strip", () => {
  it("puts the content in a strip in the middle, as wide as wide pages are, when no width is given", () => {
    render(<ContentLayout>content</ContentLayout>)

    expect(strip()).toHaveClass("mx-auto", "w-full", "max-w-7xl", "py-4")
  })

  it.each([
    ["narrow", "max-w-3xl"],
    ["medium", "max-w-5xl"],
    ["wide", "max-w-7xl"],
  ] as const)("makes the strip %s: %s", (width, widthClass) => {
    render(<ContentLayout width={width}>content</ContentLayout>)

    expect(strip()).toHaveClass("mx-auto", "w-full", widthClass)
  })

  it("keeps the space at the sides of the grid, and gives pages no space of their own at the sides", () => {
    render(<ContentLayout width="narrow">content</ContentLayout>)

    expect(strip().parentElement?.parentElement).toHaveClass("px-4", "grid")
    expect(strip()).not.toHaveClass("px-4", "px-6")
  })

  it("gives a plain page no strip, no grid and no padding: it lays itself out", () => {
    render(<ContentLayout width="plain">content</ContentLayout>)

    const page = screen.getByText("content")
    expect(page.className).toContain("flex-1")
    expect(page.className).not.toContain("max-w-")
    expect(page.className).not.toContain("col-span-")
    expect(page.className).not.toContain("px-4")
  })

  it("has no strip and no grid for an edge-to-edge page, whatever its width", () => {
    render(
      <ContentLayout fullBleed width="narrow">
        content
      </ContentLayout>,
    )

    expect(screen.getByText("content").className).not.toContain("max-w-")
    expect(screen.getByText("content").className).not.toContain("col-span")
    expect(screen.getByText("content")).toHaveClass("flex-1", "flex-col")
  })
})
