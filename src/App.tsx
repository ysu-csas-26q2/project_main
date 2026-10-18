import { BrowserRouter } from 'react-router-dom'
import { GoogleMapsProvider } from '@/components/map/GoogleMapsProvider'
import { AuthProvider } from '@/context/AuthContext'
import { SettingsProvider } from '@/context/SettingsContext'
import { ToastProvider } from '@/context/ToastContext'
import { TripProvider } from '@/context/TripContext'
import { useServerSettingsSync } from '@/hooks/useServerSettingsSync'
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
              <ServerSettingsSync />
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

/** 로그인 시 서버에 저장된 설정(기본 출발지)을 불러온다 */
function ServerSettingsSync() {
  useServerSettingsSync()
  return null
}
