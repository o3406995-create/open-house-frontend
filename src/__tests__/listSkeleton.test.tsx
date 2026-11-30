import { describe, it, expect } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import ListSkeleton from "@/components/listSkeleton"

const LABEL = "Loading the list"

describe("ListSkeleton", () => {
  it("is a status that a screen reader names", () => {
    render(<ListSkeleton label={LABEL} />)

    expect(screen.getByRole("status", { name: LABEL })).toBeInTheDocument()
  })

  it("has three rows when nothing is said", () => {
    const { container } = render(<ListSkeleton label={LABEL} />)

    expect(container.querySelectorAll(".p-4")).toHaveLength(3)
  })

  it("has the number of rows that was asked for", () => {
    const { container } = render(<ListSkeleton label={LABEL} rows={5} />)

    expect(container.querySelectorAll(".p-4")).toHaveLength(5)
  })

  it("begins each row with a picture by default", () => {
    const { container } = render(<ListSkeleton label={LABEL} />)

    expect(container.querySelectorAll(".h-14.w-20")).toHaveLength(3)
    expect(container.querySelectorAll(".rounded-full")).toHaveLength(0)
  })

  it("begins each row with a dot when it is asked to", () => {
    const { container } = render(<ListSkeleton label={LABEL} leading="dot" />)

    expect(container.querySelectorAll(".rounded-full")).toHaveLength(3)
    expect(container.querySelectorAll(".h-14.w-20")).toHaveLength(0)
  })

  it("has two bars of text in each row", () => {
    const { container } = render(<ListSkeleton label={LABEL} rows={2} />)

    expect(container.querySelectorAll(".space-y-2 > div")).toHaveLength(4)
  })
})
