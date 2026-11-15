// 六壬课 · 出题引擎（小六壬 12 课）
// ⚠️ 2026-11-15 过渡期：本引擎仍服务通行掌诀一系的课程题库，与起课页江氏一脉不同源。
// 显式标注见考选页 JS_COURSE_NOTE；本期不改题目内容，勿与江氏配表交叉引用。
// ---------------------------------------------------------------------------
// 【为什么单独一个文件】
// logic/quiz.js 是八字侧的出题引擎，它的 buildPool 对 hall===0 走 MENG_TAGS[课id-1]
// （八字蒙学堂配方）。六壬课的 id 也是 1–12，若复用那条分支会**抽到八字题**，
// 等于串味。故六壬单独走本文件，quiz.js 只加一行分支转发过来。
//
// 【主人红线 · 与八字侧同一条】
// 测验题必须经过真正推理判断，禁止照搬图表型（读盘即得）。
// 六壬的「推理」就是**自己数宫位**：给具体月/日/时让做题者顺数三步，
// 而不是问「六神第二个叫什么」。故本文件以 lrHour / lrDay / lrNum3 这类
// 需要动笔数的工厂为主，lrWx/lrJiang 这类纯记忆题压占比。
//
// 【题池规格】每课 ≥50 题（与八字侧一致），去重后不足则用六壬通用题补足，
// **绝不回落到八字侧的 fillPool**（那会掺进八字基础题）。

import { LIU_GODS, SHI_CHEN, LIUREN_SRC } from '../data/liuren-xiao.js';
import { qiKeByLunar, qiKeByNums } from './liuren.js';

/* ---------- 自带工具（不 import quiz.js，避免循环依赖） ---------- */
function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function mkOpts(pool, ans, n) {
  const o = [ans];
  const p = [];
  (pool || []).forEach((x) => { if (x !== ans && x != null && x !== '' && p.indexOf(x) < 0) p.push(x); });
  let guard = 0;
  while (o.length < n && p.length && guard++ < 200) { const x = rnd(p); if (o.indexOf(x) < 0) o.push(x); }
  return o.sort(() => Math.random() - 0.5);
}
function dedupeQ(arr) {
  const seen = {}, out = [];
  // 去重键只认题面 —— 带 ans 会放行「题面相同、答案不同」的题，
  // 学生抽到哪版决定对错（2026-10-02 在大六壬 daDuanAnKeti 上实测到：
  // 案74 同时产出「渉害」「见机」两版）。小六壬参数化题同理。
  arr.forEach((t) => { if (!t || !t.q) return; const s = t.q; if (seen[s]) return; seen[s] = 1; out.push(t); });
  return out;
}

const NAMES = LIU_GODS.map((g) => g.n);
const N = 6;
const MONTH_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '腊'];

/* ---------- 题工厂 ---------- */
const LR_QF = {
  /** 从某宫顺数 n 位（n 可超过 6，考验折余） */
  lrWalkN() {
    const from = ri(0, N - 1), step = ri(2, 14);
    const to = (((from % N) + (step - 1)) % N + N) % N;
    return {
      q: '从「' + LIU_GODS[from].n + '」起顺时针数 ' + step + ' 位，落在哪一宫？',
      opts: mkOpts(NAMES, LIU_GODS[to].n, 4), ans: LIU_GODS[to].n,
      hint: '起点占第一位，数到第六位时只走了五步。',
      exp: '由' + LIU_GODS[from].n + '数 ' + step + ' 位：折余后落在' + LIU_GODS[to].n + '。',
    };
  },
  /** 逆数（用来验算方向） */
  lrWalkBack() {
    const from = ri(0, N - 1), step = ri(2, 5);
    const to = (((from - step + 1) % N) + N) % N;
    return {
      q: '从「' + LIU_GODS[from].n + '」逆时针回数 ' + step + ' 位，落在哪一宫？',
      opts: mkOpts(NAMES, LIU_GODS[to].n, 4), ans: LIU_GODS[to].n,
      hint: '逆着走：前一宫、再前一宫。',
      exp: '由' + LIU_GODS[from].n + '逆数 ' + step + ' 位落在' + LIU_GODS[to].n + '。顺数用于起课，逆数用来验算。',
    };
  },
  /** 第一步：月份 → 落宫 */
  lrMonth() {
    const m = ri(1, 12);
    const r = qiKeByLunar(m, 1, 0);
    const to = r.steps[0].to;
    return {
      q: '农历' + MONTH_CN[m - 1] + '月起课，第一步落在哪一宫？',
      opts: mkOpts(NAMES, to, 4), ans: to,
      hint: '大安起正月，顺时针数到该月；超过六就折余。',
      exp: '由大安起正月数到' + MONTH_CN[m - 1] + '月，落' + to + '。',
    };
  },
  /** 第二步：月+日 → 日落宫 */
  lrDay() {
    const m = ri(1, 12), d = ri(1, 30);
    const r = qiKeByLunar(m, d, 0);
    const to = r.steps[1].to;
    return {
      q: '农历' + MONTH_CN[m - 1] + '月初' + (d === 10 ? '十' : d < 10 ? ' ' + ['一', '二', '三', '四', '五', '六', '七', '八', '九'][d - 1] : (d < 20 ? '十' + ['一', '二', '三', '四', '五', '六', '七', '八', '九'][d - 11] : ['二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'][d - 20])) + '起课，第二步落在哪一宫？',
      opts: mkOpts(NAMES, to, 4), ans: to,
      hint: '先数出月落哪一宫，再由此起初一数到该日。',
      exp: MONTH_CN[m - 1] + '月落' + r.steps[0].to + '；由其起初一数到' + d + '日，落' + to + '。',
    };
  },
  /** 第三步（完整起课）：月+日+时 → 所问之课 */
  lrHour() {
    const m = ri(1, 12), d = ri(1, 30), h = ri(0, 11);
    const r = qiKeByLunar(m, d, h);
    const dayCn = d <= 10 ? '初' + ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][d - 1]
      : d < 20 ? '十' + ['一', '二', '三', '四', '五', '六', '七', '八', '九'][d - 11]
        : ['二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'][d - 20];
    return {
      q: '农历' + MONTH_CN[m - 1] + '月' + dayCn + '，' + SHI_CHEN[h] + '时问事，所问之课落在哪一宫？',
      opts: mkOpts(NAMES, r.name, 4), ans: r.name,
      hint: '三步：月起 → 日起 → 时起，每步的落处是下一步的起点。',
      exp: '月起落' + r.steps[0].to + ' → 日起落' + r.steps[1].to + ' → 时起落' + r.name + '。',
    };
  },
  /** 只问第二步落处（给全月日时，考中间步骤） */
  lrStep2() {
    const m = ri(1, 12), d = ri(1, 30), h = ri(0, 11);
    const r = qiKeByLunar(m, d, h);
    const dayCn = d <= 10 ? '初' + ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][d - 1]
      : d < 20 ? '十' + ['一', '二', '三', '四', '五', '六', '七', '八', '九'][d - 11]
        : ['二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'][d - 20];
    return {
      q: '农历' + MONTH_CN[m - 1] + '月' + dayCn + '，' + SHI_CHEN[h] + '时问事。第二步（月上起日）落在哪一宫？',
      opts: mkOpts(NAMES, r.steps[1].to, 4), ans: r.steps[1].to,
      hint: '第二步的起点是第一步落下的那一宫，不是大安。',
      exp: '月起落' + r.steps[0].to + '；由其起初一数到该日，落' + r.steps[1].to + '。',
    };
  },
  /** 变通取数法：报三个数 */
  lrNum3() {
    const a = ri(1, 12), b = ri(1, 12), c = ri(1, 12);
    const r = qiKeByNums(a, b, c);
    return {
      q: '用变通取数法，报「' + a + '、' + b + '、' + c + '」三数，落在哪一宫？',
      opts: mkOpts(NAMES, r.name, 4), ans: r.name,
      hint: '与正统三步同构：大安起数第一数，再由落处数第二数、第三数。',
      exp: '第一数落' + r.steps[0].to + ' → 第二数落' + r.steps[1].to + ' → 第三数落' + r.name + '（变通法，非正统）。',
    };
  },
  /* ---- 属性类（记忆题，压占比，但用「给属性猜宫」的方式逼一步推理）---- */
  lrWx() {
    const g = rnd(LIU_GODS);
    return {
      q: '六神之中属「' + g.wx + '」行的是哪一宫？',
      opts: mkOpts(NAMES, g.n, 4), ans: g.n,
      hint: '把六宫的五行默一遍。',
      exp: g.n + '属' + g.wx + '，居' + g.pos + '，配' + g.jiang + '。',
    };
  },
  lrFang() {
    const g = rnd(LIU_GODS);
    return {
      q: '六神之中居「' + g.pos + '」的是哪一宫？',
      opts: mkOpts(NAMES, g.n, 4), ans: g.n,
      hint: '方位与五行是配套的。',
      exp: g.n + '居' + g.pos + '，属' + g.wx + '，配' + g.jiang + '。',
    };
  },
  lrJiang() {
    const g = rnd(LIU_GODS);
    return {
      q: '六神之中配「' + g.jiang + '」的是哪一宫？',
      opts: mkOpts(NAMES, g.n, 4), ans: g.n,
      hint: '想想这位神将居哪一方、属哪一行。',
      exp: g.n + '配' + g.jiang + '，属' + g.wx + '，居' + g.pos + '。',
    };
  },
  lrNum() {
    const g = rnd(LIU_GODS);
    return {
      q: '按本门应数，应「' + g.nums.join('、') + '」的是哪一宫？',
      opts: mkOpts(NAMES, g.n, 4), ans: g.n,
      hint: '有两宫共用同一组应数，认准它自己的那一组。',
      exp: g.n + '应' + g.nums.join('、') + '。应数作数字意象看，不作推算结论。',
    };
  },
  lrXiang() {
    const g = rnd(LIU_GODS);
    return {
      q: '三字诀作「' + g.xiang + '」的，是六神中哪一宫？',
      opts: mkOpts(NAMES, g.n, 4), ans: g.n,
      hint: '想想这一宫讲的是稳、慢、快、慎、和还是空。',
      exp: g.n + '三字诀作「' + g.xiang + '」——' + g.bai,
    };
  },
  lrDuan() {
    const g = rnd(LIU_GODS);
    return {
      q: '「' + g.yi.split('；')[0] + '」——这句宜忌说的是哪一宫？',
      opts: mkOpts(NAMES, g.n, 4), ans: g.n,
      hint: '从宜忌反推是哪一宫的节奏。',
      exp: g.n + '：' + g.yi + '（' + g.bai + '）',
    };
  },
  /** 跨维度两步推理：先认属性，再定宫 */
  lrPropCross() {
    const g = rnd(LIU_GODS);
    const mode = ri(0, 2);
    if (mode === 0) {
      return {
        q: '某宫属「' + g.wx + '」居「' + g.pos + '」，它是哪一宫？',
        opts: mkOpts(NAMES, g.n, 4), ans: g.n,
        hint: '两个线索交叉。',
        exp: '属' + g.wx + '且居' + g.pos + '者即' + g.n + '，配' + g.jiang + '。',
      };
    }
    if (mode === 1) {
      return {
        q: '某宫配「' + g.jiang + '」、三字诀作「' + g.xiang + '」，它是哪一宫？',
        opts: mkOpts(NAMES, g.n, 4), ans: g.n,
        hint: '配神与意象交叉。',
        exp: '配' + g.jiang + '、诀作「' + g.xiang + '」者即' + g.n + '。',
      };
    }
    return {
      q: '某宫属「' + g.wx + '」，且应「' + g.nums.join('、') + '」，它是哪一宫？',
      opts: mkOpts(NAMES, g.n, 4), ans: g.n,
      hint: '五行与应数交叉。',
      exp: '属' + g.wx + '且应' + g.nums.join('、') + '者即' + g.n + '。',
    };
  },
};

/** 源流题（第 1 课专用，模板固定，空间有限只取少量） */
const LR_SRC_Q = [
  { q: '太乙、遁甲、六壬合称什么？', opts: ['三式', '三易', '三垣', '三统'], ans: '三式' },
  { q: '「六壬」的壬，取自什么？', opts: ['五行始于水，举阴以起阳', '创始人姓氏', '六种壬水', '壬日开课'], ans: '五行始于水，举阴以起阳' },
  { q: '「六壬」的六，取自什么？', opts: ['举成以该生', '六位神仙', '数六遍', '排在第六'], ans: '举成以该生' },
  { q: '六壬至晚在什么时代已成型？', opts: ['汉代', '唐代', '宋代', '明代'], ans: '汉代' },
  { q: '《吴越春秋》所载六壬课例涉及哪两人？', opts: ['伍员与范蠡', '孙武与吴起', '张良与韩信', '管仲与鲍叔'], ans: '伍员与范蠡' },
  { q: '四库提要统计六壬书见于史志者：隋志几家？', opts: ['二家', '六家', '三十家', '八十三家'], ans: '二家' },
  { q: '四库提要统计六壬书见于史志者：宋志几家？', opts: ['三十家', '二家', '六家', '八十三家'], ans: '三十家' },
  { q: '大六壬的骨架由哪几样构成？', opts: ['天地盘与四课三传', '年月日时与十神', '九宫与八门', '二十八宿与七曜'], ans: '天地盘与四课三传' },
];

function srcQ(n) {
  const out = [];
  const arr = LR_SRC_Q.slice().sort(() => Math.random() - 0.5);
  for (let i = 0; i < arr.length && out.length < n; i++) {
    out.push({
      q: arr[i].q, opts: arr[i].opts.slice().sort(() => Math.random() - 0.5), ans: arr[i].ans,
      hint: '见本课卷轴知识点，条条挂四库提要原文。',
      exp: '源流见《四库全书总目·六壬大全提要》。' + LIUREN_SRC,
    });
  }
  return out;
}

/* ---------- 组卷配方（按课 id，合计 ≥50，推理类为主） ---------- */
const LIUREN_TAGS = [
  [['lrSrc', 8], ['lrWalkN', 14], ['lrWx', 8], ['lrFang', 6], ['lrJiang', 6], ['lrPropCross', 10]],
  [['lrWalkN', 20], ['lrWalkBack', 15], ['lrXiang', 15]],
  [['lrWalkN', 20], ['lrWalkBack', 15], ['lrDay', 15]],
  [['lrMonth', 14], ['lrWalkN', 12], ['lrDay', 12], ['lrHour', 12]],
  [['lrDay', 20], ['lrStep2', 18], ['lrHour', 12]],
  [['lrHour', 24], ['lrDay', 14], ['lrMonth', 12]],
  [['lrWx', 16], ['lrFang', 16], ['lrPropCross', 18]],
  [['lrJiang', 18], ['lrPropCross', 20], ['lrWx', 12]],
  [['lrXiang', 18], ['lrDuan', 16], ['lrHour', 16]],
  [['lrNum', 18], ['lrPropCross', 16], ['lrWalkN', 16]],
  [['lrNum3', 22], ['lrWx', 8], ['lrJiang', 6], ['lrPropCross', 14]],
  [['lrHour', 24], ['lrNum3', 10], ['lrDay', 8], ['lrMonth', 8]],
];

/** 通用补足池（配方跑完仍不足 50 时用，仍是六壬题，绝不掺八字） */
const LR_FILL = ['lrWalkN', 'lrHour', 'lrDay', 'lrPropCross', 'lrNum3', 'lrWalkBack', 'lrWx', 'lrJiang', 'lrXiang', 'lrNum', 'lrFang', 'lrStep2'];

function paramQ(key, n) {
  const out = [], seen = {};
  if (key === 'lrSrc') return srcQ(n);
  const f = LR_QF[key];
  if (!f) return out;
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    let t = null;
    try { t = f(); } catch (e) { t = null; }
    if (!t || !t.q || !t.opts || t.opts.indexOf(t.ans) < 0) continue;
    const s = t.q; // 只按题面去重（理由见 dedupeQ）
    if (seen[s]) continue;
    seen[s] = 1; out.push(t);
  }
  return out;
}

/**
 * 六壬课的组卷：手编题 + 参数化题，去重后 ≥50
 * @param {Object} c 课（含 id / ask）
 */
export function buildPoolLiuren(c) {
  const out = (c.ask || []).slice();
  (LIUREN_TAGS[c.id - 1] || LIUREN_TAGS[0]).forEach((t) => { out.push.apply(out, paramQ(t[0], t[1])); });
  let pool = dedupeQ(out);
  // 兜底：仍不足 50 就用六壬通用题补足（多跑几轮，随机数不同题干也不同）
  for (let round = 0; round < 8 && pool.length < 50; round++) {
    LR_FILL.forEach((k) => {
      if (pool.length >= 50) return;
      const have = {};
      pool.forEach((x) => { have[x.q + '||' + x.ans] = 1; });
      paramQ(k, 10).forEach((t) => {
        if (pool.length >= 50) return;
        if (!have[t.q + '||' + t.ans]) { have[t.q + '||' + t.ans] = 1; pool.push(t); }
      });
    });
  }
  return pool;
}

export { LR_QF, LIUREN_TAGS, dedupeQ as dedupeQLiuren };
export default { buildPoolLiuren, LR_QF, LIUREN_TAGS };
