/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API 서버 주소. 비어 있으면 같은 오리진(/api → Vite 프록시) */
  readonly VITE_API_URL?: string
  /** Google Maps JavaScript API 브라우저 키 (HTTP 리퍼러 제한 권장) */
  readonly VITE_GOOGLE_MAPS_API_KEY?: string
  /** Advanced Marker 에 필요한 Map ID. 비어 있으면 DEMO_MAP_ID */
  readonly VITE_GOOGLE_MAPS_MAP_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
