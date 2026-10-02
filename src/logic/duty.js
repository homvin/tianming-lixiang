/**
 * 值房当班 · 当差引擎（纯计算层，零 UI 依赖，Node 可直接跑断言）
 *
 * 出处：《天命长安-游戏化改版策划方案》v2 §二「卡牌化架构」——值房当班＝入司礼监每日当差
 *   （「爬塔」只是主人拿卡牌游戏打的比方，皮肤一律用当差语境：当值、记功、赏官声）
 *   · 每天可当值数次，每次 10 题，全部答对记功一次、得官声（官声＝等级唯一数值）
 *   · 难度步步加码：每记一功，下一差题面更广更深（跨课更广、记功三次后关提示、偏后难课比例升）
 *   · 学习阶梯呼应 v1：三十六课 → 出师试 → 值房当班；出师之前不许当班（测试期 ALL_OPEN 全放行）
 *
 * 合规红线（方案第九章）：所有题止步于命理文化层面的「读盘」——日主、旺衰、十神、五行生克，
 *   无任何吉凶断语、无江湖承诺。本题库题目自带 q/opts/ans/exp，可独立作答，不涉及真实占断。
 */
import { pickQuestions } from './quiz.js';
import { ALL_OPEN } from './lesson.js';
import { courseOf, DEFAULT_COURSE } from '../data/courses.js';

/* ---------- 数值口径（唯一真源） ---------- */
export const DUTY_RUN_N = 10;          // 每局 10 题
export const DUTY_DAILY_BASE = 3;      // 每日基础次数（蒙士档）
export const DUTY_DAILY_CAP = 6;       // 每日次数上限
export const DUTY_HINT_FLOOR = 3;      // 第 3 层起不给提示
export const DUTY_REWARD_BASE = 10;    // 第 0 层官声
export const DUTY_REWARD_STEP = 10;    // 每升一层 +10 官声

/* ---------- 课程表：按课程分流（courseId 一律末位可选参数，默认八字，零破坏） ---------- */
function curOf(courseId) {
  return courseOf(courseId || DEFAULT_COURSE).curriculum || [];
}

/* ---------- 门禁：出师之前不许当班（测试期 ALL_OPEN 全放行） ---------- */
export function unlocked(pLesson, courseId = DEFAULT_COURSE) {
  if (ALL_OPEN) return true;
  // 出师＝本门最后一课已通。八字最后一课是 id 36，六壬最后一课同为 id 36 —— 取最大 id 更稳，
  // 将来加课不必改这里（旧写法硬写 36，若某门课不是 36 课就会误判）。
  const ids = curOf(courseId).map((c) => c.id);
  if (!ids.length) return false;
  const last = Math.max.apply(null, ids);
  return !!(pLesson && pLesson[last]);
}

/* ---------- 选课：低层偏前（易），高层跨全库且偏后（难） ---------- */
function pickLessons(floor, courseId = DEFAULT_COURSE) {
  const f = floor || 0;
  const TOTAL = curOf(courseId).length;
  const spread = Math.min(12, 3 + f);
  const out = [];
  if (f < 2) {
    for (let i = 0; i < spread && i < TOTAL; i++) out.push(i);
  } else {
    const start = Math.min(TOTAL - 1, f);
    for (let k = 0; k < spread; k++) out.push((start + k) % TOTAL);
  }
  return out;
}

/* ---------- 出一局：10 题，难度随层 ---------- */
export function mkRun(floor, pLesson, courseId = DEFAULT_COURSE) {
  const CUR = curOf(courseId);
  const n = DUTY_RUN_N;
  const idx = pickLessons(floor || 0, courseId);
  const per = Math.max(1, Math.ceil(n / idx.length));
  const seenKey = {};                       // 跨课去重：不同课题池可能收同一题
  const keyOf = (q) => q.q + '||' + q.ans;
  let qs = [];
  const take = (q) => {
    if (!q || !q.q || !q.ans) return false;
    const k = keyOf(q);
    if (seenKey[k]) return false;
    seenKey[k] = 1; qs.push(q); return true;
  };
  for (const li of idx) {
    if (qs.length >= n) break;
    const c = CUR[li];
    if (!c) continue;
    const r = pickQuestions(c, Math.min(per, n - qs.length));
    // 打上课号：值房卷面据此显示「出自哪一课」，也方便 verify 核对题目真出自本门课程
    if (r && r.qs) for (const q of r.qs) { if (qs.length >= n) break; if (take(q)) q._lid = c.id; }
  }
  // 兜底补题：跨课轮询补到满 10（仍去重，多轮回环；连续无进展则止）
  let guard = 0, stale = 0;
  while (qs.length < n && idx.length && guard++ < 120) {
    const before = qs.length;
    const c = CUR[idx[guard % idx.length]];
    const r = pickQuestions(c, 1);
    if (r && r.qs && r.qs[0] && take(r.qs[0])) r.qs[0]._lid = c.id;
    stale = qs.length > before ? 0 : stale + 1;
    if (stale >= idx.length * 3) break;   // 连续多轮一题未补进，池子真枯了
  }
  return {
    qs: shuffle(qs).slice(0, n),
    floor: floor || 0,
    hints: (floor || 0) < DUTY_HINT_FLOOR,
    course: courseId || DEFAULT_COURSE,
  };
}

/* ---------- 判卷：全对才发官声 ---------- */
export function gradeRun(qs, picks) {
  let right = 0;
  const total = (qs || []).length;
  for (let i = 0; i < total; i++) if (picks[i] === true) right++;
  return { right, total, allCorrect: total > 0 && right === total };
}

/* ---------- 官声奖励：随层涨 ---------- */
export function creditForFloor(floor) {
  const f = floor || 0;
  return DUTY_REWARD_BASE + DUTY_REWARD_STEP * f; // 第0层10、第1层20……
}

/* ---------- 每日次数：随段位（官声）放宽 ---------- */
export function dailyCap(rep) {
  const add = Math.floor((rep || 0) / 200); // 每累计 200 官声 +1 次
  return Math.min(DUTY_DAILY_CAP, DUTY_DAILY_BASE + add);
}

/* ---------- 工具 ---------- */
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

export default {
  DUTY_RUN_N, DUTY_DAILY_BASE, DUTY_DAILY_CAP, DUTY_HINT_FLOOR,
  DUTY_REWARD_BASE, DUTY_REWARD_STEP, unlocked, mkRun, gradeRun,
  creditForFloor, dailyCap,
};
