// 药石堂 · 五行养生（2026-09-30 改版：加入互动玩法）
//
// 设计要点（见策划第十七章）：命盘只决定「先看哪一行」，不决定「格子里的文案」。
//   ① rowsOf / suggestOf —— 算这张盘五行的多寡，标出最旺最弱供页面高亮；
//   ② 抓药入柜 —— 五行类目归类游戏，答对收一味药，每柜集满 5 味点亮本草；
//   ③ 今日脉案 —— 每天一道情境题，讲的是「古人怎么想」，不是给人开方子。
// 身体相关的文案一律来自 data/wuxing-health.js 的通用稿，不因人而异。

import { load, save, addCredit, repTotal } from '../store/progress.js';
import { MA_COST, MA_BUY_MAX, MA_BUY_WORDS, REP_COPY } from '../data/rep-price.js';
import { TEST_OPEN } from './test-open.js';
import { wxDist } from './chart-view.js';
import { WX_HEALTH, SEA_WUXING, ZHI_WUXING, wxHealthOf } from '../data/wuxing-health.js';
import { HERBS, HERB_WXS, deriveWxs, breakdown, mainOf } from '../data/yaoshi-herbs.js';
import { MA_CASES } from '../data/ma-an.js';

const KEY = 'yaoshi';            // 已点亮的行 { 木:1, 火:0 ... }
const BONUS_KEY = 'yaoshi_bonus';
const HERB_KEY = 'yaoshi_herb';  // 已收的药味 { 黄连:1, 甘草:1 ... }（一味只计一次，防刷）
const MA_KEY = 'yaoshi_ma';      // 脉案记录 { last, streak, n, today:{id,pick,ok}, creditDay }
const GRAB_KEY = 'yaoshi_grab';  // 抓药每日计数 { date, rounds }

export const ROW_BONUS = 10;     // 五行本草集齐送的官声
export const HERB_NEED = 5;      // 每柜集满几味点亮
export const MA_BONUS = 2;       // 今日脉案答对
export const GRAB_BONUS = 2;     // 抓药一局答对 ≥ GRAB_PASS
export const GRAB_PASS = 6;      // 一局 8 题里答对几题算过关（多选精确匹配，略放宽）
export const GRAB_N = 8;         // 一局几题
export const GRAB_DAY_CAP = 3;   // 每天最多记功几局（超出仍可玩、可收药，只是不再发官声）

/* ---------------- 基础：日期 ---------------- */
export function todayStr(d) {
  const t = d || new Date();
  const p = (x) => (x < 10 ? '0' + x : '' + x);
  return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate());
}
function dayIndex(str) {
  const p = String(str || '').split('-');
  const t = Date.UTC(Number(p[0]) || 1970, (Number(p[1]) || 1) - 1, Number(p[2]) || 1);
  return Math.floor(t / 86400000);
}

/* ---------------- 五行分布与建议 ---------------- */

/** 五行分布：固定顺序 木火土金水，带个数与占比（口径同问真，含藏干） */
export function distOf(chart) {
  try { return wxDist(chart) || []; } catch (e) { return []; }
}

/**
 * 五行格 ×5，固定按 木火土金水 排列（相生序，不要按多寡重排——重排会让人每次进来位置都变）。
 * tag：'旺' = 盘里最多的一行；'弱' = 最少的一行（含缺行）；并列时都标。
 */
export function rowsOf(chart) {
  const d = distOf(chart);
  if (!d.length) return [];
  // 没有命籍时 wxDist 仍会返回五行各 0，这时别硬算「最旺/最弱」——页面走兜底文案
  if (d.reduce((a, x) => a + x.n, 0) <= 0) return [];
  let max = -1, min = 1e9;
  d.forEach((x) => { if (x.n > max) max = x.n; if (x.n < min) min = x.n; });
  return d.map((x) => ({
    wx: x.wx, n: x.n, pct: x.pct,
    tag: x.n === max && max > min ? '旺' : (x.n === min && min < max ? '弱' : ''),
  }));
}

/**
 * 建议先看哪两行：最旺 → 最弱 → 其余（页面用它排「先看这两格」的提示）
 */
export function suggestOf(chart) {
  const rows = rowsOf(chart);
  const wang = rows.filter((r) => r.tag === '旺').map((r) => r.wx);
  const ruo = rows.filter((r) => r.tag === '弱').map((r) => r.wx);
  const rest = rows.filter((r) => !r.tag).map((r) => r.wx);
  return wang.concat(ruo, rest).slice(0, 2);
}

/** 玩家最旺的那一行（并列或无命籍时返回空串，出题不做偏好） */
export function wangOf(chart) {
  const w = rowsOf(chart).filter((r) => r.tag === '旺').map((r) => r.wx);
  return w.length === 1 ? w[0] : '';
}

/**
 * 今日宜养（日课卡下方一行）。
 * 个性化只到「今天先提哪一行」：有命籍就按盘上最旺那一行，没有就退回当季当令的那一行。
 * 提示文字本身是 data/wuxing-health.js 里的通用稿，不因人而异。
 * @returns {{wx:string, short:string, src:string, why:string}}
 */
export function seaOfMonth(m) {
  const n = Number(m) || 1;
  if (n >= 3 && n <= 5) return '春';
  if (n >= 6 && n <= 8) return '夏';
  if (n >= 9 && n <= 11) return '秋';
  return '冬';
}

export function todayYang(chart, month) {
  const sg = suggestOf(chart || {});
  const seaWx = SEA_WUXING[seaOfMonth(month)] || '';
  const wx = (sg && sg[0]) || seaWx || '木';
  const h = wxHealthOf(wx) || WX_HEALTH[0];
  return {
    wx: wx,
    short: h.lifeShort || h.short || '',
    src: (h.srcs && h.srcs[1]) || (h.srcs && h.srcs[0]) || '',
    why: sg && sg[0] ? '按你的五行' : '按当季',
  };
}

/* ---------------- 已点亮的行（本草架上架了几味） ---------------- */

/** 已读记录 */
export function yaoshiRead() {
  const r = load(KEY, null);
  return r && typeof r === 'object' ? r : {};
}

/** 清已点亮记录（测试用） */
export function yaoshiReset() {
  save(KEY, {});
  save(BONUS_KEY, 0);
}

/** 已点亮几行 / 共 5 行 */
export function yaoshiStat() {
  const r = yaoshiRead();
  const done = WX_HEALTH.filter((x) => r[x.wx]).length;
  return { done: done, total: WX_HEALTH.length, got: !!load(BONUS_KEY, false), read: r };
}

/**
 * 点亮一行本草。集齐 5 行且没发过 → 送官声 ROW_BONUS（只发一次）。
 * @returns {{ok:boolean, bonus:number, done:number}}
 */
export function markRead(wx) {
  const r = yaoshiRead();
  r[wx] = 1;
  save(KEY, r);
  const done = WX_HEALTH.filter((x) => r[x.wx]).length;
  let bonus = 0;
  if (done >= WX_HEALTH.length && !load(BONUS_KEY, false)) {
    save(BONUS_KEY, 1);
    bonus = ROW_BONUS;
    try { addCredit(ROW_BONUS); } catch (e) { /* 官声记不上不影响收药 */ }
  }
  return { ok: true, bonus: bonus, done: done };
}

/* ---------------- 抓药入柜 ---------------- */

/** 已收的药味（一味只记一次，key = 药名） */
export function herbGot() {
  const r = load(HERB_KEY, null);
  return r && typeof r === 'object' ? r : {};
}

/** 清已收记录（测试用） */
export function herbReset() {
  save(HERB_KEY, {});
}

/** 每个柜子已收几味 / 是否点亮（一味药可同时点亮多个柜子） */
export function herbStat() {
  const got = herbGot();
  const rows = HERB_WXS.map((wx) => {
    const all = HERBS.filter((h) => (h.wxs || []).indexOf(wx) >= 0);
    const n = all.filter((h) => got[h.name]).length;
    return { wx: wx, n: n, total: all.length, need: HERB_NEED, lit: n >= HERB_NEED };
  });
  const read = yaoshiRead();
  rows.forEach((r) => { r.lit = r.lit || !!read[r.wx]; });
  return { rows: rows, litN: rows.filter((r) => r.lit).length };
}

function shuffle(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = b[i]; b[i] = b[j]; b[j] = t;
  }
  return b;
}

function setEq(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const x = a.slice().sort().join('');
  const y = b.slice().sort().join('');
  return x === y;
}

/** 把一味药扩成答题条目（带四维度与应入柜子集合） */
function enrich(h) {
  return {
    name: h.name,
    wei: (h.wei || []).join('、'),
    se: h.se || '',
    gui: h.guiFull || '',
    gx: h.gx || '',
    wxs: (h.wxs && h.wxs.slice()) || deriveWxs(h),
    tip: h.tip || '',
    src: h.src || '',
    why: breakdown(h),
  };
}

/** 是否多重归属（应入多个柜） */
export function isMultiHerb(h) {
  return (h.wxs || []).length > 1;
}

/**
 * 从 fresh / old 两个池取 k 条（fresh 优先，不够再补 old），池内不重味。
 * 任一池都不够 k 时循环复用兜底（单选池是全库，正常玩不会触发）。
 */
function pickFrom(fresh, old, k) {
  const out = [];
  for (let i = 0; i < k; i++) {
    const src = fresh.length ? fresh : old;
    if (!src.length) break;
    out.push(src[i % src.length]);
  }
  return out;
}

/**
 * 抽一局「抓药」：每条带 name / 四维度 / wxs（应入柜子）/ multi / tip。
 * 单选 = 这味药明确归一行（wxs.length===1）；多选 = 多重归属（wxs.length>1）。
 * 配比：多选约 1/6（主人定 单选:多选 = 5:1），至少保证 1 道多选；其余为单选。
 * 单选排序：主行 == 玩家最旺行的药优先（如盘里火旺，先认心系药；主人思路），
 *   再按「先易后繁」（单行在前）；收过的兜底。多选池与单选池同局不重味。
 */
export function grabRound(n, chart) {
  const want = Number(n) || GRAB_N;
  const got = herbGot();
  const wang = wangOf(chart);
  const byWang = (h) => (wang && mainOf(h) === wang ? 0 : 1);

  const allS = shuffle(HERBS.filter((h) => !isMultiHerb(h)));   // 单选池：明确归一行
  // ⚠️ sort 的比较器必须是 (a,b) => 差值。旧写法 .sort(byWang) 传的是单参数 key 函数，
  // JS 会把它当 compare(a,b) 用、只按 a 判定 —— 排序结果错乱，「旺行优先」实际从未生效
  // （2026-10-01 修：verify-yaoshi 的旺行断言偶发变红才暴露出来）。
  const byCmp = (a, b) => byWang(a) - byWang(b);
  const freshS = allS.filter((h) => !got[h.name]).sort(byCmp);
  const oldS = allS.filter((h) => got[h.name]).sort(byCmp);
  const freshM = shuffle(HERBS.filter((h) => isMultiHerb(h) && !got[h.name]));
  const oldM = shuffle(HERBS.filter((h) => isMultiHerb(h) && got[h.name]));

  let multiCount = Math.max(1, Math.round(want / 6));
  if (multiCount > want) multiCount = want;
  const singleCount = want - multiCount;
  const pickMulti = pickFrom(freshM, oldM, multiCount).map((h) => ({ h: h, multi: true }));
  // 多选先定，单选池剔除同局已出的味（跨池去重）
  const used = {};
  pickMulti.forEach((x) => { used[x.h.name] = 1; });
  const fs = freshS.filter((h) => !used[h.name]);
  const os = oldS.filter((h) => !used[h.name]);
  const pickSingle = pickFrom(fs, os, singleCount).map((h) => ({ h: h, multi: false }));
  return shuffle(pickSingle.concat(pickMulti)).map((x) => {
    const e = enrich(x.h);
    e.multi = x.multi;   // 单选=明确归一行，多选=多重归属
    return e;
  });
}

/** 今日抓药还能记功几局 */
export function grabLeft() {
  const g = load(GRAB_KEY, null) || {};
  if (g.date !== todayStr()) return GRAB_DAY_CAP;
  return Math.max(0, GRAB_DAY_CAP - (Number(g.rounds) || 0));
}

/**
 * 交卷。picks 与 round 等长：多选题是选中的柜子数组，单选题是选中的一个柜子（字符串或单元素数组）。
 * 多选要集合完全一致才收对；单选对准那唯一一行（wxs[0]）即收对。
 * @returns {{right:number, wrong:number, newHerb:string[], lit:string[], credit:number, pass:boolean, picks:Array}}
 */
export function submitGrab(round, picks) {
  const got = herbGot();
  const newHerb = [];
  let right = 0, wrong = 0;
  (round || []).forEach((q, i) => {
    const pick = picks && picks[i];
    const multi = q.multi === undefined ? (q.wxs || []).length > 1 : q.multi;
    let ok;
    if (multi) {
      ok = setEq(pick, q.wxs);
    } else {
      // 单选：明确归一行（wxs[0]），pick 是字符串或单元素数组，等于那一行即对
      const ans = (q.wxs || [])[0];
      ok = pick === ans
        || (Array.isArray(pick) && pick.length === 1 && pick[0] === ans);
    }
    if (ok) {
      right++;
      if (!got[q.name]) { got[q.name] = 1; newHerb.push(q.name); }
    } else wrong++;
  });
  save(HERB_KEY, got);

  // 每次交卷后重算有没有柜子刚刚集满（一味药可贡献多个柜）
  const before = yaoshiRead();
  const lit = [];
  let all = false;
  HERB_WXS.forEach((wx) => {
    if (before[wx]) return;
    const n = HERBS.filter((h) => (h.wxs || []).indexOf(wx) >= 0 && got[h.name]).length;
    if (n >= HERB_NEED) {
      const r = markRead(wx);   // 内部会判断是否集齐五行并送官声
      lit.push(wx);
      if (r.bonus > 0) all = true;
    }
  });

  const pass = right >= GRAB_PASS;
  let credit = 0;
  if (pass) {
    const g = load(GRAB_KEY, null) || {};
    const td = todayStr();
    if (g.date !== td) { g.date = td; g.rounds = 0; }
    g.rounds = (Number(g.rounds) || 0) + 1;
    save(GRAB_KEY, g);
    if (g.rounds <= GRAB_DAY_CAP) {
      credit = GRAB_BONUS;
      try { addCredit(GRAB_BONUS); } catch (e) { /* 忽略 */ }
    }
  }
  return { right: right, wrong: wrong, newHerb: newHerb, lit: lit, all: all, credit: credit, pass: pass };
}

/* ---------------- 今日脉案 ---------------- */

/** 今日脉案（按日期稳定，同一天永远同一道） */
export function maToday(d) {
  const day = dayIndex(todayStr(d));
  const i = ((day % MA_CASES.length) + MA_CASES.length) % MA_CASES.length;
  const c = MA_CASES[i];
  const log = load(MA_KEY, null) || {};
  const doneToday = log.last === todayStr(d) ? (log.today || null) : null;
  return {
    id: c.id, scene: c.scene, ask: c.ask, opts: c.opts, ans: c.ans, exp: c.exp, src: c.src,
    answered: !!doneToday, pick: doneToday ? doneToday.pick : '', ok: doneToday ? doneToday.ok : false,
  };
}

/** 脉案累计：答过几道、连答几天、今天是否已答 */
export function maStat() {
  const log = load(MA_KEY, null) || {};
  const todayDone = log.last === todayStr() ? (log.today || null) : null;
  return { n: Number(log.n) || 0, streak: Number(log.streak) || 0, today: todayDone };
}

/**
 * 答今日脉案。同一天只发一次官声。
 * @returns {{ok:boolean, right:boolean, credit:number, streak:number}}
 */
export function maAnswer(id, pick) {
  const c = MA_CASES.filter((x) => x.id === id)[0];
  if (!c) return { ok: false, right: false, credit: 0, streak: 0 };
  const right = pick === c.ans;
  const log = load(MA_KEY, null) || {};
  const td = todayStr();
  if (log.last === td && log.today) {
    return { ok: true, right: right, credit: 0, streak: Number(log.streak) || 0 };
  }
  // 连答：昨天答过就 +1，否则重新起算
  const yd = todayStr(new Date(Date.now() - 86400000));
  const st = log.last === yd ? (Number(log.streak) || 0) + 1 : 1;
  log.last = td;
  log.today = { id: id, pick: pick, ok: right };
  log.streak = right ? st : 0;
  log.n = (Number(log.n) || 0) + 1;
  save(MA_KEY, log);
  let credit = 0;
  if (right) {
    credit = MA_BONUS;
    try { addCredit(MA_BONUS); } catch (e) { /* 忽略 */ }
  }
  return { ok: true, right: right, credit: credit, streak: log.streak };
}

/** 清已答标记（只给测试用） */
export function maReset() {
  save(MA_KEY, { last: '', today: null, streak: 0, n: 0 });
}

/* ---------------- 脉案加练（2026-10-03 新开的官声去处） ----------------
 * 每天一道「今日脉案」是白给的；想多看一道，用官声再加练。
 * ⚠️ 加练**不发官声**（答对也不记功）——它是加餐不是挣钱口子，
 *    否则花 4 挣 2 成了左手倒右手，玩家一眼看穿、主人看着也荒唐。 */

const MA_X_KEY = 'yaoshi_ma_x'; // 加练记录 { date, n（已买几道）, picks（{题号:选项}） }

/** 第 k 道加练题在题库里的下标：按日期错开今日脉案，彼此也不撞车 */
function maExtraIndex(day, k) {
  const L = MA_CASES.length;
  const today = ((day % L) + L) % L;
  // 偏移 5+3k：k=1→8、k=2→11、k=3→14，既不等于今日题(0)，彼此也不同
  return (today + 5 + k * 3) % L;
}

/** 今日加练快照：已买几道、还能买几道 */
export function maExtraStat(d) {
  const td = todayStr(d);
  const log = load(MA_X_KEY, null) || {};
  const n = log.date === td ? (Number(log.n) || 0) : 0; // 老档/跨天 → 0（零破坏）
  return {
    date: td, n, max: MA_BUY_MAX, cost: MA_COST,
    left: Math.max(0, MA_BUY_MAX - n),
    canBuy: n < MA_BUY_MAX,
  };
}

/** 当前待答的那道加练题（还没买、或买过的都答完了 → null） */
export function maExtraCase(d) {
  const s = maExtraStat(d);
  if (!s.n) return null;
  const log = load(MA_X_KEY, null) || {};
  const picks = log.date === s.date ? (log.picks || {}) : {};
  for (let k = 1; k <= s.n; k++) {
    const c = MA_CASES[maExtraIndex(dayIndex(todayStr(d)), k)];
    if (!c) continue;
    if (!picks[c.id]) return { id: c.id, no: k, scene: c.scene, ask: c.ask, opts: c.opts, exp: c.exp, src: c.src, ans: c.ans };
  }
  return null;
}

/**
 * 买一道加练题：付官声开新题。
 * @param {boolean} pay true = 已同意付官声；false = 只探路（页面拿去弹确认）
 * @returns {{ok, paid, lack, need, done, cost, word, stat}}
 */
export function maExtraTake(pay, d) {
  const s0 = maExtraStat(d);
  if (!s0.canBuy) {
    return { ok: false, paid: 0, lack: 0, need: false, done: true, cost: MA_COST, word: MA_BUY_WORDS.full, stat: s0 };
  }
  if (!pay) {
    return { ok: false, paid: 0, lack: 0, need: true, done: false, cost: MA_COST, word: '', stat: s0 };
  }
  const rep = repTotal();
  if (!TEST_OPEN && rep < MA_COST) {
    const lack = MA_COST - rep;
    return { ok: false, paid: 0, lack, need: true, done: false, cost: MA_COST, word: REP_COPY.lack(lack), stat: s0 };
  }
  if (!TEST_OPEN) addCredit(-MA_COST);
  const log = load(MA_X_KEY, null) || {};
  const td = todayStr(d);
  save(MA_X_KEY, { date: td, n: s0.n + 1, picks: log.date === td ? (log.picks || {}) : {} });
  return { ok: true, paid: MA_COST, lack: 0, need: false, done: false, cost: MA_COST, word: MA_BUY_WORDS.done(MA_COST), stat: maExtraStat(d) };
}

/** 答加练题：只对答案给点评，**不发官声** */
export function maExtraAnswer(id, pick, d) {
  const c = MA_CASES.filter((x) => x.id === id)[0];
  if (!c) return { ok: false, right: false, credit: 0 };
  const right = String(pick) === String(c.ans);
  const log = load(MA_X_KEY, null) || {};
  const td = todayStr(d);
  const picks = log.date === td ? (log.picks || {}) : {};
  picks[id] = pick;
  save(MA_X_KEY, { date: td, n: log.date === td ? (Number(log.n) || 0) : 0, picks });
  return { ok: true, right, credit: 0, exp: c.exp, src: c.src };
}

/** 清加练（只给测试用） */
export function maExtraReset() {
  save(MA_X_KEY, { date: '', n: 0, picks: {} });
}

export default {
  distOf, rowsOf, suggestOf, wangOf, yaoshiRead, yaoshiReset, yaoshiStat, markRead, todayYang, seaOfMonth,
  herbGot, herbStat, herbReset, grabRound, submitGrab, grabLeft,
  maToday, maAnswer, maStat, maReset,
  maExtraStat, maExtraCase, maExtraTake, maExtraAnswer, maExtraReset,
  todayStr,
  ROW_BONUS, HERB_NEED, MA_BONUS, GRAB_BONUS, GRAB_PASS, GRAB_N, GRAB_DAY_CAP,
  ZHI_WUXING, SEA_WUXING,
};
