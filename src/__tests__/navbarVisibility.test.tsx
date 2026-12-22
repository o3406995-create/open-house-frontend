import { describe, it, expect, jest } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { Provider } from "react-redux"
import { configureStore } from "@reduxjs/toolkit"
import App from "@/App"
import authReducer from "@/store/authSlice"
import { authApi } from "@/store/authApi"
import { propertiesApi } from "@/store/propertiesApi"
import { navbarConstants as N } from "@/common/constants"

// The session is not asked for (the real request needs fetch, which jsdom does not have)
jest.mock("@/store/authApi", () => ({
  ...(jest.requireActual("@/store/authApi") as object),
  useGetCurrentUserQuery: () => ({}),
}))
jest.mock("@/components/notifications/notificationBell", () => ({ __esModule: true, default: () => null }))
jest.mock("@/components/timeZoneReporter", () => ({ __esModule: true, default: () => null }))

function showAt(path: string) {
  const store = configureStore({
    reducer: { auth: authReducer, [authApi.reducerPath]: authApi.reducer, [propertiesApi.reducerPath]: propertiesApi.reducer },
    middleware: (getDefault) => getDefault().concat(authApi.middleware, propertiesApi.middleware),
  })

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<App />}>
            <Route path="login" element={<p>login page</p>} />
            <Route path="register" element={<p>register page</p>} />
            <Route path="contact-us" element={<p>contact page</p>} />
            <Route path="*" element={<p>some page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

describe("the bar at the top", () => {
  it.each(["/login", "/register"])("is not on %s, and the page is", (path) => {
    showAt(path)

    expect(screen.queryByRole("banner")).toBeNull()
    expect(screen.queryByText(N.BRAND_NAME)).toBeNull()
    expect(screen.getByText(path === "/login" ? "login page" : "register page")).toBeInTheDocument()
  })

  it.each(["/contact-us", "/a-page-that-does-not-exist-yet"])("is on %s", (path) => {
    showAt(path)

    expect(screen.getByRole("banner")).toBeInTheDocument()
    expect(screen.getByText(N.BRAND_NAME)).toBeInTheDocument()
  })
})
