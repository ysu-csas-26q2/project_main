/** 숫자를 1,000 단위 콤마로 */
export const formatNumber = (value: number) => value.toLocaleString('ko-KR')

/** 368000 → "₩368,000" */
export const formatWon = (value: number) => `₩${formatNumber(value)}`

/** 368000 → "368,000원" */
export const formatWonSuffix = (value: number) => `${formatNumber(value)}원`

/** 256 → "4시간 16분", 52 → "52분" */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}분`
  if (m === 0) return `${h}시간`
  return `${h}시간 ${String(m).padStart(2, '0')}분`
}

/** 파일명으로 쓸 수 없는 문자를 제거 */
export const sanitizeFileName = (name: string) =>
  name.replace(/[\\/:*?"<>|]/g, '').trim()
