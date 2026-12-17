import type { JobDef, JobId } from '../types';
import { PAL } from '../art/palette';

export const JOBS: Record<JobId, JobDef> = {
  angler: {
    id: 'angler',
    name: { ko: '낚시왕', en: 'Angler' },
    subtitle: { ko: '방파제의 일망타진 승부사', en: 'Master of Pull & Splash' },
    role: { ko: '중거리 제어 · 일망타진 폭딜', en: 'Crowd Control · Splash Burst' },
    passiveName: { ko: '대어 감각', en: 'Big Catch Sense' },
    passiveDesc: {
      ko: '보리가 표식을 남긴(문) 적에게 치명타 +45% & 물보라 폭발 2배',
      en: '+45% Crit & 2x Splash vs enemies marked by Bori',
    },
    dashName: { ko: '물결 스텝', en: 'Tide Step' },
    dashDesc: {
      ko: '대시 경로에 물웅덩이를 남겨 적을 2초간 둔화',
      en: 'Leaves water puddles that slow enemies for 2s',
    },
    boriSynergyName: { ko: '보리 몰이!', en: 'Bori Herding!' },
    boriSynergyDesc: {
      ko: '보리가 돌진해 주변 적을 한곳에 모아 1.2초 기절시킴',
      en: 'Bori dashes in, pulling nearby foes together & stunning 1.2s',
    },
    ultName: { ko: '만선 투망', en: 'Golden Cast Net' },
    ultDesc: {
      ko: '거대 황금 투망으로 적을 모아 초대형 대어 폭격!',
      en: 'Drops a giant golden net to gather & slam all enemies!',
    },
    accentColor: PAL.anglerCoat,
    accentHex: 0x2b95d6,
    startWeaponId: 'golden_rod',
    baseStats: {
      maxHp: 110,
      speed: 108,
      damageMult: 1.05,
      attackSpeed: 1.0,
      critChance: 0.14,
      pickupRange: 44,
    },
  },
  cheer: {
    id: 'cheer',
    name: { ko: '응원단장', en: 'Cheer Captain' },
    subtitle: { ko: '구장을 뒤흔드는 하이텐션 리더', en: 'High-Tempo Combo Leader' },
    role: { ko: '고속 연사 · 콤보 가속 · 광역 버프', en: 'Rapid Fire · Combo Speed · Aura' },
    passiveName: { ko: '떼창 하이텐션', en: 'Stadium Hype' },
    passiveDesc: {
      ko: '콤보에 비례해 이속·공속 최대 +45% 증가, 보리도 같이 흥분!',
      en: 'Up to +45% Move & Attack Speed from Combo; excites Bori too!',
    },
    dashName: { ko: '치어 점프', en: 'Cheer Hop' },
    dashDesc: {
      ko: '착지 시 음파 충격파로 적 넉백 & 콤보 유지 시간 연장',
      en: 'Landing shockwave knocks back foes & extends combo timer',
    },
    boriSynergyName: { ko: '하이텐션 짖기!', en: 'Hype Bark!' },
    boriSynergyDesc: {
      ko: '보리가 거대화하며 광역 음파 + 4초간 둘 다 공속 +40%',
      en: 'Bori grows giant, emits sonic wave & grants +40% Atk Spd for 4s',
    },
    ultName: { ko: '9회말 역전 만루포', en: '9th-Inning Grand Slam' },
    ultDesc: {
      ko: '화면 전체 3연타 응원 파도 + 보리 5초 황금 폭주!',
      en: '3 full-screen cheer shockwaves + 5s Golden Bori Frenzy!',
    },
    accentColor: PAL.cheerCoat,
    accentHex: 0xf05288,
    startWeaponId: 'cheer_sticks',
    baseStats: {
      maxHp: 95,
      speed: 120,
      damageMult: 0.96,
      attackSpeed: 1.18,
      critChance: 0.12,
      pickupRange: 48,
    },
  },
};

export const JOB_LIST: JobDef[] = [JOBS.angler, JOBS.cheer];
