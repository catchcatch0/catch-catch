# CATCHCATCH 팀 협업 및 Git 절대 규칙

당신은 CATCHCATCH 팀 프로젝트의 협업 규칙을 엄격히 준수해야 합니다. Git 명령어(add, commit, push, merge, pull)를 실행하거나 안내할 때, 그리고 새 파일을 생성할 때 아래 규칙을 반드시 확인하세요.

## 1. 프로젝트 루트 경로 고정 (중첩 폴더 생성 금지)
- 저장소 최상위 루트에는 오직 Back_end/와 Front_end/ 두 개의 핵심 디렉터리만 존재해야 합니다.
- 절대 날짜나 팀원 이름이 붙은 상위 폴더(예: CatchCatch_1203/, catch-catch-main-이름/, _send/)를 생성하거나 그 안에 프로젝트를 복사해 커밋하지 마세요.
- 모든 작업과 Git 명령어는 반드시 최상위 루트(catch-catch/)에서 실행해야 합니다.

## 2. Git Push / PR 전 필수 점검 (Pre-flight Check)
git add 또는 git commit을 실행하기 전에 반드시 git status 결과를 검증하고, 아래 항목이 하나라도 감지되면 즉시 중단하고 사용자에게 경고하세요.
1. **대량 enamed 또는 deleted 감지**: 기존 Back_end/ 또는 Front_end/ 내부 파일들이 통째로 이동(enamed)되거나 다른 팀원이 작성한 라우트/컴포넌트 파일이 deleted로 잡히면 절대 커밋하지 마세요.
2. **작업 전 최신화 필수**: 코드를 수정하거나 브랜치에 push하기 전에 반드시 git fetch origin 후 git merge origin/main을 먼저 수행하여 최신 구조를 동기화하세요.
3. **공유 기반 파일 보호**: 아래 파일은 공유 기반 관리자(이건웅)만 수정합니다. 다른 팀원 브랜치(eature/crawler, eature/board)에서 이 파일들이 수정되었다면 커밋에서 제외하거나 별도 PR 안내를 하세요.
   - Backend: Back_end/src/index.ts, config/db.ts, middleware/auth.ts, outes/auth.ts, db/schema.sql, db/migrations/
   - Frontend: Front_end/src/App.tsx, 	ypes/product.ts, pi/client.ts, index.css

## 3. 민감 정보 및 불필요 파일 차단
- .env, pikey.php, API 키/비밀번호가 포함된 파일, 
ode_modules/, .vite/ 폴더는 절대 git add 하지 마세요.
- PHP 등 프로젝트 기술 스택(Node.js/TypeScript/React)과 무관한 테스트 파일을 루트에 남기지 마세요.

## 4. 브랜치 및 커밋 규칙
- main 브랜치에 직접 push 하지 마세요. 반드시 각자 담당 브랜치(eature/core, eature/crawler, eature/board)에 push 후 GitHub에서 PR(Pull Request)을 생성하세요.
- 커밋 메시지는 eat:, ix:, efactor:, docs: 접두어를 사용하세요.
- 오류 응답은 모든 API에서 { "message": "설명" } 형식을 통일하고, DB 및 API 필드명은 snake_case를 유지하세요.
