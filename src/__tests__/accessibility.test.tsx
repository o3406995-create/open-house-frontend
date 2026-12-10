import { describe, it, expect, jest } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { Provider } from "react-redux"
import { configureStore } from "@reduxjs/toolkit"
import App from "@/App"
import ContentLayout from "@/layouts/contentLayout"
import LoginPage from "@/pages/loginPage"
import RegisterPage from "@/pages/registerPage"
import ContactUs from "@/pages/ContactUs"
import AreaSearchForm from "@/components/agentDirectory/areaSearchForm"
import AccountFilters from "@/components/admin/accountFilters"
import NavbarSearch from "@/components/navbarSearch"
import PaginationBar from "@/components/paginationBar"
import authReducer, { setUser } from "@/store/authSlice"
import { authApi } from "@/store/authApi"
import { propertiesApi } from "@/store/propertiesApi"
import type { User } from "@/api/types"
import { navbarConstants as N } from "@/common/constants"
import { a11yViolations } from "@/test/a11y"

// What is checked here is the shell (the bar and the grid), the pages with no data of their own and the small forms.
// The pages that load data have their own check in their own test file, with the data that they show.

// The session is not asked for (the real request needs fetch, which jsdom does not have); the rest of the api is real
jest.mock("@/store/authApi", () => ({
  ...(jest.requireActual("@/store/authApi") as object),
  useGetCurrentUserQuery: () => ({}),
}))

// These two make requests of their own and are not part of the bar's layout (the bell is read in its own test file)
jest.mock("@/components/notifications/notificationBell", () => ({
  __esModule: true,
  default: () => <a href="/notifications">Notifications</a>,
}))
jest.mock("@/components/timeZoneReporter", () => ({ __esModule: true, default: () => null }))

const USER: User = { user_id: 1, name: "Sam", email: "sam@example.com", role: "USER", status: "ACTIVE" }

function show(ui: React.ReactElement, user?: User) {
  const store = configureStore({
    reducer: { auth: authReducer, [authApi.reducerPath]: authApi.reducer, [propertiesApi.reducerPath]: propertiesApi.reducer },
    middleware: (getDefault) => getDefault().concat(authApi.middleware, propertiesApi.middleware),
  })
  if (user) store.dispatch(setUser(user))

  return render(
    <Provider store={store}>
      <MemoryRouter>{ui}</MemoryRouter>
    </Provider>,
  )
}

const hamburger = () => screen.getByRole("button", { name: N.MENU_OPEN_LABEL })

describe("the check itself", () => {
  it("finds an image without a text alternative and a button without a name", async () => {
    const { container } = render(
      <div>
        <img src="a.png" />
        <button type="button" />
      </div>,
    )

    const found = await a11yViolations(container)

    expect(found.join("\n")).toContain("image-alt")
    expect(found.join("\n")).toContain("button-name")
  })

  it("finds nothing in markup that has a label and a name", async () => {
    const { container } = render(
      <form>
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" />
        <button type="submit">Send</button>
      </form>,
    )

    expect(await a11yViolations(container)).toEqual([])
  })
})

describe("accessibility: the shell", () => {
  it("has no violations for a visitor", async () => {
    const { container } = show(<App />)

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no violations for a signed-in user", async () => {
    const { container } = show(<App />, USER)

    expect(await a11yViolations(container)).toEqual([])
  })

  // jsdom does not read the style sheet, so the bar of a wide screen (hidden below md) and the menu of a narrow one
  // (hidden from md) are both in the page, and axe sees the same landmark twice. In a browser only one is shown.
  it("has no violations with the menu of a narrow screen open", async () => {
    const { container } = show(<App />, USER)

    await userEvent.click(hamburger())

    expect(await a11yViolations(container, { skip: ["landmark-unique"] })).toEqual([])
  })
})

describe("accessibility: the pages with no data", () => {
  it.each([
    ["the login page", <LoginPage />],
    ["the register page", <RegisterPage />],
    ["the contact page", <ContactUs />],
  ])("has no violations on %s", async (_name, page) => {
    const { container } = show(page)

    expect(await a11yViolations(container)).toEqual([])
  })
})

describe("accessibility: the small forms", () => {
  it("has no violations in the search of the agents, with its error showing", async () => {
    const { container } = show(<AreaSearchForm initialValue="" initiallyInvalid={true} onSearch={() => undefined} />)

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no violations in the filters of the accounts", async () => {
    const { container } = show(<AccountFilters value={{ q: "", role: "", status: "" }} onChange={() => undefined} />)

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no violations in the search of the bar", async () => {
    const { container } = show(<NavbarSearch />)

    expect(await a11yViolations(container)).toEqual([])
  })

  it("has no violations in the bar of the pages", async () => {
    const { container } = show(
      <PaginationBar
        label="Pages"
        status="1-10 of 25"
        page={2}
        totalPages={3}
        busy={false}
        onPageChange={() => undefined}
        previousLabel="Previous page"
        nextLabel="Next page"
      />,
    )

    expect(await a11yViolations(container)).toEqual([])
  })
})

// The classes below are the layout rules of the design (see the breakpoints in the checklist). jsdom does not lay
// anything out, so what is checked is that the classes that make the layout are still there; how it looks at each
// width is for the manual checklist.
describe("responsive layout: the grid", () => {
  it("has 4 columns on a phone, 12 from sm, and side padding at every width", () => {
    const { container } = render(<ContentLayout>content</ContentLayout>)
    const grid = container.firstElementChild

    expect(grid).toHaveClass("grid", "grid-cols-4", "sm:grid-cols-12", "px-4")
  })

  it("lets a page that is edge to edge skip the grid and its padding", () => {
    const { container } = render(<ContentLayout fullBleed>content</ContentLayout>)
    const wrapper = container.firstElementChild

    expect(wrapper).not.toHaveClass("grid")
    expect(wrapper).not.toHaveClass("px-4")
  })
})

describe("responsive layout: the bar", () => {
  it("hides the links below md and the menu button from md", () => {
    show(<App />, USER)

    expect(screen.getAllByRole("navigation", { hidden: true })[0]).toHaveClass("hidden", "md:flex")
    expect(hamburger()).toHaveClass("md:hidden")
  })

  it("has a menu button with a name that says whether the menu is open and which menu it is", async () => {
    show(<App />, USER)

    expect(hamburger()).toHaveAttribute("aria-expanded", "false")
    expect(hamburger()).toHaveAttribute("aria-controls", N.MOBILE_MENU_ID)

    await userEvent.click(hamburger())

    const close = screen.getByRole("button", { name: N.MENU_CLOSE_LABEL })
    expect(close).toHaveAttribute("aria-expanded", "true")
    expect(document.getElementById(N.MOBILE_MENU_ID)).toBeInTheDocument()
  })

  it("closes the menu when a link of it is followed", async () => {
    show(<App />, USER)
    await userEvent.click(hamburger())

    const menu = document.getElementById(N.MOBILE_MENU_ID) as HTMLElement
    const [firstLink] = Array.from(menu.querySelectorAll("a"))
    await userEvent.click(firstLink as HTMLElement)

    expect(document.getElementById(N.MOBILE_MENU_ID)).not.toBeInTheDocument()
    expect(hamburger()).toHaveAttribute("aria-expanded", "false")
  })
})
