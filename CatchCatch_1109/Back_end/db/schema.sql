USE catch_db;

CREATE TABLE IF NOT EXISTS users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL COMMENT '소셜 로그인 확장용으로 NULL 허용',
  nickname VARCHAR(50) NOT NULL,
  provider ENUM('LOCAL', 'KAKAO', 'NAVER', 'GOOGLE') NOT NULL DEFAULT 'LOCAL' COMMENT '확장용(소셜 로그인 미구현)',
  provider_id VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE products (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(50) NOT NULL UNIQUE COMMENT '네이버 쇼핑 productId (중복 방지 기준)',
  search_keyword VARCHAR(100) NULL COMMENT '수집에 사용한 검색어',
  mall_name VARCHAR(100) NOT NULL COMMENT '네이버 API의 mallName',
  original_title VARCHAR(500) NOT NULL COMMENT '네이버 원본 상품명 (HTML 태그 제거)',
  title VARCHAR(255) NOT NULL COMMENT '화면 표시용 상품명 (AI 정제, 실패 시 원본 요약)',
  category VARCHAR(50) NOT NULL DEFAULT '기타',
  current_price INT NOT NULL COMMENT '네이버 API 최저가(lprice)',
  prev_price INT NULL COMMENT '직전 가격',
  price_changed_at DATETIME NULL COMMENT '가격이 마지막으로 바뀐 시각',
  image_url TEXT NULL,
  product_url TEXT NOT NULL COMMENT '해당 쇼핑몰 판매 페이지 이동 URL',
  ai_comment TEXT NULL COMMENT 'AI 구매 타이밍 코멘트 (24시간 캐시)',
  ai_comment_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_current_price (current_price),
  INDEX idx_price_changed (price_changed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE price_history (
  history_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  price INT NOT NULL,
  source ENUM('CRAWLER', 'DEMO') NOT NULL DEFAULT 'CRAWLER' COMMENT 'DEMO는 시연용 가격 조작 기록',
  checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product_time (product_id, checked_at),
  FOREIGN KEY (product_id) REFERENCES products (product_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE wishlists (
  wishlist_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_product (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products (product_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE catch_alerts (
  alert_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  target_price INT NOT NULL COMMENT '이 가격 이하가 되면 알림',
  is_triggered BOOLEAN NOT NULL DEFAULT FALSE COMMENT '조건 충족 여부',
  is_read BOOLEAN NOT NULL DEFAULT FALSE COMMENT '사용자 확인 여부',
  triggered_price INT NULL COMMENT '알림이 발생한 시점의 가격',
  triggered_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_alert_user_product (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products (product_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE posts (
  post_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT NULL,
  product_name VARCHAR(255) NULL COMMENT '인증 상품명 (선택)',
  product_price INT NULL COMMENT '인증 가격 (선택)',
  mall_name VARCHAR(100) NULL COMMENT '구매 쇼핑몰 (선택)',
  product_url TEXT NULL COMMENT '상품 링크 (선택)',
  likes_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_posts_created (created_at),
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE comments (
  comment_id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  content VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts (post_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE post_likes (
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, user_id),
  FOREIGN KEY (post_id) REFERENCES posts (post_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;