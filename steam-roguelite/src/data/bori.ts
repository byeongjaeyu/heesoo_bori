import type { BoriBranchDef, BoriBranchId } from '../types';
import { PAL } from '../art/palette';

export const BORI_BRANCHES: Record<BoriBranchId, BoriBranchDef> = {
  guard: {
    id: 'guard',
    name: { ko: '경비견 보리', en: 'Guard Bori' },
    role: { ko: '탱커 · 도발 · 보호막', en: 'Tank · Taunt · Shield' },
    color: PAL.guardBlue,
    hex: 0x38bdf8,
    levels: [
      { ko: '파란 방패 목걸이 착용 · 주변 적 도발 & 호출 시 보호막 +20', en: 'Shield collar · Taunts foes & +20 Shield on Recall' },
      { ko: '몸집 확대 · 3.5초마다 넉백 충격파 & 보호막 +35', en: 'Larger size · Knockback pulse every 3.5s & +35 Shield' },
      { ko: '철벽 보디가드 · 도발 범위 2배 & 돌격 시 광역 기절 1.6초', en: 'Iron Bodyguard · 2x Taunt range & 1.6s AoE Stun on Sic!' },
    ],
  },
  hunter: {
    id: 'hunter',
    name: { ko: '사냥견 보리', en: 'Hunter Bori' },
    role: { ko: '단일 폭딜 · 보스 킬러', en: 'Single-Target DPS · Boss Killer' },
    color: PAL.hunterRed,
    hex: 0xfb7185,
    levels: [
      { ko: '번개 반다나 착용 · 물기 피해 +65% & 보스 추가 피해 +40%', en: 'Lightning bandana · +65% Bite DMG & +40% vs Bosses' },
      { ko: '초고속 2연속 물기 · 치명타 시 2.2배 폭딜', en: 'Rapid double-bite · 2.2x Critical Bite strikes' },
      { ko: '섬광 질주 · "물어!" 명령 시 적 사이를 3연속 연쇄 돌격!', en: 'Flash Blitz · "Sic!" chains 3 rapid dashes between foes!' },
    ],
  },
  mascot: {
    id: 'mascot',
    name: { ko: '마스코트 보리', en: 'Mascot Bori' },
    role: { ko: '광역 오라 · 공속/치명 버프', en: 'Aura Buffer · Speed & Crit' },
    color: PAL.mascotGold,
    hex: 0xfacc15,
    levels: [
      { ko: '별 왕관 착용 · 보리 주변 황금 오라(공속 +22%, 치명 +10%)', en: 'Star crown · Golden Aura (+22% Atk Spd, +10% Crit)' },
      { ko: '오라 범위 확대 · 오라 내 적 둔화 30% & 공속 +35%', en: 'Wider aura · Slows foes 30% & +35% Atk Spd' },
      { ko: '슈퍼스타 · 오라 안 주인공 피해 +30% & 필살기 충전 +50%', en: 'Superstar · +30% Hero DMG & +50% Ult charge inside aura' },
    ],
  },
  treasure: {
    id: 'treasure',
    name: { ko: '보물개 보리', en: 'Treasure Bori' },
    role: { ko: '경제 · 자석 · 간식 드랍', en: 'Economy · Magnet · Snacks' },
    color: PAL.treasureMint,
    hex: 0x34d399,
    levels: [
      { ko: '황금 가방 착용 · 코인 수집 범위 2배 & 골드 +25%', en: 'Gold pack · 2x pickup reach & +25% Gold value' },
      { ko: '보리 처치/표식 적에서 25% 확률로 회복 간식 또는 금화 주머니', en: '25% chance for Heal Snack or Gold Pouch on Bori-marked kills' },
      { ko: '황금 발바닥 · 웨이브마다 보너스 금화 비 & 상점 첫 새로고침 무료!', en: 'Golden Paws · Bonus gold shower & first shop reroll free!' },
    ],
  },
};

export const BORI_BRANCH_LIST: BoriBranchDef[] = [
  BORI_BRANCHES.guard,
  BORI_BRANCHES.hunter,
  BORI_BRANCHES.mascot,
  BORI_BRANCHES.treasure,
];
