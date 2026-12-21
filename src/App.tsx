import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import { AuthPage } from './pages/AuthPage'
import { AppShell } from './pages/AppShell'
import { CommunityDetailPage, CreateCommunityPage, ExplorePage, HomePage, MyCommunitiesPage } from './pages/CommunityPages'
import { ProfilePage } from './pages/ProfilePage'
import { ModulePage, ResourceCategoryPage, VideoPage } from './pages/LearningPages'
import { AcceptInvitationPage } from './pages/AcceptInvitationPage'
import { NotificationsPage } from './pages/NotificationsPage'

function ProtectedRoutes() {
  const { auth } = useAuth()
  const location = useLocation()
  if (!auth) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

function RouteTitle() {
  const location = useLocation()

  useEffect(() => {
    const fixedTitles: Record<string, string> = {
      '/': 'Home',
      '/login': 'Sign in',
      '/register': 'Create account',
      '/communities': 'Explore communities',
      '/communities/me': 'My communities',
      '/communities/new': 'Create community',
      '/profile': 'Profile',
      '/notifications': 'Notifications',
    }
    const categoryMatch = location.pathname.match(/^\/modules\/[^/]+\/resources\/([^/]+)$/)
    const routeTitle = fixedTitles[location.pathname] ??
      (location.pathname.startsWith('/invitations/') ? 'Community invitation'
        : location.pathname.startsWith('/resources/') ? 'Video'
          : categoryMatch ? `${categoryMatch[1].charAt(0).toUpperCase()}${categoryMatch[1].slice(1)}`
            : 'Community')
    document.title = `${routeTitle} | Community Learning`
  }, [location.pathname])

  return null
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <RouteTitle />
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/invitations/:token" element={<AcceptInvitationPage />} />
          <Route element={<ProtectedRoutes />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/communities" element={<ExplorePage />} />
              <Route path="/communities/me" element={<MyCommunitiesPage />} />
              <Route path="/communities/new" element={<CreateCommunityPage />} />
              <Route path="/communities/:slug" element={<CommunityDetailPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/modules/:moduleId" element={<ModulePage />} />
              <Route path="/modules/:moduleId/resources/:category" element={<ResourceCategoryPage />} />
              <Route path="/resources/:resourceId" element={<VideoPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
