import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './store/store.ts'
import './index.css'
import App from './App.tsx'
import SearchPage from './pages/SearchPage.tsx'
import PropertyDetailsPage from './pages/PropertyDetailsPage.tsx'
import ContactUs from './pages/ContactUs.tsx'
import LoginPage from './pages/loginPage.tsx'
import RegisterPage from './pages/registerPage.tsx'
import FindAgents from './pages/FindAgents.tsx'
import AgentDetail from './pages/AgentDetail.tsx'
import MyProfile from './pages/MyProfile.tsx'
import MyOpenHouses from './pages/MyOpenHouses.tsx'
import SavedProperties from './pages/SavedProperties.tsx'
import Notifications from './pages/Notifications.tsx'
import MyProperties from './pages/MyProperties.tsx'
import AgentAnalytics from './pages/AgentAnalytics.tsx'
import AdminAccounts from './pages/AdminAccounts.tsx'
import AdminAgent from './pages/AdminAgent.tsx'
import ProtectedRoute from './components/ProtectedRoute.tsx'
import AdminRoute from './components/AdminRoute.tsx'
import {
  adminConstants as ADM,
  agentAnalyticsConstants as AN,
  agentDirectoryConstants as AD,
  agentProfileEditConstants as PE,
  agentPropertiesConstants as A,
  notificationsConstants as N,
  propertyDetailsConstants as D,
} from '@/common/constants'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />}>
            <Route
              index
              element={
                <ProtectedRoute>
                  <SearchPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={D.ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <PropertyDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="agents"
              element={
                <ProtectedRoute>
                  <FindAgents />
                </ProtectedRoute>
              }
            />
            <Route
              path={AD.DETAIL_ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <AgentDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path={PE.ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <MyProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="my-open-houses"
              element={
                <ProtectedRoute>
                  <MyOpenHouses />
                </ProtectedRoute>
              }
            />
            <Route
              path="saved-properties"
              element={
                <ProtectedRoute>
                  <SavedProperties />
                </ProtectedRoute>
              }
            />
            <Route
              path={N.ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              }
            />
            <Route
              path={A.ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <MyProperties />
                </ProtectedRoute>
              }
            />
            <Route
              path={AN.ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <AgentAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path={ADM.ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminAccounts />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path={ADM.AGENT_ROUTE_PATTERN}
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminAgent />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route path="contact-us" element={<ContactUs />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)