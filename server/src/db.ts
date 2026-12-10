import mariadb from 'mariadb'
import { env } from './env.js'

export const pool = mariadb.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  connectionLimit: 5,
  charset: 'utf8mb4',
  // BIGINT/DECIMAL 을 JS number 로 받기 (id 는 CHAR(36) 이라 영향 없음)
  bigIntAsNumber: true,
})

/** 서버 기동 시 테이블이 없으면 생성한다. (schema.sql 과 동일) */
export async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            CHAR(36)     NOT NULL,
      email         VARCHAR(255) NOT NULL,
      name          VARCHAR(50)  NOT NULL,
      password_hash VARCHAR(100) NOT NULL,
      avatar_emoji  VARCHAR(8)   NOT NULL DEFAULT '🙂',
      created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_users_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  /* 여행(=대화 1개). data 가 NULL 이면 아직 일정이 만들어지지 않은 대화 중 상태 */
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trips (
      id          CHAR(36)     NOT NULL,
      user_id     CHAR(36)     NOT NULL,
      title       VARCHAR(100) NOT NULL,
      data        LONGTEXT     NULL,
      course_plans LONGTEXT    NULL,
      bookmarked  TINYINT(1)   NOT NULL DEFAULT 0,
      created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_trips_user_updated (user_id, updated_at),
      CONSTRAINT fk_trips_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  /* 코스별 일정 저장본 — 이 컬럼이 생기기 전에 만든 DB 에도 추가한다 */
  await pool.query('ALTER TABLE trips ADD COLUMN IF NOT EXISTS course_plans LONGTEXT NULL AFTER data')

  /* 여행별 대화. seq 로 순서를 보장한다 */
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      seq          BIGINT       NOT NULL AUTO_INCREMENT,
      id           CHAR(36)     NOT NULL,
      trip_id      CHAR(36)     NOT NULL,
      role         ENUM('user','ai') NOT NULL,
      text         TEXT         NOT NULL,
      hint         TEXT         NULL,
      confirmation VARCHAR(255) NULL,
      course_ids   TEXT         NULL,
      created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (seq),
      UNIQUE KEY uq_chat_messages_id (id),
      KEY idx_chat_messages_trip (trip_id, seq),
      CONSTRAINT fk_chat_messages_trip FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  /* 사용자별 기본 출발지. AI 가 일정을 만들 때 출발지로 참고한다 */
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_settings (
      user_id         CHAR(36)     NOT NULL,
      origin          VARCHAR(100) NOT NULL,
      origin_address  VARCHAR(255) NULL,
      origin_place_id VARCHAR(255) NULL,
      origin_lat      DOUBLE       NULL,
      origin_lng      DOUBLE       NULL,
      updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id),
      CONSTRAINT fk_user_settings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)
}

export interface UserRow {
  id: string
  email: string
  name: string
  password_hash: string
  avatar_emoji: string
  created_at: Date
  updated_at: Date
}

export interface TripRow {
  id: string
  user_id: string
  title: string
  /** Trip JSON 문자열. 일정이 아직 없으면 null */
  data: string | null
  /**
   * 이미 만들어 둔 코스별 일정 JSON 문자열 `{ [courseId]: Trip }`.
   * 코스 카드를 다시 고르면 AI 를 부르지 않고 여기서 꺼낸다.
   */
  course_plans: string | null
  bookmarked: number
  created_at: Date
  updated_at: Date
}

export interface UserSettingsRow {
  user_id: string
  origin: string
  origin_address: string | null
  origin_place_id: string | null
  origin_lat: number | null
  origin_lng: number | null
  updated_at: Date
}

export interface ChatMessageRow {
  seq: number
  id: string
  trip_id: string
  role: 'user' | 'ai'
  text: string
  hint: string | null
  confirmation: string | null
  /** JSON 배열 문자열 */
  course_ids: string | null
  created_at: Date
}
