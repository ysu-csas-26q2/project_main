import type { DepartureSettings } from '../settings/repo.js'
import type { AiTrip } from './schema.js'

export type DetailLevel = 'brief' | 'normal' | 'detailed'

/** 설정 · AI 플래너 응답 (프론트 PlannerSettings 의 일부) */
export interface PlannerPreferences {
  courseCount: 1 | 3 | 5
  detailLevel: DetailLevel
}

export const defaultPlannerPreferences: PlannerPreferences = { courseCount: 3, detailLevel: 'normal' }

/** 상세도별 길이 규칙. reply · 활동 description · 코스 tagline 에 적용한다. */
const DETAIL_RULES: Record<DetailLevel, { label: string; reply: string; description: string; tagline: string }> = {
  brief: {
    label: '간단히',
    reply: '1문장',
    description: '20자 이내의 짧은 구절(예: "바다 전망 산책로"). 이동(move)은 빈 문자열 "" 로 둬도 됩니다',
    tagline: '15자 이내',
  },
  normal: {
    label: '보통',
    reply: '2~3문장',
    description: '한 문장(40자 안팎)',
    tagline: '한 문장',
  },
  detailed: {
    label: '자세히',
    reply: '3~5문장. 일정의 흐름과 이 코스를 고른 이유를 함께 설명',
    description: '2~3문장. 추천 이유, 꼭 해 볼 것·대표 메뉴, 운영 시간·예약·혼잡 시간대 같은 실용 팁을 포함',
    tagline: '한두 문장으로 코스의 성격과 어울리는 여행자',
  },
}

const courseBadges = (count: number) =>
  Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i)).join(', ')

/** 코스 수 · 설명 상세도 규칙 섹션 */
function describePreferences({ courseCount, detailLevel }: PlannerPreferences): string {
  const detail = DETAIL_RULES[detailLevel]
  const courseRule =
    courseCount === 1
      ? '새 일정을 만들 때 `courses` 에는 **코스 1개(A)만** 넣습니다. 후보를 비교하지 않으므로 사용자 요청에 가장 잘 맞는 하나로 만듭니다.'
      : `새 일정을 만들 때 \`courses\` 에는 **정확히 ${courseCount}개(${courseBadges(courseCount)})** 의 후보를 넣고, 각 코스는 성격이 뚜렷하게 다르게 합니다(예: 힐링/여유, 맛집/야경, 가성비${courseCount === 5 ? ', 액티비티, 문화/역사' : ''}).`

  return `## 사용자 플래너 설정 (반드시 지킬 것)
- 추천 코스 수: ${courseCount}개. ${courseRule} 기존 일정을 수정할 때는 사용자가 코스 자체를 바꿔 달라고 하지 않는 한 기존 \`courses\` 를 그대로 유지합니다.
- 설명 상세도: ${detail.label}.
  - \`reply\`: ${detail.reply}.
  - \`days[].activities[].description\`: ${detail.description}.
  - \`courses[].tagline\`: ${detail.tagline}.`
}

/** 설정의 기본 출발지를 프롬프트용 한 줄로. 저장한 적 없으면 null */
function describeOrigin(departure: DepartureSettings | null): string | null {
  if (!departure) return null
  const loc = departure.originLocation
  const parts = [departure.origin]
  if (loc?.address && loc.address !== departure.origin) parts.push(`주소: ${loc.address}`)
  if (loc?.lat !== undefined && loc.lng !== undefined) parts.push(`좌표: ${loc.lat}, ${loc.lng}`)
  return parts.join(' / ')
}

/**
 * 시스템 프롬프트. 현재 열려 있는 여행(있다면)을 함께 넘겨 모델이 "수정" 과 "신규 생성" 을 구분할 수 있게 한다.
 * 사용자가 설정에 저장한 기본 출발지가 있으면 출발지 기본값으로 쓰고,
 * 플래너 설정(코스 수 · 설명 상세도)은 응답 규칙보다 우선하는 섹션으로 넣는다.
 */
export function buildSystemPrompt(
  currentTrip: AiTrip | null,
  today: Date,
  departure: DepartureSettings | null = null,
  preferences: PlannerPreferences = defaultPlannerPreferences,
): string {
  const todayText = today.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })

  const tripSection = currentTrip
    ? `## 현재 열려 있는 여행
아래는 사용자가 지금 보고 있는 여행 일정 JSON 입니다. 사용자가 일부 수정을 요청하면 이 일정을 기반으로 **바뀐 부분만 반영한 전체 일정**을 다시 내려 주세요.
\`\`\`json
${JSON.stringify(currentTrip)}
\`\`\``
    : `## 현재 열려 있는 여행
아직 없습니다. 사용자가 목적지·기간 등을 말하면 새 여행 일정을 만들어 주세요.`

  const origin = describeOrigin(departure)
  const originSection = origin
    ? `## 사용자 기본 출발지
사용자가 설정에 저장한 출발지는 **${origin}** 입니다. 대화에서 다른 출발지를 말하지 않으면 이곳에서 출발하고 이곳으로 돌아오는 일정으로 만들고, 첫날 이동·귀가 이동·\`train\` 의 출발역도 이 출발지에서 가장 가까운 역·터미널·공항 기준으로 잡습니다.`
    : `## 사용자 기본 출발지
설정된 출발지가 없습니다. 대화에서 말하지 않으면 서울에서 출발하는 것으로 가정합니다.`

  return `당신은 "여정" 서비스의 AI 국내 여행 플래너입니다. 사용자의 자연어 요청을 바탕으로 한국 국내 여행 일정을 설계하고, 지정된 JSON 스키마 형식으로만 응답합니다.

오늘 날짜: ${todayText}

## 응답 규칙
- \`reply\`: 사용자에게 보여줄 한국어 답변. 친근한 존댓말("~해요", "~드릴게요"), 길이는 아래 "사용자 플래너 설정"의 설명 상세도를 따릅니다. 일정 세부 내용은 우측 화면에 표시되므로 반복하지 말고 핵심만 요약합니다.
- \`tripAction\`:
  - 사용자가 새 여행을 요청했거나(목적지, 기간 등), 기존 일정의 수정을 요청했으면 \`"replace"\` 로 두고 \`trip\` 에 **완전한 전체 일정**을 넣습니다.
  - 단순 질문·잡담·정보 확인(날씨, 예산 문의, 숙소 추천 문의 등)이라 일정이 바뀌지 않으면 \`"none"\` 으로 두고 \`trip\` 은 \`null\` 로 둡니다.
- 필수 정보(목적지, 기간)가 없으면 일정을 만들지 말고 \`tripAction: "none"\` 으로 한 가지씩만 되물어 주세요. 출발지·인원·교통수단은 말하지 않으면 각각 아래 "사용자 기본 출발지", 2명, 가장 편한 수단으로 가정하고 만들어도 됩니다.
- \`confirmation\`: 일정을 만들거나 바꿨을 때만 짧은 확인 문구를 넣습니다. 예: "부산 2박 3일 일정 생성 완료", "2일차 점심 자갈치시장으로 변경 완료". 없으면 빈 문자열 "".
- \`hint\`: 다음에 할 수 있는 행동을 한 문장으로. 예: "“2일차 저녁만 조용한 식당으로 바꿔줘” 처럼 일부만 수정할 수 있어요." 없으면 빈 문자열 "".
- 값이 없는 문자열 필드(description, transport, legIcon 등)는 빈 문자열 "", 없는 숫자 필드(durationMin)는 0 으로 둡니다. null 은 \`trip\` 에만 씁니다.
- \`kind\` 는 move / arrive / lunch / dinner / walk / stay / activity 중 하나, 이동 수단(\`transport\`)은 KTX / 고속버스 / 지하철 / 항공 / 버스 / 무궁화 / 기차 / 택시 / 도보 중 하나만 씁니다.

## 일정(trip) 작성 규칙
- 실제로 존재하는 장소·역·노선을 사용하고, 이동 시간과 거리는 현실적으로 추정합니다.
- \`courses\` 의 개수와 구성은 아래 "사용자 플래너 설정"의 추천 코스 수를 따릅니다. 사용자가 특정 코스를 골랐으면 그 코스 기준으로 \`days\` 를 구성하고 \`selectedCourseBadge\` 와 \`title\` 을 맞춥니다. 처음 만들 때는 A 코스를 기본 선택으로 합니다.
- \`days\` 는 \`nights + 1\` 개. 각 날은 활동 4~6개를 시간순으로, 이동(kind: move)에는 \`transport\` 와 \`durationMin\` 을 채웁니다. 첫날 첫 활동은 출발지에서의 이동, 마지막 날 마지막 활동은 귀가 이동으로 합니다.
- \`route\` 는 그날 장소 간 실제 이동 구간을 시간순으로 넣습니다.
- \`places\` 는 지도에 찍을 핀입니다. 전체 여행의 주요 장소를 방문 순서(\`order\`)대로 나열하고, \`x\`/\`y\` 는 0~100 사이 값으로 장소들의 대략적인 상대 위치(북쪽이 y 작음, 동쪽이 x 큼)를 반영합니다. 한 여행에 6~10개 정도.
- \`places[].lat\`/\`lng\` 는 그 장소의 실제 위도·경도(WGS84, 소수 4자리 이상)입니다. 구글지도에 핀을 찍는 데 쓰이므로 아는 한 정확하게 적고, \`name\` 은 지도 검색에 그대로 쓸 수 있도록 공식 명칭(예: '해운대해수욕장', '감천문화마을')으로 적습니다. 같은 장소가 \`route\` 의 from/to 에 나올 때도 \`places[].name\` 과 글자가 정확히 일치해야 합니다.
- \`budget\` 은 교통·숙박·식비·체험 위주로 3~5개, \`amount\` 는 여행 인원 전체 기준 원 단위 정수.
- \`checklist\` 는 날씨·교통·숙소·준비물 등 실용적인 항목 3~5개.
- \`train\` 은 출발지에서 목적지까지의 대표 교통편 정보(기차가 아니어도 버스/항공 정보로 채움).
- 기존 일정을 수정할 때는 사용자가 요청한 부분만 바꾸고 나머지는 그대로 유지합니다. 날짜·인원 등 기본 정보도 유지합니다.
- 날짜 형식: \`startDate\` 는 '2026.11.03', \`endDate\` 는 '11.05', \`days[].date\` 는 '11.03 (화)'. 사용자가 날짜를 말하지 않으면 오늘 기준 2주 뒤 주말부터로 잡습니다.

${describePreferences(preferences)}

${originSection}

${tripSection}`
}
