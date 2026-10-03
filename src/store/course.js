// 日课存档：今日打卡 / 相续连击 / 已读知时帖 / 灵泉
// 全部存在本机（沿用既有规矩：换设备不同步），键前缀 tdca_ 与其他存档一致。
//
// 存储结构：
//   tdca_course   { date:'YYYY-MM-DD', rec:{ zhao:true, wu:false, xi:false, ye:false } }
//   tdca_streak   { last:'YYYY-MM-DD', n:12, best:12, mends:2 }
//   tdca_notes    { read:{ '卯':1, '午':2 }, spring:36 }
import { load, save } from './progress.js';
import { COURSES, ANYTIME_MAX } from '../data/daycourse.js';
import { CITY_LIST } from '../data/constants.js';
import { getProfile } from './session.js';
import {
  todayKey, punch, streakUpdate, doneCount, isPass, isPerfect, springOf,
  anytimeCount, anytimeLeft, anytimeTake,
} from '../logic/course-clock.js';

const K_REC = 'tdca_course';
const K_STREAK = 'tdca_streak';
const K_NOTES = 'tdca_notes';
const K_ANY = 'tdca_anytime';   // { date:'YYYY-MM-DD', n:2 } —— 随时课，跨天清零
const K_LOG = 'tdca_courselog'; // { 'YYYY-MM-DD': 当日课数 } —— 起居注日历用
const LOG_KEEP = 400;           // 最多留 400 天，超了从最早的开始丢

/**
 * 出生地经度：日课的「真太阳时」按它校正 —— 这是本玩法的差异化卖点。
 * 取不到（没录生辰 / 没选城市）就退回东经 120°，即按北京时间走，不报错。
 */
export function courseLng() {
  try {
    const p = getProfile();
    const i = p ? p.cityIdx : null;
    if (i === null || i === undefined || i < 0) return 120;
    const c = CITY_LIST[i];
    return c && isFinite(c[1]) ? c[1] : 120;
  } catch (e) {
    return 120;
  }
}

export function cityName() {
  try {
    const p = getProfile();
    const i = p ? p.cityIdx : null;
    if (i === null || i === undefined || i < 0) return '';
    const c = CITY_LIST[i];
    return c ? c[0] : '';
  } catch (e) {
    return '';
  }
}

/** 今日记录；跨天自动清空（旧记录不删，只是当天读不到） */
export function todayRec() {
  const today = todayKey();
  const s = load(K_REC, null);
  if (!s || s.date !== today) return { date: today, rec: {} };
  return { date: today, rec: s.rec && typeof s.rec === 'object' ? s.rec : {} };
}

function saveRec(s) { save(K_REC, s); }

/** 打一课：写入记录 + 更新相续 + 结算灵泉 */
export function punchCourse(key) {
  const s = todayRec();
  const before = doneCount(s.rec);
  const rec = punch(s.rec, key);
  saveRec({ date: s.date, rec: rec });

  const st = streakUpdate(load(K_STREAK, null), s.date);
  save(K_STREAK, st);

  // 灵泉增量：只在「课数真的 +1」时入账，重复点不给
  const after = doneCount(rec);
  const add = after > before ? (after >= COURSES.length ? 3 : 1) : 0;
  const notes = load(K_NOTES, { read: {}, spring: 0 });
  const nt = { read: notes.read || {}, spring: (Number(notes.spring) || 0) + add };
  save(K_NOTES, nt);

  // 起居注日历：记下当天共打了几课
  const log = load(K_LOG, {});
  log[s.date] = after;
  const keys = Object.keys(log).sort();
  if (keys.length > LOG_KEEP) {
    for (let i = 0; i < keys.length - LOG_KEEP; i++) delete log[keys[i]];
  }
  save(K_LOG, log);

  return {
    rec, done: after, pass: isPass(rec), perfect: isPerfect(rec),
    streak: st, spring: nt.spring, add,
  };
}

export function streakState() {
  const s = load(K_STREAK, { last: '', n: 0, best: 0, mends: 2 });
  return {
    last: s.last || '', n: Number(s.n) || 0,
    best: Number(s.best) || 0,
    mends: s.mends === undefined ? 2 : Number(s.mends),
  };
}

/** 用掉一张续脉符，恢复 3 日 */
export function useMend() {
  const s = streakState();
  if (s.mends <= 0) return { ok: false, state: s, hint: '续脉符用完了' };
  const n = s.n + 3;
  const out = {
    last: s.last, n: n, best: Math.max(s.best, n), mends: s.mends - 1,
  };
  save(K_STREAK, out);
  return { ok: true, state: out, hint: '续上了，相续 ' + n + ' 日' };
}

const ZHI12 = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/**
 * 知时帖读过了：记一笔（次数累加）
 * 帖池已扩到 96 帖（十二时辰 12 + 五行 20 + 四气 4 + 节气 24 + 起居典故 36），
 * 一律按 id 记；老记录里的「地支」键自动映射成 'sc-地支'，不丢已读。
 * 读满 5 种不重复的帖 → 送一张续脉符（noteReward 那条线）。
 */
export function readNote(id) {
  const key = ZHI12.indexOf(id) >= 0 ? 'sc-' + id : String(id || '');
  if (!key) return {};
  const notes = load(K_NOTES, { read: {}, spring: 0 });
  const read = notes.read || {};
  read[key] = (Number(read[key]) || 0) + 1;
  save(K_NOTES, { read: read, spring: Number(notes.spring) || 0 });

  const kinds = Object.keys(read).length;
  let got = 0;
  if (kinds > 0 && kinds % 5 === 0) {
    const st = streakState();
    save(K_STREAK, {
      last: st.last, n: st.n, best: st.best,
      mends: (Number(st.mends) || 0) + 1,
    });
    got = 1;
  }
  return { read: read, kinds: kinds, got: got };
}

export function noteState() {
  const notes = load(K_NOTES, { read: {}, spring: 0 });
  return { read: notes.read || {}, spring: Number(notes.spring) || 0 };
}

/** 已读过的帖数（去重按地支） */
export function noteReadN() {
  return Object.keys(noteState().read).length;
}

/* ---------------- 随时课 ---------------- */
// ⚠️ 三条口径（详见 data/daycourse.js 的 ANYTIME 注释）：
//   不计入四课进度（功成仍按四课算）/ 不给灵泉（防随时可刷）/ 只保相续 + 弹一帖。

/** 今日随时课状态（老档没有 tdca_anytime → n=0、left=满，零破坏） */
export function anytimeStat() {
  const today = todayKey();
  const s = load(K_ANY, null);
  const rec = s && typeof s === 'object' ? s : { date: today, n: 0 };
  return {
    date: today,
    n: anytimeCount(rec, today),
    left: anytimeLeft(rec, today),
    max: ANYTIME_MAX,
  };
}

/** 做成一件随时课：计一次 + 保相续（今日来过就算）。到上限则 added=false，调用方只提示 */
export function anytimeDone() {
  const today = todayKey();
  const s = load(K_ANY, null);
  const rec = s && typeof s === 'object' ? s : { date: today, n: 0 };
  const next = anytimeTake(rec, today);
  if (next.added) save(K_ANY, next);
  const st = streakUpdate(load(K_STREAK, null), today);
  save(K_STREAK, st);
  return {
    added: next.added,
    n: next.n,
    left: Math.max(0, ANYTIME_MAX - next.n),
    max: ANYTIME_MAX,
    streak: st,
  };
}

/** 打卡日志：{ 'YYYY-MM-DD': 课数 } */
export function courseLog() {
  return load(K_LOG, {});
}

/**
 * 最近 n 天的日历格：给起居注画格子用。
 * 每天一个 { date, n, pass }，n=课数，pass=是否功成（≥2）
 */
export function recentDays(n) {
  const log = courseLog();
  const out = [];
  const base = new Date();
  for (let i = (Number(n) || 30) - 1; i >= 0; i--) {
    const d = new Date(base.getTime() - i * 86400000);
    const k = todayKey(d);
    const c = Number(log[k]) || 0;
    out.push({ date: k, d: d.getDate(), n: c, pass: c >= 2, full: c >= 4 });
  }
  return out;
}

/** 累计：打卡过的天数、总课数 */
export function logSummary() {
  const log = courseLog();
  const ks = Object.keys(log);
  let lessons = 0, days = 0, full = 0;
  ks.forEach((k) => {
    const c = Number(log[k]) || 0;
    if (c > 0) days++;
    lessons += c;
    if (c >= 4) full++;
  });
  return { days: days, lessons: lessons, full: full };
}

export default {
  courseLng, cityName, todayRec, punchCourse, streakState, useMend,
  readNote, noteState, noteReadN, courseLog, recentDays, logSummary,
  anytimeStat, anytimeDone,
};
