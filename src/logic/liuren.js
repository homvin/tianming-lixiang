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
import { ASK_KINDS, ASK_TABLE, ASK_SRC, ASK_DISCLAIMER } from '../data/liuren-ask.js';
import { TRI_COMBO, TRI_SAME } from '../data/liuren-tri.js';
import { DEEP, DEEP_TIME } from '../data/liuren-deep.js';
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
    // 掌诀路线：起点大安(0) + 三步各落哪一宫。页面据此画出这一课在掌上走过的路。
    route: [0, a, b, c],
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
    route: [0, p1, p2, p3],
    steps: [
      { i: 1, from: '大安', to: LIU_GODS[p1].n, note: '第一数 ' + na },
      { i: 2, from: LIU_GODS[p1].n, to: LIU_GODS[p2].n, note: '第二数 ' + nb },
      { i: 3, from: LIU_GODS[p2].n, to: LIU_GODS[p3].n, note: '第三数 ' + nc },
    ],
  });
  r.biantong = true;
  return r;
}

/**
 * 一数反复法（民间变通）：只报一个数，自大安顺数到该数落一宫，
 * 再由该宫起、以同一数再顺数一遍，末宫为断。
 * ⚠️ 与「报三数」同属变通取法，不是月日时三盘，页面须一并标注 biantong。
 */
export function qiKeByOne(n) {
  const na = Math.abs(Number(n) || 1);
  const p1 = walk(0, na);
  const p2 = walk(p1, na);
  const r = build(p2, 'number', {
    nums: [na, na],
    route: [0, p1, p2],
    steps: [
      { i: 1, from: '大安', to: LIU_GODS[p1].n, note: '第一遍数 ' + na },
      { i: 2, from: LIU_GODS[p1].n, to: LIU_GODS[p2].n, note: '由落处再数 ' + na },
    ],
  });
  r.biantong = true;
  r.oneNum = true;
  return r;
}

/** 今日农历月/日（数字）。拿不到农历返回 null，调用方降级，绝不抛 */
export function lunarNumToday(d) {
  try {
    const lu = Lunar.fromDate(d || new Date());
    const m = lu.getMonth();
    return { m: Math.abs(m), d: lu.getDay(), leap: m < 0 };
  } catch (e) {
    return null;
  }
}

/**
 * 按时辰起课（正统起法）：农历月日取今日，时辰由用户自选。
 * 与「报三数」不同，这一条走的是月→日→时三盘，是本门正路。
 * @param {number} hourIdx 时辰序号 0=子 … 11=亥
 */
export function qiKeTodayByShichen(hourIdx) {
  const lu = lunarNumToday();
  const m = lu ? lu.m : 1;
  const d = lu ? lu.d : 1;
  const r = qiKeByLunar(m, d, hourIdx);
  r.picked = true;   // 页面据此显示「按时辰起课」，并说明月日取今日
  r.lunarNote = lu ? ('农历 ' + m + ' 月' + d + ' 日') : '农历月日未取到，按月一日一起课';
  return r;
}

/**
 * 十二科全局速览：同一课，各方向各给一句断。
 * 只做「看全局」的展示，不改变「一课只深读一个方向」的口径——
 * 速览文案即各科 duan（本就短），深读仍走 keAnswer。
 */
export function keOverview(ke) {
  if (!ke || !ke.god) return [];
  return (ASK_KINDS || []).map((k) => {
    const r = askRead(k.k, ke.god.k);
    return {
      k: k.k,
      n: k.n,
      sub: k.sub || '',
      duan: (r && r.duan) || '',
    };
  }).filter((x) => x.duan);
}

/* ==========================================================================
 * 自断训练：起课之后先让用户自己判「进 / 守」，再对照六宫本义
 * --------------------------------------------------------------------------
 * 这一层是「训练」不是「断课」：只给一个二选一的抓手，判完立刻给出对照，
 * 让用户从被动看读法变成先动一次脑筋。口径仍是节奏与分寸，不判成败。
 * 六宫本义取自各自的 duan 主调（大安不动、留连拖延、速喜趁早、
 * 赤口先处摩擦、小吉有人助、空亡暂缓），不另编断语。
 * ========================================================================== */

const LEAN = {
  daan: 'shou',
  liulian: 'shou',
  suxi: 'jin',
  chikou: 'shou',
  xiaoji: 'jin',
  kongwang: 'shou',
};

const LEAN_WHY = {
  daan: '大安主「不动」：照着原样走、别临时改主意，是这一课的正办。',
  liulian: '留连主「慢」：枝节还没理顺，缓一缓比抢一步稳。',
  suxi: '速喜主「快」：趁记得清、趁人还在，赶紧动手。',
  chikou: '赤口主「急」：先把摩擦处说开、把手上的纠纷处理掉，再谈往前推。',
  xiaoji: '小吉主「和」：有人在旁、问一句就有眉目，宜开口、宜结伴。',
  kongwang: '空亡主「暂缓」：这一轮多半推不动，先搁一搁、换个时候再来。',
};

/** 这一课偏「进」还是偏「守」：返回 { lean:'jin'|'shou', why } */
export function godLean(god) {
  if (!god) return null;
  const k = typeof god === 'string' ? god : god.k;
  const lean = LEAN[k];
  if (!lean) return null;
  return { lean, why: LEAN_WHY[k] || '' };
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

/* ==========================================================================
 * 问事分科：起课之后，按「问的是哪一类事」读这一课
 * --------------------------------------------------------------------------
 * 民间真正的使用方式是「先问事、后落宫」——同一宫，问找东西与问出门，读法不是一回事。
 * 少了这一层，起课页只能给一句放之四海皆准的套话（此前「回复比较简单」的根因）。
 *
 * ⚠️ 只讲这一段的行事节奏与宜/不宜，**不承诺结果、不判成败**。
 *    疾病与婚姻两科不设：主人红线是不做个体化健康结论，婚姻另有两人盘面对照。
 * ========================================================================== */

/** 六科清单（页面上的选择器照这个渲染） */
export function askKinds() {
  return ASK_KINDS || [];
}

/** 按 key 取一科；取不到返回 null（页面据此降级） */
export function askKindOf(k) {
  const s = String(k || '').trim();
  if (!s) return null;
  return (ASK_KINDS || []).filter((x) => x.k === s)[0] || null;
}

/** 取读法：askRead(科key, 六神key 或 宫索引)；没这一格返回 null */
export function askRead(kind, god) {
  const t = (ASK_TABLE || {})[String(kind || '')];
  if (!t) return null;
  let gk = '';
  if (typeof god === 'number') {
    const g = LIU_GODS[((god % N) + N) % N];
    gk = g ? g.k : '';
  } else {
    gk = String(god || '');
  }
  return t[gk] || null;
}

/**
 * 把「一课 + 一科」合成一份可直接渲染的答复。
 * @param {object} ke   qiKeBySolar / qiKeByNums 的返回
 * @param {string} kind 科 key（'' 或取不到 → 返回 null，页面退回本课断辞）
 */
export function keAnswer(ke, kind) {
  if (!ke || !ke.god) return null;
  const k = askKindOf(kind);
  if (!k) return null;
  const r = askRead(k.k, ke.god.k);
  if (!r) return null;
  return {
    kind: k.k,
    kindName: k.n,
    kindSub: k.sub,
    god: ke.god.n,
    godKey: ke.god.k,
    duan: r.duan || '',
    bai: r.bai || '',
    yi: r.yi || '',
    fang: r.fang || '',
    src: ASK_SRC,
    disclaimer: ASK_DISCLAIMER,
  };
}

/**
 * 三宫同参：报三数 / 月日时三盘，本就落出三宫（初、中、末）。
 * 民间正统讲法里三宫是「三传」——初传起、中传承、末传收，表示同一课在
 * 起手、中间、收尾三处的气象推移。本函数逐宫展开气象本义，选了科再叠加
 * 该科逐宫「主什么」（描述性 duan，不在此下宜忌指令），最后给一句中性串联，
 * 把初/中/末三宫的意象串成一条走势（趋势由三宫进/守分布驱动），真正"结合前两宫
 * 与末宫一并分析"，而非各讲各的、也非只取末宫。（宜/不宜的硬指令只在④-2
 * 落宫定论给一次，三宫只讲气象，不抢定论。）
 * @param {object} ke   qiKeByNums / qiKeBySolar 等返回的课体（含 route:[0,p1,p2,p3]）
 * @param {string} kind 选的方向 key；空则只看三宫本义
 */
export function keTriAnswer(ke, kind) {
  if (!ke || !ke.route || ke.route.length < 4) return { list: [], summary: '', brief: '', watch: '' };
  const idxs = ke.route.slice(1); // [p1, p2, p3] = 初 / 中 / 末
  const roles = ['初宫', '中宫', '末宫'];
  const k = askKindOf(kind);
  const list = idxs.map((gi, i) => {
    const g = LIU_GODS[((gi % N) + N) % N] || {};
    const ans = (k && g.k) ? askRead(k.k, g.k) : null;
    return {
      role: roles[i] || ('第' + (i + 1) + '宫'),
      n: g.n || '',
      xiang: g.xiang || '',
      duan: g.duan || '',
      key: g.k || '',
      // 只取科读法里「主什么」的描述（duan），不在此下宜忌指令，
      // 否则三宫各下一道「宜X不宜Y」，会与④-2 落宫定论打架、也自相矛盾。
      ans: ans ? { duan: ans.duan || '' } : null,
    };
  });
  const seg = list.map((t) => (t.n && t.xiang) ? (t.n + '·' + t.xiang) : (t.n || t.xiang || ''));
  let summary = '';
  let brief = '';
  let watch = '';
  if (seg.length === 3) {
    // 三宫合参：2026-11-13 起先查「组合串读表」（data/liuren-tri.js），把初/中/末
    // 连成一条因果叙事 + 一句纠偏——此前的串读只按进/守个数套四档模板，
    // 「赤口起、留连收」和「大安起、速喜收」只要进守数一样串出来就一样，
    // 宫与宫之间的语义没进数据（主人指出「回答不知所谓」的根因）。
    // 查表顺序：三宫全同 → 首尾组合；都未命中退回进守公式（防缺格，正常不触发）。
    const allSame = list[0].key && list[0].key === list[1].key && list[1].key === list[2].key;
    const combo = (allSame ? TRI_SAME[list[2].key] : null)
      || TRI_COMBO[list[0].key + '|' + list[2].key]
      || null;
    const leans = list.map((t) => godLean(t.key));
    const jin = leans.filter((l) => l && l.lean === 'jin').length;
    // 节奏与建议分开存：brief（答案卡一行）只带节奏，summary（深读）才带宜/不宜。
    const RHYTHM = ['全程偏守', '起手有势、中途转淡', '势头渐起、末段稍收', '一路上扬'];
    const ADVICE = ['宜从容图之、不宜催', '宜先易后稳、不宜催', '宜进中带稳、不宜冒进', '宜乘势而动、不宜拖'];
    // 命中组合表：brief 用串读的定调短语（「——」前半），summary 用整条串读，watch 单独给纠偏。
    const rhythm = combo ? String(combo.serial).split('——')[0] : (RHYTHM[jin] || RHYTHM[0]);
    brief = '初宫' + list[0].n + ' · 中宫' + list[1].n + ' · 末宫' + list[2].n + '——' + rhythm;
    summary = combo
      ? combo.serial
      : '三宫一路落来：初宫「' + seg[0] + '」、中宫「' + seg[1] + '」、末宫「' + seg[2]
        + '」。起手' + list[0].xiang + '、中途' + list[1].xiang + '、收尾' + list[2].xiang
        + '——' + rhythm + '，' + (ADVICE[jin] || ADVICE[0]) + '。';
    watch = combo ? (combo.watch || '') : '';
  }
  return { list, summary, brief, watch };
}

/**
 * 三传分位判断（程序化，不进数据层）：同一宫落在「起/中/末」不同位置，给一句干脆的
 * 判断，作为该段的「判断」；因果叙事仍走 liuren-deep.js 的 t（kind 特异）。写法只下
 * 节奏判断、不承诺结果；逐字避让禁词（不含「空亡/死/离/冲/散」等单字）。
 * 这样每段都是「判断 + 因果」两套，不把 72 格扩写成 216 条判断文案（易撞禁词、难维护）。
 */
const POS_JUDGE = {
  daan:     { qi: '底子稳，可照办', cheng: '一路顺，别节外生枝', zhong: '稳稳收，按部就班' },
  liulian:  { qi: '先别急，这事要磨', cheng: '缠住了，别催', zhong: '慢收，把日子放宽' },
  suxi:     { qi: '有势，趁早动', cheng: '趁热走，别拖', zhong: '快收，过了这阵要重来' },
  chikou:   { qi: '先处摩擦，别硬顶', cheng: '费嘴，话收着', zhong: '转机在说法，换个谈法' },
  xiaoji:   { qi: '有人帮，开口问', cheng: '借力走，省力', zhong: '合力成，拉上人' },
  kongwang: { qi: '先别动，条件没齐', cheng: '使不上劲，先等', zhong: '先搁，换时候再来' },
};

/** 总断：三传落定的进/守大势，按三宫进守个数（0 全守 … 3 全进）。 */
const ZONG_BY_JIN = [
  '三宫皆守，宜缓宜稳，这一步先别抢',
  '起手有势、末段收住，宜进中带稳',
  '势头渐起、收尾得力，可顺势而为',
  '一路上扬，宜乘势而动，别拖',
];

/**
 * 三传分科深读（2026-11-14 主人定调：要像外部回答那样——开头一句总断、每段带判断、
 * 末尾三条实操）：选了科以后，把三传逐宫拆开讲——起传看开局、中传看过程、终传看收尾，
 * 每段先给一句判断（POS_JUDGE，六宫×三位程序化）、再接「这一宫×这一科×这个位置」的
 * 因果叙事（数据在 liuren-deep.js），末尾给总断（三宫进守大势）+ 实操三条 + 应期。
 * 三宫同参（keTriAnswer）讲六宫本义与组合串读，两者一层讲气象、一层讲这件事，不重复。
 * 没选科、或缺任一格文案时返回 null（页面不渲染这张卡，降级到三宫同参）。
 * @param {object} ke   课体（含 route:[0,p1,p2,p3]）
 * @param {string} kind 选的方向 key
 */
export function keDeepAnswer(ke, kind) {
  const k = askKindOf(kind);
  if (!k || !ke || !ke.route || ke.route.length < 4) return null;
  const table = DEEP[k.k];
  if (!table) return null;
  const ROLES = ['起传', '中传', '终传'];
  const FIELDS = ['qi', 'cheng', 'zhong'];
  const idx = [1, 2, 3].map((i) => ((ke.route[i] % N) + N) % N);
  const keys = idx.map((i) => (LIU_GODS[i] || {}).k || '');
  const names = idx.map((i) => (LIU_GODS[i] || {}).n || '');
  const list = [];
  for (let i = 0; i < 3; i++) {
    const cell = table[keys[i]];
    const t = cell ? (cell[FIELDS[i]] || '') : '';
    if (!t) return null; // 缺格降级，页面不渲染
    const j = ((POS_JUDGE[keys[i]] || {})[FIELDS[i]]) || ''; // 该段判断
    list.push({ role: ROLES[i], god: names[i], key: keys[i], j, t });
  }
  // 总断：三宫进守大势（0 全守 … 3 全进）
  const leans = keys.map((key) => godLean(key));
  const jin = Math.max(0, Math.min(3, leans.filter((l) => l && l.lean === 'jin').length));
  const zong = ZONG_BY_JIN[jin] || ZONG_BY_JIN[0];
  // 实操三条：各宫在这一科的「宜」项（取分号前第一句），逐条可照做
  const steps = list.map((tt) => {
    const r = (ASK_TABLE[k.k] || {})[tt.key];
    const yi = r && r.yi ? String(r.yi).split(/[；;]/)[0].trim() : '';
    return yi ? (tt.role + '·' + tt.god + '：' + yi) : '';
  }).filter(Boolean);
  const timing = (DEEP_TIME[k.k] || {})[keys[2]] || '';
  return { kind: k.k, kindName: k.n, zong, list, steps, timing };
}

export default {
  qiKeByLunar, qiKeBySolar, qiKeByNums, qiKeByOne, qiKeTodayByShichen, lunarNumToday,
  godAt, zhiOf, LIU_GODS, QIKE_STEPS,
  askKinds, askKindOf, askRead, keAnswer, keOverview, godLean, keTriAnswer, keDeepAnswer,
};
