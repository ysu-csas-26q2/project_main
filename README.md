# 여정 (Yeojeong) — AI 국내 여행 플래너

React + TypeScript + Vite 로 만든 AI 여행 일정 플래너 웹 UI입니다.
기획 시안(PDF)의 화면을 그대로 구현하고, 각 화면이 실제로 동작하도록 상태와 상호작용을 붙였습니다.

## 실행

```bash
npm run install:all   # 프론트 + server/ 의존성 설치
cp server/.env.example server/.env   # DB 접속 정보, JWT 키 입력

npm run dev:server    # API 서버  http://localhost:4000  (터미널 1)
npm run dev           # 프론트    http://localhost:5173  (터미널 2, /api 는 4000 으로 프록시)

npm run build         # 프론트 타입 체크 + 프로덕션 빌드
npm run typecheck     # 프론트 + 서버 타입 검사
```

회원가입 화면에서 계정을 만들면 원격 MariaDB `users` 테이블에 저장되고, 가입한 계정으로만 로그인할 수 있습니다.
(Google 로그인 버튼은 아직 연결되지 않아 안내 토스트만 뜹니다.)

### 인증 서버 (`server/`)

Express + `mariadb` 드라이버로 만든 최소 인증 API입니다. 기동 시 `users` 테이블이 없으면 자동으로 만듭니다
([schema.sql](server/schema.sql) 참고). 비밀번호는 bcrypt(12 라운드)로 해시해 저장하고, 로그인하면 JWT 를 발급합니다.

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | `{ name, email, password }` → `{ token, user }` · 중복 이메일이면 `409 EMAIL_TAKEN` |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ token, user }` · 실패 시 `401 INVALID_CREDENTIALS` |
| `GET` | `/api/auth/me` | `Authorization: Bearer <token>` → `{ user }` |
| `DELETE` | `/api/auth/me` | 계정 삭제 → `204` |

에러 응답은 항상 `{ code, message, field? }` 형태이며, `field` 가 있으면 프론트가 해당 입력칸 아래에 메시지를 표시합니다.

프론트를 서버와 다른 도메인에 배포할 때는 `VITE_API_URL=https://api.example.com` 을 빌드 환경 변수로 넣고,
서버의 `CORS_ORIGIN` 에 프론트 도메인을 추가합니다.

## 구현된 화면

| 경로 | 화면 |
| --- | --- |
| `/login` | 로그인 |
| `/signup` | 회원가입 |
| `/planner` | AI 여행 플래너 (타임라인 / 지도 / 동선 탭) |
| `/settings` | 설정 홈 |
| `/settings/departure` | 기본 출발지 및 교통 |
| `/settings/style` | 여행 스타일 및 예산 |
| `/settings/planner` | AI 플래너 응답 |
| `/settings/notifications` | 알림 |
| `/settings/appearance` | 외관 및 접근성 |
| `/settings/privacy` | 개인정보 및 데이터 |
| `/settings/security` | 보안 및 비밀번호 |
| `/settings/logout` | 로그아웃 확인 |
| `/settings/delete-account` | 계정 삭제 확인 |

모달: 여행 일정 공유하기, 이미지로 저장, 로그아웃/계정 삭제 확인.

## 주요 상호작용

- **AI 대화**: 메시지를 보내면 규칙 기반 목업 AI가 답하고, 요청 내용에 따라 일정 데이터를 실제로 수정합니다.
  (`"A코스로 해줘"`, `"2일차 저녁 바꿔줘"`, `"숙소 추천"`, `"예산 얼마야"`, `"날씨"` 등)
- **코스 선택**: A/B/C 코스를 고르면 헤더 제목과 선택 상태가 함께 바뀝니다.
- **Day 탭 / 뷰 전환**: 타임라인·지도·동선 뷰와 Day 필터가 서로 연동됩니다.
- **지도**: 확대/축소, 핀 선택, Day별 동선 필터. 동선 요약에서 Day를 누르면 지도가 그 날로 이동합니다.
- **설정**: 모든 컨트롤이 동작하며 "저장"을 누를 때만 반영됩니다(변경 전에는 저장/취소 비활성).
  테마·글자 크기·고대비는 저장하면 앱 전체에 즉시 적용됩니다.
- **영속성**: 설정은 `localStorage` 에 저장됩니다. 로그인 세션(JWT)은 "로그인 상태 유지"를 켜면 `localStorage`,
  끄면 `sessionStorage` 에 저장되며 앱 시작 시 `/api/auth/me` 로 유효성을 확인합니다.

## 폴더 구조

```
src/
├── main.tsx                # 엔트리
├── App.tsx                 # 프로바이더 조립
├── routes/                 # 라우트 정의 + 접근 제어(Protected/Guest)
├── pages/                  # 화면 단위 컴포넌트 (라우트 1:1)
│   └── settings/           # 설정 하위 화면
├── components/
│   ├── ui/                 # 디자인 시스템 프리미티브 (Button, TextField, Modal …)
│   ├── layout/             # AppShell, Sidebar, AuthLayout, SettingsLayout
│   ├── planner/            # 플래너 전용 (ChatPanel, Timeline, BudgetCard …)
│   ├── map/                # 지도 · 동선 (MapCanvas, MapView, RouteSummary)
│   ├── modals/             # 공유 / 이미지 저장 / 확인 대화상자
│   └── settings/           # 설정 화면 공통 틀 (SettingsPanel)
├── context/                # 전역 상태 (Auth, Trip, Settings, Toast)
├── hooks/                  # useLocalStorage, useSettingsDraft
├── lib/                    # 순수 함수 (format, validation, route, aiPlanner) + API 클라이언트 (api, authApi)
├── data/                   # 목업 데이터 (여행, 대화, 기본 설정)
├── types/                  # 도메인 타입 한곳에 모음
└── styles/                 # 디자인 토큰 + 전역 CSS

server/
├── src/index.ts            # Express 앱 + 기동 (테이블 자동 생성)
├── src/auth.ts             # /api/auth 라우터 (signup / login / me / delete), requireAuth
├── src/db.ts               # MariaDB 커넥션 풀, ensureSchema
├── src/validation.ts       # 서버 측 입력 검증
├── src/errors.ts           # HttpError, 공통 에러 핸들러
├── src/env.ts              # 환경 변수 로드·검증
└── .env.example            # 접속 정보 템플릿
```

### 설계 규칙

1. **스타일은 토큰만 참조한다.** 색·간격·타이포는 모두 [tokens.css](src/styles/tokens.css) 의 CSS 변수를 쓰고,
   컴포넌트 CSS에 색상 리터럴을 쓰지 않습니다. 다크 테마·고대비·글자 크기가 전부 이 파일에서 갈라집니다.
2. **컴포넌트 1개 = `.tsx` + 같은 이름의 `.css`.** 클래스 이름은 블록 단위 접두사(`.chat__input`)를 씁니다.
3. **UI 프리미티브는 도메인을 모른다.** `components/ui` 는 여행 개념을 참조하지 않으므로 다른 화면에서 재사용할 수 있습니다.
4. **전역 상태는 context 4개로 고정.** 화면은 `useAuth` / `useTrip` / `useSettings` / `useToast` 만 사용합니다.
5. **순수 로직은 `lib/`.** 포맷·검증·동선 계산은 컴포넌트 밖에 두어 단위 테스트를 붙이기 쉽게 했습니다.

## 실제 API를 붙일 때

목업을 걷어내는 지점을 한곳에 모아 두었습니다.

- **AI 응답** → [`src/lib/aiPlanner.ts`](src/lib/aiPlanner.ts) 의 `generateReply` 만 교체합니다.
  호출부([`TripContext`](src/context/TripContext.tsx))는 `{ message, apply? }` 형태만 알고 있습니다.
- **지도** → [`src/components/map/MapCanvas.tsx`](src/components/map/MapCanvas.tsx) 를 카카오/네이버 지도 SDK로 바꿉니다.
  좌표는 0~100 비율(`MapPlace.x/y`)로만 주고받으므로 상위 컴포넌트는 손댈 필요가 없습니다.
- **인증** → 완료. [`AuthContext`](src/context/AuthContext.tsx) 가 [`src/lib/authApi.ts`](src/lib/authApi.ts) 를 통해 `server/` 와 통신합니다.
- **설정 저장** → [`SettingsContext`](src/context/SettingsContext.tsx) 의 `localStorage` 호출을 API 요청으로 바꿉니다.
  (`useAuth().token` 을 `apiFetch` 의 `token` 옵션으로 넘기면 됩니다.)
- **이미지 저장** → [`SaveImageModal`](src/components/modals/SaveImageModal.tsx) 의 `save()` 에서
  캔버스 렌더링(html-to-image 등) 후 다운로드를 붙입니다.
- **여행 데이터** → [`src/data/trips.ts`](src/data/trips.ts) 를 서버 응답으로 대체합니다. 타입은 [`src/types`](src/types/index.ts) 그대로 씁니다.

## 접근성 · 반응형

- 모든 컨트롤에 키보드 조작과 `aria-*` 상태를 붙였습니다(`role="switch"`, `role="radiogroup"`, `aria-pressed` 등).
- 모달은 ESC 닫기, 배경 스크롤 잠금, 첫 입력칸 자동 포커스를 지원합니다.
- 1240px / 1100px / 900px 브레이크포인트에서 3단 → 2단 → 1단으로 접힙니다.
- `prefers-reduced-motion` 을 존중하고, 고대비 모드를 별도로 제공합니다.
