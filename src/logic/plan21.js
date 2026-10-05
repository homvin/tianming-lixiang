// 二十一日 · 养成计划 —— 纯逻辑层（命令行可跑断言，不碰 uni 存储）
//
// 与四课（logic/course-clock.js）的关系：**完全不共用**。
// 四课管「什么时候做」（朝午夕夜 + 随时课），二十一日管「这二十一天练什么」。
// 主人 2026-10-04 拍板：四课撤下入口、代码留着；本文件是二十一日自己的一套。
//
// ⚠️ 三条口径（改之前先看懂为什么）：
//   ① **按日历天推进**：第 N 天 = 开课日 +（N-1）日。今天只能做今天那一格，不能提前做明天的。
//   ② **一天最多做一格**，做的是「当前那一格」。漏掉的格用补卡记上，补卡**不重做动作**——
//      补的是「那天其实做了、只是没记上」，不是让你今天补做二十件。
//   ③ **补卡不给官声、不给灵泉**（只保相续与天数）——否则补卡就成了刷分口子。

import {
  PLAN_TASKS, PLAN_TOTAL, PLAN_PER_DAY, PLAN_PASS,
  PLAN_STAGES, GANGS, PLAN_REP, PLAN_BREAK_AT,
  PLAN_SPRING_PER, PLAN_SPRING_DAY_CAP, PLAN_SPRING_STAGE, PLAN_REVIEW_DAYS,
  PLAN_STUDY_DAYS, PLAN_DAY_WORDS,
} from '../data/plan21.js';
import { dayGap } from './course-clock.js';

/** 天序号 → 阶段下标（0 筑基 / 1 调息 / 2 固本） */
export function stageIndexOf(d) {
  const n = Number(d);
  if (!isFinite(n)) return 0;
  for (let i = 0; i < PLAN_STAGES.length; i++) {
    const s = PLAN_STAGES[i];
    if (n >= s.from && n <= s.to) return i;
  }
  return 0;
}

export function stageOf(d) {
  return PLAN_STAGES[stageIndexOf(d)];
}

/**
 * 天序号 → 那天的「养生」列（素材表第一列）。
 * ⚠️ 兼容用：补卡列表、起居注只显示一行标题，取第一列；越界返回 null。
 */
export function taskOf(d) {
  const n = Number(d);
  for (let i = 0; i < PLAN_TASKS.length; i++) {
    if (PLAN_TASKS[i].d === n && PLAN_TASKS[i].col === 1) return PLAN_TASKS[i];
  }
  return null;
}

/** 第 N 天那句话：摆在今日卡「第 N 天」下面。越界（含 0 / 负数 / NaN）返回空串，别兜成第 1 天 */
export function dayWordOf(d) {
  const n = Number(d);
  if (!Number.isFinite(n) || n < 1 || n > PLAN_TOTAL) return '';
  return PLAN_DAY_WORDS[n - 1] || '';
}

/** 唯一键（d*10+col）→ 任务对象 */
export function keyTask(k) {
  const n = Number(k);
  for (let i = 0; i < PLAN_TASKS.length; i++) {
    if (PLAN_TASKS[i].k === n) return PLAN_TASKS[i];
  }
  return null;
}

/** 第 d 天那一行的三件（按素材列序：养生 / 养心 / 养行） */
export function tasksOfDay(d) {
  const n = Number(d);
  const out = PLAN_TASKS.filter((t) => t.d === n);
  out.sort((a, b) => a.col - b.col);
  return out;
}

/** 这一天是不是复盘日（第 7 / 14 / 21 天） */
export function isReviewDay(d) {
  return PLAN_REVIEW_DAYS.indexOf(Number(d)) >= 0;
}

/**
 * 这一天的养行格是不是接「学本事」的那一件（主人 2026-10-04 令）。
 * 只占 6 天（4/9/12/16/18/21），其余 15 天仍是素材原动作 —— 别整列变上课。
 */
export function isStudyDay(d) {
  return PLAN_STUDY_DAYS.indexOf(Number(d)) >= 0;
}

/** 日期 → 一个稳定的整数种子（与 course-clock 的旋转思路一致：按天序数，不用 hash 取模） */
export function daySeed(dayKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ''));
  if (!m) return 0;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  return Math.floor(Date.UTC(y, mo - 1, da) / 86400000);
}

/**
 * 今日卡：素材那一行三格（养生 / 养心 / 养行），三格平权。
 * ⚠️ 2026-10-04 主人令：严格按素材，不再做「主线 + 本阶段轮换」。
 *    dayKey 参数保留仅为兼容旧调用方，不参与取件。
 */
export function dayCard(d, dayKey) {
  const items = tasksOfDay(d);
  if (!items.length) return null;
  return {
    d: Number(d),
    stage: stageOf(d),
    main: items[0],
    rot: items.slice(1),
    items: items,
    total: items.length,
    pass: PLAN_PASS,
    review: isReviewDay(d),
  };
}

/* ---------------- 进度 ---------------- */

/** 今天对应第几天（第 1 天 = 开课日） */
export function todayIndexOf(state, today) {
  const s = state && state.start ? state.start : today;
  return Math.min(PLAN_TOTAL, Math.max(1, dayGap(s, today) + 1));
}

/** 已达成的天序号集合：做过记一笔的 + 补卡记上的 */
export function doneSetOf(state) {
  const s = state || {};
  const set = {};
  const rec = s.rec && typeof s.rec === 'object' ? s.rec : {};
  Object.keys(rec).forEach((k) => {
    const r = rec[k];
    const d = Number(r && r.d);
    const n = Number(r && r.n) || 0;
    // ⚠️ 只做了一件（未达成）的那天**不算达成**：否则进度条会在做成第一件时就跳一天，
    //    「一天三件做成两件」这条线就形同虚设。件数照记，只是不推进。
    if (isFinite(d) && d >= 1 && n >= PLAN_PASS) {
      set[d] = { n: n, full: !!r.full, mend: false, date: k };
    }
  });
  const mended = Array.isArray(s.mended) ? s.mended : [];
  mended.forEach((d) => {
    const n = Number(d);
    if (isFinite(n) && !set[n]) set[n] = { n: PLAN_PASS, full: false, mend: true, date: '' };
  });
  return set;
}

/** 漏掉的天：今天之前（不含今天）还没达成的那些天，升序 */
export function missedOf(state, today) {
  const ti = todayIndexOf(state, today);
  const done = doneSetOf(state);
  const out = [];
  for (let d = 1; d < ti; d++) {
    if (!done[d]) out.push(d);
  }
  return out;
}

/**
 * 当前该做第几天：最小的未达成天（≤ 今天这一格）。
 * 若今天之前全达成、今天也达成了 → 返回今天那一格，由 doneToday 标记「今天已完成」。
 */
export function curDayOf(state, today) {
  const s = state || {};
  const ti = todayIndexOf(s, today);

  // ⚠️ 当天锁定（主人 2026-10-05 令：当天摆出来的三件，当天内不许变）。
  //    今天只要已经开做（rec 里有今天这一笔），当前格就钉死在「今天做的那一格」：
  //    做成第一件、做成两件达成、做成三件，都是同一格、同样三件，只点亮状态。
  //    没这条的话：达成会让 cur 跳到下一个未达成的格（或跳回前面漏掉的天），
  //    卡片标题换成新的一格、内容却还是旧的 → 主人看到「今日三件」整块变了。
  //    明天再进来时 rec 里没有明天那笔，自然接着往下走 —— 锁定只管当天。
  const rec = s.rec && typeof s.rec === 'object' ? s.rec : {};
  const tr = rec[today];
  const td = Number(tr && tr.d);
  if (isFinite(td) && td >= 1 && td <= PLAN_TOTAL) return td;

  const done = doneSetOf(s);
  for (let d = 1; d < ti; d++) {
    if (!done[d]) return d;
  }
  return ti;
}

/** 今天这一格做过了没 */
export function doneToday(state, today) {
  const ti = todayIndexOf(state, today);
  const done = doneSetOf(state);
  return !!done[ti];
}

/** 连断判定：漏掉 3 天及以上 → 中止（可重开） */
export function isBroken(state, today) {
  return missedOf(state, today).length >= PLAN_BREAK_AT;
}

/** 页面用的进度总览 */
export function progressOf(state, today) {
  const ti = todayIndexOf(state, today);
  const done = doneSetOf(state);
  const doneN = Object.keys(done).length;
  const missed = missedOf(state, today);
  const broken = missed.length >= PLAN_BREAK_AT;
  const cur = curDayOf(state, today);
  const ok = doneN >= PLAN_TOTAL;
  return {
    todayIndex: ti,
    cur: cur,
    doneN: doneN,
    missed: missed,
    broken: broken,
    finished: ok || !!(state && state.fin),
    doneToday: !!done[ti],
    pct: Math.round((doneN / PLAN_TOTAL) * 100),
    stageDone: PLAN_STAGES.map((s) => {
      let n = 0;
      for (let d = s.from; d <= s.to; d++) if (done[d]) n++;
      return { i: s.i, name: s.name, from: s.from, to: s.to, done: n, total: s.to - s.from + 1 };
    }),
  };
}

/* ---------------- 结算 ---------------- */

/**
 * 达成一天应发多少官声（纯计算，实际扣除与记账在 store 层）。
 * ⚠️ 重开不再发：state.round > 1 时一律 0（方案定的）。
 */
export function repForDay(state, d, isMend) {
  if (!state || Number(state.round) > 1) return 0;
  if (isMend) return 0; // 补卡不给官声
  const done = doneSetOf(state);
  if (done[d]) return 0; // 这一格已达成过，不重复发
  let n = PLAN_REP.day;
  if (d === 7 || d === 14 || d === 21) n += PLAN_REP.stage;
  if (d === PLAN_TOTAL) n += PLAN_REP.fin;
  return n;
}

/** 完成 n 件应得多少灵泉（当日封顶 3），阶段完成额外 +2 */
export function springForDay(d, n) {
  const c = Math.min(PLAN_SPRING_DAY_CAP, Math.max(0, Number(n) || 0));
  let s = c * PLAN_SPRING_PER;
  if (d === 7 || d === 14 || d === 21) s += PLAN_SPRING_STAGE;
  return s;
}

/* ---------------- 统计 ---------------- */

/**
 * 三纲统计：这二十一日里，养生 / 养心 / 养行 各**做成多少件**。
 * ⚠️ 按真实做成的件记（rec 里存的是任务的唯一键 k），不是按天数——
 *    素材一天三格就是三纲各一格，按天统计会把三纲混成一份。
 */
export function gangStatOf(state) {
  const s = state || {};
  const out = GANGS.map((g) => ({ key: g.key, desc: g.desc, n: 0, days: [] }));
  const idx = {};
  out.forEach((g, i) => { idx[g.key] = i; });
  const rec = s.rec && typeof s.rec === 'object' ? s.rec : {};
  Object.keys(rec).forEach((k) => {
    const r = rec[k] || {};
    const d = Number(r.d);
    const items = Array.isArray(r.items) ? r.items : [];
    items.forEach((key) => {
      const t = keyTask(key);
      if (!t) return;
      const i = idx[t.gang];
      if (i === undefined) return;
      out[i].n++;
      if (isFinite(d) && d >= 1 && out[i].days.indexOf(d) < 0) out[i].days.push(d);
    });
  });
  out.sort((a, b) => b.n - a.n);
  return out;
}

/** 通关小结那句话：只做行为统计，不做任何判断 */
export function gangWordOf(state) {
  const g = gangStatOf(state);
  if (!g.length || !g[0].n) return '';
  const top = g[0];
  const low = g[g.length - 1];
  if (top.key === low.key || low.n === 0) {
    return '这二十一日，' + top.key + '做得最多。';
  }
  return '这二十一日，' + top.key + '做得最多，' + low.key + '最少。';
}

/**
 * 起居注要的累计：与旧的「打卡天数 / 做的课数 / 圆满天数」同位置，
 * 口径换成二十一日自己的。
 */
export function planSummary(state) {
  const s = state || {};
  const done = doneSetOf(state);
  const rec = s.rec && typeof s.rec === 'object' ? s.rec : {};
  let items = 0;
  let full = 0;
  // 件数按**真实做过**的算：只做了一件（未达成）的那天也要算进去，不然白做了没人看见
  Object.keys(rec).forEach((k) => {
    const r = rec[k] || {};
    const d = Number(r.d);
    const n = Number(r.n) || 0;
    if (!isFinite(d) || d < 1) return;
    items += Math.min(PLAN_PER_DAY, Math.max(0, n));
    if (n >= PLAN_PER_DAY) full++;
  });
  // 补卡的格没有真实日期，按达成线记件数（它按定义就是「那天其实做了」）
  (Array.isArray(s.mended) ? s.mended : []).forEach((d) => {
    if (done[d]) items += PLAN_PASS;
  });
  return { days: Object.keys(done).length, items: items, full: full };
}

/** 起居注日历格：按「当天做了几件」分档（0–3），取代旧的 0–4 课 */
export function planCellLevel(n) {
  const c = Number(n) || 0;
  if (c >= 3) return 3;
  if (c === 2) return 2;
  if (c === 1) return 1;
  return 0;
}

export default {
  stageIndexOf, stageOf, taskOf, keyTask, tasksOfDay, isReviewDay, isStudyDay, daySeed, dayCard,
  todayIndexOf, doneSetOf, missedOf, curDayOf, doneToday, isBroken, progressOf,
  repForDay, springForDay, gangStatOf, gangWordOf, planSummary, planCellLevel, dayWordOf,
};
