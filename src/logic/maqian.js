// 马前课 · 三转起课引擎（2026-11-16 独立开课）
// ---------------------------------------------------------------------------
// 本门走《增补玉匣记 · 杂占篇 · 李淳风六壬时课》正统底座：
//   大安起正月 → 月上起日 → 日上起时；**末宫即答案**，停在哪格读哪格。
// 与江氏（占事两转 / 落宫为原点 / 四层 / 用神 / 转太极）是两条并列的线：
//   马前课是「掐完就出话」，江氏是「掐完才开始排盘」。
//
// ⚠️ 防串门：本文件不 import 江氏任何表与函数；只用三转落宫，不带用神、
//    不铺四层、不换原点。末宫不铺地支、不排六亲、不装六神（作盘层）、不起五星。
// 与 logic/liuren.js 的 qiKeByLunar 数学上等价（4320 组逐组对拍，见 verify-maqian.mjs）；
//    另写一份而非直接 import，是为守「独立模块、配表与读法不交叉」的契约。
// ---------------------------------------------------------------------------

import { MQ_GODS, MQ_SHICHEN } from '../data/maqian-gods.js';

const N = 6;

/** 顺数：从 from 宫起第 1，走到第 step 个（1-based），返回落宫索引。
 *  ⚠️ 起点算第 1 下、落宫 = 起始 + step − 1；不许顺手再往前挪一格。 */
export function mqWalk(from, step) {
  const s = Number(step);
  if (!isFinite(s)) return ((from % N) + N) % N;
  return (((from % N) + (s - 1)) % N + N) % N;
}

/**
 * 正统三转起课：农历月 + 农历日 + 时辰序号。
 * @param {number} month 农历月 1–12（闰月传负数亦可，内部取绝对值）
 * @param {number} day   农历日 1–30
 * @param {number} hourIdx 时辰序号 0=子 … 11=亥（内部 s = hourIdx + 1）
 */
export function maqianKe(month, day, hourIdx) {
  const m = Math.abs(Number(month) || 1);
  const d = Math.abs(Number(day) || 1);
  const h = ((Number(hourIdx) || 0) % 12 + 12) % 12;
  const a = mqWalk(0, m);        // ① 大安起正月
  const b = mqWalk(a, d);        // ② 月上起日
  const c = mqWalk(b, h + 1);    // ③ 日上起时（子时为第 1 下）
  return {
    month: m, day: d, hourIdx: h, zhi: MQ_SHICHEN[h],
    route: [0, a, b, c],         // 掌图路线：起点大安 + 三转落宫（4 点）
    monthPalace: a, dayPalace: b, answerPalace: c,
    answer: MQ_GODS[c].n,
    steps: [
      { i: 1, from: MQ_GODS[0].n, to: MQ_GODS[a].n, note: '大安起正月，数到 ' + m + ' 月' },
      { i: 2, from: MQ_GODS[a].n, to: MQ_GODS[b].n, note: '那一宫起初一，数到 ' + d + ' 日' },
      { i: 3, from: MQ_GODS[b].n, to: MQ_GODS[c].n, note: '那一宫起子时，数到 ' + MQ_SHICHEN[h] + ' 时' },
    ],
    mode: 'zhengtong',
    biantong: false,
  };
}

/**
 * 民间变通取数：随手报三个数，同样顺数三遍（非《玉匣记》原文）。
 * 结果体标 biantong:true，UI 必须标注「民间变通取数，非正统月日时」。
 */
export function maqianByNums(a, b, c) {
  const na = Math.abs(Number(a) || 1);
  const nb = Math.abs(Number(b) || 1);
  const nc = Math.abs(Number(c) || 1);
  const p1 = mqWalk(0, na);
  const p2 = mqWalk(p1, nb);
  const p3 = mqWalk(p2, nc);
  return {
    nums: [na, nb, nc],
    route: [0, p1, p2, p3],
    monthPalace: p1, dayPalace: p2, answerPalace: p3,
    answer: MQ_GODS[p3].n,
    steps: [
      { i: 1, from: MQ_GODS[0].n, to: MQ_GODS[p1].n, note: '大安起第一个数 ' + na },
      { i: 2, from: MQ_GODS[p1].n, to: MQ_GODS[p2].n, note: '那一宫起第二个数 ' + nb },
      { i: 3, from: MQ_GODS[p2].n, to: MQ_GODS[p3].n, note: '那一宫起第三个数 ' + nc },
    ],
    mode: 'biantong',
    biantong: true,
  };
}

export default { mqWalk, maqianKe, maqianByNums };
