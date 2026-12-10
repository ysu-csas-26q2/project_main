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

-- 여행 (= 대화 1개). data 는 프론트 Trip 타입 JSON, 아직 일정이 없으면 NULL.
-- course_plans 는 이미 만든 코스별 일정 { [courseId]: Trip } — 코스를 다시 고르면 AI 없이 불러온다.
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 여행별 대화 메시지. seq 로 순서를 보장.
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 사용자별 기본 출발지. AI 가 일정을 만들 때 출발지로 참고한다.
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
