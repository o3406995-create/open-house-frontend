import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"
import { useAppSelector } from "@/store/hooks"
import { isAdmin } from "@/utils/adminAccounts"
import { adminConstants as A } from "@/common/constants"

// The pages of the administrator. It goes inside ProtectedRoute, which has waited for the session and has sent a visitor who
// is not logged in to the login page: what is left to check here is the kind of account. Anyone who is not an administrator
// is sent to the home page (the server would refuse the requests with 403 anyway, and the page should not be there).
export default function AdminRoute({ children }: { children: ReactNode }) {
  const role = useAppSelector((state) => state.auth.user?.role)

  if (!isAdmin(role)) return <Navigate to={A.HOME_ROUTE} replace />

  return <>{children}</>
}
