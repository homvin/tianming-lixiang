// 日课 · 时钟与打卡：纯逻辑层（不碰 UI / 不碰 uni API）
// 主人注意：这一层能在命令行直接跑断言，不开模拟器也能验真 —— 沿用既定的规矩。
//
// 真太阳时沿用排盘引擎同一套算法（engine/esm/bazi.js 的 trueSolarTime），
// 保证「排盘用的时辰」与「日课显示的时辰」是同一把尺子，不会两处打架。

import { trueSolarTime } from '../engine/esm/bazi.js';
import { Lunar } from '../engine/esm/lunar.js';
import { SHICHEN, COURSES, COURSE_TOTAL, COURSE_PASS, SHICHEN_NOTES } from '../data/daycourse.js';

/** 今日农历与干支：日课卡抬头用（拿不到就返回 null，页面降级不显示，绝不许抛） */
export function lunarToday(d) {
  try {
    const lu = Lunar.fromDate(d || new Date());
    return {
      y: lu.getYearInGanZhi(),
      m: lu.getMonthInGanZhi(),
      day: lu.getDayInGanZhi(),
      mCn: lu.getMonthInChinese(),
      dCn: lu.getDayInChinese(),
    };
  } catch (e) {
    return null;
  }
}

/** 今日节气名：如「霜降」；拿不到返回 ''，页面降级不显示，绝不许抛 */
export function jieqiToday(d) {
  try {
    const lu = Lunar.fromDate(d || new Date());
    const jq = lu.getCurrentJieQi && lu.getCurrentJieQi();
    if (jq && jq.getName) return String(jq.getName() || '');
  } catch (e) { /* 降级 */ }
  return '';
}

/* ---------------- 日期与键 ---------------- */

export function pad2(n) { return String(n).padStart(2, '0'); }

/** Date → 'YYYY-MM-DD'（本地时区） */
export function todayKey(d) {
  const t = d || new Date();
  return t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate());
}

function parseKey(k) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k === undefined || k === null ? '' : k));
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3]); // 用 UTC 算，避开夏令时地区（主人在美国）的小时偏差
}

/** b - a，单位「天」；键非法则返回 null */
export function dayGap(a, b) {
  const A = parseKey(a), B = parseKey(b);
  if (A === null || B === null) return null;
  return Math.round((B - A) / 86400000);
}

/* ---------------- 真太阳时 → 时辰 ---------------- */

/** 钟表时间 + 经度 → 当地真太阳时（缺省按东经 120°，即北京时间） */
export function solarTst(now, longitude) {
  const d = now || new Date();
  const lng = (longitude === undefined || longitude === null) ? 120 : Number(longitude);
  const t = trueSolarTime(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), lng);
  return {
    hour: t.hour,
    minute: t.minute,
    minutes: t.hour * 60 + t.minute,      // 当日分钟数 0–1439
    str: t.tstStr,
    clockStr: pad2(d.getHours()) + ':' + pad2(d.getMinutes()),
    dayOffset: t.dayOffset,
    lng: lng,
    deltaLabel: (lng - 120 >= 0 ? '+' : '') + ((lng - 120) * 4).toFixed(0) + ' 分',
  };
}

/** 小时 → 时辰序号（0=子 … 11=亥）；子时跨日，故 23 与 0 都归子 */
export function shichenIndex(hour) {
  const h = Number(hour);
  if (!isFinite(h)) return 0;
  const x = ((h % 24) + 24) % 24;
  const base = x === 23 ? -1 : x;
  return Math.floor((base + 1) / 2);
}

export function shichenAt(hour) { return SHICHEN[shichenIndex(hour)]; }

export function noteOfZhi(zhi) {
  for (const n of SHICHEN_NOTES) if (n.zhi === zhi) return n;
  return null;
}

/** 一屏拿全：给页面用的快照 */
export function nowSnapshot(now, longitude) {
  const tst = solarTst(now, longitude);
  const sc = shichenAt(tst.hour);
  return {
    key: todayKey(now),
    tst: tst,
    shichen: sc,
    note: noteOfZhi(sc.zhi),
    song: null,
    course: openCourse(tst.minutes),
  };
}

/* ---------------- 四课窗口 ---------------- */

/** 某一课此刻的状态：done / open / before（还没到）/ after（已过） */
export function courseStatus(key, minutes, rec) {
  if (rec && rec[key]) return 'done';
  const c = courseOf(key);
  if (!c) return 'before';
  const m = Number(minutes);
  if (m < c.win[0]) return 'before';
  if (m >= c.win[1]) return 'after';
  return 'open';
}

export function courseOf(key) {
  for (const c of COURSES) if (c.key === key) return c;
  return null;
}

/** 此刻正开着哪一课（窗口不重叠，最多一个）；没有则 null */
export function openCourse(minutes) {
  const m = Number(minutes);
  for (const c of COURSES) if (m >= c.win[0] && m < c.win[1]) return c;
  return null;
}

/** 四课一览：给页面渲染用 */
export function courseList(minutes, rec) {
  return COURSES.map((c) => {
    const st = courseStatus(c.key, minutes, rec);
    return {
      key: c.key, name: c.name, zhi: c.zhi, si: c.si, siWord: c.siWord,
      winStr: c.winStr, tip: c.tip, acts: c.acts, quote: c.quote, src: c.src, bai: c.bai,
      status: st,
    };
  });
}

/* ---------------- 打卡与灵泉 ---------------- */

export function doneCount(rec) {
  if (!rec) return 0;
  let n = 0;
  for (const c of COURSES) if (rec[c.key]) n++;
  return n;
}

export function isPass(rec) { return doneCount(rec) >= COURSE_PASS; }
export function isPerfect(rec) { return doneCount(rec) >= COURSE_TOTAL; }

/** 灵泉：一课 1 滴，四课圆满额外 2 滴 */
export function springOf(rec) {
  const n = doneCount(rec);
  return n + (n >= COURSE_TOTAL ? 2 : 0);
}

/** 打一课卡：返回新记录；已打过则原样返回（防重复入账） */
export function punch(rec, key) {
  const r = rec && typeof rec === 'object' ? Object.assign({}, rec) : {};
  if (!courseOf(key)) return r;
  if (r[key]) return r;
  r[key] = true;
  return r;
}

/* ---------------- 相续（连击） ---------------- */

/**
 * 断签不归零、只降 3 日 —— 防破窗：一次没打就归零，绝大多数人就此不再回来。
 * 返回 { last, n, best }
 */
export function streakUpdate(prev, today) {
  const p = prev && typeof prev === 'object' ? prev : {};
  const best0 = Number(p.best) || 0;
  const base = Number(p.n) || 0;
  if (!parseKey(today)) return { last: today, n: Math.max(1, base), best: Math.max(best0, base) };
  if (p.last === today) return { last: today, n: Math.max(1, base), best: Math.max(best0, base) };
  if (!p.last || parseKey(p.last) === null) {
    return { last: today, n: 1, best: Math.max(best0, 1) };
  }
  const gap = dayGap(p.last, today);
  if (gap === null || gap <= 0) return { last: p.last, n: Math.max(1, base), best: Math.max(best0, base) };
  const n = gap === 1 ? base + 1 : Math.max(1, base - 3);
  return { last: today, n: n, best: Math.max(best0, n) };
}

/** 补签符「续脉」：恢复 3 日，扣一张符 */
export function mendStreak(prev, mends) {
  const m = Number(mends) || 0;
  const p = prev && typeof prev === 'object' ? prev : { last: '', n: 0, best: 0 };
  if (m <= 0) return { ok: false, mends: m, state: p, hint: '续脉符用完了' };
  const n = (Number(p.n) || 0) + 3;
  return {
    ok: true,
    mends: m - 1,
    state: { last: p.last, n: n, best: Math.max(Number(p.best) || 0, n) },
    hint: '续上了，相续 ' + n + ' 日',
  };
}

export default {
  pad2, todayKey, dayGap, jieqiToday, solarTst, shichenIndex, shichenAt, noteOfZhi, nowSnapshot,
  courseStatus, courseOf, openCourse, courseList,
  doneCount, isPass, isPerfect, springOf, punch, streakUpdate, mendStreak,
};
