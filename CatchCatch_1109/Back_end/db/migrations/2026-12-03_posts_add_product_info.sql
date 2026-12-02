-- v0.3 (2026-12-03): 장터 게시글에 인증용 상품 정보 컬럼 추가 (모두 선택 입력)
-- 이미 적용된 DB에서 다시 실행하면 "Duplicate column name" 오류가 납니다. 한 번만 실행하세요.
USE catch_db;

ALTER TABLE posts
  ADD COLUMN product_name  VARCHAR(255) NULL COMMENT '인증 상품명 (선택)'  AFTER image_url,
  ADD COLUMN product_price INT          NULL COMMENT '인증 가격 (선택)'    AFTER product_name,
  ADD COLUMN mall_name     VARCHAR(100) NULL COMMENT '구매 쇼핑몰 (선택)'  AFTER product_price,
  ADD COLUMN product_url   TEXT         NULL COMMENT '상품 링크 (선택)'    AFTER mall_name;