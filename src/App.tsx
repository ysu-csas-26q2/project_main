import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { SettingsProvider } from '@/context/SettingsContext'
import { ToastProvider } from '@/context/ToastContext'
import { TripProvider } from '@/context/TripContext'
import { AppRoutes } from '@/routes'

/**
 * 프로바이더 구성 순서
 * Settings → Toast → Auth → Trip
 * (Toast 는 Auth/Trip 에서 알림을 띄우므로 더 바깥에 둔다)
 */
export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <ToastProvider>
          <AuthProvider>
            <TripProvider>
              <AppRoutes />
            </TripProvider>
          </AuthProvider>
        </ToastProvider>
      </SettingsProvider>
    </BrowserRouter>
  )
}
