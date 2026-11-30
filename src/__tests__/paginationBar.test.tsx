import type { ComponentProps } from "react"
import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import PaginationBar from "@/components/paginationBar"

const onPageChange = jest.fn<(page: number) => void>()

beforeEach(() => {
  onPageChange.mockReset()
})

function show(extra: Partial<ComponentProps<typeof PaginationBar>> = {}) {
  return render(
    <PaginationBar
      label="Pages"
      status="11-20 of 45"
      page={2}
      totalPages={5}
      busy={false}
      onPageChange={onPageChange}
      previousLabel="Previous"
      nextLabel="Next"
      {...extra}
    />,
  )
}

describe("PaginationBar", () => {
  it("is a navigation that a screen reader names", () => {
    show()

    expect(screen.getByRole("navigation", { name: "Pages" })).toBeInTheDocument()
  })

  it("says where the list is, in a live region", () => {
    show()

    expect(screen.getByText("11-20 of 45")).toHaveAttribute("aria-live", "polite")
  })

  it("has the two buttons under the names that it was given", () => {
    show({ previousLabel: "Back", nextLabel: "On" })

    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "On" })).toBeInTheDocument()
  })

  it("lets the reader go both ways in the middle", () => {
    show()

    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled()
  })

  it("does not let the reader go back from the first page", () => {
    show({ page: 1 })

    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled()
  })

  it("does not let the reader go on from the last page", () => {
    show({ page: 5 })

    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled()
  })

  it("makes both buttons wait while another page is loading", () => {
    show({ busy: true })

    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
  })

  it("asks for the page after, and for the page before", async () => {
    const user = userEvent.setup()
    show()

    await user.click(screen.getByRole("button", { name: "Next" }))
    await user.click(screen.getByRole("button", { name: "Previous" }))

    expect(onPageChange.mock.calls).toEqual([[3], [1]])
  })
})
