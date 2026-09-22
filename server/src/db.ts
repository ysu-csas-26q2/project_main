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

/** 서버 기동 시 users 테이블이 없으면 생성한다. (schema.sql 과 동일) */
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
