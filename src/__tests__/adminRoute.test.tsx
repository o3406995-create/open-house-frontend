import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import AdminRoute from "@/components/AdminRoute"

// The store is replaced with a fake that holds the user that the test wants: what is checked is which page the route shows.
const mockUser = jest.fn<() => { role: string } | null>()

jest.mock("@/store/hooks", () => ({
  useAppSelector: (select: (state: unknown) => unknown) => select({ auth: { user: mockUser() } }),
}))

function renderAtAdmin() {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/" element={<p>the home page</p>} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <p>the page of the administrator</p>
            </AdminRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockUser.mockReset()
  mockUser.mockReturnValue({ role: "ADMIN" })
})

describe("AdminRoute", () => {
  it("shows the page to an administrator", () => {
    renderAtAdmin()

    expect(screen.getByText("the page of the administrator")).toBeInTheDocument()
    expect(screen.queryByText("the home page")).not.toBeInTheDocument()
  })

  it.each(["USER", "AGENT"])("sends a %s account to the home page, and does not show the page", (role) => {
    mockUser.mockReturnValue({ role })
    renderAtAdmin()

    expect(screen.getByText("the home page")).toBeInTheDocument()
    expect(screen.queryByText("the page of the administrator")).not.toBeInTheDocument()
  })

  it("sends a visitor who is not logged in to the home page", () => {
    mockUser.mockReturnValue(null)
    renderAtAdmin()

    expect(screen.getByText("the home page")).toBeInTheDocument()
    expect(screen.queryByText("the page of the administrator")).not.toBeInTheDocument()
  })

  it("does not take a role that only looks like the administrator for one", () => {
    mockUser.mockReturnValue({ role: "admin" })
    renderAtAdmin()

    expect(screen.getByText("the home page")).toBeInTheDocument()
  })
})
