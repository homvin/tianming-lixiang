// 小六壬 · 起课引擎（纯逻辑层，Node 里可直接跑断言）
// ---------------------------------------------------------------------------
// 起法（主人核对：逐宫顺数 / 顺时针，顺序固定）：
//   ① 以「大安」为正月，顺时针数到生月 → 落处 A
//   ② 由 A 起初一，顺时针数到生日     → 落处 B
//   ③ 由 B 起子时，顺时针数到生时     → 落处 C，即所问之课
// 另支持「变通取数法」：随手报三个数，同样顺数三遍（非正统，须标注，见 BIANTONG_NOTE）。
//
// 时辰沿用排盘引擎同一套真太阳时算法（logic/course-clock.js 的 solarTst + shichenIndex），
// 保证「排盘用的时辰」与「起课用的时辰」是同一把尺子，不会两处打架。

import { LIU_GODS, QIKE_STEPS, SHI_CHEN, LIUREN_SRC, LIUREN_DISCLAIMER } from '../data/liuren-xiao.js';
import { Lunar } from '../engine/esm/lunar.js';
import { solarTst, shichenIndex } from './course-clock.js';

const N = 6; // 六神

/** 顺数：从 from 宫起第 1，走到第 step 个（1-based），返回落宫索引 */
function walk(from, step) {
  const s = Number(step);
  if (!isFinite(s)) return from % N;
  return (((from % N) + (s - 1)) % N + N) % N;
}

/**
 * 正统起课：农历月 + 农历日 + 时辰序号
 * @param {number} month 农历月（1–12；闰月传负数亦可，内部取绝对值）
 * @param {number} day   农历日（1–30）
 * @param {number} hourIdx 时辰序号 0=子 … 11=亥
 */
export function qiKeByLunar(month, day, hourIdx) {
  const m = Math.abs(Number(month) || 1);
  const d = Math.abs(Number(day) || 1);
  const h = ((Number(hourIdx) || 0) % 12 + 12) % 12;
  const a = walk(0, m);   // 大安(0)起正月
  const b = walk(a, d);   // 由月起日
  const c = walk(b, h + 1); // 由日起子时，子时为第 1 个
  return build(c, 'lunar', {
    month: m, day: d, hourIdx: h, zhi: SHI_CHEN[h],
    steps: [
      { i: 1, from: '大安', to: LIU_GODS[a].n, note: '正月数到 ' + m + ' 月' },
      { i: 2, from: LIU_GODS[a].n, to: LIU_GODS[b].n, note: '初一只数到 ' + d + ' 日' },
      { i: 3, from: LIU_GODS[b].n, to: LIU_GODS[c].n, note: '由子时起第 1 位，顺数到' + SHI_CHEN[h] + '时' },
    ],
  });
}

/**
 * 由公历生日起课（自动转农历，并按真太阳时定时辰）
 * @param {number} y 年 @param {number} mo 月 @param {number} d 日
 * @param {string|number} time 'HH:mm' 或小时数
 * @param {number} [lng] 经度，缺省 120（北京时间）
 */
export function qiKeBySolar(y, mo, d, time, lng) {
  let hh = 12, mm = 0;
  if (typeof time === 'number') { hh = time; }
  else if (typeof time === 'string' && time.indexOf(':') > 0) {
    const p = time.split(':');
    hh = Number(p[0]); mm = Number(p[1]) || 0;
  }
  const base = new Date(Number(y), Number(mo) - 1, Number(d), hh, mm, 0);
  const tst = solarTst(base, lng);
  // 真太阳时若跨日（dayOffset），农历日要跟着挪，否则会拿错日
  const luDate = new Date(Number(y), Number(mo) - 1, Number(d) + (tst.dayOffset || 0), hh, mm, 0);
  let lm = 1, ld = 1, leap = false;
  try {
    const lu = Lunar.fromDate(luDate);
    lm = lu.getMonth(); ld = lu.getDay();
    leap = lm < 0;
  } catch (e) { /* 拿不到农历就退回公历月日，不抛 */ lm = Number(mo); ld = Number(d); }
  const h = shichenIndex(tst.hour);
  const r = qiKeByLunar(lm, ld, h);
  r.input = {
    solar: { y: Number(y), m: Number(mo), d: Number(d), time: hh + ':' + String(mm).padStart(2, '0') },
    lunar: { m: Math.abs(lm), d: ld, leap },
    tst: { hour: tst.hour, minute: tst.minute, str: tst.str, delta: tst.deltaLabel },
  };
  return r;
}

/**
 * 变通取数法：随手报三个数（1–任意，内部取模），同样顺数三遍。
 * ⚠️ 非正统起法，结果里会带 biantong:true，页面必须标注，不能当正统课式展示。
 */
export function qiKeByNums(a, b, c) {
  const na = Math.abs(Number(a) || 1), nb = Math.abs(Number(b) || 1), nc = Math.abs(Number(c) || 1);
  const p1 = walk(0, na);
  const p2 = walk(p1, nb);
  const p3 = walk(p2, nc);
  const r = build(p3, 'number', {
    nums: [na, nb, nc],
    steps: [
      { i: 1, from: '大安', to: LIU_GODS[p1].n, note: '第一数 ' + na },
      { i: 2, from: LIU_GODS[p1].n, to: LIU_GODS[p2].n, note: '第二数 ' + nb },
      { i: 3, from: LIU_GODS[p2].n, to: LIU_GODS[p3].n, note: '第三数 ' + nc },
    ],
  });
  r.biantong = true;
  return r;
}

function build(idx, mode, extra) {
  const g = LIU_GODS[idx];
  return Object.assign({
    idx,
    god: g,
    name: g.n,
    mode, // 'lunar' 正统 | 'number' 变通
    src: LIUREN_SRC,
    disclaimer: LIUREN_DISCLAIMER,
  }, extra);
}

/** 取第 i 个六神（按顺时针序） */
export function godAt(i) { return LIU_GODS[((i % N) + N) % N]; }

/** 时辰序号 → 时辰名 */
export function zhiOf(hourIdx) { return SHI_CHEN[((Number(hourIdx) || 0) % 12 + 12) % 12]; }

export default { qiKeByLunar, qiKeBySolar, qiKeByNums, godAt, zhiOf, LIU_GODS, QIKE_STEPS };
