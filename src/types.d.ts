// 게임 데이터 타입. 세이브 호환성: 필드는 지우지 말고, 새 필드는 선택(?)으로 추가 + loadGame 기본값 처리

type ItemId = string;
type FoodId = string;
type SkillId = string;
type HeroSlot = 'weapon' | 'hat' | 'armor' | 'shoes' | 'bag' | 'lens' | 'glove';
type BoriSlot = 'bcloth' | 'btoy';
type EquipSlot = HeroSlot | BoriSlot;
type AwakenStat = 'atk' | 'def' | 'hp' | 'mp' | 'crit' | 'skill' | 'bori';

/** 1탄 세이브 (localStorage heesu_bori_save_v1) */
interface SaveData {
  /** 꾸미기 한 벌 옷: 희수(h)·보리(b)가 입은 옷 + 가진 옷 (core/costume.js) */
  cos?: { h?: string; b?: string; own?: Record<string, number>; sp?: number };
  /** 친구 기록 사본 (업적용, net/friend.js friendSet): n 가장 많았던 친구 수 · l 가장 높았던 우정 레벨 */
  fr?: { n: number; l: number };
  /** 내 길드 사본 (서버가 진짜, net/guild.js guildSet): i 번호 · n 이름 · e 문장 · c 색 · l 레벨 */
  /** 기강잡기 버프 사본: w 그 주 월요일 · r 길드 순위 1~3 (core/sand.js) */
  sb?: { w: string; r: number };
  /** 기강잡기 기록: g 급수(0 = 19급) · b 한 판 최고 피해 · c 길드 안 1위 횟수 */
  sand?: { g?: number; b?: number; c?: number };
  gd?: { i: number; n: string; e: number; c: number; l: number };
  /** 헤어 색. 부위 칸은 예전 장비 겉모습(12/23부터 안 씀) */
  look?: Partial<Record<HeroSlot, ItemId>> & { hair?: string };
  /** 오늘 데려온 친구 희수 (day=todayKey, left=남은 초) */
  buddy?: { day: string; uid: string; nick: string; snap: any; left: number; /** 데려올 때의 우정 레벨 (친구면 1~5) */ fl?: number };
  /** 넣은 쿠폰 { 코드: 받은 시각 } · 쿠폰으로 받은 헤어 */
  cpn?: Record<string, number>; hairs?: Record<string, number>;
  /** 몬스터 카드 (core/card.js): n 카드 수 · p 마지막 카드 뒤로 잡은 수 · pk 안 뜯은 팩 · ch 팩을 받은 장 · day/buy 오늘 산 팩 */
  card?: { n: Record<string, number>; p: Record<string, number>; pk: number; ch: Record<string, number>; day?: string; buy?: number };
  /** 장비 도감: 한 번이라도 얻은 장비 */
  book?: Record<ItemId, number>;
  /** 첫 걸음 가이드 단계 (GUIDE.length 이상 = 끝) */
  guide?: number;
  /** 처음 1장 깨는 동안 쓰러질 때마다 쌓이는 「오기」 (core/novice.js): z 스테이지 번호, n 단계 */
  grit?: { z: number; n: number };
  /** 처음 하는 사람 안내를 봤는지 (features/guide.js): move 움직여 봄 · auto AUTO 를 켜 봄 · autoSaid AUTO 버튼이 나온 걸 알림 */
  tip?: { move?: number; auto?: number; autoSaid?: number };
  /** 세이브 고유 번호 (랭킹 중복 등록 방지). 예전 세이브는 loadGame 때 생성 */
  sid?: string;
  lv: number;
  /** Lv50 미만: 레벨 경험치, Lv50 이상: 각성 경험치 */
  xp: number;
  gold: number;
  /** 스킬 포인트 */
  sp: number;
  skills: Record<SkillId, number>;
  /** 광장 희수 엄마 퀘스트 (11/29) */
  /** 광장 희수 아빠 퀘스트 (11/30): day 날짜·n 오늘 받은 수·q 지금 퀘스트·base 시작 값·last 결과 */
  dadq?: { day?: string; n?: number; q?: number; base?: number; last?: any; lastQ?: number };
  momq?: { i: number; base?: number; hi?: number; dd?: string; db?: number; dg?: number };
  /** 스킬 진화형 끈 것 (11/29) */
  evoOff?: Record<string, number>;
  /** 진화 알림을 본 스킬 */
  evoSeen?: Record<string, number>;
  /** 보유 장비 (값은 항상 1) */
  inv: Record<ItemId, number>;
  eq: Record<HeroSlot, ItemId>;
  beq: Record<BoriSlot, ItemId | null>;
  foods: Record<FoodId, number>;
  /** 장비별 강화 단계 (+0 ~ +ENH_MAX) */
  enh: Record<ItemId, number>;
  /** 장비 레벨 (같은 부위·등급 5개마다 +1) */
  ilv: Record<ItemId, number>;
  /** 장비 레벨 재료 진행도 (0~4) */
  iexp: Record<ItemId, number>;
  /** 강화석 */
  stones: number;
  /** 현재 회차의 스테이지 인덱스 (ZONES) */
  zone: number;
  /** 엔딩을 본 횟수 = 회차 - 1 */
  cleared: number;
  boriJoined: boolean;
  stats: { kills: number; ults: number; deaths: number; time: number; eaten: number; boss?: number; pvpW?: number; raidBest?: number; brkTry?: number; enhTry?: number };
  /** 업적: id → 달성 시각 */
  ach?: Record<string, number>;
  /** 장착 칭호 (업적 id) */
  title?: string;
  achNew?: boolean;
  /** 방치 보상이 쌓이기 시작한 시각 (플레이 중 저장할 때마다 갱신) */
  idleT?: number;
  /** 화면 꺼질 때 자동사냥 중이었음 — 돌아오면 그동안 몫 (12/1, features/idle.js) */
  autoAway?: { t: number; kph: number; z: number; h?: number };
  /** 뉴비 패키지: 처음 본 시각·받은 시각 */
  pack?: { seen?: number; got?: number; jw?: number };
  /** 성장 패키지(뉴비 세트 2) */
  pack2?: { seen?: number; got?: number };
  /** 회차 보상: 받은 이정표(회차 → 받은 시각), 마지막으로 알린 총 회차 */
  ms?: Record<string, number>;
  msSeen?: number;
  /** 보스 타워: 최고 돌파 층 */
  tower?: { best?: number };
  /** 지금 고른 장 (1 에버랜드 · 2 바다낚시터) */
  chap?: number;
  /** 강화석 교환소: 오늘 산 개수 */
  xch?: { day: string; n: number };
  /** 장비 재련 추가 옵션 (item id → 옵션 줄) */
  /** 같은 장비가 또 나오면 이 등급 이상은 가방에 따로 보관 (없으면 강화석) */
  keepDup?: number;
  /** 전직 (Lv50): dev·career·cheer·bride·fish */
  job?: string;
  /** 직업 바꾼 횟수 */
  jobN?: number;
  /** 받은 전직 선물 (직업 id → 1) */
  jobGift?: Record<string, number>;
  /** 거래로 서버에 맡겨 넘긴 장비 키 (다시 쓰면 서버가 거절) */
  tkeys?: string[];
  /** 마지막 저장 시각 (로그인 계정: 서버 세이브가 더 최근이면 받아옴) */
  svT?: number;
  ref?: Record<string, { lines: { k: string; v: number; g: number; lk?: number; x?: number }[]; n: number }>;
  /** 자동 재련 목표 (12/15): 옵션(any = 아무거나)·최소 등급(1 희귀·2 전설·3 신화)·최대 횟수 */
  refAim?: { k: string; g: number; n: number };
  /** 2장 진행도 (zone 4~7) */
  /** 1장은 진행도가 zone·cleared 에 있고, 여기엔 본 구역 이야기만 */
  ch1?: { seen?: Record<string, number> };
  ch2?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  /** 3장 진행도 (zone 8~11) */
  ch3?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  ch4?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  /** 5장 (어린 시절) — sword: STAGE 3 에서 나무자재가 나무칼이 됨 */
  ch5?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number>; sword?: number };
  ch6?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  ch7?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  ch8?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  ch9?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  ch10?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number> };
  /** 11장부터: pick 고른 것(hat 0 쓴다·1 봉투 / photo 0 찍는다·1 수사 중) */
  /** 이야기로 이어 보기 (1/1): c 지금 보는 장(0 없음) · at 그 안의 스테이지 · d 끝까지 본 장 */
  tale?: { c: number; at: number; d?: Record<string, number> };
  ch11?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number>; pick?: Record<string, number> };
  ch12?: { zone: number; cleared: number; intro?: number; seen?: Record<string, number>; pick?: Record<string, number>; peb?: number[] };
  /** 아직 장비 탭에서 안 본 새 장비 키 (12/22) — 키: 1 */
  nk?: Record<string, number>;
  /** 보리 산책 (12/22): day 날짜·n 오늘 간 횟수·st 지금 도장·tot 모은 도장·clr 끝까지 걸은 횟수·seen 첫 이야기 */
  walk?: { day: string; n: number; st: number; tot: number; clr: number; seen?: number };
  /** 운명 등급으로 승급한 장비 키 (12/18) — 키: 1 */
  fate?: Record<string, number>;
  /** 보스 던전: 오늘 도전 횟수(한국 날짜) · 던전별 클리어 횟수 · 처음 본 이야기 */
  /** 물약(음식) 먹는 기준 (12/9 게시판 8·9번): HP 몇 % 아래에서 먹을지(30~70, 기본 50) · 고르는 방식 save 아껴 먹기 / best 좋은 것부터 */
  potHp?: number;
  potMode?: 'save' | 'best';
  dboss?: { day?: string; t?: Record<string, number>; clr?: Record<string, number>; seen?: Record<string, number>; pity?: Record<string, number>; /** 이번 주 던전 첫 클리어 강화석을 받은 주 번호 */ wk?: number };

  /** 각성 단계 (Lv50 이후) */
  aw?: number;
  /** 남은 각성 포인트 */
  ap?: number;
  /** 각성 포인트 투자 */
  awp?: Partial<Record<AwakenStat, number>>;
  /** 오늘 자동사냥 쿠폰 */
  auto?: { day: string; left: number };
  /** 선물 받은 자동사냥 시간(초), 자정에 안 사라짐 */
  autoBonus?: number;
  /** 젤리 상점 소모품 (core/boost.js): x·g 부스터 개수 · xt·gt 켜 둔 초 · b 보조배터리 · l 보스 타워 100층 스킵권 · auto 자동 꽂기 */
  boost?: { x?: number; g?: number; xt?: number; gt?: number; b?: number; l?: number; auto?: number };
  /** 할로윈파티 최고 웨이브 */
  /** 사냥터 (12/25): z 마지막 사냥터 · m 세기 · k 사냥터마다 잡은 수(단골 도장) · b 사냥터마다 몰이 최고 단계 */
  /** 스킬 강화: 직업 → 스킬 → [갈래 0~2, 단계 0~10] (core/trait.js) */
  tr?: Record<string, Record<string, number[]>>;
  /** 스킬 강화 { 직업: { 스킬: 레벨 } } (12/26, core/trait.js — 위 tr 은 하루 쓰고 안 씀) */
  skl?: Record<string, Record<string, number>>;
  /** 하드 보스 { c: 보스마다 깬 횟수, t: 가장 빠른 초 } (core/hard.js) */
  hard?: { c?: Record<string, number>, t?: Record<string, number> };
  /** 스테이지 보스가 처음 잡은 신화를 준 스테이지 (12/28) */
  bdrop?: Record<string, number>;
  hunt?: { z?: number, m?: string, k?: Record<string, number>, b?: Record<string, number> };
  infBest?: number;
  /** 출석: 마지막 출석일(todayKey), 누적 일수 */
  att?: { last: string; n: number };
  /** 오늘의 미션 */
  daily?: { day: string; picks: string[]; prog: Record<string, number>; got: string[]; all: boolean };
  /** 메뉴 알림 점 */
  newItem?: boolean;
  newBori?: boolean;
}

/** 장비 정의 (data.js ITEMS) */
interface ItemDef {
  /** 보스 확정 드롭 전용 (일반 드롭·상자 풀에서 제외) */
  bossOnly?: number;
  /** 전직 전용 장비 (직업 id) — 거래·도감·드롭·분해 제외 */
  job?: string;
  /** 보스 드롭 장비의 장 (2 낚시, 3 응원) */
  ch?: number;
  /** 보스 던전 장비 (던전 id, 예 'ev' = 에버랜드 본체) — 도감은 던전 세트로 따로 */
  dg?: string;
  /** 이야기 장비 (5장 나무자재·나무칼) — 거래·도감·드롭·분해 제외 */
  quest?: number;
  /** 5장(어린 시절)에서 들면 가진 가장 센 무기의 능력치를 빌림 (추억 보정) */
  memory?: number;
  slot: EquipSlot;
  name: string;
  /** 0 일반 · 1 희귀 · 2 영웅 · 3 전설 · 4 신화 · 5 초월 · 6 불멸(12/15, 4번 던전부터) */
  rar: number;
  /** 초월 하늘 세트 (12/25: 'star' 별똥별 · 'fire' 불꽃놀이 — 오로라는 예전 장비라 표시 없음) */
  sky?: string;
  /** 사냥터 단골 사은품이 나오는 장 (chapters/sets.js) */
  hg?: number;
  /** 불멸 부부 세트 ('fd' 첫 데이트 · 'pv' 평생 서약 · 'bn' 백년해로) */
  ims?: string;
  /** 옷 무늬 (hee2 — star·fire·heart·gold) */
  pt?: string;
  tier?: number;
  price?: number;
  desc?: string;
  icon?: string;
  color?: string;
  pat?: string;
  start?: boolean | number;
  noShop?: boolean | number;
  bori?: boolean | number;
  /** 보리 장비: 보리 공격 보너스 */
  bdmg?: number;
  atk?: number; def?: number; hp?: number; mp?: number; spd?: number; crit?: number;
  /** 렌즈: 치명 피해 +  · 장갑: 공격 속도 + (11/29) */
  cd?: number; aspd?: number;
  /** 렌즈·장갑 (도감은 「렌즈·장갑」 세트로 따로) */
  acc?: number;
  style?: string;
  /** 무기 판정 */
  w?: { reach: number; rate: number; [k: string]: any };
}
