// i18n-keep-file (서버 SQL 생성기가 node 로 바로 읽음 — 시즌 보상 글은 서버 기록에 한국어로 들어감)
// 게임과 서버(Supabase)가 **같이 쓰는 숫자**를 모아 둔 곳 — 여기만 고치면 양쪽이 같이 바뀜.
//  - 게임: 이 파일을 import 해서 씀 (전투력 계산·보상표 화면·안내 문구).
//  - 서버: supabase/fn/*.sql 틀의 {{…}} 자리에 이 값이 들어가고 `npm run sql` 이 supabase/gen/functions.sql 을 만듦.
//    → 그 파일을 운영 DB 에 실행해야 서버가 바뀜 (tests/unit/sql.test.mjs 가 생성본이 최신인지 검사).
// 이 파일은 다른 파일을 import 하지 않음 (빌드 스크립트가 node 로 바로 읽음).

/** 욕설 필터 단어 (광장 채팅·게시판 ♡ 바꾸기, 닉네임 거절 — net/plaza.js). 화면 문구 아님 */
export const BAD_WORDS = ['씨발', '시발', '씨팔', '시팔', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '븅신', '좆', '존나', '졸라', 'ㅈㄴ', '개새끼', '개새', '새끼', '지랄', 'ㅈㄹ', '미친놈', '미친년', '엠창', '느금', '니애미', '니미', '애미', '애비', '닥쳐', '꺼져', '등신', '찐따', 'fuck', 'shit', 'bitch'];
/** 닉네임으로 못 쓰는 말 (운영자 사칭, 12/21 디시 공개 전) */
export const NICK_RESERVED = ['운영자', '관리자', '운영진'];
/** 글자 사이에 띄어쓰기·숫자·기호를 넣어도 걸리게: 서버(Postgres ~*)용 정규식 */
const pgBadRe = words => words.map(w => [...w].join('[[:space:][:digit:]._*~!@#^-]*')).join('|');

export const RULES = {
  /** 길드 이야기 욕설 → ♡ 정규식 (서버 hb_guild_say·hb_guild_make·hb_guild_edit) = BAD_WORDS */
  badRe: pgBadRe(BAD_WORDS),
  /** 닉네임 거절 정규식 (서버 hb_submit_fighter — 새로 정하거나 바꿀 때만 검사) = BAD_WORDS + NICK_RESERVED */
  nickRe: pgBadRe([...BAD_WORDS, ...NICK_RESERVED]),
  /** 전투력 (게임 powerOf · 서버 hb_power 같은 식) = 때리는 힘×atk + HP×hp + 방어×def + 치명×crit + (이동-1)×spd + 보리(bori + (보리 배수-1)×boriMul) + 스킬 4종 Lv×sk + 멘헤라 Lv×menhera.
   *  때리는 힘(12/28 게시판 13번 이신모찌 「공격력을 올리면 엄청 올라가고 스킬 위력은 안 오르는데 효율은 스킬이 더 좋다」) = 공격 × 스킬(위력·강화 tr/번·쿨타임, 몫 skill) × 치명 피해(처음 값 cm0) × 공격 속도(몫 rate) × 보스 피해(몫 boss).
   *  d0 를 넘으면 √(d0×때리는 힘) — 실제 피해는 수십 배 차이라 숫자가 너무 벌어지지 않게. lim = 값마다 [가장 큰 것] (서버가 남이 보낸 값을 자름) */
  power: { atk: 4, hp: 0.5, def: 6, crit: 300, spd: 150, bori: 50, boriMul: 300, sk: 12, menhera: 40, skill: 0.5, tr: 0.0042, cm0: 1.6, rate: 0.4, boss: 0.5, d0: 5000, lim: { tr: 1000, cd: 0.4, rm: 5, as: 5, bm: 20 } },
  /** 랭킹 등록 스냅샷 값 상한 (서버 hb_submit_fighter) — lv·enh 는 게임 MAX_LV·BRK_MAX 와 같아야 함(테스트) */
  snapMax: { lv: 50, aw: 5000, enh: 30, tenh: 30, cleared: 100000, hp: 2000000, atk: 200000, def: 200000, crit: 1, critMul: 10, spd: 5, boriMul: 200, skm: 200, infBest: 1000000, sk: 10 },
  /** 주간 PvP 시즌 보상 (서버 hb_season_rollover). to = 이 순위까지, 마지막 줄(to 0) = 나머지 전부. s 강화석 · g 골드 · a 자동사냥 초 */
  season: [
    { to: 1, s: 150, g: 3000000, a: 10800 },
    { to: 2, s: 100, g: 2000000, a: 7200 },
    { to: 3, s: 70, g: 1000000, a: 3600 },
    { to: 10, s: 30, g: 300000 },
    { to: 0, s: 10 },
  ],
  /** PvP 대결 (게임 core/duel.js pvpPts · 서버 hb_pvp_pts·hb_pvp_list·hb_pvp_start·hb_pvp_finish, 12/22)
   *  k 한 판에 오가는 점수 · powK·powMax 전투력 차이를 점수 차이로 바꾸는 배수·한도 · loss 져서 깎이는 배수 · def 수비 쪽 점수 배수 · pick 한 번에 보여 주는 상대 수
   *  rounds 먼저 이만큼 이기면 끝 (12/23 사용자 「1라운드만 하자」 — 예전 2) ·
   *  minWin 이기는 데 걸리는 가장 짧은 초(비슷한 상대, 전투력 차이만큼 줄고 minHard 아래로는 안 줄어듦) · maxGap 이보다 전투력이 센 상대를 이겼다고 하면 거절 · openMin 이 분이 지나도 안 끝난 대결은 진 것으로 */
  pvp: { k: 32, powK: 0.8, powMax: 400, loss: 0.7, def: 0.5, pick: 3, rounds: 1, minWin: 9, minHard: 5, maxGap: 10, openMin: 20 },
  /** 보스 타워 첫 돌파 보상 (게임 play/tower.js towerReward · 서버 hb_save_push 가 이만큼은 한도에서 뺌): st 강화석 [기본, 층마다] · big 층마다 [10층, 강화석 배수] + 초월 장비 · auto [5층마다, 자동사냥 초] · dup 초월을 다 가졌을 때 강화석 */
  tower: { st: [10, 4], big: [10, 2], auto: [5, 1800], dup: 120 },
  /** 월드 보스 (서버 hb_raid_start·hb_raid_report·hb_raid_settle) */
  raid: {
    tries: 3, // 하루 도전 횟수
    capPower: 60000, capBase: 1000000, // 12/28 24,000→200,000: 스킬 위력을 622 찍은 이신모찌(전투력 5.3만)가 한 판 41~81억인데 12.8억에서 잘림(자동 전투로 재도 41~48억) → 같은 날 전투력 식이 바뀌어(이신모찌 32만) 60,000 = 195억 / 12/26 8,000→24,000: 스킬 강화를 올린 이신모찌(전투력 3.3만)가 한 판 약 5억인데 2.6억에서 잘림 (24,000 = 7.9억) / 한 번 피해 상한 = 전투력 × capPower + capBase (넘으면 hb_flags 'raid_cap') — 12/15 게시판 11번: 250·5만이면 각성 스킬 위력 쌓은 희수(전투력 1.6만·실제 6,600만)가 400만으로 잘림 → 8,000·100만
    top1: { s: 100, g: 1500000 }, top3: { s: 60, g: 800000 }, // 처치했을 때 피해량 1위 / 2~3위 추가 보상
    kill: { s: 40, g: 500000 }, // 처치했을 때 참가자 전원
    fail: { s: 15 }, // 못 잡았을 때 참가자
  },
  /** 오빠 기강잡기 (12/29, 게임 core/sand.js · 서버 hb_sand_*): from 여는 날(월요일 0시, 한국) — 그 전까지는 월드 보스 · 도전은 몇 번이든, 하루에 가장 높은 점수 하나만 순위에(12/29 사용자 「하루에 한 번만 · 추가 도전은 가능」) · 점수 = 내림(sc × 피해^pow) — 센 사람 하나가 길드 점수를 다 가져가지 않게 눌러 놓음
   *  cap·base 한 판 피해 상한 = 전투력² × cap + base · grade 19급~1급·초단~9단에 필요한 한 판 피해(28칸, 내려가지 않음) · kyu 급의 개수 · pay 한 칸 오를 때 강화석
   *  join 한 번이라도 때린 사람에게 주마다 · top 길드 안 1·2·3위 강화석(때린 사람이 둘 이상일 때) · npc 이웃 길드 점수 배수(지난주 가장 잘한 길드 × 이 값) · first 첫 주 기준 · low 기준 최소 · real 진짜 길드가 이만큼 모이면 이웃 길드는 빠짐 */
  sand: {
    from: '2027-01-04', sc: 30, pow: 0.2, cap: 1, base: 1000000,
    grade: [1, 3000, 6700, 15000, 33000, 73000, 160000, 360000, 790000, 1800000, 3900000, 8700000, 19000000, 43000000, 95000000, 210000000, 470000000, 1000000000, 2300000000, 5100000000, 11000000000, 25000000000, 56000000000, 120000000000, 270000000000, 610000000000, 1400000000000, 3000000000000],
    kyu: 19, pay: { kyu: 100, dan: 500 }, join: { s: 100, g: 1000000 }, top: [200, 100, 50],
    npc: [1.02, 0.8, 0.5], first: 27000, low: 3500, real: 3,
  },
  /** 길드 (12/27, 게임 core/guild.js · 서버 hb_guild_*): cost 만드는 값 · max 최대 인원 · embs·cols 문장 그림·색 가짓수 · open 신청 넣어 둘 수 있는 곳
   *  xp 레벨 2부터 필요한 길드 경험치(누적) · att 출석 {xp 길드 경험치, s 강화석} · give 골드 기부 {unit 이만큼마다 xp, max 한 사람 하루}
   *  box 이번 주 다 같이 잡은 몬스터 n마리마다 상자 {k 종류, v 개수}(사람마다 받음) · mine 이만큼은 내가 잡아야 받음 · cap 한 사람 몫으로 치는 최대 · idle 길드장이 이 날수 동안 안 오면 넘어감 · talk 이야기 보관 줄 수 */
  guild: {
    cost: 10000000, max: 20, embs: 12, cols: 8, asks: 5,
    xp: [500, 1500, 3500, 7000, 13000, 22000, 36000, 60000, 100000],
    att: { xp: 100, s: 50 }, give: { unit: 100000, xp: 2, max: 50000000 },
    box: [{ n: 10000, k: 'stones', v: 100 }, { n: 40000, k: 'bgold', v: 1 }, { n: 100000, k: 'stones', v: 400 }, { n: 200000, k: 'bxp', v: 1 }, { n: 350000, k: 'stones', v: 1200 }],
    mine: 500, cap: 200000, idle: 21, talk: 200,
    invs: 20, invDay: 7, // 친구 초대 (12/28): 한 길드가 보내 둘 수 있는 수 · 초대가 살아 있는 날수(거절하면 그만큼 뒤에 다시)
  },
  /** 친구 (12/27, 게임 core/friend.js · 서버 hb_friend_*): max 친구 수 · asks 보내 둘 수 있는 신청 · cool 거절당한 신청을 다시 보낼 수 있는 날수
   *  heart 하트를 받은 사람 강화석(하루 한 번씩) · lend 희수를 데려가면 오르는 하트 · xp 우정 레벨에 필요한 하트(둘이 보낸 것 합계) · gift 그 레벨이 되면 둘 다 받는 강화석 · talk 쪽지 보관 줄 수 · len 쪽지 글자 수 */
  friend: { max: 30, asks: 20, cool: 7, heart: 10, lend: 3, xp: [5, 20, 50, 100, 200], gift: [50, 100, 200, 400, 800], talk: 100, len: 100 },
  /** 동료 데려가기: 빌려준 사람 강화석 (하루 perDay 번까지) (서버 hb_borrow_friend) */
  buddy: { stones: 3, perDay: 10 },
  /** 경매장 (서버 hb_auc_min·hb_auc_list·hb_auc_close) */
  auc: { fee: 0.05, step: 0.05, minStart: 1000, maxPrice: 2000000000, maxOpen: 10, hours: [12, 24, 48],
    /** 강화석 묶음 올리기 (서버 hb_auc_list_stones, 12/3) */
    stone: { min: 10, max: 100000 },
    /** 서버가 하루 perDay 개를 묶음(lot)으로 나눠 올림 — 랜덤 닉네임·개당 값 price·시작가 = 즉시가 × start·시간 hours. 팔린 골드는 어디에도 안 감(골드 소모처). 서버 hb_auc_npc_tick (pg_cron 매시) */
    npc: { perDay: 5000, lot: [100, 600], price: [9000, 18000], start: [0.5, 0.8], hours: [12, 24] },
    /** 서버가 올리는 장비 (12/3 사용자 「랜덤템도」): 하루 전설 leg·신화 myth 개, +0, 즉시가 price[등급], 한 사람 하루 perBuyer 개까지 낙찰.
     *  pool = 전설·신화 중 보스 전용·직업·퀘스트·시작 장비 뺀 거래 가능 장비 (tests/unit/rules.test.mjs 가 ITEMS 와 같은지 검사)
     *  불멸(12/19 사용자 「불멸 등급도 가끔」): pool[6] = 거래 가능한 불멸 장비 전부, 매시 imm/24 확률로 하루 많아야 1개 (하루 평균 imm 개 ≈ 1주 2개) */
    npcGear: { leg: 6, myth: 1, imm: 0.5, perBuyer: 2, price: { 3: [2000000, 5000000], 4: [20000000, 50000000], 6: [200000000, 500000000] },
      pool: { 3: ['handbag', 'pan', 'lightstick', 'cap_gold', 'longpad', 'skates', 'toy_bone', 'clutch', 'b_jump', 'toy_duck', 'lens_violet', 'glove_bat'],
        4: ['goldpan', 'cap_rainbow', 'goosepad', 'airshoes', 'limitbag', 'b_xmas', 'toy_goldbone', 'lens_heart', 'glove_lace'],
        6: ['fd_rose', 'fd_ribbon', 'fd_dress', 'fd_shoes', 'fd_bag', 'fd_lens', 'fd_glove', 'fd_bori', 'fd_toy', 'pv_ring', 'pv_dress', 'pv_tiara', 'pv_heel', 'pv_bag', 'pv_lens', 'pv_glove', 'pv_bori', 'pv_toy', 'bn_cane', 'bn_pin', 'bn_cardi', 'bn_shoes', 'bn_bag', 'bn_lens', 'bn_glove', 'bn_bori', 'bn_toy'] },
      start: [0.5, 0.8], hours: [12, 24] } }, // 마지막 값은 배열로 둘 것(SQL 틀 json 이 '}}'로 끝나면 틀 검사에 걸림)
  /** 강화석 교환소 (게임 core/refine.js · 서버 hb_save_push 가 산 만큼 강화석 한도에서 빼고 값만큼 골드 한도에 더함, 12/3 사용자 「한도 5000」): tiers = [개수, 1개 값] */
  stoneShop: { max: 5000, tiers: [[100, 3000], [100, 6000], [100, 12000], [700, 15000], [4000, 20000]] },
  /** 1:1 교환 (서버 hb_xchg_ok·hb_xchg_propose·hb_xchg_pay) */
  xchg: { lv: 30, fee: 0.05, minGold: 100, maxGold: 2000000000, maxItems: 5, maxOpen: 10 },
  /**
   * 강화 (게임 core/enhance.js · 서버 hb_save_push, 11/30): 등급별 한도(일반~초월), 한계 돌파는 brkRar 등급 이상 + 직업 대표 장비.
   * 서버는 세이브에서 오른 강화 단계마다 최소 비용(골드 cost.base×cost.mul^단계, 돌파는 강화석 brkStone)을 재화 한도에서 뺌.
   */
  enh: {
    cap: [10, 15, 20, 25, 25, 25, 25], brkRar: 4, // 12/15 불멸(6)도 +25 → 한계 돌파
    cost: { base: 140, mul: 1.3 }, brkStone: [1000, 1500, 2000, 2500, 3000],
    /** 직업 대표 장비 — 지금 직업 것이면 초월 취급 (core/job.js JOBS[j].sig 가 이걸 씀) */
    jobSig: { dev: ['starstick'], career: ['goldpan', 'limitbag', 'clutch'], cheer: ['bat', 'lightstick', 'uniform', 'cheercap', 'spike', 'cheerbag'], bride: ['bouquet', 'wdress', 'veil'], fish: ['net', 'vest', 'bucket', 'rainboot', 'wingshoes', 'tackle'], mind: ['lens_heart', 'glove_lace'] },
  },
  /**
   * 서버 세이브 검사 (서버 hb_save_push): 지난 세이브 이후 h시간(최대 h) 동안 [기본, 시간당] 넘게 늘면 거절.
   * 11/30부터 한도는 「남은 한도」로 저장(hb_saves.bud): 기본값까지 쌓이고 시간당 채워짐, 늘어난 만큼 깎임 — 1분마다 저장해도 기본값이 새로 생기지 않음.
   * 새 보상·재화를 만들면 한 번에 받는 양이 여기 기본값을 넘지 않는지 볼 것(tests/unit/sql.test.mjs 가 일부 검사).
   */
  save: {
    lv: 50, enh: 30, h: 24,
    gold: [500000000, 2000000000], stones: [50000, 5000], aw: [60, 45], loops: [5, 15], auto: [43200, 7200], items: [30, 30], tower: [500, 900], // tower = 보스 타워 층 [한꺼번에, 시간당 — 100층 스킵권을 잇달아 써도 되게 300→500] (12/28, 그만큼의 층 보상은 다른 한도에서 뺌) / 12/28 stones [2만,5천]→[5만,5천]: 60초 던전이라 보통·하드 열 곳을 몇 분 만에 처음 다 깨면 2만 6천 개라 안녀엉의 강화석이 깎였음 / 12/28 gold 시간당 4억→20억: ★986·스킬 거의 다 200인 이신모찌가 10장 43회차 사냥으로 시간당 10억~13억을 벌어 정상 골드가 깎였음 / 12/26 gold [3억,2억]→[5억,4억]: 스킬 강화로 사냥이 빨라져서 시간당 2.0~2.3억(안녀엉), ★1,000 이면 2.9억 / 12/25 gold [2억,1억]→[3억,2억]·aw [30,15]→[60,45]: 10장 모험·사냥터 자동사냥이 실제 세이브로 시간당 1.2억G·각성 30까지 나와서 (정상 플레이가 거절되지 않게) / gold 12/24 [5천만,3천만]→[2억,1억]: 던전 골드를 올려서(하루 스무 번이면 1억 넘음) + 10장 자동사냥이 시간당 6천만이라 정상 플레이가 걸릴 뻔함 · items = 신화↑ 새 장비(개, 개/시간) — 12/3 [6,3]→[30,30]: 4장 보스 확정 신화 장비를 처음 모을 때 정상 플레이가 거절됨(테브)
    first: { gold: 1000000000, stones: 100000, aw: 3000 }, // 서버에 처음 올리는 세이브 상한
  },
  /**
   * 실제 결제 (12/21, 토스페이먼츠 · features/pay.js · 서버 hb_pay_order 틀 + supabase/pay.sql + Edge Function hb-pay-confirm).
   * mode: 'off' 안 팖 · 'test' 테스트 결제(돈 안 나감, 충전소는 ?paytest=1 로 연 기기에만 보임, 보상은 hb_pay_testers 만) · 'live' 실결제(가맹 계약 + live 키 후)
   * products: [id, 가격(원), 이름(주문서·영수증), 지급([[선물 kind, 양]] → hb_grants — 서버가 같은 kind 를 합쳐서 돌려주니 패키지는 kind 를 따로 pack1·pack2, 양 = 개수), 한 번만(1)] — 값은 서버가 이 표로 정함(클라가 보낸 값 안 믿음). 배열로 둘 것(SQL json 이 `}}` 로 끝나면 틀 검사에 걸림).
   */
  pay: {
    mode: 'test',
    products: [
      ['pack1', 1000, '뉴비 패키지', [['pack1', 1]], 1],
      ['pack2', 3300, '성장 패키지', [['pack2', 1]], 1],
      // 젤리 충전 (12/24): jelly = 충전한 젤리(환불 대상) · jellyf = 덤
      ['je1', 1100, '젤리 100개', [['jelly', 100]], 0],
      ['je2', 5500, '젤리 550개', [['jelly', 500], ['jellyf', 50]], 0],
      ['je3', 11000, '젤리 1,150개', [['jelly', 1000], ['jellyf', 150]], 0],
      ['je4', 33000, '젤리 3,600개', [['jelly', 3000], ['jellyf', 600]], 0],
      ['je5', 55000, '젤리 6,250개', [['jelly', 5000], ['jellyf', 1250]], 0],
    ],
  },
  // ---------- 젤리 상점 (12/24, features/jelly.js · 서버 hb_jelly_buy) ----------
  // shop 한 줄 = [물건 번호, 젤리, 선물함 kind, 양, 한 번만 사는지, 서버 기록용 이름]. cos_옷이름 = 꾸미기 옷 한 벌(희수 cos_h_ · 보리 cos_b_ 따로, 값은 core/costume.js 의 jelly 와 같게 — 테스트가 비교)
  jelly: {
    pack: 1000, // 뉴비 패키지(베타 기간 무료)에 든 젤리 — 서버 hb_pack_jelly 가 한 계정에 한 번 (12/27). 실결제가 열리면 안 줌
    shop: [
      ['bx1', 50, 'bxp', 1, 0, '경험치 부스터'],
      ['bx5', 200, 'bxp', 5, 0, '경험치 부스터 5개'],
      ['bg1', 50, 'bgold', 1, 0, '골드 부스터'],
      ['bg5', 200, 'bgold', 5, 0, '골드 부스터 5개'],
      ['ba1', 30, 'bat', 1, 0, '보조배터리'],
      ['ba10', 250, 'bat', 10, 0, '보조배터리 10개'],
      ['tw1', 300, 'lift', 1, 0, '보스 타워 100층 스킵권'], // 12/28: 100층 위 보스까지 거뜬할 때만 살 수 있음 (play/lift.js)
      ['go1', 30, 'gold', 10000000, 0, '골드 1,000만'],
      ['go2', 120, 'gold', 50000000, 0, '골드 5,000만'],
      ['go3', 600, 'gold', 300000000, 0, '골드 3억'],
      ['st1', 100, 'stones', 1000, 0, '강화석 1,000개'],
      ['st2', 500, 'stones', 5500, 0, '강화석 5,500개'],
      ['st3', 1000, 'stones', 12000, 0, '강화석 12,000개'],
      ['au1', 100, 'auto', 10800, 0, '자동사냥 3시간'],
      ['au2', 300, 'auto', 36000, 0, '자동사냥 10시간'],
      ['au3', 800, 'auto', 108000, 0, '자동사냥 30시간'],
      // co1~co8 은 희수+보리 세트로 팔던 번호(~12/27) — 다시 쓰지 말 것
      ['ch2', 500, 'cos_h_fairy', 1, 1, '달빛 요정 희수'],
      ['ch3', 400, 'cos_h_ribbon', 1, 1, '핑크 리본 희수'],
      ['ch4', 600, 'cos_h_cartoon', 1, 1, '카툰 희수'],
      ['ch5', 450, 'cos_h_doll', 1, 1, '뜨개 인형 희수'],
      ['ch6', 500, 'cos_h_swan', 1, 1, '백조 발레리나 희수'],
      ['ch7', 550, 'cos_h_rose', 1, 1, '장미 아가씨 희수'],
      ['ch8', 750, 'cos_h_dragon', 1, 1, '흑룡 기사 희수'],
      ['ch9', 650, 'cos_h_seon', 1, 1, '날개옷 선녀 희수'],
      ['cb2', 300, 'cos_b_fairy', 1, 1, '달빛 요정 보리'],
      ['cb3', 200, 'cos_b_ribbon', 1, 1, '핑크 리본 보리'],
      ['cb4', 400, 'cos_b_cartoon', 1, 1, '카툰 보리'],
      ['cb5', 250, 'cos_b_doll', 1, 1, '뜨개 인형 보리'],
      ['cb6', 300, 'cos_b_swan', 1, 1, '아기 백조 보리'],
      ['cb7', 350, 'cos_b_rose', 1, 1, '장미 보리'],
      ['cb8', 450, 'cos_b_dragon', 1, 1, '아기 흑룡 보리'],
      ['cb9', 400, 'cos_b_seon', 1, 1, '꽃구름 탄 보리'],
    ],
  },
};

/** 전투력에 들어가는 때리는 힘 (서버 hb_power 와 같은 식) */
export function powerHit(s) {
  const P = RULES.power, L = P.lim, n = (v, d) => typeof v === 'number' && v ? v : d, D = s.duel || {}, T = s.det || {};
  const tr = Math.min(L.tr, Object.values(T.u || {}).reduce((a, v) => a + n(v, 0), 0)), sk = Math.max(1, n(s.skm, 1)) * (1 + P.tr * tr) / Math.max(L.cd, n(D.cd, 1));
  const rt = Math.max(1, Math.min(L.rm, n(D.rm, 1)) * (1 + Math.min(L.as, n(D.as, 0)))), bm = Math.max(1, Math.min(L.bm, n(T.bm, 1)));
  const d = s.atk * (1 + P.skill * (sk - 1)) * (1 + s.crit * (Math.max(P.cm0, n(s.critMul, 0)) - 1)) / (1 + s.crit * (P.cm0 - 1)) * (1 + P.rate * (rt - 1)) * (1 + P.boss * (bm - 1));
  return d > P.d0 ? Math.sqrt(P.d0 * d) : d;
}
/** 전투력 (서버 hb_power 와 같은 식). s = 랭킹 스냅샷 모양 { atk, hp, def, crit, critMul, spd, bori, boriMul, sk: {smash,nag,flash,fist,menhera}, skm, duel: {rm, as, cd}, det: {bm, u: 스킬 강화} } */
export function powerOf(s) {
  const P = RULES.power, k = s.sk || {};
  return Math.round(powerHit(s) * P.atk + s.hp * P.hp + s.def * P.def + s.crit * P.crit + Math.max(0, s.spd - 1) * P.spd
    + (s.bori ? P.bori + ((s.boriMul || 1) - 1) * P.boriMul : 0)
    + ((k.smash || 0) + (k.nag || 0) + (k.flash || 0) + (k.fist || 0)) * P.sk + (k.menhera || 0) * P.menhera);
}

/** 보상 한 줄 글 (예: 「강화석 150 · 300만G · 자동사냥 3시간」) — 시즌 결과 기록(hb_season_results.reward)에 그대로 들어감 */
export function rewardTxt(r) {
  const out = ['강화석 ' + r.s];
  if (r.g) out.push((r.g % 10000 ? r.g.toLocaleString('en-US') : r.g / 10000 + '만') + 'G');
  if (r.a) out.push('자동사냥 ' + (r.a % 3600 ? Math.round(r.a / 60) + '분' : r.a / 3600 + '시간'));
  return out.join(' · ');
}

/** 시즌 보상 화면용 이름표: 1위 · 2위 · 3위 · 4~10위 · 1판 이상 */
export function seasonLabel(i) {
  const t = RULES.season[i], prev = i ? RULES.season[i - 1].to : 0;
  if (!t.to) return '1판 이상';
  return t.to === prev + 1 ? t.to + '위' : (prev + 1) + '~' + t.to + '위';
}
