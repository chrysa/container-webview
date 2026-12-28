import { Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AppHeader } from './AppHeader'

export default function Layout() {
  const { isAuthenticated } = useAuth()
  return (
    <>
      {isAuthenticated && <AppHeader />}
      <main>
        <Outlet />
      </main>
    </>
  )
}
