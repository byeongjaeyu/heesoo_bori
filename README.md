# 희수와 보리의 대모험

아내 희수와 강아지 보리가 주인공인 도트 웹 RPG. 모바일 브라우저 기준(PC도 됨), 한국어·영어.

| 버전 | 주소 |
|---|---|
| 본편 | https://byeongjaeyu.github.io/heesoo_bori/ |
| 원터치판 (미니게임 「보리 주세요」, 탭만으로·큰 글씨) | https://byeongjaeyu.github.io/heesoo_bori/onetouch/ |
| 소개 페이지 | https://byeongjaeyu.github.io/heesoo_bori/landing/ |

## 게임 내용
- **이야기 5장**: 1장 에버랜드 대탈출 · 2장 유료 바다낚시터 대소동 · 3장 사직 야구장 직관 대소동 · 4장 결혼 대작전 · 5장 신혼여행 전날 밤의 꿈. 장마다 스테이지 4개·보스·컷신, 깬 장은 회차를 돌수록 어려워짐(이야기 다시보기 있음).
- **성장**: 레벨 50 → 각성(★) · 장비 7부위(무기·모자·옷·신발·가방·렌즈·장갑) + 보리 장비 · 강화 +25 → 한계 돌파 +30 · 재련(추가 옵션) · 장비 레벨 · 도감 · 전직 5종(전용 스킬) · 장을 깨면 스킬 진화 · 꾸미기·헤어·칭호.
- **도전**: 보스 타워(10층마다 「탑의 기운」 영구 능력치) · 할로윈파티(무한 던전) · PvP(주간 시즌) · 월드 보스 레이드.
- **온라인**: 랭킹 · 광장(실시간 채팅, 희수 엄마·아빠 심부름) · 경매장(장비·강화석) · 1:1 교환 · 친구 데려가기 · 베타 게시판 · 클라우드 세이브·구글/카카오 계정 연결.
- **편의**: 자동사냥(화면 꺼져도·메뉴 열어도 계속, 자동 부활) · 방치 보상 · 출석·일일 미션 · 회차 이정표 · 심부름 탭.

## 구조
- `src/` — 게임 소스. 층(폴더)으로 나눔: `sys`(바탕) · `core`(규칙·세이브·계산, 화면 없음) · `draw`(도트 그리기) · `play`(필드) · `ui`(화면) · `features`(기능별) · `net`(Supabase) · `story`·`chapters`(장 파일 하나 = 장 하나) · `minigame`.
- `texts/ko`·`texts/en` — 화면 문구 전부(코드엔 한글 없음). 문구 고치기 = json 만 고치면 됨.
- `build/hb-build.mjs` — 소스를 정해진 순서로 이어 붙이고 Galmuri 폰트를 서브셋해 한 파일짜리 HTML로 빌드(Vite 플러그인). 배포본은 함수로 감싸 콘솔에서 게임 값이 안 보이게 함.
- `src/core/rules.js` — 게임과 서버가 같이 쓰는 숫자(전투력 공식·보상·경매·교환소·세이브 검사 한도) 한 곳.
- `supabase/fn/*.sql` — 서버 함수 틀 → `npm run sql`로 `rules.js` 숫자를 넣어 `supabase/gen/`에 생성(운영 DB에 실행). 나머지 `supabase/*.sql`은 처음 만들 때 기록.
- `public/` — og 이미지·개인정보처리방침·소개 페이지 등 그대로 복사되는 파일.
- `tests/unit`(Vitest) · `tests/e2e`(Playwright) — 테스트. 브라우저 테스트는 가짜 서버로 돌아서 운영 DB를 건드리지 않음.
- `fonts/` — [Galmuri](https://github.com/quiple/galmuri) 폰트 (SIL OFL 1.1, `fonts/OFL.md`).

자세한 규칙·밸런스 숫자·서버 운영 방법은 [`CLAUDE.md`](CLAUDE.md)에 있음.

## 개발
```bash
npm ci
npm run dev        # http://localhost:5173 (본편), /onetouch/ (원터치판). 저장하면 새로고침
npm run check      # 타입 검사 → 단위 테스트 → 빌드 → 브라우저 테스트 (변경 후 꼭)
npm run build      # dist/ 에 배포본 생성
npm run texts      # 코드에 새로 쓴 한글 문구를 texts/ko 로 옮김
npm run sql        # rules.js 숫자로 서버 함수 SQL 다시 만들기
```
- 로컬 크롬으로 브라우저 테스트: `CHROME_PATH=/usr/bin/google-chrome npm run test:e2e` (없으면 `npx playwright install chromium`).
- **배포**: main에 푸시하면 GitHub Actions가 검사를 전부 통과한 경우에만 Pages로 배포. 확인: `gh api repos/byeongjaeyu/heesoo_bori/actions/runs?per_page=1`
- 서버: Supabase (랭킹·PvP·세이브 검사·경매·광장 Realtime·게시판). 정해진 시간 작업은 DB 안의 pg_cron(`select jobname, schedule from cron.job;`).
