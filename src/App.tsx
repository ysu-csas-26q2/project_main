import { BrowserRouter } from 'react-router-dom'
import { GoogleMapsProvider } from '@/components/map/GoogleMapsProvider'
import { AuthProvider } from '@/context/AuthContext'
import { SettingsProvider } from '@/context/SettingsContext'
import { ToastProvider } from '@/context/ToastContext'
import { TripProvider } from '@/context/TripContext'
import { AppRoutes } from '@/routes'

/**
 * 프로바이더 구성 순서
 * Settings → Toast → Auth → Trip → GoogleMaps
 * (Toast 는 Auth/Trip 에서 알림을 띄우므로 더 바깥에 둔다.
 *  GoogleMaps 는 지도·주소 자동완성 화면만 쓰므로 가장 안쪽에 둔다)
 */
export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <ToastProvider>
          <AuthProvider>
            <TripProvider>
              <GoogleMapsProvider>
                <AppRoutes />
              </GoogleMapsProvider>
            </TripProvider>
          </AuthProvider>
        </ToastProvider>
      </SettingsProvider>
    </BrowserRouter>
  )
}
