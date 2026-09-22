import { Navigate, Route, Routes } from 'react-router-dom'
import { SettingsLayout } from '@/components/layout/SettingsLayout'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlannerPage } from '@/pages/PlannerPage'
import { SignupPage } from '@/pages/SignupPage'
import { AiPlannerPage } from '@/pages/settings/AiPlannerPage'
import { AppearancePage } from '@/pages/settings/AppearancePage'
import { DeleteAccountPage } from '@/pages/settings/DeleteAccountPage'
import { DeparturePage } from '@/pages/settings/DeparturePage'
import { LogoutPage } from '@/pages/settings/LogoutPage'
import { NotificationsPage } from '@/pages/settings/NotificationsPage'
import { PrivacyPage } from '@/pages/settings/PrivacyPage'
import { SecurityPage } from '@/pages/settings/SecurityPage'
import { SettingsHomePage } from '@/pages/settings/SettingsHomePage'
import { TravelStylePage } from '@/pages/settings/TravelStylePage'
import { GuestRoute } from './GuestRoute'
import { ProtectedRoute } from './ProtectedRoute'

/**
 * 앱 라우트 정의.
 * 화면을 추가할 때는 pages/ 에 컴포넌트를 만들고 여기에 <Route> 만 등록한다.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/planner" element={<PlannerPage />} />

        <Route path="/settings" element={<SettingsLayout />}>
          <Route index element={<SettingsHomePage />} />
          <Route path="departure" element={<DeparturePage />} />
          <Route path="style" element={<TravelStylePage />} />
          <Route path="planner" element={<AiPlannerPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="appearance" element={<AppearancePage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="security" element={<SecurityPage />} />
          <Route path="logout" element={<LogoutPage />} />
          <Route path="delete-account" element={<DeleteAccountPage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/planner" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
