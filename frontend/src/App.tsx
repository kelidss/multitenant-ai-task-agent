import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { isAuthenticated, logout } from './api/auth'
import { onUnauthorized } from './api/client'
import LoginPage from './pages/LoginPage'
import TasksPage from './pages/TasksPage'

// Root component: shows the login page or the tasks page depending on the
// stored token. (A router library is not needed for two screens.)
export default function App() {
  const queryClient = useQueryClient()
  const [loggedIn, setLoggedIn] = useState(isAuthenticated())

  const handleLogout = useCallback(() => {
    logout()
    // Drop every cached response so the next user never sees this user's data.
    queryClient.clear()
    setLoggedIn(false)
  }, [queryClient])

  // Any 401 from an authenticated request (expired token) logs the user out.
  useEffect(() => {
    onUnauthorized(handleLogout)
    return () => onUnauthorized(null)
  }, [handleLogout])

  if (!loggedIn) {
    return <LoginPage onLogin={() => setLoggedIn(true)} />
  }

  return <TasksPage onLogout={handleLogout} />
}
