// ===================== 장비 세트 묶음 (12/25 템 개편 — 사용자 「불멸템 하나밖에 없는 거 개빡침 · 템 구조 전면개편」) =====================
// 세트가 나오는 곳 하나 = 세트 하나로 정리:
//   신화 = 장 세트 10개 (그 장 몬스터·스테이지 보스) + 던전 세트 10개 (chapters/dgN.js)
//   신화 「단골 사은품」 = 사냥터에서만 (장마다 하나, core/hunt.js HUNT_GIFT) — 벌이용(골드·경험치·드롭)
//   초월 = 하늘 세트 3개: 오로라(1~3장) → 별똥별(4~6장) → 불꽃놀이(7~10장) — 사냥용(골드·드롭·스킬)
//   불멸 = 부부 세트 3개: 첫 데이트(던전 1~3) → 평생 서약(던전 4~6) → 백년해로(던전 7~10) — 보스용
// 세기(기본 능력치): 같은 부위면 신화(장·던전 모두) < 오로라 < 별똥별 < 불꽃놀이 < 첫 데이트 < 평생 서약 < 백년해로 (tests/unit/sets.test.mjs 가 검사)
//   12/28 사용자 「초월보다 신화가 센 느낌」: 오로라가 처음(1~3장) 숫자 그대로라 7~10장 신화보다 약했음 → 초월·불멸을 올림. 새 장·던전 신화를 만들 땐 오로라보다 낮게 하거나 초월부터 같이 올릴 것
// 드롭 확률·어느 보스가 무엇을 주는지는 core/loot.js. 장비 이름·설명은 요체 금지 · 짧고 웃기게.
import { regGear } from '../core/chapter.js';
import { tt } from '../sys/i18n.js';

const NW = { arc: 150, kb: 130, style: 'swing' };
regGear({
  items: {
    // ---------- 신화 「단골 사은품」 (사냥터, hg = 나오는 장) ----------
    hg_cap: { slot: 'hat', hg: 1, name: tt('chapters/sets.100'), rar: 4, def: 20, mp: 138, crit: 0.074, color: '#ff8fc0', icon: 'hat', tier: 8, desc: tt('chapters/sets.101') },
    hg_cooler: { slot: 'bag', hg: 2, name: tt('chapters/sets.102'), rar: 4, atk: 18, mp: 138, crit: 0.074, color: '#5fb4e8', icon: 'bag', tier: 8, desc: tt('chapters/sets.103') },
    hg_hammer: { slot: 'weapon', hg: 3, name: tt('chapters/sets.104'), rar: 4, atk: 66, crit: 0.084, icon: 'squeaky', tier: 8, w: { reach: 31, arc: 170, mul: 1.09, rate: 2.2, kb: 170, style: 'swing' }, desc: tt('chapters/sets.105') },
    hg_glove: { slot: 'glove', acc: 1, hg: 4, name: tt('chapters/sets.106'), rar: 4, atk: 38, def: 17, aspd: 0.115, color: '#fff4fa', icon: 'glove', tier: 8, desc: tt('chapters/sets.107') },
    toy_caps: { slot: 'btoy', bori: 1, hg: 5, name: tt('chapters/sets.108'), rar: 4, bdmg: 1.14, icon: 'toycaps', tier: 8, desc: tt('chapters/sets.109') },
    hg_lens: { slot: 'lens', acc: 1, hg: 6, name: tt('chapters/sets.110'), rar: 4, atk: 19, crit: 0.074, hp: 148, cd: 0.295, color: '#6fe0d8', icon: 'lens', tier: 8, desc: tt('chapters/sets.111') },
    hg_vest: { slot: 'armor', hg: 7, name: tt('chapters/sets.112'), rar: 4, def: 38, hp: 380, color: '#ffc23c', icon: 'jacket', tier: 8, desc: tt('chapters/sets.113') },
    hg_slip: { slot: 'shoes', hg: 8, name: tt('chapters/sets.114'), rar: 4, def: 12, spd: 0.335, color: '#d84a4a', icon: 'shoes', tier: 8, desc: tt('chapters/sets.115') },
    b_scarf9: { slot: 'bcloth', bori: 1, hg: 9, name: tt('chapters/sets.116'), rar: 4, bdmg: 1.01, color: '#5f9fe8', pat: 'bow', icon: 'bbow', tier: 8, desc: tt('chapters/sets.117') },
    // ---------- 초월 「별똥별」 (4~6장) ----------
    star_net: { slot: 'weapon', sky: 'star', name: tt('chapters/sets.1'), rar: 5, atk: 136, crit: 0.123, cd: 0.08, icon: 'starnet', tier: 9, w: Object.assign({ reach: 38, mul: 1.27, rate: 2.25 }, NW), desc: tt('chapters/sets.2') },
    star_cap: { slot: 'hat', sky: 'star', name: tt('chapters/sets.3'), rar: 5, def: 30, mp: 204, crit: 0.1, color: '#4a5ab8', icon: 'hat', tier: 9, desc: tt('chapters/sets.4') },
    star_coat: { slot: 'armor', sky: 'star', name: tt('chapters/sets.5'), rar: 5, def: 72, hp: 770, crit: 0.032, color: '#34407e', pt: 'star', icon: 'jacket', tier: 9, desc: tt('chapters/sets.6') },
    star_shoes: { slot: 'shoes', sky: 'star', name: tt('chapters/sets.7'), rar: 5, def: 18, spd: 0.43, color: '#8fa0f0', icon: 'shoes', tier: 9, desc: tt('chapters/sets.8') },
    star_bag: { slot: 'bag', sky: 'star', name: tt('chapters/sets.9'), rar: 5, atk: 27, mp: 204, crit: 0.1, color: '#ffd84a', icon: 'bag', tier: 9, desc: tt('chapters/sets.10') },
    star_lens: { slot: 'lens', acc: 1, sky: 'star', name: tt('chapters/sets.11'), rar: 5, atk: 28, crit: 0.1, hp: 222, cd: 0.43, color: '#ffe27a', icon: 'lens', tier: 9, desc: tt('chapters/sets.12') },
    star_glove: { slot: 'glove', acc: 1, sky: 'star', name: tt('chapters/sets.13'), rar: 5, atk: 57, def: 26, aspd: 0.155, color: '#9aa8ff', icon: 'glove', tier: 9, desc: tt('chapters/sets.14') },
    star_bori: { slot: 'bcloth', bori: 1, sky: 'star', name: tt('chapters/sets.15'), rar: 5, bdmg: 1.5, color: '#4a5ab8', pat: 'star', icon: 'bpad', tier: 9, desc: tt('chapters/sets.16') },
    star_toy: { slot: 'btoy', bori: 1, sky: 'star', name: tt('chapters/sets.17'), rar: 5, bdmg: 1.68, icon: 'toystar', tier: 9, desc: tt('chapters/sets.18') },
    // ---------- 초월 「불꽃놀이」 (7~10장) ----------
    fire_stick: { slot: 'weapon', sky: 'fire', name: tt('chapters/sets.19'), rar: 5, atk: 140, crit: 0.126, cd: 0.12, icon: 'sparkler', tier: 11, w: Object.assign({ reach: 39, mul: 1.28, rate: 2.25 }, NW), desc: tt('chapters/sets.20') },
    fire_pin: { slot: 'hat', sky: 'fire', name: tt('chapters/sets.21'), rar: 5, def: 32, mp: 219, crit: 0.105, color: '#ff6aa0', icon: 'hat', tier: 11, desc: tt('chapters/sets.22') },
    fire_dress: { slot: 'armor', sky: 'fire', name: tt('chapters/sets.23'), rar: 5, def: 74, hp: 790, crit: 0.04, color: '#3a2f72', pt: 'fire', icon: 'dress', tier: 11, desc: tt('chapters/sets.24') },
    fire_boots: { slot: 'shoes', sky: 'fire', name: tt('chapters/sets.25'), rar: 5, def: 19, spd: 0.44, color: '#ff8a3c', icon: 'boots', tier: 11, desc: tt('chapters/sets.26') },
    fire_bag: { slot: 'bag', sky: 'fire', name: tt('chapters/sets.27'), rar: 5, atk: 29, mp: 219, crit: 0.105, color: '#e8414f', icon: 'bag', tier: 11, desc: tt('chapters/sets.28') },
    fire_lens: { slot: 'lens', acc: 1, sky: 'fire', name: tt('chapters/sets.29'), rar: 5, atk: 30, crit: 0.105, hp: 239, cd: 0.455, color: '#ff9a3c', icon: 'lens', tier: 11, desc: tt('chapters/sets.30') },
    fire_glove: { slot: 'glove', acc: 1, sky: 'fire', name: tt('chapters/sets.31'), rar: 5, atk: 61, def: 28, aspd: 0.16, color: '#ffb43c', icon: 'glove', tier: 11, desc: tt('chapters/sets.32') },
    fire_bori: { slot: 'bcloth', bori: 1, sky: 'fire', name: tt('chapters/sets.33'), rar: 5, bdmg: 1.62, color: '#e8414f', pat: 'fire', icon: 'bpad', tier: 11, desc: tt('chapters/sets.34') },
    fire_toy: { slot: 'btoy', bori: 1, sky: 'fire', name: tt('chapters/sets.35'), rar: 5, bdmg: 1.82, icon: 'toyfire', tier: 11, desc: tt('chapters/sets.36') },
    // ---------- 불멸 「첫 데이트」 (던전 1~3) ----------
    fd_shoes: { slot: 'shoes', dg: 'ev', ims: 'fd', name: tt('chapters/sets.37'), rar: 6, def: 20, spd: 0.45, crit: 0.03, color: '#e8414f', icon: 'shoes', tier: 12, desc: tt('chapters/sets.38') },
    fd_glove: { slot: 'glove', acc: 1, dg: 'ev', ims: 'fd', name: tt('chapters/sets.39'), rar: 6, atk: 64, def: 29, aspd: 0.165, color: '#ffc4d6', icon: 'glove', tier: 12, desc: tt('chapters/sets.40') },
    fd_toy: { slot: 'btoy', bori: 1, dg: 'ev', ims: 'fd', name: tt('chapters/sets.41'), rar: 6, bdmg: 1.9, icon: 'toybribe', tier: 12, desc: tt('chapters/sets.42') },
    fd_ribbon: { slot: 'hat', dg: 'sea', ims: 'fd', name: tt('chapters/sets.43'), rar: 6, def: 34, mp: 227, crit: 0.107, color: '#ff5a8a', icon: 'hat', tier: 12, desc: tt('chapters/sets.44') },
    fd_bag: { slot: 'bag', dg: 'sea', ims: 'fd', name: tt('chapters/sets.45'), rar: 6, atk: 30, mp: 227, crit: 0.107, color: '#ff8fb0', icon: 'handbag', tier: 12, desc: tt('chapters/sets.46') },
    fd_bori: { slot: 'bcloth', bori: 1, dg: 'sea', ims: 'fd', name: tt('chapters/sets.47'), rar: 6, bdmg: 1.7, color: '#e8414f', pat: 'bow', icon: 'bbow', tier: 12, desc: tt('chapters/sets.48') },
    fd_rose: { slot: 'weapon', dg: 'ball', ims: 'fd', name: tt('chapters/sets.49'), rar: 6, atk: 146, crit: 0.135, cd: 0.2, icon: 'rose', tier: 12, w: Object.assign({ reach: 40, mul: 1.3, rate: 2.25 }, NW), desc: tt('chapters/sets.50') },
    fd_dress: { slot: 'armor', dg: 'ball', ims: 'fd', name: tt('chapters/sets.51'), rar: 6, def: 76, hp: 810, crit: 0.045, color: '#ff9fbf', pt: 'heart', icon: 'dress', tier: 12, desc: tt('chapters/sets.52') },
    fd_lens: { slot: 'lens', acc: 1, dg: 'ball', ims: 'fd', name: tt('chapters/sets.53'), rar: 6, atk: 31, crit: 0.107, hp: 247, cd: 0.47, color: '#ff5a8a', icon: 'lens', tier: 12, desc: tt('chapters/sets.54') },
    // ---------- 불멸 「평생 서약」 보리 두 부위 (나머지 일곱 부위는 dg4~6) ----------
    pv_bori: { slot: 'bcloth', bori: 1, dg: 'wed', ims: 'pv', name: tt('chapters/sets.55'), rar: 6, bdmg: 1.9, color: '#fff1c8', pat: 'star', icon: 'bpad', tier: 13, desc: tt('chapters/sets.56') },
    pv_toy: { slot: 'btoy', bori: 1, dg: 'bill', ims: 'pv', name: tt('chapters/sets.57'), rar: 6, bdmg: 2.12, icon: 'toybell', tier: 13, desc: tt('chapters/sets.58') },
    // ---------- 불멸 「백년해로」 (던전 7~10) ----------
    bn_shoes: { slot: 'shoes', dg: 'robo', ims: 'bn', name: tt('chapters/sets.59'), rar: 6, def: 27, spd: 0.52, crit: 0.05, color: '#fff4e0', icon: 'shoes', tier: 14, desc: tt('chapters/sets.60') },
    bn_bori: { slot: 'bcloth', bori: 1, dg: 'robo', ims: 'bn', name: tt('chapters/sets.61'), rar: 6, bdmg: 2.25, color: '#a8284a', pat: 'star', icon: 'bpad', tier: 14, desc: tt('chapters/sets.62') },
    bn_glove: { slot: 'glove', acc: 1, dg: 'holi', ims: 'bn', name: tt('chapters/sets.63'), rar: 6, atk: 85, def: 38, aspd: 0.2, color: '#fff4dc', icon: 'glove', tier: 14, desc: tt('chapters/sets.64') },
    bn_pin: { slot: 'hat', dg: 'holi', ims: 'bn', name: tt('chapters/sets.65'), rar: 6, def: 45, mp: 300, crit: 0.13, color: '#dfe6f6', icon: 'hat', tier: 14, desc: tt('chapters/sets.66') },
    bn_toy: { slot: 'btoy', bori: 1, dg: 'bath', ims: 'bn', name: tt('chapters/sets.67'), rar: 6, bdmg: 2.5, icon: 'toyyarn', tier: 14, desc: tt('chapters/sets.68') },
    bn_bag: { slot: 'bag', dg: 'bath', ims: 'bn', name: tt('chapters/sets.69'), rar: 6, atk: 40, mp: 300, crit: 0.13, color: '#e8b84a', icon: 'bag', tier: 14, desc: tt('chapters/sets.70') },
    bn_cane: { slot: 'weapon', dg: 'stor', ims: 'bn', name: tt('chapters/sets.71'), rar: 6, atk: 178, crit: 0.18, cd: 0.3, icon: 'cane', tier: 14, w: Object.assign({ reach: 42, mul: 1.35, rate: 2.25 }, NW), desc: tt('chapters/sets.72') },
    bn_cardi: { slot: 'armor', dg: 'stor', ims: 'bn', name: tt('chapters/sets.73'), rar: 6, def: 94, hp: 1020, crit: 0.06, color: '#a8284a', pt: 'gold', icon: 'jacket', tier: 14, desc: tt('chapters/sets.74') },
    bn_lens: { slot: 'lens', acc: 1, dg: 'stor', ims: 'bn', name: tt('chapters/sets.75'), rar: 6, atk: 42, crit: 0.13, hp: 330, cd: 0.6, color: '#bcd4ff', icon: 'lens', tier: 14, desc: tt('chapters/sets.76') }
  },
  books: [
    { k: 'hunt', hg: 1, name: tt('chapters/sets.118'), mul: 1.07, txt: tt('chapters/sets.119') },
    { k: 'star', sky: 'star', name: tt('chapters/sets.77'), mul: 1.06, txt: tt('chapters/sets.78') },
    { k: 'fire', sky: 'fire', name: tt('chapters/sets.79'), mul: 1.08, txt: tt('chapters/sets.80') },
    { k: 'imm_fd', ims: 'fd', name: tt('chapters/sets.81'), mul: 1.08, txt: tt('chapters/sets.80') },
    { k: 'imm_pv', ims: 'pv', name: tt('chapters/sets.82'), mul: 1.1, txt: tt('chapters/sets.83') },
    { k: 'imm_bn', ims: 'bn', name: tt('chapters/sets.84'), mul: 1.12, txt: tt('chapters/sets.85') }
  ],
  // 착용 세트: [개수, 효과] — 효과 이름은 core/items.js SET_FX. 장 세트는 보리 옷·장난감까지 세므로 보리 두 개만 껴도 첫 효과가 붙음
  eqSets: [
    { k: 'c1', ch: 1, name: tt('chapters/sets.86'), ids: ['goldpan', 'cap_rainbow', 'goosepad', 'airshoes', 'limitbag', 'lens_heart', 'glove_lace', 'b_xmas', 'toy_goldbone'], tiers: [[2, { gold: 0.05 }], [4, { atk: 0.05 }], [6, { atk: 0.05, gold: 0.1 }]] },
    { k: 'c2', ch: 2, name: tt('chapters/sets.87'), ids: ['net', 'bucket', 'vest', 'rainboot', 'tackle', 'b_life', 'toy_lure'], tiers: [[2, { drop: 0.05 }], [4, { atk: 0.05 }], [6, { boss: 0.1, drop: 0.1 }]] },
    { k: 'c3', ch: 3, name: tt('chapters/sets.88'), ids: ['bat', 'cheercap', 'uniform', 'spike', 'cheerbag', 'b_cheer', 'toy_ball'], tiers: [[2, { bori: 0.1 }], [4, { aspd: 0.05 }], [6, { atk: 0.1, bori: 0.2 }]] },
    { k: 'c5', ch: 5, name: tt('chapters/sets.89'), ids: ['k5_yoyo', 'k5_cap', 'k5_overall', 'k5_velcro', 'k5_schoolbag', 'b_cape5', 'toy_alarm5'], tiers: [[2, { spd: 0.05 }], [4, { atk: 0.07 }], [6, { atk: 0.08, xp: 0.15 }]] },
    { k: 'c6', ch: 6, name: tt('chapters/sets.90'), ids: ['h6_baguette', 'h6_strawhat', 'h6_knit', 'h6_hiking', 'h6_carrier', 'h6_lens', 'h6_gelato', 'b_guard6', 'toy_coin6'], tiers: [[2, { cd: 0.1 }], [4, { atk: 0.08 }], [6, { atk: 0.08, cd: 0.25 }]] },
    { k: 'c7', ch: 7, name: tt('chapters/sets.91'), ids: ['k7_pan', 'k7_scarf', 'k7_apron', 'k7_boots', 'k7_ecobag', 'k7_lens', 'k7_rubber', 'b_apron7', 'toy_trophy7'], tiers: [[2, { def: 0.08 }], [4, { skill: 0.08 }], [6, { atk: 0.12, hp: 0.1 }]] },
    { k: 'c8', ch: 8, name: tt('chapters/sets.92'), ids: ['k8_turner', 'k8_hat', 'k8_mompe', 'k8_gomusin', 'k8_bojagi', 'k8_lens', 'k8_glove', 'b_saek8', 'toy_pouch8'], tiers: [[2, { gold: 0.08 }], [4, { atk: 0.1 }], [6, { boss: 0.18, hp: 0.12 }]] },
    { k: 'c9', ch: 9, name: tt('chapters/sets.93'), ids: ['o9_brush', 'o9_visor', 'o9_coat', 'o9_boots', 'o9_leash', 'o9_lens', 'o9_glove', 'b_muff9', 'toy_yut9'], tiers: [[2, { bori: 0.2 }], [4, { atk: 0.11 }], [6, { atk: 0.08, bori: 0.4 }]] },
    { k: 'c10', ch: 10, name: tt('chapters/sets.94'), ids: ['p10_stick', 'p10_band', 'p10_sweat', 'p10_shoes', 'p10_album', 'p10_lens', 'p10_glove', 'b_team10', 'toy_cam10'], tiers: [[2, { crit: 0.03 }], [4, { atk: 0.12 }], [6, { atk: 0.08, cd: 0.35, boss: 0.12 }]] },
    { k: 'hunt_set', hunt: 1, name: tt('chapters/sets.118'), ids: ['hg_hammer', 'hg_cap', 'hg_vest', 'hg_slip', 'hg_cooler', 'hg_lens', 'hg_glove', 'b_scarf9', 'toy_caps'], tiers: [[2, { gold: 0.15 }], [4, { xp: 0.15, drop: 0.1 }], [6, { gold: 0.25, drop: 0.15 }], [9, { atk: 0.12, xp: 0.25, drop: 0.2 }]] },
    { k: 'aurora', sky: 'aurora', name: tt('chapters/sets.95'), ids: ['starstick', 'cap_tiara', 'aurorapad', 'wingshoes', 'aurorabag', 'lens_aurora', 'glove_aurora', 'b_royal', 'toy_carp'], tiers: [[2, { atk: 0.07 }], [4, { gold: 0.15, drop: 0.1 }], [6, { atk: 0.09, skill: 0.08 }], [9, { atk: 0.11, def: 0.11, hp: 0.11 }]] },
    { k: 'star', sky: 'star', name: tt('chapters/sets.96'), ids: ['star_net', 'star_cap', 'star_coat', 'star_shoes', 'star_bag', 'star_lens', 'star_glove', 'star_bori', 'star_toy'], tiers: [[2, { atk: 0.1 }], [4, { gold: 0.3, drop: 0.15 }], [6, { atk: 0.14, skill: 0.12 }], [9, { atk: 0.14, def: 0.14, hp: 0.14 }]] },
    { k: 'fire', sky: 'fire', name: tt('chapters/sets.97'), ids: ['fire_stick', 'fire_pin', 'fire_dress', 'fire_boots', 'fire_bag', 'fire_lens', 'fire_glove', 'fire_bori', 'fire_toy'], tiers: [[2, { atk: 0.14 }], [4, { gold: 0.45, drop: 0.2 }], [6, { atk: 0.2, skill: 0.18 }], [9, { atk: 0.2, def: 0.2, hp: 0.2 }]] },
    { k: 'fd_set', imm: 'fd', name: tt('chapters/sets.98'), ids: ['fd_rose', 'fd_ribbon', 'fd_dress', 'fd_shoes', 'fd_bag', 'fd_lens', 'fd_glove', 'fd_bori', 'fd_toy'], tiers: [[2, { atk: 0.16 }], [3, { def: 0.24 }], [5, { cd: 0.65, boss: 0.35 }], [7, { atk: 0.29, hp: 0.29, boss: 0.37 }], [9, { skill: 0.12, spd: 0.08 }]] },
    { k: 'bn_set', imm: 'bn', name: tt('chapters/sets.99'), ids: ['bn_cane', 'bn_pin', 'bn_cardi', 'bn_shoes', 'bn_bag', 'bn_lens', 'bn_glove', 'bn_bori', 'bn_toy'], tiers: [[2, { atk: 0.24 }], [3, { def: 0.34 }], [5, { cd: 0.9, boss: 0.48 }], [7, { atk: 0.4, hp: 0.4, boss: 0.5 }], [9, { skill: 0.22, cdr: 0.08, regen: 0.03 }]] }
  ]
});
