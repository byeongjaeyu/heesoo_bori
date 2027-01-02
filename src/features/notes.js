// ===================== 업데이트 소식 (릴리즈 노트, 12/7) =====================
// 게임을 켜서 로비에 들어오면, 아직 안 본 업데이트가 있을 때 한 번 창(#notes)으로 보여 줌. 본 버전은 localStorage hb_notes_seen.
// 로비 ⚙ 설정 시트 「업데이트 소식」(#tNotes)으로 다시 보기. 새 업데이트를 배포할 때 NOTES 맨 앞에 한 줄 넣을 것 (v 는 늘어나는 날짜 문자열).



import { $ } from '../sys/dom.js';
import { G } from '../core/state.js';
import { hasSave } from '../core/save.js';
import { iconURL } from '../draw/sprite.js';
import { ICONS } from '../draw/sprites.js';
import { cosPic } from '../ui/menu.js';
import { monFaceURL } from '../ui/common.js';
import { sandFrom } from '../core/sand.js';
import { sandURL } from '../draw/sandart.js';
import { giftCanvas } from '../draw/ch11fx.js';
import { tt } from '../sys/i18n.js';

/** 최신이 맨 앞 */
const NOTES_ALL = [
  { v: '2027-01-04a', from: sandFrom(), date: tt('features/notes.351'), items: [ // 오빠 기강잡기 — 여는 날부터 보임 (from)
    ['sand', tt('features/notes.352'), tt('features/notes.353')],
    ['cup', tt('features/notes.354'), tt('features/notes.355')],
    ['medal', tt('features/notes.356'), tt('features/notes.357')]
  ] },
  { v: '2027-01-02b', date: tt('features/notes.372'), items: [ // 꾸미기 두 벌: 커튼(골드) · 선녀(젤리)
    ['cos:h_curtain', tt('features/notes.383'), tt('features/notes.384')],
    ['cos:h_seon', tt('features/notes.385'), tt('features/notes.386')],
    ['cos:b_seon', tt('features/notes.387'), tt('features/notes.388')]
  ] },
  { v: '2027-01-02a', date: tt('features/notes.372'), items: [ // 12장 「마흔한 번 옮긴 의자」
    ['souv:lan', tt('features/notes.373'), tt('features/notes.374')],
    ['bossf:smoke12', tt('features/notes.375'), tt('features/notes.376')],
    ['stamp', tt('features/notes.377'), tt('features/notes.378')],
    ['skill', tt('features/notes.379'), tt('features/notes.380')],
    ['story', tt('features/notes.381'), tt('features/notes.382')]
  ] },
  { v: '2027-01-01a', date: tt('features/notes.369'), items: [ // 이야기로 이어 보기
    ['story', tt('features/notes.370'), tt('features/notes.371')]
  ] },
  { v: '2026-12-31a', date: tt('features/notes.358'), items: [ // 11장 「모자 열 개」
    ['souv', tt('features/notes.359'), tt('features/notes.360')],
    ['story', tt('features/notes.361'), tt('features/notes.362')],
    ['bossf:wind11', tt('features/notes.363'), tt('features/notes.364')],
    ['skill', tt('features/notes.365'), tt('features/notes.366')],
    ['set', tt('features/notes.367'), tt('features/notes.368')]
  ] },
  { v: '2026-12-28h', date: tt('features/notes.324'), items: [ // 12/28 신화·초월 드롭 확 줄임 (스테이지 보스·모험·사냥터)
    ['set', tt('features/notes.349'), tt('features/notes.350')]
  ] },
  { v: '2026-12-28g', date: tt('features/notes.324'), items: [ // 12/28 5장부터 난이도
    ['hard', tt('features/notes.345'), tt('features/notes.346')]
  ] },
  { v: '2026-12-28f', date: tt('features/notes.324'), items: [ // 12/28 게시판 14번 이신모찌: 다시 도전·다음 던전 · 타워 쭉 올라가기
    ['hard', tt('features/notes.341'), tt('features/notes.342')],
    ['lift', tt('features/notes.343'), tt('features/notes.344')]
  ] },
  { v: '2026-12-28e', date: tt('features/notes.324'), items: [ // 12/28 보스 던전·타워 60초
    ['boss', tt('features/notes.339'), tt('features/notes.340')]
  ] },
  { v: '2026-12-28d', date: tt('features/notes.324'), items: [ // 12/28 보스 타워 100층 스킵권
    ['lift', tt('features/notes.337'), tt('features/notes.338')]
  ] },
  { v: '2026-12-28c', date: tt('features/notes.324'), items: [ // 12/28 초월·불멸 올림 · 보스 타워 10장까지
    ['imm', tt('features/notes.333'), tt('features/notes.334')],
    ['boss', tt('features/notes.335'), tt('features/notes.336')]
  ] },
  { v: '2026-12-28b', date: tt('features/notes.324'), items: [ // 12/28 게시판 13번: 물려받기 기준 비교 · 전투력 식 · 보스 타워 저장
    ['set', tt('features/notes.327'), tt('features/notes.328')],
    ['crit', tt('features/notes.329'), tt('features/notes.330')],
    ['imm', tt('features/notes.331'), tt('features/notes.332')]
  ] },
  { v: '2026-12-28', date: tt('features/notes.324'), items: [ // 12/28 길드에 친구 초대
    ['guild', tt('features/notes.325'), tt('features/notes.326')]
  ] },
  { v: '2026-12-27c', date: tt('features/notes.303'), items: [ // 12/27 친구 · 젤리 옷 따로 팔기
    ['hp', tt('features/notes.316'), tt('features/notes.317')],
    ['mind', tt('features/notes.318'), tt('features/notes.319')],
    ['web', tt('features/notes.320'), tt('features/notes.321')],
    ['cos:b_dragon', tt('features/notes.322'), tt('features/notes.323')]
  ] },
  { v: '2026-12-27b', date: tt('features/notes.303'), items: [ // 12/27 길드
    ['guild', tt('features/notes.310'), tt('features/notes.311')],
    ['camp', tt('features/notes.312'), tt('features/notes.313')],
    ['chest', tt('features/notes.314'), tt('features/notes.315')]
  ] },
  { v: '2026-12-27', date: tt('features/notes.303'), items: [ // 12/27 직업 스킬 쿨타임·필살기 치명타 · 화면 흔들림
    ['cup', tt('features/notes.304'), tt('features/notes.305')],
    ['ult', tt('features/notes.306'), tt('features/notes.307')],
    ['calm', tt('features/notes.308'), tt('features/notes.309')]
  ] },
  { v: '2026-12-26e', date: tt('features/notes.288'), items: [ // 12/26 하드 보스 던전
    ['hard', tt('features/notes.299'), tt('features/notes.300')],
    ['medal', tt('features/notes.301'), tt('features/notes.302')]
  ] },
  { v: '2026-12-26c', date: tt('features/notes.288'), items: [ // 12/26 강화 공방·한계 돌파 액션
    ['merge', tt('features/notes.295'), tt('features/notes.296')],
    ['gold', tt('features/notes.297'), tt('features/notes.298')]
  ] },
  { v: '2026-12-26b', date: tt('features/notes.288'), items: [ // 12/26 스킬 강화 (아침 판을 갈아엎은 것)
    ['cup', tt('features/notes.289'), tt('features/notes.290')],
    ['reg', tt('features/notes.291'), tt('features/notes.292')],
    ['set', tt('features/notes.293'), tt('features/notes.294')]
  ] },
  { v: '2026-12-25i', date: tt('features/notes.283'), items: [ // 12/25 희수 정보 창
    ['imm', tt('features/notes.284'), tt('features/notes.285')],
    ['town', tt('features/notes.286'), tt('features/notes.287')]
  ] },
  { v: '2026-12-25h', date: tt('features/notes.274'), items: [ // 12/25 사냥터 41곳
    ['hunt', tt('features/notes.275'), tt('features/notes.276')],
    ['set', tt('features/notes.277'), tt('features/notes.278')],
    ['boss', tt('features/notes.279'), tt('features/notes.280')],
    ['reg', tt('features/notes.281'), tt('features/notes.282')]
  ] },
  { v: '2026-12-25g', date: tt('features/notes.263'), items: [ // 12/25 새 옷 다섯 벌
    ['cos:h_neon', tt('features/notes.264'), tt('features/notes.265')],
    ['cos:h_doll', tt('features/notes.266'), tt('features/notes.267')],
    ['cos:h_swan', tt('features/notes.268'), tt('features/notes.269')],
    ['cos:h_dragon', tt('features/notes.270'), tt('features/notes.271')],
    ['ui', tt('features/notes.272'), tt('features/notes.273')]
  ] },
  { v: '2026-12-25f', date: tt('features/notes.260'), items: [ // 12/25 2장 사냥 맵 네 곳 새로 그림
    ['town', tt('features/notes.261'), tt('features/notes.262')]
  ] },
  { v: '2026-12-25e', date: tt('features/notes.255'), items: [ // 12/25 이번 주 던전 · 불멸 연출
    ['boss', tt('features/notes.256'), tt('features/notes.257')],
    ['imm', tt('features/notes.258'), tt('features/notes.259')]
  ] },
  { v: '2026-12-25d', date: tt('features/notes.242'), items: [ // 12/25 템 전면 개편
    ['rose', tt('features/notes.243'), tt('features/notes.244')],
    ['star', tt('features/notes.245'), tt('features/notes.246')],
    ['set', tt('features/notes.247'), tt('features/notes.248')],
    ['merge', tt('features/notes.249'), tt('features/notes.250')],
    ['tmap', tt('features/notes.251'), tt('features/notes.252')],
    ['ui', tt('features/notes.253'), tt('features/notes.254')]
  ] },
  { v: '2026-12-25c', date: tt('features/notes.239'), items: [ // 12/25 불멸 0.5% → 2%
    ['imm', tt('features/notes.240'), tt('features/notes.241')]
  ] },
  { v: '2026-12-25b', date: tt('features/notes.232'), items: [ // 12/25 광장 → 마을 10곳 이어진 맵
    ['town', tt('features/notes.233'), tt('features/notes.234')],
    ['boss', tt('features/notes.235'), tt('features/notes.236')],
    ['tmap', tt('features/notes.237'), tt('features/notes.238')]
  ] },
  { v: '2026-12-25a', date: tt('features/notes.223'), items: [ // 12/25 젤리 상점 열림 · 전원 5,000개
    ['jelly', tt('features/notes.224'), tt('features/notes.225')],
    ['batt', tt('features/notes.226'), tt('features/notes.227')],
    ['cos:h_fairy', tt('features/notes.228'), tt('features/notes.229')],
    ['ui', tt('features/notes.230'), tt('features/notes.231')]
  ] },
  { v: '2026-12-24g', date: tt('features/notes.220'), items: [ // 12/24 보리 장비 강화
    ['bone', tt('features/notes.221'), tt('features/notes.222')]
  ] },
  { v: '2026-12-24f', date: tt('features/notes.215'), items: [ // 12/24 던전 골드 · 보리 장비 재련
    ['gold', tt('features/notes.216'), tt('features/notes.217')],
    ['bone', tt('features/notes.218'), tt('features/notes.219')]
  ] },
  { v: '2026-12-24e', date: tt('features/notes.208'), items: [ // 12/24 노래·몬스터 움직임·소리 크기
    ['song', tt('features/notes.209'), tt('features/notes.210')],
    ['mon:balloon', tt('features/notes.211'), tt('features/notes.212')],
    ['ui', tt('features/notes.213'), tt('features/notes.214')]
  ] },
  { v: '2026-12-24d', date: tt('features/notes.203'), items: [ // 12/24 1~8장 이야기 다시 쓰기
    ['story', tt('features/notes.204'), tt('features/notes.205')],
    ['photo', tt('features/notes.206'), tt('features/notes.207')]
  ] },
  { v: '2026-12-24c', date: tt('features/notes.198'), items: [ // 12/24 카툰 옷
    ['cos:h_cartoon', tt('features/notes.199'), tt('features/notes.200')],
    ['cos:b_cartoon', tt('features/notes.201'), tt('features/notes.202')]
  ] },
  { v: '2026-12-24b', date: tt('features/notes.193'), items: [ // 12/24 에버랜드 맵 다시 그리기 · 10장 이야기 다시 쓰기
    ['photo', tt('features/notes.194'), tt('features/notes.195')],
    ['story', tt('features/notes.196'), tt('features/notes.197')]
  ] },
  { v: '2026-12-24a', date: tt('features/notes.186'), items: [ // 12/24 10장 + 10번 보스 던전
    ['story', tt('features/notes.187'), tt('features/notes.188')],
    ['photo', tt('features/notes.189'), tt('features/notes.190')],
    ['boss', tt('features/notes.191'), tt('features/notes.192')]
  ] },
  { v: '2026-12-23f', date: tt('features/notes.179'), items: [ // 12/23 몬스터 카드 · 몬스터·보스 그림 다시 그리기
    ['card', tt('features/notes.180'), tt('features/notes.181')],
    ['gift', tt('features/notes.182'), tt('features/notes.183')],
    ['photo', tt('features/notes.184'), tt('features/notes.185')]
  ] },
  { v: '2026-12-23e', date: tt('features/notes.172'), items: [ // 12/23 9장 + 9번 보스 던전
    ['story', tt('features/notes.173'), tt('features/notes.174')],
    ['walk', tt('features/notes.175'), tt('features/notes.176')],
    ['boss', tt('features/notes.177'), tt('features/notes.178')]
  ] },
  { v: '2026-12-23d', date: tt('features/notes.153'), items: [ // 12/23 이야기 다듬기 · 배경 다시 그리기
    ['photo', tt('features/notes.168'), tt('features/notes.169')],
    ['map', tt('features/notes.170'), tt('features/notes.171')]
  ] },
  { v: '2026-12-23c', date: tt('features/notes.153'), items: [ // 12/23 멘헤라 · 새 코디 · 로비로 버튼
    ['mind', tt('features/notes.162'), tt('features/notes.163')],
    ['cos:h_ribbon', tt('features/notes.164'), tt('features/notes.165')],
    ['out', tt('features/notes.166'), tt('features/notes.167')]
  ] },
  { v: '2026-12-23b', date: tt('features/notes.153'), items: [ // 12/23 꾸미기 한 벌 옷
    ['cos:h_hanbok', tt('features/notes.156'), tt('features/notes.157')],
    ['cos:b_robot', tt('features/notes.158'), tt('features/notes.159')],
    ['skill', tt('features/notes.160'), tt('features/notes.161')]
  ] },
  { v: '2026-12-23', date: tt('features/notes.153'), items: [ // 12/23 쿠폰
    ['gift', tt('features/notes.154'), tt('features/notes.155')]
  ] },
  { v: '2026-12-22g', date: tt('features/notes.148'), items: [ // 12/22 보스 던전으로 데려가기
    ['boss', tt('features/notes.149'), tt('features/notes.150')],
    ['imm', tt('features/notes.151'), tt('features/notes.152')]
  ] },
  { v: '2026-12-22f', date: tt('features/notes.143'), items: [ // 12/22 PvP 다시 만들기
    ['boss', tt('features/notes.144'), tt('features/notes.145')],
    ['imm', tt('features/notes.146'), tt('features/notes.147')]
  ] },
  { v: '2026-12-22e', date: tt('features/notes.138'), items: [ // 12/22 재련 공방
    ['merge', tt('features/notes.139'), tt('features/notes.140')],
    ['auto', tt('features/notes.141'), tt('features/notes.142')]
  ] },
  { v: '2026-12-22d', date: tt('features/notes.131'), items: [ // 12/22 도전 시트 · 장비 탭 정리 · 로비 움직임
    ['set', tt('features/notes.132'), tt('features/notes.133')],
    ['boss', tt('features/notes.134'), tt('features/notes.135')],
    ['walk', tt('features/notes.136'), tt('features/notes.137')]
  ] },
  { v: '2026-12-22c', date: tt('features/notes.126'), items: [ // 12/22 보리 산책
    ['walk', tt('features/notes.127'), tt('features/notes.128')],
    ['stamp', tt('features/notes.129'), tt('features/notes.130')]
  ] },
  { v: '2026-12-22b', date: tt('features/notes.119'), items: [ // 12/22 8장 + 8번 보스 던전
    ['story', tt('features/notes.120'), tt('features/notes.121')],
    ['boss', tt('features/notes.122'), tt('features/notes.123')],
    ['set', tt('features/notes.124'), tt('features/notes.125')]
  ] },
  { v: '2026-12-22', date: tt('features/notes.114'), items: [ // 12/22 직업별 스킬 · 재련 부위별 옵션
    ['skill', tt('features/notes.115'), tt('features/notes.116')],
    ['merge', tt('features/notes.117'), tt('features/notes.118')]
  ] },
  { v: '2026-12-21e', date: tt('features/notes.109'), items: [ // 12/21 직업 균형 · 공격 버그
    ['skill', tt('features/notes.110'), tt('features/notes.111')],
    ['hp', tt('features/notes.112'), tt('features/notes.113')]
  ] },
  { v: '2026-12-21d', date: tt('features/notes.106'), items: [ // 12/21 직업 정리 (커리어우먼 명함 투척)
    ['skill', tt('features/notes.107'), tt('features/notes.108')]
  ] },
  { v: '2026-12-21c', date: tt('features/notes.103'), items: [ // 12/21 잔소리·멘헤라 연출
    ['skill', tt('features/notes.104'), tt('features/notes.105')]
  ] },
  { v: '2026-12-21b', date: tt('features/notes.102'), items: [ // 12/21 보스 던전 필살기
    ['boss', tt('features/notes.100'), tt('features/notes.101')]
  ] },
  { v: '2026-12-21', date: tt('features/notes.97'), items: [ // 12/21 실시간 파티 보스
    ['boss', tt('features/notes.98'), tt('features/notes.99')]
  ] },
  { v: '2026-12-19', date: tt('features/notes.94'), items: [ // 12/19 경매장 불멸
    ['imm', tt('features/notes.95'), tt('features/notes.96')]
  ] },
  { v: '2026-12-18b', date: tt('features/notes.91'), items: [
    ['imm', tt('features/notes.92'), tt('features/notes.93')]
  ] },
  { v: '2026-12-18', date: tt('features/notes.84'), items: [ // 12/18 7장 + 7번 보스 던전
    ['story', tt('features/notes.85'), tt('features/notes.86')],
    ['boss', tt('features/notes.87'), tt('features/notes.88')],
    ['set', tt('features/notes.89'), tt('features/notes.90')]
  ] },
  { v: '2026-12-17c', date: tt('features/notes.73'), items: [ // 12/17 불멸 세트 + 5·6장 보스 장비(b) + 직업 칸(c)
    ['set', tt('features/notes.82'), tt('features/notes.83')],
    ['boss', tt('features/notes.80'), tt('features/notes.81')],
    ['imm', tt('features/notes.74'), tt('features/notes.75')],
    ['merge', tt('features/notes.76'), tt('features/notes.77')],
    ['boss', tt('features/notes.78'), tt('features/notes.79')]
  ] },
  { v: '2026-12-15e', date: tt('features/notes.62'), items: [ // 12/15 재련 격차(b) + 중복 옵션(c) + 장비 가방 격자(d) + 자동 재련(e) — 한 묶음으로, v 를 올려서 다시 보이게
    ['set', tt('features/notes.71'), tt('features/notes.72')],
    ['set', tt('features/notes.69'), tt('features/notes.70')],
    ['set', tt('features/notes.63'), tt('features/notes.64')],
    ['set', tt('features/notes.65'), tt('features/notes.66')],
    ['skill', tt('features/notes.67'), tt('features/notes.68')]
  ] },
  { v: '2026-12-15', date: tt('features/notes.57'), items: [
    ['imm', tt('features/notes.58'), tt('features/notes.59')],
    ['boss', tt('features/notes.60'), tt('features/notes.61')]
  ] },
  { v: '2026-12-14', date: tt('features/notes.52'), items: [
    ['boss', tt('features/notes.53'), tt('features/notes.54')],
    ['hp', tt('features/notes.55'), tt('features/notes.56')]
  ] },
  { v: '2026-12-12', date: tt('features/notes.47'), items: [
    ['boss', tt('features/notes.48'), tt('features/notes.49')],
    ['set', tt('features/notes.50'), tt('features/notes.51')]
  ] },
  { v: '2026-12-11', date: tt('features/notes.42'), items: [
    ['boss', tt('features/notes.43'), tt('features/notes.44')],
    ['set', tt('features/notes.45'), tt('features/notes.46')]
  ] },
  { v: '2026-12-10b', date: tt('features/notes.35'), items: [
    ['boss', tt('features/notes.36'), tt('features/notes.37')],
    ['set', tt('features/notes.38'), tt('features/notes.39')],
    ['ui', tt('features/notes.40'), tt('features/notes.41')]
  ] },
  { v: '2026-12-10', date: tt('features/notes.28'), items: [
    ['skill', tt('features/notes.29'), tt('features/notes.30')],
    ['crit', tt('features/notes.31'), tt('features/notes.32')],
    ['hp', tt('features/notes.33'), tt('features/notes.34')]
  ] },
  { v: '2026-12-09', date: tt('features/notes.21'), items: [
    ['food', tt('features/notes.22'), tt('features/notes.23')],
    ['auto', tt('features/notes.24'), tt('features/notes.25')],
    ['ui', tt('features/notes.26'), tt('features/notes.27')]
  ] },
  { v: '2026-12-07', date: tt('features/notes.1'), items: [
    ['boss', tt('features/notes.2'), tt('features/notes.3')],
    ['set', tt('features/notes.4'), tt('features/notes.5')],
    ['skill', tt('features/notes.6'), tt('features/notes.7')],
    ['merge', tt('features/notes.8'), tt('features/notes.9')]
  ] },
  { v: '2026-12-05', date: tt('features/notes.10'), items: [
    ['story', tt('features/notes.11'), tt('features/notes.12')],
    ['ui', tt('features/notes.13'), tt('features/notes.14')],
    ['auto', tt('features/notes.15'), tt('features/notes.16')],
    ['safe', tt('features/notes.17'), tt('features/notes.18')],
    ['web', tt('features/notes.19'), tt('features/notes.20')]
  ] }
];
/** from 이 있는 소식은 그 시각이 지나야 보임 (미리 배포해 두는 것) */
export const NOTES = NOTES_ALL.filter(n => !(/** @type {any} */ (n).from > Date.now()));
/** 줄 앞 픽셀 아이콘 (ICONS 키) */
const NOTE_IC = { lift: 'lift', guild: 'house', camp: 'fire', chest: 'chest', ult: 'jf_train', calm: 'phone', hard: 'fire', medal: 'trophy', cup: 'jf_cup', rose: 'rose', star: 'toystar', card: 'mcard', gift: 'coupon', walk: 'paw', stamp: 'stamp9', boss: 'swords', set: 'bag', skill: 'bolt', merge: 'stone', story: 'camera', ui: 'cal', auto: 'alarm', safe: 'phone', web: 'chat', food: 'gangjeong', crit: 'bolt', hp: 'heart', imm: 'trophy', mind: 'heartwave', out: 'house', photo: 'camera', map: 'swords', song: 'sound', gold: 'coin', bone: 'tbone', jelly: 'jelly', batt: 'battery', town: 'house', tmap: 'townmap', hunt: 'squeaky', reg: 'stamp' };
const SEEN_KEY = 'hb_notes_seen';
const seenV = () => { try { return localStorage.getItem(SEEN_KEY) || ''; } catch (e) { return ''; } };
const setSeen = () => { try { localStorage.setItem(SEEN_KEY, NOTES[0].v); } catch (e) { } };
/** 아직 안 본 업데이트 (처음 보는 사람은 최신 2개까지) */
export const notesNew = (seen = seenV()) => NOTES.filter(n => n.v > seen).slice(0, 2);

export function notesOpen(list) {
  const L = list && list.length ? list : NOTES.slice(0, 2);
  $('#notesBody').innerHTML = L.map(n => `<div class="ntv"><b class="ntdate">${n.date}</b>${n.items.map(([k, t, d]) => `<div class="ntrow">${k.startsWith('cos:') ? cosPic(k[4], k.slice(4), 1) : k === 'sand' ? `<img src="${sandURL(0)}" alt="">` : k.startsWith('souv') ? `<img src="${giftCanvas(k.slice(5) || 'hat', true).toDataURL()}" alt="">` : k.startsWith('bossf:') ? `<img src="${monFaceURL(k.slice(6), true)}" alt="">` : k.startsWith('mon:') ? `<img src="${monFaceURL(k.slice(4), false)}" alt="">` : `<img src="${iconURL('nt_' + k, ICONS[NOTE_IC[k]] || ICONS.cal)}" alt="">`}<span><b>${t}</b><small>${d}</small></span></div>`).join('')}</div>`).join('');
  $('#notes').hidden = false; setSeen();
}
/** 게임을 켤 때 한 번: 세이브가 있고 안 본 업데이트가 있으면 */
export function notesBoot() {
  if (FORCE_EASY) return;
  $('#notesX').onclick = $('#notesC').onclick = () => { $('#notes').hidden = true; };
  if (!hasSave()) { setSeen(); return; } // 처음 시작한 사람은 그동안의 소식 없이
  const nw = notesNew(); if (!nw.length) return;
  setTimeout(() => { if (G.state === 'title') notesOpen(nw); }, 1200);
}
