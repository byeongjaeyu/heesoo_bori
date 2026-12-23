// 빌드 때 주입되거나 브라우저/외부에서 오는 전역들 (src/*.js 는 모듈로 쓰고 배포본은 이어 붙인 전역 스크립트)

/** 빌드가 맨 앞에 넣는 상수: true = 원터치 에디션(onetouch/index.html) */
declare const FORCE_EASY: boolean;
/** V2 판인지 (보리 직접 조종은 V2 가 자기 희수 그림을 써서 끔) */
declare const IS_V2: boolean;
/** 화면 문구 { 언어: { 키: 글 } } — 빌드가 texts/<언어>/*.json 을 합쳐 맨 앞에 넣음 (sys/i18n.js) */
declare const __TEXTS: Record<string, Record<string, string>>;

interface Window {
  /** 구형 Safari */
  webkitAudioContext?: typeof AudioContext;
}

// Supabase 는 CDN ESM 을 동적 import 해서 씀 (pvp.js)
declare module 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm' {
  export const createClient: any;
}
