// 本命神 · 香火续炷：每日配额与换购通道（纯函数，不碰钱）
// 2026-10-03 建立，配合 data/rep-price.js 的物价。

/* ⚠️ 零破坏铁律：chart-view.js 里的 lightIncense 语义**一个字都不能改**
 *    —— 它的契约是「免费三炷，第四炷 lit=false 温和拦下」，
 *    tools/verify-incense.mjs 第 61 行那条断言正绑着这个 lit=false。
 *    若把换购并进 lightIncense，那条断言立刻转红，而它保护的是老用户依赖的行为。
 *    → 换购走本文件独立的 buyIncenseState 通道，两条路互不相干。 */

/* ⚠️ 小程序端不开这一项（见 pages/home/home.vue 的条件编译包裹）
 *    理由：神像 + 香火 + 付费用＝「付费供奉」形态，微信对宗教类目极严，
 *    这一项本就在《小程序推送清单》里挂着未闭合的风险，别给它添柴。
 *    → 小程序端维持每日免费三炷香的传统文化形态。 */

import { INCENSE_MAX, incenseToday } from './chart-view.js';
import {
  INCENSE_COST, INCENSE_BUY_MAX, INCENSE_BUY_WORDS, INCENSE_BUY_FULL,
} from '../data/rep-price.js';

export { INCENSE_COST, INCENSE_BUY_MAX, INCENSE_BUY_FULL };

/* 转发 chart-view 的免费部分：store 层（progress.js）只需认本文件这一个口子，
 * 不必去 import chart-view 那个大模块。也保证两边用的是同一份 INCENSE_MAX。 */
export { INCENSE_MAX, INCENSE_WORDS, INCENSE_FULL, incenseToday, lightIncense } from './chart-view.js';

/** 一天总共能上几炷 = 免费 3 + 续 3 */
export const INCENSE_TOTAL = INCENSE_MAX + INCENSE_BUY_MAX;

/** 今天已经用官声续了几炷。旧档没有 b 字段 → 0（零破坏） */
export function incenseBought(state, today) {
  const same = !!(state && state.date === today);
  const b = same ? Math.floor(Number(state.b)) : 0;
  if (!(b >= 0)) return 0;
  return Math.min(INCENSE_BUY_MAX, b);
}

/** 今天共上了几炷（免费 + 续的） */
export function incenseAll(state, today) {
  return incenseToday(state, today).n + incenseBought(state, today);
}

/** 还需不需要 / 还允不允许用官声续：免费三炷用尽、且续的没到上限 */
export function canBuyIncense(state, today) {
  const s = incenseToday(state, today);
  return s.n >= INCENSE_MAX && incenseBought(state, today) < INCENSE_BUY_MAX;
}

/** 今天是不是彻底满炷了（免费三炷 + 续三炷都用过） */
export function incenseFinished(state, today) {
  return incenseAll(state, today) >= INCENSE_TOTAL;
}

/**
 * 续一炷的纯状态推进（**不扣钱**，扣钱在 store/progress.js 的 incenseTake）。
 * @returns {{state:object, ok:boolean, word:string, nth:number}}
 *   ok=false 有两种：① 免费额度还没用完（不该花钱，放行回去走 lightIncense）
 *                    ② 今天已经续满（word = INCENSE_BUY_FULL）
 */
export function buyIncenseState(state, today) {
  const s = incenseToday(state, today);
  if (s.n < INCENSE_MAX) {
    return { state: s, ok: false, word: '', nth: 0, why: 'free-left' };
  }
  const b = incenseBought(state, today);
  if (b >= INCENSE_BUY_MAX) {
    return { state: { date: today, n: s.n, b }, ok: false, word: INCENSE_BUY_FULL, nth: 0, why: 'full' };
  }
  const nb = b + 1;
  const nth = s.n + nb;
  return {
    state: { date: today, n: s.n, b: nb },
    ok: true,
    word: INCENSE_BUY_WORDS[nth] || INCENSE_BUY_WORDS[INCENSE_TOTAL] || '',
    nth,
    why: '',
  };
}

export default {
  INCENSE_COST, INCENSE_BUY_MAX, INCENSE_TOTAL,
  incenseBought, incenseAll, canBuyIncense, incenseFinished, buyIncenseState, INCENSE_BUY_FULL,
};
