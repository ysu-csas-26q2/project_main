/* ------------------------------------------------------------------
 * 카카오(다음) 우편번호 서비스
 * https://postcode.map.kakao.com/guide — 키 없이 무료로 쓸 수 있다.
 * (t1.daumcdn.net 주소는 2026년 말 종료 예정이라 t1.kakaocdn.net 을 쓴다)
 * ------------------------------------------------------------------ */

const SCRIPT_URL = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'

/** oncomplete 로 넘어오는 값 중 실제로 쓰는 필드만 */
export interface PostcodeResult {
  zonecode: string
  /** 사용자가 고른 유형의 기본 주소 */
  address: string
  roadAddress: string
  jibunAddress: string
  /** 'R' = 도로명, 'J' = 지번 */
  userSelectedType: 'R' | 'J'
  buildingName: string
  /** 'Y' | 'N' */
  apartment: string
  bname: string
}

interface PostcodeOptions {
  oncomplete: (data: PostcodeResult) => void
  width?: string | number
  height?: string | number
}

interface PostcodeInstance {
  embed: (element: HTMLElement, options?: { q?: string; autoClose?: boolean }) => void
}

declare global {
  interface Window {
    daum?: { Postcode: new (options: PostcodeOptions) => PostcodeInstance }
  }
}

let loading: Promise<void> | null = null

/** 스크립트를 한 번만 불러온다. 실패하면 다음 호출에서 다시 시도한다. */
export function loadPostcodeScript(): Promise<void> {
  if (window.daum?.Postcode) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('카카오 우편번호 스크립트를 불러오지 못했어요.'))
    }
    document.head.appendChild(script)
  })
  return loading
}

/** 선택 결과를 화면용 주소 / 이름으로 정리한다. */
export function formatPostcodeResult(data: PostcodeResult) {
  const base = data.userSelectedType === 'R' ? data.roadAddress : data.jibunAddress
  /* 도로명 주소일 때만 (법정동, 건물명) 참고항목을 붙인다 — 가이드 예제와 같은 규칙 */
  const extras: string[] = []
  if (data.userSelectedType === 'R') {
    if (data.bname && /[동로가]$/.test(data.bname)) extras.push(data.bname)
    if (data.buildingName && data.apartment === 'Y') extras.push(data.buildingName)
  }
  const address = extras.length > 0 ? `${base} (${extras.join(', ')})` : base
  return {
    address,
    /** 건물명이 있으면 그걸, 없으면 주소 자체를 표시 이름으로 */
    name: data.buildingName || base,
  }
}
