// 二十一日 · 养成计划 —— 存档层
//
// ⚠️ 存储键 'tdca_plan21' **必须登记在 store/progress.js 的 KEY 表里**（否则 load('plan21')
//    会落到物理键 'plan21'，与别处读的 'tdca_plan21' 分家 —— 2026-10-03 问师父那次就撞过）。
//
// 存档结构：
//   {
//     start:'YYYY-MM-DD',      // 开课日 = 第 1 天
//     rec: { 'YYYY-MM-DD': { d:3, n:2, full:false } },   // 哪天做了第几格、做了几件
//     mended: [4, 5],          // 补卡记上的格（不重做动作，也不发官声）
//     mends: 3,                // 剩余免费补卡次数
//     paidMends: 0,            // 已用官声补卡次数
//     round: 1,                // 第几轮：>1 时不再发官声（方案定的「重开不再发」）
//     fin: false,              // 通关
//     review: { '7':'...' },   // 复盘日（7/14/21）写下的话，键是天序号
//   }
//
// ⚠️ 与四课（tdca_course / tdca_anytime）**互不写入**：
//    本层只读不写那两个键，老用户此前打过的卡不抹、也统计不进二十一日。

import { load, save, addRep, repTotal } from './progress.js';
import { todayKey, streakUpdate } from '../logic/course-clock.js';
import { noteState, readNote } from './course.js';
import {
  PLAN_TOTAL, PLAN_PER_DAY, PLAN_PASS, PLAN_MEND_FREE, PLAN_MEND_MAX, PLAN_MEND_COST,
  PLAN_SPRING_PER, PLAN_SPRING_STAGE, PLAN_TEST_OPEN, PLAN_REVIEW_DAYS,
} from '../data/plan21.js';
import {
  todayIndexOf, doneSetOf, missedOf, curDayOf, doneToday, isBroken, progressOf,
  repForDay, springForDay, dayCard, planSummary, taskOf,
} from '../logic/plan21.js';

const K_PLAN = 'tdca_plan21';
const K_STREAK = 'tdca_streak';
const K_NOTES = 'tdca_notes';

function emptyState(today) {
  return {
    start: today, rec: {}, mended: [],
    mends: PLAN_MEND_FREE, paidMends: 0, round: 1, fin: false, review: {},
  };
}

/** 读档；老档没有就当场开课（零破坏：不写别的键） */
export function planRaw(today) {
  const t = today || todayKey();
  const s = load('plan21', null);
  if (!s || typeof s !== 'object' || !s.start) return emptyState(t);
  return {
    start: s.start || t,
    rec: s.rec && typeof s.rec === 'object' ? s.rec : {},
    mended: Array.isArray(s.mended) ? s.mended : [],
    mends: s.mends === undefined ? PLAN_MEND_FREE : Number(s.mends) || 0,
    paidMends: Number(s.paidMends) || 0,
    round: Number(s.round) || 1,
    fin: !!s.fin,
    review: s.review && typeof s.review === 'object' ? s.review : {},
  };
}

function writeState(s) { save('plan21', s); }

/** 补卡余量：免费几次、还能不能花官声补 */
export function planMendState(today) {
  const s = planRaw(today);
  const free = Number(s.mends) || 0;
  const paidLeft = Math.max(0, PLAN_MEND_MAX - (Number(s.paidMends) || 0));
  return {
    free: free,
    paidLeft: paidLeft,
    paidUsed: Number(s.paidMends) || 0,
    cost: PLAN_MEND_COST,
    canFree: free > 0,
    canPay: paidLeft > 0 && free <= 0 && repTotal() >= PLAN_MEND_COST,
    /** 两种都不行 */
    none: free <= 0 && paidLeft <= 0,
    rep: repTotal(),
  };
}

/** 今日进度总览：页面 refresh 一次拿全 */
export function planProgress(today) {
  const t = today || todayKey();
  let s = planRaw(t);
  // 首次进来的老用户：当场开课并落盘（start = 今天）
  if (!load('plan21', null)) writeState(s);

  const pr = progressOf(s, t);
  const missed = missedOf(s, t);
  const cur = curDayOf(s, t);
  const card = pr.finished ? null : dayCard(cur, t);
  const todayDone = doneToday(s, t);
  const ti = todayIndexOf(s, t);
  const todayRec = s.rec[t] || null;

  return {
    state: s,
    prog: pr,
    card: card,
    cur: cur,
    todayIndex: ti,
    todayDone: todayDone,
    todayN: todayRec ? Number(todayRec.n) || 0 : 0,
    /** 今天已做成的是哪几件（存的是任务的天序号，1–21 唯一） */
    todayItems: todayRec && Array.isArray(todayRec.items) ? todayRec.items : [],
    /** 当前这一格若是复盘日，带回已写过的复盘 */
    review: PLAN_REVIEW_DAYS.indexOf(Number(cur)) >= 0 ? (s.review[String(Number(cur))] || '') : '',
    missed: missed,
    broken: isBroken(s, t),
    /** 今天还能不能做（今天已达成 / 通关 / 中止 → 不能） */
    canPlay: !pr.finished && !todayDone && !isBroken(s, t),
    mend: planMendState(t),
  };
}

/** 灵泉入账（本命神）：沿用 tdca_notes 的 spring 字段，与四课同一口子 */
function addSpring(n) {
  if (!n) return noteState().spring;
  const nt = noteState();
  const next = (Number(nt.spring) || 0) + n;
  save(K_NOTES, { read: nt.read || {}, spring: next });
  return next;
}

/**
 * 记一笔：第 d 格做成 n 件。
 * ⚠️ 一天只记一格（rec 以日期为键，当天再写会覆盖为较大的 n，不叠加 —— 防刷）。
 */
export function planDone(d, n, today, items) {
  const t = today || todayKey();
  const s = planRaw(t);
  const day = Number(d);
  const cnt = Math.max(0, Math.min(PLAN_PER_DAY, Number(n) || 0));
  if (!isFinite(day) || day < 1 || day > PLAN_TOTAL) {
    return { ok: false, hint: '天数不对', rep: 0, spring: 0 };
  }
  // ⚠️ 别在这里拦「还差一件」：做成第一件也要记上（否则刷新页面就丢了，起居注也看不到）。
  //    只是**不达成**（不发官声、不推进、不弹帖）—— 达不成与「没记过」是两回事。

  const prev = s.rec[t];
  const prevN = prev ? (Number(prev.n) || 0) : 0;
  if (cnt <= prevN) return { ok: false, hint: '这一件记过了', rep: 0, spring: 0 };

  const pass = cnt >= PLAN_PASS;

  // ⚠️ 官声必须在写 rec **之前**算：doneSetOf 一旦含今天这格，repForDay 就会判成重复发放返回 0
  const gain = pass ? repForDay(s, day, false) : 0;

  // ⚠️ 灵泉按**增量**给，不是按累计：第二件 1 滴、第三件再 1 滴，阶段完成那次额外 +2。
  //    若按累计给（springForDay(day,3)=3 直接入账），做成三件会多给 3 滴。
  const capN = (x) => Math.min(PLAN_PER_DAY, Math.max(0, x));
  const stageHit = (day === 7 || day === 14 || day === 21);
  const bonus = stageHit && prevN < PLAN_PASS && cnt >= PLAN_PASS ? PLAN_SPRING_STAGE : 0;
  const add = (capN(cnt) - capN(prevN)) * PLAN_SPRING_PER + bonus;

  s.rec[t] = {
    d: day, n: cnt, full: cnt >= PLAN_PER_DAY,
    // ⚠️ items 存的是任务的**唯一键 k**（= d*10+col），不是天序号：
    //    素材一天三格同一天序号，三纲统计要靠它分辨养生/养心/养行。
    items: Array.isArray(items) ? items.slice(0, PLAN_PER_DAY) : [],
  };
  if (day >= PLAN_TOTAL && pass) s.fin = true;
  writeState(s);

  let repRes = null;
  if (gain > 0) repRes = addRep(gain);
  const spring = addSpring(add);

  // 相续：只在达成这一天时动（做第一件不算来过，避免一天内反复结算）
  let st = load(K_STREAK, null);
  if (pass) {
    st = streakUpdate(st, t);
    save(K_STREAK, st);
  }

  return {
    ok: true, d: day, n: cnt, full: cnt >= PLAN_PER_DAY,
    rep: gain, repRes: repRes, spring: spring, springAdd: add,
    streak: st, fin: !!s.fin,
  };
}

/**
 * 补卡：把漏掉的那一格记上。不重做动作，也不发官声、不给灵泉。
 * @param {number} d 要补的天序号
 * @param {boolean} pay true = 花官声补（免费次数用尽时）
 */
export function planMend(d, pay, today) {
  const t = today || todayKey();
  const s = planRaw(t);
  const day = Number(d);
  const done = doneSetOf(s);
  if (!isFinite(day) || day < 1 || day > PLAN_TOTAL) {
    return { ok: false, hint: '天数不对' };
  }
  if (done[day]) return { ok: false, hint: '这一格已经记上了' };
  if (!missedOf(s, t).length) return { ok: false, hint: '没有要补的格子' };

  const free = Number(s.mends) || 0;
  let paid = false;
  if (!pay) {
    if (free <= 0) return { ok: false, hint: '免费补卡用完了' };
    s.mends = free - 1;
  } else {
    if (free > 0) return { ok: false, hint: '还有免费次数' };
    if ((Number(s.paidMends) || 0) >= PLAN_MEND_MAX) {
      return { ok: false, hint: '补卡已用完，只能重开' };
    }
    if (repTotal() < PLAN_MEND_COST) {
      return { ok: false, hint: '官声不够', need: PLAN_MEND_COST - repTotal() };
    }
    addRep(-PLAN_MEND_COST);
    s.paidMends = (Number(s.paidMends) || 0) + 1;
    paid = true;
  }

  s.mended = (Array.isArray(s.mended) ? s.mended : []).concat([day]);
  if (Object.keys(doneSetOf(s)).length >= PLAN_TOTAL) s.fin = true;
  writeState(s);

  return {
    ok: true, d: day, paid: paid, free: s.mends,
    paidUsed: s.paidMends, word: paid ? ('以 ' + PLAN_MEND_COST + ' 官声补上第 ' + day + ' 天') : ('第 ' + day + ' 天补上了'),
  };
}

/**
 * 复盘日写一句（第 7 / 14 / 21 天）。素材三张周表下面那行「第 N 天复盘：____」。
 * 只存文字，不发官声、不给灵泉、不参与达成判定。
 */
export function planReviewSave(d, text, today) {
  const t = today || todayKey();
  const day = Number(d);
  if (PLAN_REVIEW_DAYS.indexOf(day) < 0) return { ok: false, hint: '这天不是复盘日' };
  const s = planRaw(t);
  s.review = s.review || {};
  s.review[String(day)] = String(text || '').slice(0, 500);
  writeState(s);
  return { ok: true, d: day, text: s.review[String(day)] };
}

/** 取某天的复盘文字 */
export function planReviewOf(d, today) {
  const s = planRaw(today || todayKey());
  const r = s.review || {};
  return r[String(Number(d))] || '';
}

/** 重开：清空进度，round+1（此后不再发官声） */
export function planRestart(today) {
  const t = today || todayKey();
  const old = planRaw(t);
  const s = emptyState(t);
  s.round = (Number(old.round) || 1) + 1;
  writeState(s);
  return { ok: true, round: s.round, state: s };
}

/** 日期加减（纯 UTC 天运算，避开时区与夏令时） */
function shiftDay(t, delta) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || ''));
  if (!m) return t;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  d.setUTCDate(d.getUTCDate() + Number(delta || 0));
  return d.toISOString().slice(0, 10);
}

/* ---------------- 测试用跳日（主人 2026-10-04 要权限测 21 天内容，测完由阿辰关闭） ---------------- */
//
// 本体是按日历天推进的（todayIndexOf = 今天 − 开课日 + 1），不跳日就得等二十一天。
// 跳日的做法是**把开课日往前挪**，推进逻辑一行不动。
//
// ⚠️ 两个必须处理的副作用：
//   ① 跳过的日子若不记账，missed 会 ≥3 → isBroken 判中止，测到一半就卡住。
//      所以跳过的天一律进 mended 数组（补卡口径：**不发官声**、不占免费次数）。
//   ② rec 以日期为键，一天只记一格；换天号后旧记录会串，跳日时删掉今天这条。

/**
 * 跳到第 n 天（今天这一格就变成第 n 天）。
 * @returns {{ok:boolean, day:number, hint?:string}}
 */
export function planTestJump(target, today) {
  if (!PLAN_TEST_OPEN) return { ok: false, hint: '测试开关已关闭' };
  const t = today || todayKey();
  const s = planRaw(t);
  const n = Math.max(1, Math.min(PLAN_TOTAL, Math.floor(Number(target) || 1)));

  const done = doneSetOf(s);
  const men = Array.isArray(s.mended) ? s.mended.slice() : [];
  for (let d = 1; d < n; d++) {
    if (!done[d] && men.indexOf(d) < 0) men.push(d);
  }
  s.mended = men;
  s.start = shiftDay(t, -(n - 1));
  delete s.rec[t];
  writeState(s);
  return { ok: true, day: n, state: s };
}

/** 跳到当前格的下一格（测完一天点一下，接着看下一天） */
export function planTestNext(today) {
  const t = today || todayKey();
  const s = planRaw(t);
  const cur = curDayOf(s, t);
  return planTestJump(Math.min(PLAN_TOTAL, cur + 1), t);
}

/** 重置：清空进度与跳日痕迹，回到第 1 天（round 保持，便于反复测） */
export function planTestReset(today) {
  if (!PLAN_TEST_OPEN) return { ok: false, hint: '测试开关已关闭' };
  const t = today || todayKey();
  const old = planRaw(t);
  const s = emptyState(t);
  s.round = Number(old.round) || 1;
  writeState(s);
  return { ok: true, day: 1, state: s };
}

/** 读一帖（达成一天时弹） */
export function planReadNote(id) { return readNote(id); }

/* ---------------- 起居注要的账 ---------------- */

/** { 'YYYY-MM-DD': 当天件数 } —— 给日历画格子 */
export function planLog() {
  const s = planRaw();
  const out = {};
  Object.keys(s.rec).forEach((k) => {
    const r = s.rec[k];
    out[k] = { n: Number(r.n) || 0, d: Number(r.d) || 0, mend: false };
  });
  // ⚠️ 补卡的格（s.mended）没有日期，硬塞到某一天会造出假记录 —— 起居注只记真实做过的日子
  return out;
}

/** 最近 n 天：{ date, d(日), n(件数), level } */
export function planRecentDays(n) {
  const log = planLog();
  const out = [];
  const base = new Date();
  for (let i = (Number(n) || 30) - 1; i >= 0; i--) {
    const dt = new Date(base.getTime() - i * 86400000);
    const k = todayKey(dt);
    const r = log[k];
    out.push({ date: k, d: dt.getDate(), n: r ? r.n : 0, day: r ? r.d : 0 });
  }
  return out;
}

/** 累计：达成天数 / 做过的事 / 三件全做的天数 */
export function planTotal(today) {
  return planSummary(planRaw(today));
}

/** 第 d 天的任务（页面展示用） */
export function planTask(d) { return taskOf(d); }

export default {
  planRaw, planMendState, planProgress, planDone, planMend, planRestart,
  planReadNote, planLog, planRecentDays, planTotal, planTask,
  planReviewSave, planReviewOf,
  planTestJump, planTestNext, planTestReset,
};
