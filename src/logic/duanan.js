// 《六壬断案》案卷阁 · 索引与课式层
// ---------------------------------------------------------------------------
// 收录口径（tools/gen-duanan-cases.mjs）：以原书「日干支 + 月将 + 占时」喂引擎，
//   排出的三传须与原书完全一致才收 —— 所以学生照案自排，排得出邵彦和那一课。
//
// 三条铁律：
//   ① 本层**只陈列课式**（四课、三传、天地盘、课体名），不复述原书断语，不替主人下结论；
//      原书断语多涉吉凶与人事，那是古籍原文，不是我们该替它说的话。
//   ② 原书 keti 数组里混有 26 条校勘批注（某人姓名、某年生辰、某人几岁一类），
//      全是他人姓名、生辰、年龄 —— 一律**不展示**，只诚实标一句「涉生辰姓名，此处不录」。
//      ⚠️ 这些批注原文不要抄进本文件（注释里也别写全），verify-duanan 会扫页面是否漏出。
//   ③ 每案现算一次课式并与原书三传对账（match）。哪天引擎改坏了，match 会当场翻假。
//
// 课体名不释义：案卷阁只认课体名做索引，释义归课程层（liuren-da-copy.js KE_TI）。
//   宁可留白，不在这里编造古籍没说的话。

import { DUANAN_CASES, DUANAN_SRC } from '../data/liuren-duanan-cases.js';
import { qiKeDa } from './liuren-da.js';
import { KE_TI } from '../data/liuren-da-copy.js';
import { ZHI, GAN, TIAN_JIANG } from '../data/liuren-da-base.js';

/** 十二宫取模（与引擎同一写法，别写成负数取模） */
function m12(n) { return ((n % 12) + 12) % 12; }

/* ---------- 课体名归并与排除 ---------- */

/** 异体 / 别写 → 规范名（原书用字各异，索引时归到一处，案卡上仍显示原字） */
const KT_ALIAS = {
  渉害: '涉害', 渉三渊: '涉三渊',
  反吟: '返吟',
  昂星: '昴星',
  重审课: '重审',
  井栏射: '井栏',
};

/** 误入 keti 数组的非课体短语（都是原书批注，不是课体名） */
const KT_NOT = ['占官职', '占终身', '未交春', '戊申年占', '天鬼；正月在酉'];

/** 判定：是不是课体名（二字到四字的纯中文，且不在排除表里） */
function isKeTiName(t) {
  if (!t) return false;
  if (KT_NOT.indexOf(t) >= 0) return false;
  return t.length >= 2 && t.length <= 4 && /^[一-龥]+$/.test(t);
}

/** 规范名（用于索引归并） */
export function ktNorm(t) {
  return KT_ALIAS[t] || t;
}

/**
 * 按案号取案。案号在原书里是「01」「07」「222」这种定长串，
 * 但从 URL / 页码传进来的常是数字 1 —— 一律按数值对，免得 1 取不到 01。
 */
export function findCase(no) {
  const s = String(no === undefined || no === null ? '' : no).trim();
  if (!s) return null;
  // ① 先按 key 精确匹配（撞号案要能各自翻到）
  const byKey = CASE_LIST.filter((c) => c.key === s)[0];
  if (byKey) return byKey;
  // ② 再按原书案号匹配：撞号时落第一条
  const byNo = CASE_LIST.filter((c) => String(c.no) === s)[0];
  if (byNo) return byNo;
  const n = Number(s);
  if (!isNaN(n)) {
    const byNum = CASE_LIST.filter((c) => Number(c.no) === n)[0];
    if (byNum) return byNum;
  }
  return null;
}

/* ---------- 统计与索引 ---------- */

/* ---------- 案卷清单（带唯一 key） ---------- */
// ⚠️ 原书有撞号：案 141 名下有两课（丁酉日申将未时 / 甲寅日巳将亥时），两条都是真案。
//    古籍的编号不能改，所以另起一个 key 做唯一标识（撞号者 key = 案号-序号）。
//    早年若只用案号当 key，第二条永远翻不到 —— 案卷阁会平白少一案。
const CNT = {};
(DUANAN_CASES || []).forEach((c) => { const k = String(c.no); CNT[k] = (CNT[k] || 0) + 1; });
const SEQ = {};
export const CASE_LIST = (DUANAN_CASES || []).map((c) => {
  const k = String(c.no);
  SEQ[k] = (SEQ[k] || 0) + 1;
  const seq = SEQ[k];
  const cnt = CNT[k] || 1;
  return Object.assign({}, c, {
    key: cnt > 1 ? k + '-' + seq : k,
    seq: seq,
    cnt: cnt,
    label: cnt > 1 ? (seq === 1 ? '之一' : '之二') : '',
  });
});

/** 案卷总数 */
export function caseTotal() {
  return (DUANAN_CASES || []).length;
}

/**
 * 天盘第 z 支上所乘的天将
 * 与 liuren-da-view.js 的 jiangOn 同一口径：贵人加的是天盘宫，故以 gui 起算，顺逆由临宫定。
 * @param {object} tj qiKeDa 返回的 tianJiang { gui, guiDi, shun, jiang }
 * @param {number} z 天盘支索引
 */
export function jiangOn(tj, z) {
  if (!tj) return '';
  const step = tj.shun ? m12(z - tj.gui) : m12(tj.gui - z);
  return TIAN_JIANG[step] || '';
}

/** 出处 */
export function caseSrc() {
  return DUANAN_SRC;
}

/** 课体榜：按案数降序，[{ name, n }] */
export function keTiIndex() {
  const m = {};
  (DUANAN_CASES || []).forEach((c) => {
    (c.keti || []).forEach((t) => {
      if (!isKeTiName(t)) return;
      const k = ktNorm(t);
      m[k] = (m[k] || 0) + 1;
    });
  });
  return Object.keys(m).map((k) => ({ name: k, n: m[k] })).sort((a, b) => b.n - a.n);
}

/** 九宗门榜：按案数降序，[{ name, n }]（剥掉「（伏吟有克）」这类后缀） */
export function zongIndex() {
  const m = {};
  (DUANAN_CASES || []).forEach((c) => {
    const k = zongBase(c.zong);
    if (!k) return;
    m[k] = (m[k] || 0) + 1;
  });
  return Object.keys(m).map((k) => ({ name: k, n: m[k] })).sort((a, b) => b.n - a.n);
}

/** 宗门名剥后缀：「重审（八专有克）」→「重审」 */
export function zongBase(s) {
  return String(s || '').replace(/（.*?）/g, '').trim();
}

/** 日干榜（十干全列，没有的显示 0） */
export function ganIndex() {
  const m = {};
  (DUANAN_CASES || []).forEach((c) => { m[c.gan] = (m[c.gan] || 0) + 1; });
  return GAN.map((g) => ({ name: g, n: m[g] || 0 })).sort((a, b) => b.n - a.n);
}

/* ---------- 检索 ---------- */

/**
 * 检索案卷
 * @param {object} o { q 搜索串, kt 课体, zong 宗门, gan 日干, sort 排序, page 页码(0起), size 每页 }
 * @returns {{ list: [], total: number }}
 */
export function filterCases(o) {
  const opt = o || {};
  const q = String(opt.q || '').trim();
  const kt = opt.kt ? ktNorm(opt.kt) : '';
  const zong = opt.zong || '';
  const gan = opt.gan || '';
  const size = opt.size || 30;
  const page = Math.max(0, Number(opt.page) || 0);

  // ⚠️ 用 CASE_LIST 而非原始数组：它带唯一 key，撞号的案 141 两条都能列出来、都翻得到
  let list = CASE_LIST.filter((c) => {
    if (gan && c.gan !== gan) return false;
    if (zong && zongBase(c.zong) !== zong) return false;
    if (kt) {
      const has = (c.keti || []).some((t) => isKeTiName(t) && ktNorm(t) === kt);
      if (!has) return false;
    }
    if (q) {
      const gz = c.gan + c.zhi;
      const chuan = (c.chu || '') + (c.zhong || '') + (c.mo || '');
      const hay = [c.no, gz, c.gan, c.zhi, c.yj, c.zs, chuan, c.zong, (c.keti || []).join('')].join(' ');
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });

  if (opt.sort === 'zong') {
    const ord = zongIndex().map((x) => x.name);
    list = list.slice().sort((a, b) => {
      const d = ord.indexOf(zongBase(a.zong)) - ord.indexOf(zongBase(b.zong));
      return d !== 0 ? d : (Number(a.no) - Number(b.no));
    });
  }
  const total = list.length;
  return { list: list.slice(page * size, page * size + size), total };
}

/* ---------- 单案课式 ---------- */

/**
 * 摊开一案：原书著录 + 引擎现算，两边对账
 * @param {string|number} no 案号
 * @returns {object|null}
 */
export function caseView(no) {
  const c = findCase(no);
  if (!c) return null;

  // 引擎现算：与原书同一套月将 / 占时
  let k = null;
  try {
    k = qiKeDa({ gan: c.gan, zhi: c.zhi, yueJiang: c.yj, zhanShi: c.zs });
  } catch (e) {
    k = null;
  }

  const chuan = k && k.chuan ? [k.chuan.chuName, k.chuan.zhongName, k.chuan.moName] : [];
  const doc = [c.chu, c.zhong, c.mo];
  // 对账：收录时已保证一致，这里再验一次（引擎若被改坏，此项立刻翻假）
  const match = chuan.length === 3 && chuan[0] === doc[0] && chuan[1] === doc[1] && chuan[2] === doc[2];

  const zong = zongBase(c.zong);
  const ktYi = KE_TI[zong] || null;

  // 四课 / 三传各乘哪一位将
  // ⚠️ 取将口径必须与起课页（liuren-da-view.js）完全一致：贵人加的是**天盘**宫，
  //    所以按天盘支起算（顺逆由临宫定），不是拿天盘支去当地盘宫索引 ——
  //    2026-10-02 首测就是这里少了「减盘差」，案卷页的将全错了一圈（巳乘朱雀 vs 巳乘玄武）。
  const tj = k ? k.tianJiang : null;
  const siKe = k ? k.siKe.map((s) => ({
    i: s.i, ben: s.ben, shang: s.shang, benIdx: s.benIdx, shangIdx: s.shangIdx,
    jiang: tj ? jiangOn(tj, s.shangIdx) : '',
  })) : [];
  const chuanJiang = (chuan.length === 3 && tj)
    ? doc.map((z) => jiangOn(tj, ZHI.indexOf(z)))
    : [];

  // 课体标签：原书原字，去重，排除非课体
  const keTi = [];
  (c.keti || []).forEach((t) => {
    if (!isKeTiName(t)) return;
    if (keTi.indexOf(t) >= 0) return;
    keTi.push(t);
  });

  // 批注只记条数，不落文字（涉他人姓名生辰，不录）
  const noteN = (c.keti || []).filter((t) => !isKeTiName(t)).length;

  return {
    no: c.no,
    key: c.key || String(c.no),
    label: c.label || '',
    gan: c.gan, zhi: c.zhi, yj: c.yj, zs: c.zs,
    dayGZ: c.gan + c.zhi,
    zong: c.zong,          // 原书宗门（含括号后缀）
    zongBase: zong,
    zongYi: ktYi ? ktYi.yi : '',
    zongJue: ktYi ? ktYi.jue : '',
    zongSrc: ktYi ? ktYi.src : '',
    chuanDoc: doc,
    chuan: chuan,
    match: match,
    siKe: siKe,
    chuanJiang: chuanJiang,
    tj: tj,                                   // { gui, guiDi, shun, jiang[12], day }
    guiRen: tj ? (tj.shun ? '顺布' : '逆布') : '',
    offset: k ? k.offset : 0,
    pan: k ? k.pan : [],
    keTi: keTi,
    noteN: noteN,
  };
}

/**
 * 天地盘：地盘十二宫 + 各宫上临何支
 * ⚠️ qiKeDa 的 pan 是**索引数组**（[5,6,7,...]），不是支名 ——
 *    直接渲染会打出「子上 11」这种数字（2026-10-02 案卷阁首测就中招）。
 */
export function panView(v) {
  if (!v || !v.pan || !v.pan.length) return [];
  // jiang 是地盘这一宫所乘之将（天将按地盘顺逆布，不是按天盘支取）
  return ZHI.map((z, i) => ({
    di: z,
    tian: ZHI[((v.pan[i] % 12) + 12) % 12] || '',
    jiang: v.tj ? jiangOn(v.tj, ((v.pan[i] % 12) + 12) % 12) : '',
  }));
}

/* ---------- 照案起课：把案面灌进起课页 ---------- */

/** 生成跳起课页的 query（案号一并带上，起课页好认是哪一案） */
export function keQueryOf(no) {
  const c = findCase(no);
  if (!c) return '';
  return 'from=case&no=' + encodeURIComponent(c.no) + '&key=' + encodeURIComponent(c.key || c.no)
    + '&gan=' + encodeURIComponent(c.gan)
    + '&zhi=' + encodeURIComponent(c.zhi)
    + '&yj=' + encodeURIComponent(c.yj)
    + '&zs=' + encodeURIComponent(c.zs);
}

export default {
  CASE_LIST, caseTotal, caseSrc, keTiIndex, zongIndex, ganIndex,
  filterCases, caseView, panView, keQueryOf, ktNorm, zongBase, findCase,
};
