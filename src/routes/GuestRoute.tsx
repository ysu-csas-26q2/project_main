import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

/** 이미 로그인한 사용자는 로그인/회원가입 화면 대신 플래너로 보낸다. */
export function GuestRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to="/planner" replace /> : <Outlet />
}
