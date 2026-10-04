import { APILoadingStatus, useApiLoadingStatus } from '@vis.gl/react-google-maps'
import { googleMapsEnabled } from '@/lib/googleMaps'

export type GoogleMapsReadiness = 'disabled' | 'loading' | 'ready' | 'failed'

/**
 * Google Maps 스크립트 상태.
 * - disabled: 키가 없음 (APIProvider 가 아예 없음)
 * - loading : 스크립트 불러오는 중
 * - ready   : 사용 가능
 * - failed  : 로드/인증 실패 → 폴백 UI
 *
 * APIProvider 밖에서 호출해도 안전하다 (NOT_LOADED 를 돌려준다).
 */
export function useGoogleMapsReady(): GoogleMapsReadiness {
  const status = useApiLoadingStatus()
  if (!googleMapsEnabled) return 'disabled'
  switch (status) {
    case APILoadingStatus.LOADED:
      return 'ready'
    case APILoadingStatus.FAILED:
    case APILoadingStatus.AUTH_FAILURE:
      return 'failed'
    default:
      return 'loading'
  }
}
