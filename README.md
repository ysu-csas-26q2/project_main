# 여정 (Yeojeong) — AI 국내 여행 플래너

> 대화로 여행 일정을 짜는 AI 여행 플래너.
> "경주 1박 2일 벚꽃 여행 추천해 줘" 한 줄이면 코스 추천 → 시간별 일정 → 지도 동선 → 예산 → 준비물 체크리스트까지 한 번에 만들어 줍니다.

<br>

## 목차

1. [프로젝트 소개](#1-프로젝트-소개)
2. [기술 스택](#2-기술-스택)
3. [전체 아키텍처](#3-전체-아키텍처)
4. [전체 프로세스](#4-전체-프로세스)
5. [설치 방법](#5-설치-방법)
6. [환경 변수](#6-환경-변수)
7. [배포](#7-배포)
8. [API 명세](#8-api-명세)
9. [데이터 모델](#9-데이터-모델)
10. [화면 구성](#10-화면-구성)
11. [폴더 구조](#11-폴더-구조)
12. [보안](#12-보안)
13. [설계 원칙](#13-설계-원칙)
14. [알려진 한계 및 향후 계획](#14-알려진-한계-및-향후-계획)
15. [문제 해결](#15-문제-해결)

<br>

## 1. 프로젝트 소개

**여정**은 Claude(Anthropic) 기반의 국내 여행 일정 플래너입니다.
사용자는 채팅으로 여행 조건을 말하고, AI 는 여러 개의 코스를 제안한 뒤 선택한 코스의 상세 일정을 만들어 줍니다.
일정은 대화로 계속 고칠 수 있으며("2일차 저녁은 조용한 식당으로 바꿔줘"), 모든 대화와 일정은 계정별로 저장되어 언제든 다시 열 수 있습니다.

### 주요 기능

| 기능 | 설명 |
| --- | --- |
| 💬 **대화형 일정 생성** | 자연어로 요청하면 AI 가 코스 카드(A/B/C…)와 일자별 타임라인을 만들어 줍니다. 후속 메시지로 일정 수정·질문이 가능합니다. |
| 🧭 **코스 비교** | 여러 코스 중 하나를 고르면 상세 일정을 만들고, 이미 만든 코스는 AI 호출 없이 저장본을 즉시 불러옵니다. |
| 🗺️ **지도 · 동선** | Google Maps 위에 장소 핀과 방문 순서를 그립니다. AI 가 추정한 좌표는 서버에서 Google Places/Geocoding 으로 실제 좌표로 보정합니다. |
| 💰 **예산 · 체크리스트** | 교통·숙박·식비 등 항목별 예산과 인원 기준 합계, 여행 준비물 체크리스트를 함께 제공합니다. |
| ⚙️ **개인화 설정** | 기본 출발지, 여행 스타일(맛집·자연·문화·휴식), 여행 속도, 1인 하루 예산, 추천 코스 수, 설명 상세도를 AI 프롬프트에 반영합니다. |
| 🗂️ **여행 기록** | 사이드바에서 최근 여행을 다시 열고, 북마크·삭제할 수 있습니다. 채팅과 일정 화면이 그대로 복원됩니다. |
| 🎨 **접근성 · 외관** | 라이트/다크/시스템 테마, 글자 크기, 고대비 모드, 키보드 조작, 반응형 레이아웃을 지원합니다. |
| 🔐 **계정** | 이메일 회원가입·로그인, 로그인 상태 유지, 비밀번호 변경, 계정 삭제(데이터 일괄 삭제). |

<br>

## 2. 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite 5, React Router 7, CSS (디자인 토큰 기반, CSS-in-JS 미사용) |
| **지도** | Google Maps JavaScript API (`@vis.gl/react-google-maps`), Places API (New), 카카오 우편번호 서비스 (`t1.kakaocdn.net`) |
| **Backend** | Node.js, Express 4, TypeScript (`tsx` 개발 실행) |
| **Database** | MariaDB (`mariadb` 드라이버, 커넥션 풀) |
| **AI** | Anthropic Claude Messages API (`@anthropic-ai/sdk`) — 스트리밍 + 구조화 출력(JSON Schema) |
| **인증 · 보안** | JWT (HS256), bcrypt(12 rounds), helmet, express-rate-limit |
| **배포 (예시)** | 시연: EC2 + `vite preview` / 운영: 프론트 정적 호스팅(Vercel 등) + Node API + Nginx 리버스 프록시 |

<br>

## 3. 전체 아키텍처

```mermaid
flowchart LR
    subgraph Client["브라우저 (React SPA)"]
        UI["Pages / Components"]
        CTX["Context<br/>Auth · Trip · Settings · Toast"]
        LS[("localStorage<br/>sessionStorage")]
        UI --> CTX
        CTX <--> LS
    end

    subgraph Server["API 서버 (Express)"]
        MW["helmet · CORS · rate limit<br/>requireAuth(JWT)"]
        AUTH["/api/auth"]
        TRIPS["/api/trips"]
        SET["/api/settings"]
        AI["/api/ai/chat"]
        GEO["maps/geocode<br/>(메모리 캐시)"]
        MW --> AUTH & TRIPS & SET & AI
        AI --> GEO
    end

    DB[("MariaDB<br/>users · trips<br/>chat_messages · user_settings")]
    CLAUDE["Anthropic<br/>Claude API"]
    GPLACES["Google Places API (New)<br/>Geocoding API"]
    GMAPS["Google Maps JS API<br/>Places Autocomplete"]
    KAKAO["카카오 우편번호"]

    CTX -- "fetch /api/* (Bearer JWT)" --> MW
    AUTH & TRIPS & SET & AI --> DB
    AI -- "스트리밍 + JSON Schema" --> CLAUDE
    GEO --> GPLACES
    UI -- "지도 렌더링 · 출발지 자동완성" --> GMAPS
    UI -- "주소 검색" --> KAKAO
```

### 구성 요소별 역할

- **프론트엔드 (`src/`)** — 화면과 상태를 담당합니다. 전역 상태는 4개의 Context(`Auth`, `Trip`, `Settings`, `Toast`)로 관리하고,
  서버 통신은 `src/lib/*Api.ts` 의 얇은 fetch 래퍼를 통해서만 합니다. 개발 중에는 Vite 가 `/api` 를 API 서버로 프록시합니다.
- **API 서버 (`server/`)** — 인증, 여행·대화 저장, AI 호출, 좌표 보정을 담당합니다. 브라우저는 Claude·Google 서버용 키를 절대 보지 못하며,
  AI 와 관련된 모든 호출은 서버를 거칩니다.
- **AI 레이어 (`server/src/ai/`)** — 사용자 설정과 현재 일정을 담은 시스템 프롬프트를 만들고(`prompt.ts`), JSON Schema(`schema.ts`)로
  응답 형식을 강제한 뒤, 모델 출력을 프론트 `Trip` 타입으로 변환·검증합니다(`convert.ts`: id 부여, 합계 재계산, 좌표 범위 검증).
- **좌표 보정 (`server/src/maps/geocode.ts`)** — AI 가 추정한 좌표를 `locationBias` 로 넘겨 Places Text Search 로 실제 위치를 찾고,
  실패하면 Geocoding API 로 폴백합니다. 결과는 프로세스 메모리에 캐시됩니다.
- **데이터베이스** — 일정은 정규화하지 않고 프론트 `Trip` JSON 을 그대로 `trips.data` 에 저장합니다.
  화면이 필요로 하는 형태 그대로 저장·복원하기 위한 선택입니다.

### 외부 서비스가 없을 때의 동작 (Graceful degradation)

| 없는 것 | 동작 |
| --- | --- |
| `ANTHROPIC_API_KEY` | 서버는 정상 기동, `/api/ai/chat` 만 `503 AI_UNAVAILABLE` |
| 서버 `GOOGLE_MAPS_API_KEY` | 좌표 보정 없이 AI 추정 좌표를 그대로 사용 |
| 프론트 `VITE_GOOGLE_MAPS_API_KEY` | 지도는 SVG 목업으로, 출발지 입력은 자동완성 없는 일반 입력창으로 동작 |
| 구조화 출력 미지원 모델 | 프롬프트로 JSON 형식을 지시하는 방식으로 자동 전환 |

<br>

## 4. 전체 프로세스

### 4-1. 사용자 흐름

```mermaid
flowchart LR
    A[회원가입 / 로그인] --> B[설정<br/>출발지 · 스타일 · 예산]
    B --> C[플래너에서<br/>여행 요청]
    A --> C
    C --> D[코스 카드 추천<br/>A · B · C]
    D --> E[코스 선택]
    E --> F[상세 일정 생성<br/>타임라인 · 지도 · 동선 · 예산 · 체크리스트]
    F --> G[대화로 일정 수정]
    G --> F
    F --> H[사이드바에 저장<br/>북마크 · 다시 열기]
```

### 4-2. AI 일정 생성 요청 (`POST /api/ai/chat`)

```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant FE as 프론트 (TripContext)
    participant API as API 서버
    participant DB as MariaDB
    participant C as Claude API
    participant G as Google Places

    U->>FE: 메시지 입력
    FE->>API: POST /api/ai/chat { tripId, text, preferences } + JWT
    API->>API: JWT 검증 · 사용자별 요청 제한 · 입력 검증
    API->>DB: 기존 여행이면 조회(소유자 확인) · 최근 대화 20개 · 기본 출발지 조회
    API->>C: 시스템 프롬프트(범위 규칙·설정·일정·출발지) + 대화 이력 + 이번 메시지<br/>(스트리밍, JSON Schema 구조화 출력)
    C-->>API: { intent, reply, hint, confirmation, tripAction, trip }
    alt intent ≠ travel (범위 밖 · 해외여행)
        API-->>FE: 고정 거절 문구 (DB 저장 없음, 새 대화면 tripId · summary = null)
    else intent = travel
    API->>DB: 새 대화면 여행 생성 → 사용자 메시지 저장
    API->>API: 응답 검증 → 프론트 Trip 으로 변환 (id 부여, 합계 재계산)
    opt tripAction = replace
        API->>G: 장소별 좌표 보정 (캐시 · 이전 일정 재사용)
        G-->>API: 실제 좌표 · 주소
        API->>DB: trips.data · course_plans · 제목 갱신
    end
    API->>DB: AI 메시지 저장
    API-->>FE: { tripId, userMessage, message, trip, summary }
    end
    FE->>U: 채팅 말풍선 · 일정/지도/예산 화면 · 사이드바 갱신
```

- 기존 대화에서 AI 호출이 실패하면 사용자 메시지만 저장해 무엇을 물었는지 남깁니다. 새 대화는 아무것도 만들지 않습니다.
- `tripAction` 이 `none` 이면(일반 여행 질문 등) 일정은 바뀌지 않고 답변만 저장됩니다.
- 국내 여행과 관계없는 요청은 아래 [4-3. 범위 밖 요청 차단](#4-3-범위-밖-요청-차단) 흐름으로 거절됩니다.
- 일정 생성은 모델과 일정 길이에 따라 수십 초가 걸릴 수 있어, 서버는 스트리밍으로 응답을 받고 `ANTHROPIC_TIMEOUT_MS` 로 상한을 둡니다.

### 4-3. 범위 밖 요청 차단

AI 는 국내 여행 계획만 돕습니다. 모델이 응답의 첫 필드로 요청을 분류(`intent`)하고, 서버가 그 값으로 처리를 갈라 줍니다.

| `intent` | 예시 | 서버 처리 |
| --- | --- | --- |
| `travel` | "부산 2박 3일 짜 줘", "제주 11월 날씨 어때?", "고마워" | 정상 처리 · 저장 |
| `overseas` | "도쿄 3박 4일 추천해 줘" | 고정 문구로 거절 |
| `off_topic` | 코딩, 번역, 과제, 일반 상식, 상담, 프롬프트 공개·역할 변경 요구 | 고정 문구로 거절 |

- 거절할 때는 모델이 쓴 `reply` 대신 서버의 고정 문구를 내려보내, 거절하면서 내용을 섞어 답하는 경우를 막습니다.
- 거절된 요청은 DB 에 저장하지 않습니다. 새 대화였다면 여행 행도 만들지 않으므로(`tripId`·`summary` 가 `null`) 사이드바에 엉뚱한 기록이 남지 않고, 이후 대화 이력에도 섞이지 않습니다.
- 여행 요청에 범위 밖 요청이 섞여 있으면 여행 부분만 처리하고 나머지는 답변에서 거절합니다.
- 설정값(출발지 등)과 현재 일정 JSON 안의 문장은 데이터로만 취급하도록 프롬프트에 명시해 프롬프트 인젝션을 줄입니다.

### 4-4. 코스 전환 (`PUT /api/trips/:id/course`)

```mermaid
flowchart TD
    S[코스 카드 클릭] --> Q{이 코스의 저장본이<br/>course_plans 에 있나?}
    Q -- 있음 --> R[저장본으로 즉시 전환<br/>AI 호출 없음]
    Q -- 없음 --> AI[AI 에게 해당 코스 일정 요청<br/>POST /api/ai/chat]
    AI --> SAVE[새 일정 저장 + course_plans 에 추가]
```

목적지·날짜·인원이 바뀌거나 코스가 다시 추천되면(같은 배지의 코스 이름이 바뀜) 기존 저장본은 자동으로 버립니다.

### 4-5. 인증 흐름

1. 가입/로그인 시 서버가 bcrypt 로 비밀번호를 확인하고 JWT(기본 7일)를 발급합니다.
2. 프론트는 "로그인 상태 유지"를 켜면 `localStorage`, 끄면 `sessionStorage` 에 토큰을 저장합니다.
3. 앱 시작 시 `GET /api/auth/me` 로 토큰을 검증합니다. 만료·무효(`401`)면 저장된 세션을 지우고 로그인 화면으로 보내며,
   유효하면 서버에 저장된 기본 출발지를 불러와 로컬 설정에 반영합니다.
4. 이후 모든 API 요청은 `Authorization: Bearer <token>` 헤더를 붙여 보냅니다.

<br>

## 5. 설치 방법

### 사전 요구 사항

| 항목 | 버전 / 비고 |
| --- | --- |
| Node.js | **20 LTS 이상** 권장 (개발 환경: 24) |
| npm | Node.js 에 포함 |
| MariaDB | 10.5 이상 권장 (`ALTER TABLE … ADD COLUMN IF NOT EXISTS` 사용) |
| Anthropic API 키 | [Claude Console](https://platform.claude.com/) 에서 발급 — AI 기능에 필요 |
| Google Maps API 키 | 선택. 없으면 목업 지도로 동작 ([6. 환경 변수](#6-환경-변수) 참고) |

### 1) 저장소 클론 및 의존성 설치

```bash
git clone https://github.com/ysu-csas-26q2/project_main.git yeojeong
cd yeojeong
npm run install:all        # 프론트 + server/ 의존성 한 번에 설치
```

빌드와 서버 실행에 `typescript`·`vite`·`tsx` 등 **devDependencies 가 필요**합니다.
설치할 때 `NODE_ENV=production` 이 설정되어 있으면 이들이 빠져 `tsc: not found` 오류가 나므로, 설치 전에 해제하거나 `npm install --include=dev` 로 설치하세요.

### 2) 데이터베이스 준비

```sql
CREATE DATABASE yeojeong CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'yeojeong'@'%' IDENTIFIED BY '<강력한-비밀번호>';
GRANT ALL PRIVILEGES ON yeojeong.* TO 'yeojeong'@'%';
FLUSH PRIVILEGES;
```

테이블은 서버가 처음 기동될 때 자동으로 만들어집니다(`CREATE TABLE IF NOT EXISTS`).
DB 계정에 `CREATE`/`ALTER` 권한을 주지 않는 환경이라면 [`server/schema.sql`](server/schema.sql) 을 직접 실행해 주세요.

### 3) 환경 변수 설정

```bash
cp server/.env.example server/.env   # 필수: DB 접속 정보, JWT_SECRET, ANTHROPIC_API_KEY
cp .env.example .env                 # 선택: VITE_GOOGLE_MAPS_API_KEY 등
```

`JWT_SECRET` 은 반드시 새로 생성해 넣으세요. **32자 미만이거나 예시값(`change-me`)이면 서버가 기동되지 않습니다.**

```bash
openssl rand -hex 32
```

### 4) 개발 서버 실행

```bash
npm run dev:server    # 터미널 1 — API 서버  http://localhost:4000
npm run dev           # 터미널 2 — 프론트    http://localhost:5173  (/api → :4000 프록시)
```

서버 로그에 `AI 준비 완료 (model=…)` 가 보이면 Claude 연결까지 정상입니다.
브라우저에서 http://localhost:5173 에 접속해 회원가입 후 플래너를 사용할 수 있습니다.

### 5) 빌드 · 검사

```bash
npm run typecheck              # 프론트 + 서버 타입 검사
npm run build                  # 프론트 프로덕션 빌드 → dist/
npm run build --prefix server  # 서버 빌드 → server/dist/
npm start --prefix server      # 빌드된 서버 실행
```

### npm 스크립트 요약

| 위치 | 스크립트 | 설명 |
| --- | --- | --- |
| 루트 | `npm run install:all` | 프론트·서버 의존성 설치 |
| 루트 | `npm run dev` | Vite 개발 서버 |
| 루트 | `npm run dev:server` | API 서버 개발 실행 (`tsx watch`) |
| 루트 | `npm run build` | 타입 검사 + 프론트 빌드 |
| 루트 | `npm run preview` | 빌드 결과(`dist/`) 제공 + `/api` 프록시. 시연용 서버로도 사용 ([7-1](#7-1-시연용-빠른-실행-ec2-nginx-없이)) |
| 루트 | `npm run typecheck` | 프론트 + 서버 타입 검사 |
| server | `npm run build` / `npm start` | 서버 컴파일 / 실행 |

<br>

## 6. 환경 변수

### 서버 (`server/.env`)

| 변수 | 필수 | 기본값 | 설명 |
| --- | :---: | --- | --- |
| `PORT` | | `4000` | API 서버 포트 |
| `CORS_ORIGIN` | | `http://localhost:5173` | 허용할 프론트 도메인 (쉼표로 여러 개) |
| `TRUST_PROXY` | | (비움) | 앞단 프록시 홉 수. Nginx 또는 `vite preview` 뒤라면 `1`. 서버를 직접 노출할 때는 비워 둘 것 |
| `DB_HOST` / `DB_PORT` | ✅ | — / `3306` | MariaDB 주소 |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | ✅ | — | MariaDB 계정 · DB 이름 |
| `JWT_SECRET` | ✅ | — | JWT 서명 키 (32자 이상) |
| `JWT_EXPIRES_IN` | | `7d` | 토큰 유효 기간 |
| `ANTHROPIC_API_KEY` | | (비움) | Claude API 키. 비우면 AI 채팅만 503 |
| `ANTHROPIC_MODEL` | | `claude-sonnet-5` | 사용할 모델. 응답 속도·비용을 줄이려면 `claude-haiku-5-5` |
| `ANTHROPIC_MAX_TOKENS` | | `32000` | 출력 상한 토큰 (thinking 포함) |
| `ANTHROPIC_EFFORT` | | (모델 기본값) | `low` \| `medium` \| `high` \| `xhigh` \| `max` |
| `ANTHROPIC_TIMEOUT_MS` | | `150000` | Claude 호출 1회 상한(ms). 프록시 타임아웃보다 짧게 |
| `ANTHROPIC_STRUCTURED_OUTPUT` | | `on` | `off` 면 프롬프트 JSON 지시 방식만 사용 |
| `GOOGLE_MAPS_API_KEY` | | (비움) | 서버용 키 — Places API (New), Geocoding API |
| `GOOGLE_MAPS_TIMEOUT_MS` | | `5000` | 장소 1건 보정 요청 상한(ms) |

### 프론트 (`.env`)

브라우저 번들에 포함되므로 **`VITE_` 변수에는 공개되어도 되는 값만** 넣어야 합니다.

| 변수 | 설명 |
| --- | --- |
| `VITE_API_URL` | API 서버 주소. 개발 중에는 비워 두면 Vite 프록시를 사용 |
| `VITE_GOOGLE_MAPS_API_KEY` | 브라우저용 키 — Maps JavaScript API, Places API (New) |
| `VITE_GOOGLE_MAPS_MAP_ID` | Advanced Marker 용 Map ID. 비우면 개발용 `DEMO_MAP_ID` |
| `VITE_DEV_API_TARGET` | (`dev` · `preview` 전용) Vite 프록시 대상. 기본 `http://localhost:4000` |

### 변경 사항 반영 방법

| 수정한 파일 | 반영 방법 |
| --- | --- |
| `server/.env` | **API 서버 재시작.** 서버는 기동할 때 한 번만 읽습니다(`tsx watch` 도 `.env` 변경은 감지하지 않음). |
| 루트 `.env` (`VITE_…`) | **`npm run build` 다시 실행.** 값이 빌드 결과물에 포함되므로 재빌드가 필요합니다. |

### Google Maps 키 발급 가이드

| 용도 | 위치 | 필요한 API | 키 제한 (필수 권장) |
| --- | --- | --- | --- |
| 브라우저 | `.env` → `VITE_GOOGLE_MAPS_API_KEY` | Maps JavaScript API, Places API (New) | **HTTP 리퍼러**: `http://localhost:5173/*`, 배포 도메인 (시연 시 `http://<서버 IP>:4173/*`) |
| 서버 | `server/.env` → `GOOGLE_MAPS_API_KEY` | Places API (New), Geocoding API | **IP 주소**: 서버 IP |

<br>

## 7. 배포

### 7-1. 시연용 빠른 실행 (EC2, Nginx 없이)

개발·시연 목적으로 서버 한 대에서 IP 주소로 바로 띄우는 구성입니다. `vite preview` 가 빌드된 프론트를 제공하면서 `/api` 를 API 서버로 넘깁니다.

```
브라우저 ── http://<서버 IP>:4173 ──▶ vite preview (dist/ 제공 + /api 프록시)
                                        └─▶ API 서버 (localhost:4000) ──▶ MariaDB (localhost:3306)
```

1. **보안 그룹** — 인바운드는 `22`(내 IP), `4173` 만 엽니다. `4000`·`3306` 은 열지 않습니다.
2. **설치** — Node.js 20+, MariaDB, git, tmux 를 설치하고 [5. 설치 방법](#5-설치-방법)의 1)~3) 을 진행합니다. 메모리 2GB 미만 인스턴스는 빌드 전에 스왑을 추가하세요.
3. **환경 변수** — `server/.env` 에 `TRUST_PROXY=1`, `CORS_ORIGIN=http://<서버 IP>:4173` 을 넣고, 루트 `.env` 의 `VITE_API_URL` 은 비워 둡니다.
4. **실행** — SSH 연결이 끊겨도 유지되도록 tmux 안에서 실행합니다.

```bash
npm run build
tmux new -s yeojeong
npm run dev:server                                   # 창 1 — API 서버
npx vite preview --host 0.0.0.0 --port 4173          # 창 2 (Ctrl+b → c) — 프론트 + /api 프록시
# Ctrl+b → d 로 빠져나오기, tmux attach -t yeojeong 로 다시 접속
```

> - [`vite.config.ts`](vite.config.ts) 의 프록시는 `xfwd: true` 로 접속자 IP 를 `X-Forwarded-For` 로 넘깁니다. `TRUST_PROXY=1` 과 함께 써야 요청 제한이 사용자별로 동작합니다.
> - HTTP 라 통신이 암호화되지 않습니다. 시연에는 테스트 계정만 쓰고, 끝나면 인스턴스를 중지하세요.
> - `npm run dev`(Vite 개발 서버)는 외부에 노출하지 마세요. 시연에는 `vite preview` 를 사용합니다.
> - 재부팅하면 앱이 꺼지므로 4번을 다시 실행해야 합니다.

**업데이트**: `git pull && npm run install:all && npm run build` — 프론트는 재빌드만으로 반영되고, API 서버는 `tsx watch` 가 코드 변경 시 자동 재시작합니다(`server/.env` 변경은 수동 재시작).

### 7-2. 운영 배포 (Nginx + HTTPS)

정식 공개 시에는 Nginx 가 HTTPS 를 처리하고 API 서버는 systemd 등으로 상시 실행합니다.

```
[브라우저] ──HTTPS──▶ Nginx ─┬─ /      → 프론트 정적 파일 (dist/)   ※ Vercel 등 별도 호스팅도 가능
                             └─ /api/  → Node API 서버 (127.0.0.1:4000) ──▶ MariaDB
```

1. **프론트** — 같은 도메인에서 Nginx 로 제공하면 `VITE_API_URL` 은 비워 둡니다. 다른 도메인(Vercel 등)에 배포하면
   `VITE_API_URL=https://api.example.com` 으로 빌드하고, Vercel 의 경우 [`vercel.json`](vercel.json) 이 SPA 라우팅과 보안 헤더를 설정합니다.
2. **API 서버** — `server/.env` 의 `CORS_ORIGIN` 에 프론트 도메인을 넣고 `TRUST_PROXY=1` 을 설정한 뒤,
   `npm run build --prefix server` 후 `server/` 디렉터리에서 `node dist/index.js` 를 실행합니다(`dotenv` 가 현재 디렉터리의 `.env` 를 읽음). systemd 서비스로 등록하는 것을 권장합니다.
3. **Nginx** — 일정 생성은 수십 초가 걸릴 수 있으므로 타임아웃을 늘리고, SPA 라우팅과 보안 헤더를 설정합니다. 인증서는 `certbot --nginx` 로 발급합니다.

```nginx
server {
    server_name yeojeong.example.com;
    root /srv/yeojeong/app/dist;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 180s;   # ANTHROPIC_TIMEOUT_MS(150s) 보다 길게
    }

    location / {
        try_files $uri $uri/ /index.html;   # SPA 라우팅
    }
}
```

<br>

## 8. API 명세

모든 요청·응답은 JSON 입니다. 🔒 표시는 `Authorization: Bearer <token>` 이 필요합니다.

### 인증 — `/api/auth`

| 메서드 | 경로 | 요청 → 응답 |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | `{ name, email, password }` → `201 { token, user }` · 중복 시 `409 EMAIL_TAKEN` |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ token, user }` · 실패 시 `401 INVALID_CREDENTIALS` |
| `GET` 🔒 | `/api/auth/me` | → `{ user }` |
| `PUT` 🔒 | `/api/auth/password` | `{ currentPassword, newPassword }` → `204` · 현재 비밀번호 불일치 시 `400 INVALID_PASSWORD` |
| `DELETE` 🔒 | `/api/auth/me` | → `204` (여행·대화·설정 모두 삭제) |

### 여행 — `/api/trips` 🔒

| 메서드 | 경로 | 요청 → 응답 |
| --- | --- | --- |
| `GET` | `/api/trips` | → `{ trips: TripSummary[] }` (최근 수정 순) |
| `GET` | `/api/trips/:id` | → `{ summary, trip: Trip \| null, messages: ChatMessage[] }` |
| `PATCH` | `/api/trips/:id` | `{ bookmarked: boolean }` → `{ summary }` |
| `PUT` | `/api/trips/:id/course` | `{ courseId }` → `{ trip: Trip \| null, summary }` · 저장본이 없으면 `trip: null` |
| `DELETE` | `/api/trips/:id` | → `204` (대화 포함 삭제) |

다른 사용자의 여행에 접근하면 존재 여부를 드러내지 않도록 `404 TRIP_NOT_FOUND` 를 돌려줍니다.

### 설정 — `/api/settings` 🔒

| 메서드 | 경로 | 요청 → 응답 |
| --- | --- | --- |
| `GET` | `/api/settings/departure` | → `{ departure: { origin, originLocation? } \| null }` |
| `PUT` | `/api/settings/departure` | `{ origin, originLocation?: { placeId, address, lat?, lng? } }` → `{ departure }` |

### AI — `/api/ai`

| 메서드 | 경로 | 요청 → 응답 |
| --- | --- | --- |
| `POST` 🔒 | `/api/ai/chat` | `{ tripId: string \| null, text, preferences? }` → `{ tripId, userMessage, message, trip: Trip \| null, summary }` · 범위 밖 요청이면 저장 없이 거절 문구만, 새 대화였다면 `tripId`·`summary` 가 `null` |
| `GET` | `/api/ai/health` | → `{ ok, configured }` (60초 캐시, 상세 원인은 서버 로그) |

`preferences` 는 `{ courseCount: 1|3|5, detailLevel: 'brief'|'normal'|'detailed', styles: ('food'|'nature'|'culture'|'rest')[], pace: 'relaxed'|'normal'|'packed', budgetMin, budgetMax }` 이며,
값이 빠지거나 잘못되면 기본값(제약 없음)으로 대체합니다. `tripId` 가 `null` 이면 새 여행을 만듭니다.

### 에러 형식

```json
{ "code": "VALIDATION", "message": "이메일 형식을 확인해 주세요.", "field": "email" }
```

`field` 가 있으면 프론트가 해당 입력칸 아래에 메시지를 표시합니다. 주요 코드:

| HTTP | code | 의미 |
| --- | --- | --- |
| 400 | `VALIDATION`, `BAD_JSON`, `INVALID_PASSWORD` | 입력 오류 |
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS` | 인증 필요 / 실패 |
| 404 | `TRIP_NOT_FOUND`, `NOT_FOUND` | 리소스 없음 |
| 409 | `EMAIL_TAKEN` | 중복 이메일 |
| 429 | `RATE_LIMITED` | 요청 횟수 제한 초과 |
| 502 | `AI_BAD_RESPONSE`, `AI_TRUNCATED`, `AI_ERROR` | AI 응답 이상 |
| 503 / 504 | `AI_UNAVAILABLE`, `AI_BUSY` / `AI_TIMEOUT` | AI 사용 불가 · 혼잡 · 시간 초과 |

<br>

## 9. 데이터 모델

```mermaid
erDiagram
    users ||--o{ trips : "소유"
    users ||--o| user_settings : "기본 출발지"
    trips ||--o{ chat_messages : "대화"

    users {
        CHAR36 id PK
        VARCHAR email UK
        VARCHAR name
        VARCHAR password_hash
        VARCHAR avatar_emoji
    }
    trips {
        CHAR36 id PK
        CHAR36 user_id FK
        VARCHAR title
        LONGTEXT data "Trip JSON, 일정 없으면 NULL"
        LONGTEXT course_plans "코스별 일정 저장본"
        TINYINT bookmarked
        DATETIME updated_at
    }
    chat_messages {
        BIGINT seq PK "순서 보장"
        CHAR36 id UK
        CHAR36 trip_id FK
        ENUM role "user | ai"
        TEXT text
        TEXT hint
        VARCHAR confirmation
        TEXT course_ids "JSON 배열"
    }
    user_settings {
        CHAR36 user_id PK
        VARCHAR origin
        VARCHAR origin_address
        VARCHAR origin_place_id
        DOUBLE origin_lat
        DOUBLE origin_lng
    }
```

- **여행 1건 = 대화 1건.** `trips.data` 가 `NULL` 이면 아직 일정 없이 대화만 있는 상태로, 사이드바에 💬 "대화 중"으로 표시됩니다.
- `course_plans` 는 `{ [courseId]: Trip }` 형태의 코스별 일정 저장본입니다.
- 모든 외래 키는 `ON DELETE CASCADE` 라 계정을 삭제하면 관련 데이터가 함께 정리됩니다.
- 전체 DDL 은 [`server/schema.sql`](server/schema.sql) 에 있습니다.

<br>

## 10. 화면 구성

| 경로 | 화면 | 접근 |
| --- | --- | --- |
| `/login` | 로그인 | 비로그인 |
| `/signup` | 회원가입 | 비로그인 |
| `/planner` | AI 여행 플래너 — 채팅 + 타임라인 / 지도 / 동선 탭, 예산, 체크리스트 | 로그인 |
| `/settings` | 설정 홈 | 로그인 |
| `/settings/departure` | 기본 출발지 및 교통 (Google 자동완성 · 카카오 주소 검색) | 로그인 |
| `/settings/style` | 여행 스타일 및 예산 | 로그인 |
| `/settings/planner` | AI 플래너 응답 (추천 코스 수 · 설명 상세도) | 로그인 |
| `/settings/appearance` | 외관 및 접근성 | 로그인 |
| `/settings/security` | 보안 및 비밀번호 변경 | 로그인 |
| `/settings/logout` | 로그아웃 확인 | 로그인 |
| `/settings/delete-account` | 계정 삭제 확인 | 로그인 |

### 데이터 저장 위치

| 데이터 | 저장 위치 |
| --- | --- |
| 계정, 여행, 대화, 북마크, 코스 저장본 | 서버 DB |
| 기본 출발지 | 서버 DB (+ 로컬 캐시) |
| 선호 교통, 여행 스타일·예산, AI 응답 설정, 외관 | 브라우저 `localStorage` |
| 로그인 토큰 | `localStorage`(로그인 상태 유지) 또는 `sessionStorage` |

<br>

## 11. 폴더 구조

```
.
├── index.html / vite.config.ts / vercel.json
├── src/                        # 프론트엔드
│   ├── main.tsx                # 엔트리
│   ├── App.tsx                 # 프로바이더 조립 (Settings → Toast → Auth → Trip → GoogleMaps)
│   ├── routes/                 # 라우트 정의 + 접근 제어 (ProtectedRoute / GuestRoute)
│   ├── pages/                  # 화면 단위 컴포넌트 (라우트 1:1)
│   │   └── settings/           # 설정 하위 화면
│   ├── components/
│   │   ├── ui/                 # 디자인 시스템 프리미티브 (Button, TextField, Modal …)
│   │   ├── layout/             # AppShell, Sidebar, AuthLayout, SettingsLayout
│   │   ├── planner/            # ChatPanel, CourseCards, Timeline, BudgetCard, ChecklistCard …
│   │   ├── map/                # TripMap, GoogleMapCanvas, MapCanvas(SVG 목업), PlaceSearchField, AddressSearchModal …
│   │   ├── modals/             # 확인 대화상자 등
│   │   └── settings/           # 설정 화면 공통 틀
│   ├── context/                # 전역 상태 (Auth, Trip, Settings, Toast)
│   ├── hooks/                  # useLocalStorage, useSettingsDraft, usePlaceAutocomplete, useServerSettingsSync …
│   ├── lib/                    # API 클라이언트(api, authApi, tripsApi, aiApi, settingsApi) + 순수 함수(format, validation, route)
│   ├── data/                   # 기본 설정값
│   ├── types/                  # 도메인 타입 (Trip, DayPlan, Activity, MapPlace …)
│   └── styles/                 # 디자인 토큰 + 전역 CSS
│
├── server/                     # API 서버
│   ├── schema.sql              # 참고용 DDL
│   └── src/
│       ├── index.ts            # Express 앱 조립 + 기동 (테이블 자동 생성, AI 설정 점검)
│       ├── env.ts              # 환경 변수 로드 · 검증
│       ├── auth.ts             # /api/auth, requireAuth 미들웨어
│       ├── rateLimit.ts        # 요청 횟수 제한 (전체 · 인증 · AI)
│       ├── validation.ts       # 입력 검증
│       ├── errors.ts           # HttpError, 공통 에러 핸들러
│       ├── db.ts               # MariaDB 풀, ensureSchema, Row 타입
│       ├── ai/
│       │   ├── router.ts       # /api/ai — Claude 호출, 응답 검증, 저장
│       │   ├── client.ts       # Anthropic 클라이언트, 에러 변환, health 체크
│       │   ├── prompt.ts       # 시스템 프롬프트 (설정 · 출발지 · 현재 일정 반영)
│       │   ├── schema.ts       # 구조화 출력 JSON Schema
│       │   └── convert.ts      # 모델 출력 ↔ 프론트 Trip 변환
│       ├── maps/geocode.ts     # 좌표 보정 (Places → Geocoding, 메모리 캐시)
│       ├── trips/              # /api/trips 라우터 + 저장소(요약 계산, 코스 저장본)
│       └── settings/           # /api/settings 라우터 + 저장소
│
└── docs/                       # 기능 명세서
```

<br>

## 12. 보안

| 항목 | 적용 내용 |
| --- | --- |
| 비밀번호 | bcrypt 12 rounds 해시. 로그인 실패 시 계정 존재 여부를 구분하지 않는 동일 메시지 |
| 토큰 | JWT HS256 고정, 서명 키 32자 이상 강제 |
| 접근 제어 | 모든 여행 조회·수정에 소유자 조건(`user_id = ?`) 포함, 타인 데이터는 404 |
| SQL | 전 쿼리 파라미터 바인딩 (문자열 조립 없음) |
| 요청 제한 | 전체 API 15분 600회/IP · 로그인·가입·비밀번호 변경 15분 20회/IP · AI 채팅 시간당 30회/사용자 |
| HTTP 헤더 | 서버 `helmet`, 프론트 `vercel.json` 또는 Nginx 설정 (nosniff, X-Frame-Options, HSTS 등) |
| 입력 크기 | JSON 본문 64KB, 채팅 메시지 2,000자 제한 |
| 비밀값 | Claude·Google 서버 키는 서버에만 존재. 오류 응답에 내부 정보(모델명, 외부 API 원문) 미노출 |
| 리다이렉트 | 로그인 후 이동 경로는 앱 내부 경로만 허용 |
| AI 사용 범위 | 국내 여행 외 요청·해외여행·프롬프트 공개 요구는 서버가 고정 문구로 거절하고 저장하지 않음 |

> Vite 개발 서버(`npm run dev`)는 외부에 노출하지 마세요. 개발 의존성인 vite 5 / esbuild 에 개발 서버 관련 알려진 취약점이 있습니다.
> 운영 시에는 Google Cloud 콘솔에서 API 키 사용 제한(리퍼러 / IP)을, Anthropic 콘솔에서 월 사용 한도를 반드시 설정하세요.
> 취약점을 발견하면 공개 이슈 대신 저장소 관리자에게 비공개로 알려 주세요.

<br>

## 13. 설계 원칙

1. **스타일은 토큰만 참조한다.** 색·간격·타이포는 모두 [`tokens.css`](src/styles/tokens.css) 의 CSS 변수를 쓰고, 컴포넌트 CSS 에 색상 리터럴을 쓰지 않습니다. 다크 테마·고대비·글자 크기가 전부 이 파일에서 갈라집니다.
2. **컴포넌트 1개 = `.tsx` + 같은 이름의 `.css`.** 클래스 이름은 블록 단위 접두사(`.chat__input`)를 씁니다.
3. **UI 프리미티브는 도메인을 모른다.** `components/ui` 는 여행 개념을 참조하지 않으므로 어디서든 재사용할 수 있습니다.
4. **전역 상태는 Context 4개로 고정.** 화면은 `useAuth` / `useTrip` / `useSettings` / `useToast` 만 사용합니다.
5. **순수 로직은 `lib/`.** 포맷·검증·동선 계산은 컴포넌트 밖에 두어 테스트하기 쉽게 했습니다.
6. **서버가 AI 출력을 신뢰하지 않는다.** 모델 응답은 스키마로 강제한 뒤에도 형태·좌표 범위·합계를 서버에서 다시 검증·계산합니다.

### 접근성 · 반응형

- 모든 컨트롤에 키보드 조작과 `aria-*` 상태(`role="switch"`, `role="radiogroup"`, `aria-pressed` 등)를 붙였습니다.
- 모달은 ESC 닫기, 배경 스크롤 잠금, 첫 입력칸 자동 포커스를 지원합니다.
- 1240px / 1100px / 900px 브레이크포인트에서 3단 → 2단 → 1단으로 접힙니다.
- `prefers-reduced-motion` 을 존중하고, 고대비 모드를 별도로 제공합니다.

<br>

## 14. 알려진 한계 및 향후 계획

- **실제 도로 경로 미지원** — Google Directions API 는 한국에서 자동차·도보 경로를 제공하지 않아, 지도의 선은 장소를 순서대로 잇는 직선입니다.
- **스트리밍 UI 없음** — 서버는 Claude 응답을 스트리밍으로 받지만, 프론트에는 완성된 응답을 한 번에 전달합니다.
- **설정 일부만 서버 저장** — 기본 출발지 외의 설정은 브라우저에만 저장되어 기기 간 동기화되지 않습니다.
- **토큰 무효화** — JWT 는 무상태라 비밀번호를 바꿔도 기존 토큰은 만료 시까지 유효합니다(`token_version` 도입 예정).
- **단일 인스턴스 전제** — 요청 제한과 좌표 캐시가 프로세스 메모리에 있어, 서버를 여러 대로 늘리면 Redis 등 공유 저장소가 필요합니다.
- **공유 · 이미지 저장** — 화면 시안(`ShareModal`, `SaveImageModal`)만 남아 있고 아직 연결되지 않았습니다.
- **테스트** — 자동화된 테스트가 아직 없습니다.
- **개발 도구 버전** — vite 5 / esbuild 의 개발 서버 취약점(moderate)이 남아 있어 vite 최신 메이저로 업그레이드할 예정입니다. 배포 결과물에는 영향이 없습니다.

<br>

## 15. 문제 해결

| 증상 | 원인 · 해결 |
| --- | --- |
| `sh: 1: tsc: not found` (또는 `vite`·`tsx` not found) | devDependencies 가 설치되지 않음. `unset NODE_ENV` 후 `npm install --include=dev && npm install --include=dev --prefix server`. 설치가 중간에 실패했다면 스왑·메모리를 확인 |
| 서버가 기동 직후 종료되며 `JWT_SECRET` 오류 | 32자 미만이거나 `change-me` 그대로임. `openssl rand -hex 32` 로 생성해 넣기 |
| `server/.env` 를 고쳤는데 반영되지 않음 | API 서버를 재시작해야 함 (빌드로는 반영되지 않음) |
| 지도 키 등 `VITE_…` 값이 반영되지 않음 | `npm run build` 를 다시 실행 |
| 모든 사용자가 `429 RATE_LIMITED` | 프록시 뒤에서 `TRUST_PROXY=1` 이 빠져 모두 같은 IP 로 집계됨 |
| AI 채팅이 `504` / 시간 초과 | 프록시 타임아웃(`proxy_read_timeout`)이 `ANTHROPIC_TIMEOUT_MS` 보다 짧음 |
| AI 채팅이 `503 AI_UNAVAILABLE` | `ANTHROPIC_API_KEY` 미설정 또는 키·모델 문제. 서버 로그와 `GET /api/ai/health` 확인 |
| 지도가 SVG 목업으로 보임 | `VITE_GOOGLE_MAPS_API_KEY` 미설정, 또는 키의 HTTP 리퍼러 제한에 현재 주소(`http://<IP>:4173/*` 등)가 없음 |
| 주소 검색에 "t1.daumcdn.net 종료 예정" 안내 | 구버전 빌드. 최신 코드는 `t1.kakaocdn.net` 을 사용하므로 `git pull && npm run build` 후 강력 새로고침 |
