// 学习进度 · 声望 · 段位 · 收集 —— 跨端存储层（H5 localStorage / 小程序 uni storage）
// 主人注意：小程序里没有 localStorage，这里统一封起来，业务代码不用关心跑在哪一端

const KEY = {
  prog: 'tdca_prog',      // 学习进度（通关、错题、收集）
  spring: 'tdca_spring',  // 养本命 · 灵泉（暂隐功能，数据保留）
  chart: 'tdca_chart',    // 已录的生辰与命盘
  incense: 'tdca_incense',// 本命神 · 今日香火（含换购续炷；2026-10-03 收编进本层）
  // ⚠️ 问师父计数：页面（ask.vue 的 ASK_KEY）本来就写 'tdca_ask'，
  //    本层续问若不登记这条，load('ask') 会落到物理键 'ask' —— 两个键各记一套，
  //    清档清不掉、免费计数与续问计数也对不上账（2026-10-03 实测撞过）。
  ask: 'tdca_ask',
  // ⚠️ 二十一日存档：页面与本层都读 'tdca_plan21'，不登记就会落到物理键 'plan21' 上分家
  //    （与 ask 同一个坑，2026-10-03 撞过一次，别再撞第二次）
  plan21: 'tdca_plan21',
  // 学习足迹（2026-10-04）：学完一课（答问全对）/ 问师父问出一问，按天记笔数。
  // 二十一日的学习格拿它对账 —— 真学过了才自动记上，不靠手点。
  studylog: 'tdca_studylog',
};

// 判断运行环境：uni-app 环境有全局 uni，纯 Node 下没有（验证脚本用）
function hasUni() {
  return typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function';
}

// Node / 命令行下退化到内存存储，保证 tools/verify-*.mjs 也能跑
const memStore = Object.create(null);

function rawGet(k) {
  if (hasUni()) return uni.getStorageSync(k);
  if (typeof localStorage !== 'undefined') return localStorage.getItem(k);
  return memStore[k] || null;
}

function rawSet(k, v) {
  if (hasUni()) return uni.setStorageSync(k, v);
  if (typeof localStorage !== 'undefined') return localStorage.setItem(k, v);
  memStore[k] = v;
}

/** 读取并 JSON 反序列化；读不到返回 fallback */
export function load(key, fallback) {
  const s = rawGet(KEY[key] || key);
  if (s === null || s === undefined || s === '') return fallback;
  if (typeof s === 'object') return s; // 小程序同步接口可能直接返回对象
  try {
    return JSON.parse(s);
  } catch (e) {
    return fallback;
  }
}

/** 序列化写入 */
export function save(key, val) {
  rawSet(KEY[key] || key, typeof val === 'string' ? val : JSON.stringify(val));
}

/** 清空全部进度（用户注销 / 重置） */
export function clearAll() {
  Object.keys(KEY).forEach((k) => rawSet(KEY[k], ''));
  memStoreCacheReset();
}

/* ---------- 进度数据结构与段位 ---------- */
import { RANKS } from '../data/ranks.js';
import { creditOf } from '../logic/exam.js';
import { courseOf, openCourses, DEFAULT_COURSE } from '../data/courses.js';
import { TRUE_COST } from '../data/true-unlock.js';
import { KE_DAILY, KE_COST } from '../logic/ke-quota.js';
import { TEST_OPEN, TEST_DAILY } from '../logic/test-open.js';
import { INCENSE_COST, incenseToday, incenseBought, buyIncenseState, lightIncense, INCENSE_MAX } from '../logic/incense-pay.js';
import { REP_COPY, ASK_COST, ASK_BUY_MAX, ASK_BUY_WORDS } from '../data/rep-price.js';

let cache = null;

/** 值房战绩的空壳（每门课一份，字段与八字 p.duty 同构） */
function dutyShape() {
  return { floor: 0, best: 0, lastDate: '', used: 0, clears: 0, runs: 0, gained: 0 };
}

/** 存档兜底补全（纯函数，Node 里可直测；老存档进来自动补齐新字段，绝不丢旧值） */
export function ensure(x) {
  const p = x && typeof x === 'object' ? x : {};
  if (!Array.isArray(p.done)) p.done = [];
  if (typeof p.rep !== 'number') p.rep = p.done.length * 10;
  if (!p.lesson || typeof p.lesson !== 'object') p.lesson = {};
  // 【多课程化 · 2026-10-01】八字课进度继续用 p.lesson（历史字段，勿动结构）；
  // 第二门课起落在 p.lessonX[课程id]，同构扁平对象。老存档没有这个键，ensure 时补上空壳。
  if (!p.lessonX || typeof p.lessonX !== 'object') p.lessonX = {};
  if (!Array.isArray(p.tre)) p.tre = [];
  if (!p.seen || typeof p.seen !== 'object') p.seen = {};
  // 值房当班·当差战绩（走动 prog 一起云备份，不另开存储键）
  // floor＝当前塔层（跨日保留）；best＝最高层；lastDate/used＝每日次数重置；clears＝通关局数；gained＝累计官声
  if (!p.duty || typeof p.duty !== 'object') p.duty = {};
  if (typeof p.duty.floor !== 'number') p.duty.floor = 0;
  if (typeof p.duty.best !== 'number') p.duty.best = 0;
  if (typeof p.duty.lastDate !== 'string') p.duty.lastDate = '';
  if (typeof p.duty.used !== 'number') p.duty.used = 0;
  if (typeof p.duty.clears !== 'number') p.duty.clears = 0;
  if (typeof p.duty.runs !== 'number') p.duty.runs = 0;
  if (typeof p.duty.gained !== 'number') p.duty.gained = 0;
  // 考选（章节 Boss）记录：{ 章节号: { tries, passed, best } }，同样随 prog 云备份
  if (!p.exams || typeof p.exams !== 'object') p.exams = {};
  /* 【多课程化 · 2026-10-02】考选与值房的战绩也要按课程分账：
   * 八字继续用 p.exams / p.duty（历史字段，老档不受影响）；
   * 第二门课起落在 p.examsX[课程id] / p.dutyX[课程id]，字段同构。
   * 老存档没有这两个键，ensure 时补空壳，绝不丢旧值。 */
  if (!p.examsX || typeof p.examsX !== 'object') p.examsX = {};
  if (!p.dutyX || typeof p.dutyX !== 'object') p.dutyX = {};
  /* 【2026-10-02】最近学的课。
   * 存在理由：府邸「书院」一级目录的考选 / 值房入口不带课程参数（那里没有课程上下文），
   * 而课下那两个快捷入口已按主人意思撤掉。没有这个记忆，六壬学生从一级目录点进去
   * 拿的是八字卷——页面顶部虽有切换，但第一眼就考错了课。 */
  if (typeof p.lastCourse !== 'string') p.lastCourse = '';
  /* 【2026-10-02】盘中真意的解锁记录 { at, cost }。按人记，不按盘记——
   * 换过一次就一直在，换个盘重排也不用再付一次。老存档没有这个键 → 未解锁。 */
  if (!p.trueUnlock || typeof p.trueUnlock !== 'object') p.trueUnlock = {};
  /* 【2026-10-02】六壬起课每日次数 { date, xiao, da }。跨日自动清零（读的时候判日期）。 */
  if (!p.keQ || typeof p.keQ !== 'object') p.keQ = { date: '', xiao: 0, da: 0 };
  return p;
}

/* ---------- 六壬起课 · 每日次数与官声解锁 ----------
 * 口径见 src/logic/ke-quota.js 顶部注释：只计「起一课」的动作，页面里调把手不计数。 */
function keBox() {
  const p = prog();
  const q = p.keQ;
  const t = todayStr();
  if (q.date !== t) { q.date = t; q.xiao = 0; q.da = 0; }
  if (typeof q.xiao !== 'number') q.xiao = 0;
  if (typeof q.da !== 'number') q.da = 0;
  return q;
}

/** 今日起课额度（kind: 'xiao' | 'da'） */
export function keStat(kind) {
  // 测试期全开（见 logic/test-open.js）：直接报「额度很多」，且**不落盘**——
  // 关掉开关后账上仍是干净的真实数据，不会留下 999 次的脏记录。
  if (TEST_OPEN) return { kind: kind === 'da' ? 'da' : 'xiao', date: '', used: 0, limit: TEST_DAILY, left: TEST_DAILY, free: true };
  const k = kind === 'da' ? 'da' : 'xiao';
  const q = keBox();
  const limit = Number(KE_DAILY[k]) || 0;
  const used = q[k] || 0;
  return { kind: k, date: q.date, used: used, limit: limit, left: Math.max(0, limit - used), free: used < limit };
}

/**
 * 起一课，计一次。
 * @param {'xiao'|'da'} kind
 * @param {boolean} [pay] true = 免费次数用完后仍要起，改用官声换（默认 false：只走免费额度）
 * @returns {{ok:boolean, paid:number, lack:number, q:object}}
 *   ok=false 且 lack>0 → 官声也不够；ok=false 且 lack=0 → 只是免费次数用完、可以换。
 */
export function keTake(kind, pay) {
  // 测试期全开：一律放行、不扣官声、不记账（见 logic/test-open.js）
  if (TEST_OPEN) return { ok: true, paid: 0, lack: 0, q: keStat(kind) };
  const k = kind === 'da' ? 'da' : 'xiao';
  const q = keBox();
  const limit = Number(KE_DAILY[k]) || 0;
  if ((q[k] || 0) < limit) {
    q[k] = (q[k] || 0) + 1;
    saveProg();
    return { ok: true, paid: 0, lack: 0, q: keStat(k) };
  }
  const st = keStat(k);
  if (!pay) return { ok: false, paid: 0, lack: 0, q: st };
  const rep = repTotal();
  const cost = Number(KE_COST) || 10;
  if (rep < cost) return { ok: false, paid: 0, lack: cost - rep, q: st };
  addCredit(-cost);
  q[k] = (q[k] || 0) + 1;
  saveProg();
  return { ok: true, paid: cost, lack: 0, q: keStat(k) };
}

/** 盘中真意是否已用官声换开（十章全开） */
export function trueUnlocked() {
  // 测试期全开：直接算作已换开（见 logic/test-open.js）
  if (TEST_OPEN) return true;
  return !!(prog().trueUnlock && prog().trueUnlock.at);
}

/**
 * 以官声换开盘中真意十章。官声不够则不动账。
 * @param {number} [cost] 默认取 TRUE_COST
 * @returns {{ok:boolean, paid:number, lack:number, already:boolean}}
 */
export function unlockTruesight(cost) {
  // 测试期全开：不扣官声、不落账（见 logic/test-open.js）
  if (TEST_OPEN) return { ok: true, paid: 0, lack: 0, already: false };
  const c = Number(cost) > 0 ? Number(cost) : TRUE_COST;
  if (trueUnlocked()) return { ok: true, paid: 0, lack: 0, already: true };
  const rep = repTotal();
  if (rep < c) return { ok: false, paid: 0, lack: c - rep, already: false };
  addCredit(-c);
  prog().trueUnlock = { at: todayStr(), cost: c };
  saveProg();
  return { ok: true, paid: c, lack: 0, already: false };
}

/* ---------- 本命神 · 香火：免费三炷 + 以官声续炷（2026-10-03 新开的消耗点） ----------
 * ⚠️ 免费那三炷的行为由 logic/chart-view.js 的 lightIncense 负责，语义未改（verify-incense 守着）。
 *    本层只负责「超额之后要不要收官声」。 */

/** 今日香火总账：不动钱不写盘，只给页面读着看的快照 */
export function incenseStat(today) {
  const d = today || todayStr();
  const raw = load('incense', null);
  const st = raw && typeof raw === 'object' ? raw : null;
  const n = incenseToday(st, d).n;
  const b = incenseBought(st, d);
  return { date: d, n, b, total: n + b };
}

/**
 * 上一炷香。免费三炷照旧；三炷之后每炷付 INCENSE_COST 官声，每天最多再续 INCENSE_BUY_MAX 炷。
 * @param {boolean} [pay] true = 这次同意付官声。false = 只探路（页面拿去弹确认）。
 * @returns {{ok, lit, paid, lack, need, cost, full, word, stat}}
 *   need=true  ← 免费额度没了、还能续，页面据此问「要不要以 N 官声再敬一炷」
 *   full=true  ← 今天六炷全满
 *   lack>0     ← 官声不够，账上一分未动
 */
export function incenseTake(pay) {
  const d = todayStr();
  const raw = load('incense', null);
  const st = raw && typeof raw === 'object' ? raw : null;

  // ① 还有免费额度：照旧点上，不收钱（老行为由 verify-incense 断言守着，别改成收钱）
  if (incenseToday(st, d).n < INCENSE_MAX) {
    const r = lightIncense(st, d);
    if (r.lit) save('incense', r.state);
    return { ok: true, lit: !!r.lit, paid: 0, lack: 0, need: false, cost: 0, full: false, word: r.word, stat: incenseStat(d) };
  }

  // ② 免费额度已尽：先看今天还能不能续
  const nx = buyIncenseState(st, d);
  if (!nx.ok && nx.why === 'full') {
    return { ok: false, lit: false, paid: 0, lack: 0, need: false, cost: 0, full: true, word: nx.word, stat: incenseStat(d) };
  }

  // ③ 能续但还没付账 → 把「要不要付」抛回给页面决定
  if (!pay) {
    return { ok: false, lit: false, paid: 0, lack: 0, need: true, cost: INCENSE_COST, full: false, word: '', stat: incenseStat(d) };
  }

  // ④ 真付账：官声不够就一分不动
  const rep = repTotal();
  if (!TEST_OPEN && rep < INCENSE_COST) {
    const lack = INCENSE_COST - rep;
    return { ok: false, lit: false, paid: 0, lack, need: true, cost: INCENSE_COST, full: false, word: REP_COPY.lack(lack), stat: incenseStat(d) };
  }
  if (!TEST_OPEN) addCredit(-INCENSE_COST);
  save('incense', nx.state);
  return { ok: true, lit: true, paid: INCENSE_COST, lack: 0, need: false, cost: INCENSE_COST, full: false, word: nx.word, stat: incenseStat(d) };
}

/* ---------- 问师父 · 续问：免费每日 10 问 + 以官声续问（2026-10-03 新开的消耗点） ----------
 * ⚠️ 零破坏铁律：免费那 10 问仍由 chart-view 的 askQuota / askConsume 管（verify 有断言）。
 *    本层只在「十问已尽」之后记一笔已续几次（tdca_ask 的 b 字段），老档无 b → 读 0。 */

/** 今日续问快照：今天已续几句、还能续几句。不写盘不动账 */
export function askBuyStat(today) {
  const d = today || todayStr();
  const raw = load('ask', null);
  const st = raw && typeof raw === 'object' ? raw : null;
  const b = st && st.date === d ? (Number(st.b) || 0) : 0; // 老档没有 b 字段 → 0（零破坏）
  return {
    date: d, bought: b, max: ASK_BUY_MAX, cost: ASK_COST,
    left: Math.max(0, ASK_BUY_MAX - b),
    canBuy: b < ASK_BUY_MAX,
  };
}

/**
 * 续问一问：免费额度用尽后，以官声换一句。
 * @param {boolean} [pay] true = 已同意付官声。false = 只探路（页面拿去弹确认）。
 * @returns {{ok, paid, lack, need, done, cost, word, stat}}
 *   need=true  ← 还能续，页面据此弹「要不要以 N 官声再问一句」
 *   done=true  ← 今日续问也已用完
 *   lack>0     ← 官声不够，账上一分未动
 */
export function askBuyTake(pay) {
  const d = todayStr();
  const s0 = askBuyStat(d);
  if (!s0.canBuy) {
    return { ok: false, paid: 0, lack: 0, need: false, done: true, cost: ASK_COST, word: ASK_BUY_WORDS.full, stat: s0 };
  }
  if (!pay) {
    return { ok: false, paid: 0, lack: 0, need: true, done: false, cost: ASK_COST, word: '', stat: s0 };
  }
  const rep = repTotal();
  if (!TEST_OPEN && rep < ASK_COST) {
    const lack = ASK_COST - rep;
    return { ok: false, paid: 0, lack, need: true, done: false, cost: ASK_COST, word: REP_COPY.lack(lack), stat: s0 };
  }
  if (!TEST_OPEN) addCredit(-ASK_COST);
  const raw = load('ask', null);
  const old = raw && typeof raw === 'object' ? raw : null;
  // ⚠️ 写回时必须保住免费计数 n：ask.vue 存的是 askConsume 产出的 {date,n}，
  //    这里若只写 {date,b} 会把 n 抹掉，免费额度会从 10 变回 10（白送十问）。
  save('ask', {
    date: d,
    n: old && old.date === d ? (Number(old.n) || 0) : 0,
    b: s0.bought + 1,
  });
  return { ok: true, paid: ASK_COST, lack: 0, need: false, done: false, cost: ASK_COST, word: ASK_BUY_WORDS.done(ASK_COST), stat: askBuyStat(d) };
}

/** 最近学的课（老存档没这个字段 → 回落默认课八字，零破坏） */
export function lastCourse() {
  const c = prog().lastCourse;
  if (!c) return DEFAULT_COURSE;
  return openCourses().some((x) => x.id === c) ? c : DEFAULT_COURSE;
}

/** 记下最近学的课（学本事页切课时写；只认已上线的课） */
export function setLastCourse(courseId) {
  const cid = courseId || DEFAULT_COURSE;
  if (!openCourses().some((x) => x.id === cid)) return;
  if (prog().lastCourse === cid) return;
  prog().lastCourse = cid;
  saveProg();
}

/** 某门课的考选账本（八字 → p.exams；其余 → p.examsX[课程id]） */
function examBox(courseId) {
  const p = prog();
  const cid = courseId || DEFAULT_COURSE;
  if (courseOf(cid).legacy) return p.exams;
  if (!p.examsX[cid] || typeof p.examsX[cid] !== 'object') p.examsX[cid] = {};
  return p.examsX[cid];
}

/** 某门课的值房战绩（八字 → p.duty；其余 → p.dutyX[课程id]），缺省自动补空壳 */
function dutyBox(courseId) {
  const p = prog();
  const cid = courseId || DEFAULT_COURSE;
  if (courseOf(cid).legacy) return p.duty;
  if (!p.dutyX[cid] || typeof p.dutyX[cid] !== 'object') p.dutyX[cid] = dutyShape();
  const d = p.dutyX[cid];
  if (typeof d.floor !== 'number') d.floor = 0;
  if (typeof d.best !== 'number') d.best = 0;
  if (typeof d.lastDate !== 'string') d.lastDate = '';
  if (typeof d.used !== 'number') d.used = 0;
  if (typeof d.clears !== 'number') d.clears = 0;
  if (typeof d.runs !== 'number') d.runs = 0;
  if (typeof d.gained !== 'number') d.gained = 0;
  return d;
}

function memStoreCacheReset() {
  cache = null;
}

/** 取进度对象（单例缓存） */
export function prog() {
  if (!cache) cache = ensure(load('prog', null));
  return cache;
}

export function saveProg() {
  save('prog', prog());
}

/** 声望总额 */
export function repTotal() {
  return prog().rep || 0;
}

export function rankIdx(rep) {
  let i = 0;
  for (let k = 0; k < RANKS.length - 1; k++) if (rep >= RANKS[k].need) i = k;
  return i;
}

export function rankOf(rep) {
  return RANKS[rankIdx(rep)];
}

/** 下一级段位（最高级不再递进） */
export function nextRank(rep) {
  return RANKS[Math.min(RANKS.length - 2, rankIdx(rep) + 1)];
}

/** 加声望：仅在真正晋秩时提示 */
export function addRep(n) {
  const p = prog();
  const before = repTotal();
  const after = before + n;
  p.rep = after;
  saveProg();
  const bi = rankIdx(before);
  const ai = rankIdx(after);
  return { up: ai > bi, from: RANKS[bi].n, to: RANKS[ai].n, rep: after };
}

/* ---------- 官声：等级的唯一数值（v2 方案 §二） ----------
 * rep 就是官声的总账（存储键沿用，老档不受影响）。
 * 日后值房改成「允许倒扣」时，负值也从 addCredit 这个口子走，别处不碰。
 */
export function creditTotal() {
  return repTotal();
}

/** 发放官声（n 可为负——值房倒扣用） */
export function addCredit(n) {
  return addRep(n);
}

/* ---------- 考选 · 章节 Boss ---------- */
export function exams(courseId) {
  return examBox(courseId);
}

/** 某一章的考选记录 */
export function examStat(hall, courseId) {
  const r = examBox(courseId)[hall];
  return { tries: (r && r.tries) || 0, passed: !!(r && r.passed), best: (r && r.best) || 0 };
}

/**
 * 记一场考选，并按「首次 50 / 二次 20 / 三次起 10」发官声
 * @param {number} hall 章节号 0/1/2
 * @param {{right:number,total:number,passed:boolean}} res gradeExam 的结果
 * @returns {{gain:number, tries:number, passed:boolean, best:number, firstPass:boolean}}
 */
export function addExam(hall, res, courseId) {
  const box = examBox(courseId);
  const old = box[hall] || { tries: 0, passed: false, best: 0, cd: '' };
  const before = examStat(hall, courseId);
  const tries = (old.tries || 0) + 1;
  const passed = !!res.passed || !!old.passed;
  const best = Math.max(old.best || 0, res.right || 0);
  const firstPass = !!res.passed && !before.passed;
  /* 【2026-10-02】同一章、同一天只发一次官声（重考照考、进度照记，只是不再发钱）。
   * 存在理由：官声能换解盘之后，考选重考就成了印钞机——第三次起固定 10 官声、
   * 无每日上限，刷二十题换十点再去换解盘，系统自己把自己刷崩。
   * 口径与值房一致（按日计）：当日已发过 → gain = 0，但 tries/best/passed 照常更新。 */
  const today = todayStr();
  const paidToday = old.cd === today;
  const gain = res.passed && !paidToday ? creditOf(tries) : 0;
  const dayDone = !!res.passed && paidToday;
  box[hall] = { tries: tries, passed: passed, best: best, cd: gain ? today : (old.cd || '') };
  if (gain) addCredit(gain);
  saveProg();
  return { gain: gain, tries: tries, passed: passed, best: best, firstPass: firstPass, dayDone: dayDone };
}

/** 已通课程数（三十六课） */
export function lessonDoneN() {
  return Object.keys(prog().lesson || {}).length;
}

/* ---------- 值房当班 · 当差 ---------- */
import { dailyCap as dutyDailyCapRaw, creditForFloor } from '../logic/duty.js';

/** 今日日期串 YYYY-MM-DD（用于每日次数重置） */
export function todayStr() {
  const d = new Date();
  const p2 = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
}

/** 读值房战绩（floor/best/lastDate/used/clears/runs/gained）；按课程分账 */
export function dutyStat(courseId) {
  return dutyBox(courseId);
}

/** 每日次数上限：随官声（段位）放宽；基础 3、每 200 官声 +1、封顶 6 */
export function dutyDailyCap() {
  return dutyDailyCapRaw(repTotal());
}

/** 今日已用次数（跨日自动重置）；按课程分账 */
export function dutyDailyUsed(courseId) {
  const d = dutyBox(courseId);
  const t = todayStr();
  if (d.lastDate !== t) { d.used = 0; d.lastDate = t; saveProg(); }
  return d.used || 0;
}

/** 今日剩余次数 */
export function dutyDailyLeft(courseId) {
  return Math.max(0, dutyDailyCap() - dutyDailyUsed(courseId));
}

/** 记一局值房：
 *  res = { allCorrect, right, total }（gradeRun 的结果）
 *  全对 → 发当层官声、塔层 +1、扣一次当日次数；失败不扣次数、不计官声、层不变（可再战）。
 *  返回 {gain, floorUp, newFloor, best, left}
 */
export function addDuty(res, courseId) {
  if (!res) return { gain: 0, floorUp: false, newFloor: 0, best: 0, left: 0 };
  const d = dutyBox(courseId);
  const t = todayStr();
  if (d.lastDate !== t) { d.used = 0; d.lastDate = t; }
  d.runs = (d.runs || 0) + 1;
  let gain = 0, floorUp = false;
  if (res.allCorrect) {
    d.used = (d.used || 0) + 1;     // 2026-09-29 主人定：每成功通过一次，计数才减一；失败不扣
    gain = creditForFloor(d.floor);   // 按「刚通过的这一层」发官声
    addCredit(gain);
    d.gained = (d.gained || 0) + gain;
    d.clears = (d.clears || 0) + 1;
    d.floor = (d.floor || 0) + 1;
    floorUp = true;
  }
  d.best = Math.max(d.best || 0, d.floor);
  saveProg();
  return {
    gain: gain,
    floorUp: floorUp,
    newFloor: d.floor,
    best: d.best,
    left: Math.max(0, dutyDailyCap() - d.used),
  };
}

/** 重置内存缓存（测试用） */
export function resetCache() {
  memStoreCacheReset();
}

export const STORAGE_KEY = KEY;
export default { load, save, clearAll, prog, saveProg, lastCourse, setLastCourse, trueUnlocked, unlockTruesight, incenseStat, incenseTake, askBuyStat, askBuyTake, keStat, keTake, creditTotal, addCredit, exams, examStat, addExam, repTotal, rankIdx, rankOf, nextRank, addRep, lessonDoneN, todayStr, dutyStat, dutyDailyCap, dutyDailyUsed, dutyDailyLeft, addDuty, resetCache, STORAGE_KEY };
