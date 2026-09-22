-- 참고용 스키마. 서버가 기동될 때 동일한 테이블을 자동으로 생성(CREATE TABLE IF NOT EXISTS)합니다.
-- DB 사용자에게 CREATE 권한이 없다면 이 파일을 직접 실행해 주세요.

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
