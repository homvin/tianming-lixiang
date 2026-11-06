// 命籍细盘的「视图模型」层：把 bazi 算出来的盘，排成页面上能直接铺的格子
// 主人注意：这里依旧零 UI、零 uni API —— 命令行 node 就能断言，不必开模拟器

import { GAN5, ZHI5, diShi as engDiShi, nayinOf as engNayinOf, computeChart, deepFields } from '../engine/esm/bazi.js';
import { Lunar } from '../engine/esm/lunar.js';
import CORPUS from '../data/corpus.js';
import { W5_TRADE, SS_FAMILY, FAMILY_TALENT, LEVEL_STYLE, W5_ENV, LEVEL_RHYTHM, W5_AVOID, CAREER_DAYUN } from '../data/career.js';
import { GAN_PERSONA, SS_PERSONA, PERSONA_LEVEL, SEASON_TONE, W5_CHARGE, W5_DRAIN } from '../data/personality.js';
import TRUE from '../data/truesight.js';
import HY from '../data/hepan-copy.js';
import ASK from '../data/ask-copy.js';
import ASKAI from '../data/ask-ai.js';
import ACC from '../data/ask-corpus.js';
import AGD from '../data/ask-guard.js';
import ASAFE from '../data/ask-safe.js';
import { TEST_OPEN } from './test-open.js'; // 测试期全开开关（见该文件，测完只改一处）
import { CITY_LIST, LUNAR_MONTHS } from '../data/constants.js';

/* 职业天赋数据的安全壳：mp 端模块顶层导出偶发拿不到（tenGod / report.js 之鉴），
 * 拿不到时对应块降级为空，不崩。口径由 verify-career 在 Node 端锁死。 */
const _W5T = W5_TRADE || {};
const _SSF = SS_FAMILY || {};
const _FT = FAMILY_TALENT || {};
const _LS = LEVEL_STYLE || {};
const _W5E = W5_ENV || {};
const _LR = LEVEL_RHYTHM || {};
const _WA = W5_AVOID || {};
const _CD = CAREER_DAYUN || {};

/* 十二长生与纳音：优先用引擎顶层函数，包安全壳——
 * mp 端引擎顶层导出偶发拿不到（tenGod 之鉴），拿不到时该格显示「—」降级，不崩。
 * 口径正确性由 verify-step3 在 Node 端对表锁死（Node 下引擎必然可用）。 */
const safeDiShi = (g, z) => { try { return (engDiShi && engDiShi(g, z)) || ''; } catch (e) { return ''; } };
/* 引擎 nayinOf(gz) 收完整干支字符串（如「丙午」） */
const safeNayin = (g, z) => {
  try { return (engNayinOf && engNayinOf(g + z)) || ''; } catch (e) { return ''; }
};

/* ---------- 十神：本地实现，不依赖引擎运行时导出 ----------
 * 缘由：mp 端打包产物里引擎的 ganShiShen/zhiShiShen 偶发拿不到
 * （toast 报「n.ganShiShen is not a function」），排盘却正常——
 * 模块加载时序问题。十神算法本身只有五行生克+阴阳，内置最稳。
 * verify-step3 会把它与引擎函数全量对表（10 天干 × 22 目标）兜住口径。 */
const TG_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const TG_YANG = { 甲: 1, 丙: 1, 戊: 1, 庚: 1, 壬: 1, 乙: 0, 丁: 0, 己: 0, 辛: 0, 癸: 0 };
const TG_SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const TG_KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

/** 日主 dm 对天干 g 的十神（与《三命通会》口径一致） */
export function tenGodGan(dm, g) {
  const a = TG_WX[dm];
  const b = TG_WX[g];
  if (!a || !b) return '';
  const same = TG_YANG[dm] === TG_YANG[g];
  if (a === b) return same ? '比肩' : '劫财';
  if (TG_SHENG[a] === b) return same ? '食神' : '伤官';
  if (TG_KE[a] === b) return same ? '偏财' : '正财';
  if (TG_KE[b] === a) return same ? '七杀' : '正官';
  if (TG_SHENG[b] === a) return same ? '偏印' : '正印';
  return '';
}

/** 日主 dm 对地支 z 的十神（取支之本气，与引擎 zhiShiShen 同口径） */
export function tenGodZhi(dm, z) {
  const hide = ZHI_HIDE[z];
  return hide && hide[0] ? tenGodGan(dm, hide[0][0] || hide[0]) : '';
}

/* ---------- 调色：五行各一色，与 H5 原型 W5 同口径 ---------- */
export const W5 = { 木: '#4a7c3f', 火: '#b3432b', 土: '#a2701f', 金: '#8c8c94', 水: '#34689c' };

/** 单个干/支的五行色 */
export function c5(ch) {
  return W5[GAN5[ch] || ZHI5[ch]] || '#3d3428';
}

/** 干或支的五行名，用于「甲木」「子水」这种小字 */
export function wx5(ch) {
  return GAN5[ch] || ZHI5[ch] || '';
}

/* ---------- 十神缩写：条带格子窄，写全称放不下 ---------- */
export const SS_AB = {
  比肩: '比', 劫财: '劫', 食神: '食', 伤官: '伤',
  正财: '财', 偏财: '才', 正官: '官', 七杀: '杀',
  正印: '印', 偏印: '枭',
};

/** 兜底藏干表：引擎没给 hide 时用（五行 occur 顺序同 H5 原型） */
export const ZHI_HIDE = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
  辰: ['戊', '乙', '癸'], 巳: ['丙', '庚', '戊'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};

/** 干支可能是字符串也可能是数组，统一成字符串 */
export function gzStr(gz) {
  return Array.isArray(gz) ? gz.join('') : String(gz || '');
}

function uniq(arr) {
  const out = [];
  (arr || []).forEach((x) => { if (x && out.indexOf(x) < 0) out.push(x); });
  return out;
}

/* ---------- 问真式基本排盘：四柱 × 十行 ---------- */

/**
 * 排盘表列数据。每一列 = 一柱；日柱的主星位置改显「元男/元女」，与原型口径一致。
 * @returns {{labels:string[], cols:Array, rowKeys:string[]}}
 */
/** 旬空（空亡）：甲子旬戌亥空、甲戌旬申酉空……
 *  公式：k = (支序 - 干序 + 12) % 12，旬首支即 k，空亡 = k+10、k+11 位之支。
 *  验锚：丙午 → k=4（甲辰旬）→ 寅卯空，与问真一致。 */
export function xunKong(gz) {
  const s = typeof gz === 'string' ? gz : gzStr(gz);
  const g = GAN_SEQ.indexOf(s[0]);
  const z = ZHI_SEQ.indexOf(s[1]);
  if (g < 0 || z < 0) return '—';
  const k = (z - g + 12) % 12;
  return ZHI_SEQ[(k + 10) % 12] + ZHI_SEQ[(k + 11) % 12];
}

export function proTable(chart) {
  const male = chart.gender === 1;
  const dg = chart.dayGan;
  const col = (label, key, g, z, ss, shaList) => ({
    label, key, day: false, ss,
    gz: g + z,
    hide: (ZHI_HIDE[z] || []).slice(),
    ssz: (ZHI_HIDE[z] || []).map((h) => tenGodGan(dg, h)),
    xk: xunKong(g + z),
    nayin: safeNayin(g, z) || '—',
    xingYun: safeDiShi(dg, z) || '—',
    ziZuo: safeDiShi(g, z) || '—',
    sha: uniq(shaList || []),
  });
  // 流年列：盘内锚点年（currentYear / currentYearGZ）
  const yn = chart.currentYearGZ || '';
  const lnRec = (chart.liunianSha || []).find((x) => x.year === chart.currentYear);
  const lnCol = yn ? col('流年', 'liunian', yn[0], yn[1], tenGodGan(dg, yn[0]), (lnRec && lnRec.sha) || []) : null;
  // 大运列：当前步
  const dy = (chart.dayun || [])[chart.currentIdx];
  const dgz = dy ? gzStr(dy.gz) : '';
  const dyRec = dgz ? (chart.dayunSha || []).find((d) => gzStr(d.gz) === dgz) : null;
  const dyCol = dgz ? col('大运', 'dayun', dgz[0], dgz[1], tenGodGan(dg, dgz[0]), (dyRec && dyRec.sha) || []) : null;
  const cols = [];
  if (lnCol) cols.push(lnCol);
  if (dyCol) cols.push(dyCol);
  (chart.pillars || []).forEach((p) => cols.push({
    label: p.label,
    key: p.key,
    day: p.key === 'day',
    ss: p.key === 'day' ? (male ? '元男' : '元女') : p.ss,
    gz: p.gz,
    hide: (p.hide && p.hide.length ? p.hide : ZHI_HIDE[p.gz[1]]) || [],
    ssz: Array.isArray(p.ssz) ? p.ssz : (p.ssz ? [p.ssz] : []),
    xk: p.xk || '—',
    nayin: p.nayin || '',
    xingYun: p.xingYun || '',
    ziZuo: p.ziZuo || '',
    sha: uniq(p.sha || []),
  }));
  return { cols };
}

/** 排盘表九行的定义顺序（UI 按此铺 grid；参照问真专业细盘，十神并入藏干行） */
export const PRO_ROWS = [
  { key: 'ss', lab: '主星' },
  { key: 'gan', lab: '天干' },
  { key: 'zhi', lab: '地支' },
  { key: 'hide', lab: '藏干' },
  { key: 'xingYun', lab: '星运' },
  { key: 'ziZuo', lab: '自坐' },
  { key: 'xk', lab: '空亡' },
  { key: 'nayin', lab: '纳音' },
  { key: 'sha', lab: '神煞' },
];

/**
 * 把表铺成 UI 能直接 v-for 的二维数组。
 * 每个格子的 shape：
 *   { t:'text', v }                      纯文本
 *   { t:'gz',   v, wx, c }               大字干支 + 五行小字
 *   { t:'hide', v:[{v,wx,c,ss}] }        藏干竖排，ss 为该藏干对日主的十神
 *   { t:'list', v:[字符串…], none:bool }  神煞，多值流式
 * @returns {Array<{lab:string, cells:Array}>}
 */
export function proRows(chart) {
  const { cols } = proTable(chart);
  const gzCell = (ch) => ({ t: 'gz', v: ch, wx: wx5(ch), c: c5(ch) });
  const hideCell = (h, ssz) => ({
    t: 'hide',
    v: (h || []).map((x, i) => ({ v: x, wx: wx5(x), c: c5(x), ss: (ssz && ssz[i]) || '' })),
  });
  const listCell = (arr) => (arr && arr.length ? { t: 'list', v: arr, none: false } : { t: 'list', v: [], none: true });
  return PRO_ROWS.map((row) => ({
    lab: row.lab,
    key: row.key,
    last: row.key === 'sha',
    cells: cols.map((c) => {
      switch (row.key) {
        case 'ss': return { t: 'text', v: c.ss };
        case 'gan': return gzCell(c.gz[0]);
        case 'zhi': return gzCell(c.gz[1]);
        case 'hide': return hideCell(c.hide, c.ssz);
        case 'xingYun': return { t: 'text', v: c.xingYun };
        case 'ziZuo': return { t: 'text', v: c.ziZuo };
        case 'xk': return { t: 'text', v: c.xk };
        case 'nayin': return { t: 'text', v: c.nayin };
        case 'sha': return listCell(c.sha);
        default: return { t: 'text', v: '' };
      }
    }),
  }));
}

/* ---------- 大运 / 流年横排条带 ---------- */

/**
 * @returns {{dayun:Array, liunian:Array, curAge:string, note:string}}
 *  dayun 每项 {year, age, gz, g, z, gss, zss, gc, zc, cur}
 *  liunian 每项 {year, gz, g, z, gss, zss, gc, zc, cur}
 */
export function yunStrip(chart, curYear) {
  const y = curYear || new Date().getFullYear();
  const qxArr = chart.dayunQixiang || [];
  const lnArr = chart.liunianNotes || [];
  const dayun = [];
  (chart.dayun || []).forEach((d, i) => {
    if (!d.gz || d.pre) return; // 起运前的空步不画
    const qx = qxArr[i] || null; // 与 chart.dayun 同序：dayunQixiangOf 按原数组顺序映射
    dayun.push({
      year: d.startYear,
      age: d.startAge + '–' + d.endAge + '岁',
      gz: gzStr(d.gz),
      g: d.gz[0], z: d.gz[1],
      gss: SS_AB[d.ssGan] || d.ssGan || '',
      zss: SS_AB[d.ssZhi] || d.ssZhi || '',
      gc: c5(d.gz[0]), zc: c5(d.gz[1]),
      cur: i === chart.currentIdx,
      tone: qx ? qx.tone : '',
      qxText: qx ? qx.text : '',
    });
  });
  const liunian = (chart.liunian || []).map((x, idx) => {
    const ln = lnArr[idx] || null; // 与 chart.liunian 同序：liunianJudge 按原数组顺序映射
    return {
      year: x.year,
      gz: gzStr(x.gz),
      g: x.gz[0], z: x.gz[1],
      gss: SS_AB[x.ssGan] || x.ssGan || '',
      zss: SS_AB[x.ssZhi] || x.ssZhi || '',
      gc: c5(x.gz[0]), zc: c5(x.gz[1]),
      cur: x.year === y,
      tone: ln ? ln.tone : '',
      good: ln ? ln.good : [],
      bad: ln ? ln.bad : [],
      rel: ln ? ln.rel : [],
    };
  });
  const dy = (chart.dayun || [])[chart.currentIdx];
  const note = dy && !dy.pre
    ? '当前行 ' + dy.startAge + '–' + dy.endAge + ' 岁大运（' + gzStr(dy.gz) + '）'
    : '';
  return { dayun, liunian, curYear: y, note };
}

/* ---------- 大运展开十年 / 流月（问真式联动） ---------- */

const GAN_SEQ = '甲乙丙丁戊己庚辛壬癸';
const ZHI_SEQ = '子丑寅卯辰巳午未申酉戌亥';
// 五虎遁：甲己→丙寅起，乙庚→戊，丙辛→庚，丁壬→壬，戊癸→甲
const WUHU = [2, 4, 6, 8, 0];
// 公历年里的十一节：立春…大雪，对应月支 寅…子（本干支年的丑月从下一年小寒起）
const JIE11 = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];

function ssAbbr(dg, g, z) {
  return {
    gss: SS_AB[tenGodGan(dg, g)] || '',
    zss: SS_AB[tenGodZhi(dg, z)] || '',
  };
}

/**
 * 展开某步大运的十年流年。流年干支跟公历年走（与引擎 liunian 同一 cycle），
 * 不跟大运干支走——以盘内 currentYear/currentYearGZ 为锚推算。
 * @param {object} chart 排盘结果
 * @param {object} d chart.dayun 里的原始一步（{gz, startYear,…}）
 * @returns {Array<{year, g, z, gc, zc, gss, zss}>}
 */
export function dayunYears(chart, d) {
  if (!d || !d.gz) return [];
  const dg = chart.dayGan;
  const anchorY = typeof chart.currentYear === 'number' ? chart.currentYear : null;
  const anchorGz = gzStr(chart.currentYearGZ || '');
  const hasAnchor = anchorY !== null && anchorGz.length === 2;
  const agi = hasAnchor ? GAN_SEQ.indexOf(anchorGz[0]) : 0;
  const azi = hasAnchor ? ZHI_SEQ.indexOf(anchorGz[1]) : 0;
  const out = [];
  for (let k = 0; k < 10; k++) {
    const year = d.startYear + k;
    let g;
    let z;
    if (hasAnchor) {
      const diff = year - anchorY;
      g = GAN_SEQ[(((agi + diff) % 10) + 10) % 10];
      z = ZHI_SEQ[(((azi + diff) % 12) + 12) % 12];
    } else {
      // 兜底：没有锚点时退回大运干支起推（不精确，但不断裂）
      const gz = gzStr(d.gz);
      g = GAN_SEQ[(GAN_SEQ.indexOf(gz[0]) + k) % 10];
      z = ZHI_SEQ[(ZHI_SEQ.indexOf(gz[1]) + k) % 12];
    }
    const ss = ssAbbr(dg, g, z);
    out.push({ year, g, z, gc: c5(g), zc: c5(z), gss: ss.gss, zss: ss.zss });
  }
  return out;
}

/**
 * 某年的流月：立春…大雪 十一节，月支从寅顺数，月干按五虎遁起。
 * 十二长生两行与 proTable 的四柱/大运/流年列同口径：
 *   xingYun（星运）＝日主落在本月地支的状态；ziZuo（自坐）＝本月天干坐本月地支的状态。
 * 两者都要走 safeDiShi 安全壳：mp 端引擎顶层导出偶发拿不到时该格降级为「—」，不崩整页。
 * 口径由 verify-step3 逐月与引擎 diShi 对表锁死。
 * @param {object} chart 排盘结果
 * @param {number} year 公历年
 * @param {string} yearGan 该年年干（用于五虎遁）
 * @returns {Array<{jie, md, g, z, gc, zc, gss, zss, xingYun, ziZuo}>}
 */
export function liuyue(chart, year, yearGan) {
  const dg = chart.dayGan;
  let table = null;
  try {
    table = Lunar.fromYmd(year, 1, 1).getJieQiTable();
  } catch (e) { /* 引擎失手就不显日期 */ }
  const base = WUHU[((GAN_SEQ.indexOf(yearGan) % 5) + 5) % 5];
  const out = [];
  for (let m = 0; m < JIE11.length; m++) {
    const solar = table ? table[JIE11[m]] : null;
    const g = GAN_SEQ[(base + m) % 10];
    const z = ZHI_SEQ[(2 + m) % 12];
    const ss = ssAbbr(dg, g, z);
    out.push({
      jie: JIE11[m],
      md: solar ? solar.getMonth() + '/' + solar.getDay() : '',
      g, z, gc: c5(g), zc: c5(z),
      gss: ss.gss, zss: ss.zss,
      xingYun: safeDiShi(dg, z) || '—',
      ziZuo: safeDiShi(g, z) || '—',
    });
  }
  return out;
}

/* ---------- 命籍抬头：性别、四柱、日主、旺衰、用神 ---------- */

export function chartMeta(chart) {
  const r = chart;
  const gz = r.dayGan;
  const dayP = (r.pillars || []).find((p) => p.key === 'day');
  const st = r.strength || {};
  const yg = r.yong || {};
  const toArr = (x) => (Array.isArray(x) ? x : x ? [x] : []);
  const xi = toArr(yg.xi);
  const ji = toArr(yg.ji);
  const yongWx = yg.yongWx || '';
  return {
    gong: r.gender === 1 ? '乾造' : '坤造',
    sunStr: r.sunStr || '',
    tstStr: r.tst && r.tst.tstStr ? r.tst.tstStr : '',
    dayGan: gz,
    dayWx: wx5(gz),
    dayNayin: (dayP && dayP.nayin) || '',
    level: st.level || '',
    yongWx,
    /* —— 旺衰三问明细（得令 / 得地 / 得势，各带白话与分值）——
     * 旧档重排失败时这三问会是 null：模板据 null 隐藏分值，不露「空 分」 */
    lingKey: st.ling ? st.ling.key : '',
    lingTxt: st.ling ? st.ling.txt : '',
    lingScore: st.ling ? st.ling.score : null,
    diDesc: st.di ? st.di.desc : '',
    diScore: st.di ? st.di.score : null,
    shiDesc: st.shi ? st.shi.desc : '',
    shiScore: st.shi ? st.shi.score : null,
    wangScore: st.score || 0,
    /* —— 喜用忌（三神分开，各配一句白话）—— */
    xi,
    ji,
    rootNote: yg.root ? yg.root.note : '',
    yongBai: '全盘的平衡点——最需要、也最该靠近的五行。',
    xiBai: xi.length ? '生「' + yongWx + '」的五行，与用神同向，是顺手的助力。' : '',
    jiBai: ji.length ? '克泄「' + yongWx + '」、把盘面拉偏的五行——环境里少靠近。' : '',
    shengxiao: r.shengxiao || '',
    yearGZ: gzStr(r.yearGZ),
    baihua: '你这人，内核偏「' + wx5(gz) + '」这一类（古人把人的质地分木火土金水五种，你偏' + wx5(gz) + '）；结合出生时节和身边同类的多少，整体算「' + st.level + '」。最该多靠近的是「' + yongWx + '」这类东西——这是你的「充电项」，不是要买什么去补，是多在养你的环境里待着。',
  };
}

/* ---------- 五行分布：供分享图「五行分布」条使用 ---------- */
/**
 * 按「天干本气 + 地支藏干（含中余气，与问真口径一致）」统计木火土金水个数与占比。
 * @returns {Array<{wx:string,n:number,pct:number}>} 固定顺序 木火土金水
 */
export function wxDist(chart) {
  const cnt = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const add = (ch) => {
    const w = wx5(ch);
    if (w && cnt[w] != null) cnt[w] += 1;
  };
  (chart.pillars || []).forEach((p) => {
    const gz = p.gz || '';
    const g = Array.isArray(gz) ? gz[0] : gz[0];
    const z = Array.isArray(gz) ? gz[1] : gz[1];
    if (g) add(g);
    const hide = (p.hide && p.hide.length ? p.hide : ZHI_HIDE[z] || []);
    hide.forEach((h) => add(Array.isArray(h) ? h[0] : h));
  });
  const total = Object.keys(cnt).reduce((a, k) => a + cnt[k], 0) || 1;
  return ['木', '火', '土', '金', '水'].map((w) => ({
    wx: w, n: cnt[w], pct: Math.round((cnt[w] / total) * 100),
  }));
}

/* ---------- 盘内神煞 · 原书释义 ---------- */

/**
 * 四柱 / 当前大运 / 当年流年 三组神煞，逐条配 CORPUS 原书文与白话。
 * 语料没收录的煞不硬凑（避免把名字摆上去却讲不出话）。
 * @returns {Array<{grp:string, color:string, items:Array}>}
 */
export function shaGroups(chart, curYear) {
  if (!chart || !Array.isArray(chart.pillars)) return [];
  const S = CORPUS.shashen || {};
  const y = curYear || new Date().getFullYear();
  const out = [];
  const mk = (s) => {
    const it = S[s];
    if (!it) return null;
    return { n: s, wen: it.wen || '', bai: it.bai || '', kou: it.kou || '', src: it.src || '' };
  };

  // 四柱
  const pillarSha = [];
  (chart.pillars || []).forEach((p) => (p.sha || []).forEach((s) => { if (pillarSha.indexOf(s) < 0) pillarSha.push(s); }));
  const pItems = pillarSha.map(mk).filter(Boolean);
  if (pItems.length) out.push({ grp: '四柱', color: '#5b7db1', items: pItems });

  // 当前大运
  const dy = (chart.dayun || [])[chart.currentIdx];
  const dyRec = dy && (chart.dayunSha || []).find((d) => gzStr(d.gz) === gzStr(dy.gz));
  const dyItems = uniq(dyRec && dyRec.sha).slice(0, 4).map(mk).filter(Boolean);
  if (dyItems.length && dy) {
    out.push({
      grp: '大运 ' + gzStr(dy.gz) + '（' + dy.startAge + '–' + dy.endAge + ' 岁）',
      color: '#b4552d', items: dyItems,
    });
  }

  // 当年流年
  const lnRec = (chart.liunianSha || []).find((x) => x.year === y);
  const lnItems = uniq(lnRec && lnRec.sha).slice(0, 4).map(mk).filter(Boolean);
  if (lnItems.length) out.push({ grp: y + ' 流年', color: '#6a9955', items: lnItems });

  return out;
}

/** 全盘去重后的神煞名（供首页/概览显示） */
export function allShaNames(chart) {
  return uniq((chart.pillars || []).reduce((a, p) => a.concat(p.sha || []), []));
}

/* ---------- 本命神：年支定守护神，日主五行入封号（与 H5 原型 godName 同口径） ---------- */

export const GUARD = {
  子: '真武大帝', 丑: '文财神比干', 寅: '元始天尊', 卯: '灵宝天尊',
  辰: '太上老君', 巳: '关圣帝君', 午: '雷声普化天尊', 未: '天官大帝',
  申: '文昌帝君', 酉: '武财神赵公明', 戌: '王灵官', 亥: '碧霞元君',
};
export const XIAOXI = {
  子: ['复', '一阳来复'], 丑: ['临', '二阳浸长'], 寅: ['泰', '三阳开泰'], 卯: ['大壮', '四阳壮盛'],
  辰: ['夬', '五阳决阴'], 巳: ['乾', '六阳纯刚'], 午: ['姤', '一阴始生'], 未: ['遁', '二阴浸长'],
  申: ['否', '三阴闭塞'], 酉: ['观', '四阴观风'], 戌: ['剥', '五阴剥落'], 亥: ['坤', '六阴纯顺'],
};
export const BEAST = {
  子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇',
  午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪',
};
/**
 * 十二消息卦爻线（自下而上，1=阳爻 0=阴爻）。
 * 依据：《周易》十二消息卦（复·临·泰·大壮·夬·乾 → 姤·遁·否·观·剥·坤），
 * 阳息自子月（复卦一阳）起逐月生长，至巳月纯乾；阴消自午月（姤卦一阴）起，至亥月纯坤。
 * 只与年支挂钩，与 XIAOXI 同口径 —— 供小程序端本命神卡的「卦印」手绘用。
 */
export const YAO = {
  子: [1, 0, 0, 0, 0, 0], 丑: [1, 1, 0, 0, 0, 0], 寅: [1, 1, 1, 0, 0, 0], 卯: [1, 1, 1, 1, 0, 0],
  辰: [1, 1, 1, 1, 1, 0], 巳: [1, 1, 1, 1, 1, 1], 午: [0, 1, 1, 1, 1, 1], 未: [0, 0, 1, 1, 1, 1],
  申: [0, 0, 0, 1, 1, 1], 酉: [0, 0, 0, 0, 1, 1], 戌: [0, 0, 0, 0, 0, 1], 亥: [0, 0, 0, 0, 0, 0],
};
/**
 * 本命神卦印数据：按年支取消息卦爻线，供小程序端 CSS 手绘。
 * 传统卦象自下而上画（初爻在下），页面渲染自上而下排 → 这里倒好序。
 * @returns {{name:string, lines:Array<{yin:boolean}>}} name 如「观卦」；lines 自上而下，yin=true 为阴爻（断线）
 */
export function guaxiangOf(chart) {
  const c = chart || {};
  const p = (c.pillars || [])[0];
  const zhi = p ? p.gz[1] : '';
  const y = YAO[zhi];
  if (!y) return { name: '', lines: [] };
  const lines = y.slice().reverse().map((v) => ({ yin: !v }));
  return { name: (XIAOXI[zhi] || [''])[0] + '卦', lines };
}

/* ---------- 本命神成长：灵泉值 → 成长阶（与 H5 原型同口径） ---------- */
/**
 * 灵泉浇灌本命神：每日打完课攒灵泉（一课 1 滴，四课圆满额外 2 滴），
 * 累积到阈值推进成长阶，神随灵泉而长（呼应本命神卡那句「随灵泉浇灌而长」）。
 * 阈值刻意设得温柔：一周内就能看到第一阶变化，别让主人等太久。
 */
export const GOD_STAGES = [
  { name: '一缕灵光', at: 0 },
  { name: '灵芽破土', at: 8 },
  { name: '凝形将显', at: 20 },
  { name: '神影初成', at: 40 },
  { name: '本相渐明', at: 70 },
  { name: '通灵有应', at: 120 },
  { name: '与尔同光', at: 200 },
];
/**
 * 由灵泉总数求成长阶。
 * @returns {{i:number,name:string,nextName:string,nextAt:number,pct:number,maxed:boolean}}
 *   pct 为到下一阶的进度（满阶为 100）。
 */
export function godStageOf(spring) {
  const s = Math.max(0, Math.floor(Number(spring) || 0));
  let i = 0;
  for (let k = 0; k < GOD_STAGES.length; k++) if (s >= GOD_STAGES[k].at) i = k;
  const cur = GOD_STAGES[i];
  const next = GOD_STAGES[i + 1];
  let pct = 100;
  if (next && next.at > cur.at) {
    pct = Math.max(0, Math.min(100, Math.round(((s - cur.at) / (next.at - cur.at)) * 100)));
  }
  return { i, name: cur.name, nextName: next ? next.name : '', nextAt: next ? next.at : 0, pct, maxed: !next };
}
/** 本命神被浇灌时的反应台词（按成长阶取，沉眠阶给一句静默提示） */
export const GOD_REACT = [
  '（尚无灵泉，本命神犹在沉眠）',
  '一缕光，已足够。',
  '灵芽动了，再续些。',
  '形将显，莫停手。',
  '我见你了。',
  '本相渐明，可问事矣。',
  '灵泉通我，心有应。',
  '与尔同光。',
];
export function godReact(i) {
  return GOD_REACT[Math.max(0, Math.min(GOD_REACT.length - 1, Number(i) || 0))];
}

/**
 * 本命神封号：年支定守护神。
 * 注意（2026-09-29 主人拍板）：封号后面**不再挂日主五行**（原为「灵宝天尊·甲木」，现为「灵宝天尊」）。
 * 理由：神名就该是神名，「甲木/癸水」这类术语放在名字里既拗口，
 * 也容易让小白误以为神有五行属性；日主五行在命盘、格局等处已有专门呈现。
 * @returns {{name:string, sub:string}} name 如「灵宝天尊」，sub 如「对应·大壮卦（四阳壮盛）· 兔」
 */
export function godOf(chart) {
  const p = (chart.pillars || [])[0];
  const zhi = p ? p.gz[1] : '';
  const gu = GUARD[zhi] || '';
  const xx = XIAOXI[zhi];
  const beast = BEAST[zhi] || '';
  return {
    name: gu,
    sub: xx ? '对应·' + xx[0] + '卦（' + xx[1] + '）· ' + beast : beast,
  };
}

/** 地支 → 神像图文件名（源文件在 src/assets/gods/{拼音}.png，不是 static —— 见 godImgOf 注释） */
export const ZHI_PIN = {
  子: 'zi', 丑: 'chou', 寅: 'yin', 卯: 'mao', 辰: 'chen', 巳: 'si',
  午: 'wu', 未: 'wei', 申: 'shen', 酉: 'you', 戌: 'xu', 亥: 'hai',
};
/**
 * 神像远程底座（可选）。
 * 小程序主包只有 2MB，12 张神像约 917KB（占包体一半），默认**不打进小程序包**，
 * 小程序端改用 CSS 画的云纹神位牌。
 * 主人若想让小程序也有图：把这批图传到自己的 CDN/站点，把地址填在这里（末尾不带斜杠），
 * 并在微信后台「开发管理—服务器域名—downloadFile 合法域名」加上同一个域名即可；
 * 远端加载失败会自动回落到神位牌，不会开天窗。
 */
export const GOD_CDN = '';

/**
 * 本命神立绘路径：按年支取约定图；无年支/坏盘返回空串（页面走占位）。
 * 平台差异：H5 / App 用包内图，小程序不打包（体积优先）。
 */
export function godImgOf(chart) {
  const c = chart || {};
  const p = (c.pillars || [])[0];
  const zhi = p ? p.gz[1] : '';
  if (!ZHI_PIN[zhi]) return '';
  let url = '';
  // #ifdef MP-WEIXIN
  url = GOD_CDN ? GOD_CDN + '/' + ZHI_PIN[zhi] + '.png' : '';
  // #endif
  // #ifndef MP-WEIXIN
  // 注意这是**运行时的访问路径**，不是源码路径：源文件在 src/assets/gods/，
  // 由 vite.config.js 的 gods-assets 插件在打包收尾时投放到 H5/App 产物的 static/gods 下。
  url = '/static/gods/' + ZHI_PIN[zhi] + '.png';
  // #endif
  return url;
}

/* ---------- 本命神 · 每日三炷香（纯函数；真机存 localStorage，键 tdca_incense） ---------- */

export const INCENSE_MAX = 3;
/** 上到第 n 炷（1 起）时的祝语 */
export const INCENSE_WORDS = {
  1: '第一炷香 · 心诚则灵',
  2: '第二炷香 · 诸事顺遂',
  3: '第三炷香 · 本命神鉴察',
};
export const INCENSE_FULL = '今日三炷香已上满，明日再来';

/** 取「今天」的香火状态：跨天自动归零；旧档/坏档安全降级，n 恒在 0..3 */
export function incenseToday(state, today) {
  const n = state && state.date === today ? Math.floor(Number(state.n)) : 0;
  if (!(n >= 0)) return { date: today, n: 0 };
  return { date: today, n: Math.min(INCENSE_MAX, n) };
}

/** 上一炷香：返回 {state, lit, word}；lit=false 表示今日已满（state 原样返回） */
export function lightIncense(state, today) {
  const s = incenseToday(state, today);
  if (s.n >= INCENSE_MAX) return { state: s, lit: false, word: INCENSE_FULL };
  s.n += 1;
  return { state: s, lit: true, word: INCENSE_WORDS[s.n] || INCENSE_WORDS[INCENSE_MAX] };
}

/* ---------- 职业天赋报告 ----------
 * 原本住在独立的 logic/report.js，真机上该模块引用偶发丢失（career 空壳、
 * 连带本命神也不显示——build 在这一行抛错中断）。现搬进 chart-view 这个
 * 真机验证过可靠的模块，与 tenGod 内置同案。report.js 只留薄转发。 */

/** 把十神统计按「天赋家族」聚合，返回权重降序的前 N 个家族 */
function topFamilies(shishenCount, n) {
  const agg = {};
  Object.keys(shishenCount || {}).forEach((ss) => {
    const fam = _SSF[ss];
    if (!fam || !_FT[fam]) return;
    agg[fam] = (agg[fam] || 0) + (shishenCount[ss] || 0);
  });
  return Object.keys(agg)
    .sort((a, b) => agg[b] - agg[a])
    .slice(0, n)
    .map((f) => ({ key: f, weight: agg[f], tag: _FT[f].tag, desc: _FT[f].desc }));
}

/**
 * 生成职业天赋报告。
 * @param {object} chart 排盘结果（需含 dayGan / strength.level / yong / shishen.count，新结构盘）
 * @returns {object} 字段齐全、可直接铺 UI；旧结构盘也能安全降级，绝不抛错
 */
export function careerReport(chart) {
  const r = chart || {};
  const dg = r.dayGan || '';
  const dayWx = wx5(dg);
  const level = (r.strength && r.strength.level) || '';
  const yong = r.yong || {};
  const yongWx = yong.yongWx || '';
  const xi = Array.isArray(yong.xi) ? yong.xi.slice() : [];
  const ji = Array.isArray(yong.ji) ? yong.ji.slice() : [];
  const count = (r.shishen && r.shishen.count) || {};

  // 用神 / 喜神 对应的行业方向
  const yongTrades = (_W5T[yongWx] || []).slice();
  const xiTrades = xi.reduce((a, w) => a.concat(_W5T[w] || []), []);
  // 去重但保留用神优先顺序
  const seen = new Set();
  const xiTradesUniq = xiTrades.filter((t) => (seen.has(t) ? false : (seen.add(t), true)));

  // 格局天赋（十神家族）
  const families = topFamilies(count, 3);

  // 行事风格（日主强弱）
  const style = _LS[level] || { tag: '', desc: '' };

  // 调候（寒暖燥湿）——有才用
  const th = r.tiaohou || null;

  // 适合的环境氛围（用神五行）
  const env = _W5E[yongWx] || { tag: '', text: '' };

  // 工作节奏（日主强弱）
  const rhythm = _LR[level] || { tag: '', text: '' };

  // 避坑提示（忌神五行）
  const avoids = ji
    .filter((w) => _WA[w])
    .map((w) => ({ wx: w, text: _WA[w] }));

  // 当前大运对事业的影响：取当前那一步大运的天干，自己算十神（不依赖引擎运行时导出）
  let dayun = null;
  try {
    const dy = (r.dayun || [])[r.currentIdx];
    if (dy && dy.gz && dy.gz[0]) {
      const gan = dy.gz[0];
      const ss = tenGodGan(dg, gan) || '';
      const fam = _SSF[ss] || '';
      const talent = fam ? _FT[fam] : null;
      dayun = {
        gz: gzStr(dy.gz),
        age: (dy.startAge !== undefined ? dy.startAge + '–' + dy.endAge + '岁' : ''),
        gan,
        ss,
        fam,
        tag: talent ? talent.tag : '',
        text: talent ? talent.desc : '',
        career: _CD[ss] || '',
      };
    }
  } catch (e) {
    dayun = null;
  }

  // 用神验根提示（方向对但力量弱时给一句）
  const rootNote = (yong.root && yong.root.note) || '';

  // 白话总结：用现成白话字段拼装，不堆术语（日主/用神/喜神进折叠标签，主述零术语）
  const yongTradesTip = yongTrades.slice(0, 3).join('、');
  let summary = '你这人，行事偏「' + style.tag + '」——' + style.desc;
  if (env.text) summary += '平时最养你的，是「' + env.tag + '」这类环境：' + env.text;
  if (xi.length && xiTradesUniq.length) {
    summary += '再顺一点的话，' + xiTradesUniq.slice(0, 3).join('、') + ' 这类方向也能给你加成。';
  }
  if (families.length) {
    summary += '你盘里最亮的一块天赋是「' + families[0].tag + '」——' + families[0].desc;
  }
  if (avoids.length) summary += avoids[0].text;
  summary += '这些只是古人看盘的一个角度，给你观察自己用；真要选方向，得结合你的兴趣、能力、眼前环境一起看。';

  return {
    ready: true,
    dayGan: dg,
    dayWx,
    level,
    levelStyle: { tag: style.tag, desc: style.desc },
    yongWx,
    yongTrades,
    xi,
    xiTrades: xiTradesUniq,
    ji,
    families,
    tiaoHou: th && th.need ? { need: th.need, key: th.key, txt: th.txt } : null,
    rootNote,
    env,
    rhythm,
    avoids,
    dayun,
    summary,
    disclaimer: '本结果基于传统命理算法模拟，仅供文化学习与自我观察，不构成任何职业、教育或人生建议。',
  };
}

/* ================= 盘面关系 / 分领域解读（健康·感情） =================
 * 纯函数、命令行可断言。关系来自 chart.relations（computeChart 已算好并挂上），
 * 健康/感情直接复用引擎 deepFields()，避免再算一遍、口径与引擎单一事实源一致。
 * 合规：deepFields 内部文案已含「不构成医疗建议 / 非诊断」中性声明，此处原样透出。 */

// 关系类型 → 配色（合/生为进，冲/克为克，刑/害/破为磨合别扭）
const REL_STYLE = {
  合: '#3d7a4f', 生: '#4a7c3f', 冲: '#b3432b', 克: '#b3432b',
  刑: '#a2701f', 害: '#8c8c94', 破: '#8c8c94',
};

/** 盘面关系卡：四柱之间的合/冲/刑/害/破/生/克 */
export function relationReport(chart) {
  const arr = (chart && chart.relations) || [];
  return arr.map((x) => ({
    type: x.type || '',
    name: x.name || '',
    parts: x.parts || '',
    note: x.note || '',
    color: REL_STYLE[x.type] || '#8a7a5c',
  }));
}

/** 健康趋势卡：复用引擎 deepFields().health（传统五行养生文化参考，非诊断） */
export function healthReport(chart) {
  const c = chart || {};
  // 安全壳：生产路径传入的是 computeChart 完整结果；脏数据/未立籍时不调引擎、直接降级为空分项
  if (!c.shishen || !c.yong || !c.strength || !Array.isArray(c.pillars) || c.pillars.length < 3) {
    return { title: '健康', oneLine: '', points: [], tip: '' };
  }
  const f = deepFields(c);
  const h = (f && f.health) || null;
  if (!h) return { title: '健康', oneLine: '', points: [], tip: '' };
  return {
    title: h.title,
    oneLine: h.oneLine || '',
    points: Array.isArray(h.points) ? h.points.map((p) => ({ label: p.label || '', text: p.text || '' })) : [],
    tip: h.tip || '',
  };
}

/** 感情·婚姻卡：复用引擎 deepFields().love */
export function loveReport(chart) {
  const c = chart || {};
  // 安全壳：同上，脏数据/未立籍时降级为空分项，不连累整页渲染
  if (!c.shishen || !c.yong || !c.strength || !Array.isArray(c.pillars) || c.pillars.length < 3) {
    return { title: '感情', oneLine: '', points: [], tip: '' };
  }
  const f = deepFields(c);
  const lv = (f && f.love) || null;
  if (!lv) return { title: '感情', oneLine: '', points: [], tip: '' };
  return {
    title: lv.title,
    oneLine: lv.oneLine || '',
    points: Array.isArray(lv.points) ? lv.points.map((p) => ({ label: p.label || '', text: p.text || '' })) : [],
    tip: lv.tip || '',
  };
}

/* ================= 性格分析 =================
 * 与职业天赋同一套路子：纯函数出报告，数据层在 data/personality.js，
 * 日主底色挂《滴天髓·天干》原文、四时气质挂《素问·四气调神大论》。
 * 只做「观察自己的一个角度」，不给人贴死标签；旧结构盘安全降级，绝不抛错。
 * 口径由 verify-personality 在 Node 端锁死。 */

const _GP = GAN_PERSONA || {};
const _SP = SS_PERSONA || {};
const _PL = PERSONA_LEVEL || {};
const _ST = SEASON_TONE || {};
const _WC = W5_CHARGE || {};
const _WD = W5_DRAIN || {};

/** 地支 → 季节（四时气质用；取不到返回空） */
export function seasonOf(zhi) {
  if (!zhi) return ''; // 空支直接落空：indexOf('') 恒为 0，会误配到第一季
  const ks = Object.keys(_ST);
  for (let i = 0; i < ks.length; i++) {
    if ((_ST[ks[i]].zhi || '').indexOf(zhi) >= 0) return ks[i];
  }
  return '';
}

/**
 * 生成性格分析报告。
 * @param {object} chart 排盘结果（需含 dayGan / pillars / strength.level / yong / shishen.count）
 * @returns {object} 字段齐全、可直接铺 UI；取不到的块为空，页面自行 v-if
 */
export function personalityReport(chart) {
  const r = chart || {};
  const dg = r.dayGan || '';
  const dayWx = wx5(dg);
  const level = (r.strength && r.strength.level) || '';
  const yong = r.yong || {};
  const yongWx = yong.yongWx || '';
  const ji = Array.isArray(yong.ji) ? yong.ji.slice() : [];
  const count = (r.shishen && r.shishen.count) || {};

  // 底色：日主天干取象
  const base = _GP[dg] ? Object.assign({ gan: dg + dayWx }, _GP[dg]) : null;

  // 人前：盘里最亮的十神家族（日主本身不入族，自动跳过）
  const fams = topFamilies(count, 1);
  let front = null;
  if (fams.length && _SP[fams[0].key]) {
    front = { key: fams[0].key, tag: _SP[fams[0].key].tag, desc: _SP[fams[0].key].desc, weight: fams[0].weight };
  }

  // 私下：日支本气藏干定十神 → 家族（亲密关系里卸下防备的那一面）
  let inner = null;
  try {
    const dz = gzStr((r.pillars || [])[2] && r.pillars[2].gz)[1] || '';
    const hide = (ZHI_HIDE[dz] || [])[0] || '';
    const ss = hide ? tenGodGan(dg, hide) : '';
    const ik = ss ? _SSF[ss] : '';
    if (ik && _SP[ik]) {
      inner = { key: ik, zhi: dz, hide, ss, tag: _SP[ik].tag, desc: _SP[ik].desc };
    }
  } catch (e) {
    inner = null;
  }

  // 气场：日主强弱
  const pl = _PL[level] ? { tag: _PL[level].tag, desc: _PL[level].desc } : null;

  // 四时气质：月支定季节
  let season = null;
  try {
    const mz = gzStr((r.pillars || [])[1] && r.pillars[1].gz)[1] || '';
    const sk = seasonOf(mz);
    if (sk && _ST[sk]) {
      season = { key: sk, zhi: mz, tag: _ST[sk].tag, desc: _ST[sk].desc, wen: _ST[sk].wen, src: _ST[sk].src };
    }
  } catch (e) {
    season = null;
  }

  // 怎么充电（用神）/ 哪里耗神（忌神）
  const charge = _WC[yongWx] || '';
  const drains = ji.filter((w) => _WD[w]).map((w) => ({ wx: w, text: _WD[w] }));

  // 白话总结
  const bits = [];
  if (base) bits.push('你是「' + base.gan + '·' + base.tag + '」——' + base.core + '。');
  if (front) bits.push('盘上最亮的是「' + front.tag + '」，待人接物的默认姿态偏这一路：' + front.desc);
  if (inner && (!front || inner.key !== front.key)) {
    bits.push('日支落「' + inner.zhi + '」，私下卸下防备时更像「' + inner.tag + '」——' + inner.desc);
  }
  if (pl) bits.push(pl.tag + '：' + pl.desc);
  // 写「亥月（冬）」而非「冬月」——农历里「冬月」专指十一月，容易误会
  if (season) bits.push('生在' + season.zhi + '月（' + season.key + '），自带' + season.tag + '的节奏：' + season.desc);
  if (charge) bits.push('状态不好的时候，' + charge + '，比硬扛管用。');
  const summary = bits.join('') +
    '这些是古人看盘取象的思路，给你一个观察自己的角度；人是会变的，准不准由你自己说了算。';

  return {
    ready: true,
    dayGan: dg,
    dayWx,
    level,
    base,
    front,
    inner,
    personaLevel: pl,
    season,
    yongWx,
    charge,
    drains,
    summary,
    disclaimer: '本结果基于传统命理取象，仅供文化学习与自我观察，不给人贴标签，不构成任何心理、医疗或人生建议。',
  };
}

/* ================= 本命真解 =================
 * 十章命理报告：总览/五行/性格/十神/事业/财与情/大运/流年/神煞/养命。
 * 素材全部复用现成纯函数（chartMeta / careerReport / personalityReport / shaGroups），
 * 只补"财与情""养命之道"两章的新文案。合规：只讲自我认知，不下吉凶结论。
 * 关卡：TRUE_ORDER 里标 free 的三章为免费速览，其余解锁后可见（接支付只改存储标记）。 */

const _T = TRUE || {};
const _T_ORDER = _T.TRUE_ORDER || [];
const _T_LACK = _T.WX_LACK || {};
const _T_MANY = _T.WX_MANY || {};
const _T_STATE = _T.WX_STATE_BAI || {};
const _T_WEALTH = _T.WEALTH_STYLE || {};
const _T_LOVE = _T.LOVE_STAR || {};
const _T_LUCK = _T.LUCK_TONE || {};
const _T_YEAR = _T.YEAR_TONE || {};

/** 把盘面数据排成十章报告。纯函数，命令行可断言 */
export function truesightReport(chart) {
  const c = chart || {};
  if (!c.pillars || !c.pillars.length) {
    return { ready: false, error: '命盘数据未就绪', order: _T_ORDER, disclaimer: _T.TRUE_DISCLAIMER || '' };
  }
  let meta = {};
  let car = {};
  let per = {};
  try { meta = chartMeta(c) || {}; } catch (e) { meta = {}; }
  try { car = careerReport(c) || {}; } catch (e) { car = {}; }
  try { per = personalityReport(c) || {}; } catch (e) { per = {}; }

  // 壹 · 命盘总览
  const overview = {
    gz: pillarsStr(c),
    shengxiao: c.shengxiao || '',
    gong: meta.gong || '',
    nayin: meta.dayNayin || '',
    ling: meta.lingKey || '',
    dayGan: c.dayGan || '',
    dayWx: wx5(c.dayGan) || '',
    dayMasterText: c.dayMasterText || '',
    level: (c.strength && c.strength.level) || '',
    yongWx: car.yongWx || '',
    xi: car.xi || [],
    ji: car.ji || [],
    xunkong: (c.specials || []).filter((s) => s && s.name === '空亡'),
  };

  // 贰 · 五行气象
  const th = c.tiaohou || {};
  const element = {
    five: c.five || {},
    top: c.top || '',
    manyText: _T_MANY[c.top] || '',
    lack: (c.missing || []).map((w) => ({ wx: w, text: _T_LACK[w] || '' })),
    state: (c.wxState || []).map((s) => ({ wx: s.wx, state: s.state, bai: _T_STATE[s.state] || '' })),
    tiaohou: th,
    wen: _T.TIAOHOU_WEN || '',
    src: _T.TIAOHOU_SRC || '',
  };

  // 叁 · 性格底色（充电/耗神挪到拾章，避免重复）
  const persona = {
    base: per.base || null,
    front: per.front || null,
    inner: per.inner || null,
    level: per.personaLevel || null,
    season: per.season || null,
    summary: per.summary || '',
  };

  // 肆 · 十神天赋
  const talent = { families: car.families || [], wen: _T.SS_WEN || '', src: _T.SS_SRC || '' };

  // 伍 · 事业方向
  const career = {
    yongWx: car.yongWx || '',
    yongTrades: car.yongTrades || [],
    xi: car.xi || [],
    xiTrades: car.xiTrades || [],
    levelStyle: car.levelStyle || null,
    env: car.env || null,
    rhythm: car.rhythm || null,
    avoids: car.avoids || [],
    summary: car.summary || '',
  };

  // 陆 · 财与情
  const cnt = (c.shishen && c.shishen.count) || {};
  const nz = cnt['正财'] || 0;
  const np = cnt['偏财'] || 0;
  let wKey = 'none';
  if (nz && np) wKey = 'both';
  else if (nz) wKey = 'zheng';
  else if (np) wKey = 'pian';
  const wStars = [];
  if (nz) wStars.push('正财');
  if (np) wStars.push('偏财');
  const wealth = {
    key: wKey,
    stars: wStars,
    style: _T_WEALTH[wKey] || '',
    wen: _T.WEALTH_WEN || '',
    src: _T.WEALTH_SRC || '',
  };

  const ss = c.shishen || {};
  const stars = ss.spouseStar || [];
  const sN = ss.spouseN || 0;
  const female = c.gender === 0; // 0 坤造：官杀为夫星；1 乾造：财星为妻星
  const lKey = !ss.hasSpouse || !stars.length ? 'none' : sN >= 2 ? 'heavy' : 'has';
  const lMap = _T_LOVE[female ? 'f' : 'm'] || {};
  const love = { stars, text: c.spouseText || '', tip: lMap[lKey] || '' };

  // 柒 · 大运旅程
  const cur = (c.dayun || [])[typeof c.currentIdx === 'number' ? c.currentIdx : 0] || {};
  const curGz = cur.gz || '';
  const luck = {
    curGz,
    curAge: cur.startAge != null && cur.endAge != null ? cur.startAge + '–' + cur.endAge + ' 岁' : '',
    curYears: cur.startYear && cur.endYear ? cur.startYear + '–' + cur.endYear : '',
    curSs: cur.ssGan || '',
    steps: (c.dayunQixiang || []).map((s) => ({
      gz: s.gz || '',
      age: s.age || '',
      ss: s.ss || '',
      tone: s.tone || '',
      toneTag: _T_LUCK[s.tone] || s.tone || '',
      text: s.text || '',
      cur: !!s.gz && s.gz === curGz,
    })),
  };

  // 捌 · 流年提点
  let yn = null;
  for (let i = 0; i < (c.liunianNotes || []).length; i++) {
    if (c.liunianNotes[i].year === c.currentYear) { yn = c.liunianNotes[i]; break; }
  }
  const year = {
    year: c.currentYear || 0,
    gz: (yn && yn.gz) || c.currentYearGZ || '',
    tone: (yn && yn.tone) || '平',
    toneText: _T_YEAR[(yn && yn.tone) || '平'] || '',
    good: (yn && yn.good) || [],
    bad: (yn && yn.bad) || [],
  };

  // 玖 · 神煞点睛（corpus 自带古籍原句，取前六条）
  const items = [];
  let grps = [];
  try { grps = shaGroups(c, c.currentYear) || []; } catch (e) { grps = []; }
  for (let i = 0; i < grps.length; i++) {
    const its = grps[i].items || [];
    for (let j = 0; j < its.length; j++) {
      const it = its[j];
      items.push({ grp: grps[i].grp || '', n: it.n || '', wen: it.wen || '', bai: it.bai || '', kou: it.kou || '', src: it.src || '' });
    }
  }
  const sha = { items: items.slice(0, 6), total: items.length };

  // 拾 · 养命之道
  const life = {
    charge: per.charge || '',
    drains: per.drains || [],
    tiaohou: th.txt || '',
    need: th.need || '',
  };

  return {
    ready: true,
    order: _T_ORDER,
    meta: overview,
    overview,
    element,
    persona,
    talent,
    career,
    wealth,
    love,
    luck,
    year,
    sha,
    life,
    lockText: _T.LOCK_TEXT || '',
    disclaimer: _T.TRUE_DISCLAIMER || '',
  };
}

/* ================= 双人合盘 =================
 * 底层关系数据内置（与引擎 bazi.js 同一套口径），mp 端不依赖引擎运行时导出，
 * 由 verify-hepan 在 Node 端对表锁死。展示文案全部来自 hepan-copy（中性、合规）。
 * 合规要点：未确认只出缘分层；任何张力写成「课题」，不出现克/冲/凶/散/离字面。 */

const _HY = HY || {};
const _YN = _HY.YUAN_NAYIN || {};
const _YZ = _HY.YUAN_ZODIAC || {};
const _DGH = _HY.DAY_GAN_HE || {};
const _DZR = _HY.DAY_ZHI_REL || {};
const _YF = _HY.YONG_FIT || {};
const _WF = _HY.WUXING_FILL || {};
const _TM = _HY.TONE_MOD || {};
const _FOOTER = _HY.FOOTER || '';
const _DISCLAIM = _HY.DISCLAIMER || '';
const _YUAN_NOTE = _HY.YUAN_NOTE || '';

// 干支关系（与引擎 GAN_HE_PAIR / LIU_HE_HUA / DUI_CHONG / ZHI_XING / ZHI_HAI_PAIR / SAN_HE 同口径）
const H_GAN_HE = { '甲己': '合土', '乙庚': '合金', '丙辛': '合水', '丁壬': '合木', '戊癸': '合火' };
const H_LIU_HE = { '子丑': '合土', '寅亥': '合木', '卯戌': '合火', '辰酉': '合金', '巳申': '合水', '午未': '六合' };
const H_CHONG = { '子': '午', '午': '子', '丑': '未', '未': '丑', '寅': '申', '申': '寅', '卯': '酉', '酉': '卯', '辰': '戌', '戌': '辰', '巳': '亥', '亥': '巳' };
const H_XING = { '子': '卯', '卯': '子', '寅': '巳', '巳': '申', '申': '寅', '丑': '戌', '戌': '未', '未': '丑', '辰': '辰', '午': '午', '酉': '酉', '亥': '亥' };
const H_HAI = { '子': '未', '未': '子', '丑': '午', '午': '丑', '寅': '巳', '巳': '寅', '卯': '辰', '辰': '卯', '申': '亥', '亥': '申', '酉': '戌', '戌': '酉' };
const H_SANHE = [['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑']];
const H_ZODIAC_ZHI = { '鼠': '子', '牛': '丑', '虎': '寅', '兔': '卯', '龙': '辰', '蛇': '巳', '马': '午', '羊': '未', '猴': '申', '鸡': '酉', '狗': '戌', '猪': '亥' };

const nayinWx = (g, z) => { const n = safeNayin(g, z); return n ? n.slice(-1) : ''; };
const wxSheng = (a, b) => a && b && TG_SHENG[a] === b;
const wxKe = (a, b) => a && b && TG_KE[a] === b;

/** 缘分层：只取出生年（纳音 + 生肖），民俗说法，未确认时唯一可见的层 */
export function yuanFenLayer(a, b) {
  const ay = nayinWx(a.yearGZ[0], a.yearGZ[1]);
  const by = nayinWx(b.yearGZ[0], b.yearGZ[1]);
  let nRel = 'tong';
  if (ay && by) {
    if (ay === by) nRel = 'tong';
    else if (wxSheng(ay, by) || wxSheng(by, ay)) nRel = 'sheng';
    else nRel = 'ke';
  }
  const yn = _YN[nRel] || {};
  const az = H_ZODIAC_ZHI[a.shengxiao];
  const bz = H_ZODIAC_ZHI[b.shengxiao];
  let zRel = 'none';
  if (az && bz) {
    if (H_SANHE.some((t) => t.indexOf(az) >= 0 && t.indexOf(bz) >= 0)) zRel = 'sanhe';
    else if (H_LIU_HE[az + bz] || H_LIU_HE[bz + az]) zRel = 'liuhe';
    else if (H_CHONG[az] === bz) zRel = 'chong';
  }
  const yz = _YZ[zRel] || {};
  return {
    ready: true,
    level: '缘',
    nayin: { aWx: ay, bWx: by, rel: nRel, tag: yn.tag || '', src: yn.src || '', text: yn.kou || '' },
    zodiac: { aZ: az, bZ: bz, rel: zRel, tag: yz.tag || '', src: yz.src || '', text: yz.kou || '' },
    note: _YUAN_NOTE,
  };
}

/** 关系名：中性、有画面感，不出现禁用词与克冲字面 */
export function relationName(a, b, tone) {
  const wa = wx5(a.dayGan), wb = wx5(b.dayGan);
  if (wa && wa === wb) return wa + '与' + wa + '·同气相成';
  if (!wa || !wb) return '两相·相遇';
  const t = _TM[tone] || _TM.ping || ['并肩'];
  const h = Math.abs((wa.charCodeAt(0) + wb.charCodeAt(0))) % t.length;
  return wa + '与' + wb + '·' + t[h];
}

/**
 * 完整合盘报告（四层）。confirmed=false 时只返回缘分层，不触碰日柱及以下（合规第1条）。
 * @param {object} a 本人盘（含 yearGZ/dayGan/dayZhi/shengxiao/yong/five/top）
 * @param {object} b 对方盘（同上）
 * @param {boolean} confirmed 是否已获双方确认
 */
export function hepanReport(a, b, confirmed) {
  const yuan = yuanFenLayer(a, b);
  if (!confirmed) {
    return { confirmed: false, yuan, footer: _FOOTER };
  }
  // —— ② 相处层：日干五合 + 日支夫妻宫 ——
  const gh = (a.dayGan && b.dayGan) ? (H_GAN_HE[a.dayGan + b.dayGan] || H_GAN_HE[b.dayGan + a.dayGan]) : '';
  const ganHe = gh ? (_DGH[gh] || {}) : null;
  const az = a.dayZhi, bz = b.dayZhi;
  let dz = 'none';
  if (az && bz) {
    if (H_LIU_HE[az + bz] || H_LIU_HE[bz + az]) dz = 'he';
    else if (H_CHONG[az] === bz) dz = 'ke';
    else if (H_XING[az] === bz || H_XING[bz] === az) dz = 'xing';
    else if (H_HAI[az] === bz || H_HAI[bz] === az) dz = 'hai';
  }
  const dayZhiRel = _DZR[dz] || {};
  const getAlong = {
    ganHe: ganHe ? { tag: ganHe.tag, src: ganHe.src, text: ganHe.kou } : null,
    dayZhi: { rel: dz, tag: dayZhiRel.tag || '', src: dayZhiRel.src || '', text: dayZhiRel.kou || '' },
  };

  // —— ③ 互补层：用神 ——
  const fa = a.yong && a.yong.yongWx, fb = b.yong && b.yong.yongWx;
  const aFit = (fa && b.five) ? (b.five[fa] > 0 ? (b.top === fa ? 'strong' : 'hit') : 'miss') : 'miss';
  const bFit = (fb && a.five) ? (a.five[fb] > 0 ? (a.top === fb ? 'strong' : 'hit') : 'miss') : 'miss';
  const yf = _YF;
  const yongFit = {
    aYong: fa || '', bYong: fb || '',
    aFit: (yf[aFit] || {}).kou || '', bFit: (yf[bFit] || {}).kou || '',
    src: (yf[aFit] || {}).src || '',
  };

  // —— ④ 五行层：缺补 ——
  const wf = _WF;
  const fills = [];
  ['木', '火', '土', '金', '水'].forEach((w) => {
    const na = (a.five && a.five[w]) || 0;
    const nb = (b.five && b.five[w]) || 0;
    if (na === 0 && nb > 0) fills.push({ wx: w, who: 'B补A', text: (wf.fill || {}).kou || '' });
    else if (nb === 0 && na > 0) fills.push({ wx: w, who: 'A补B', text: (wf.fill || {}).kou || '' });
    else if (na === 0 && nb === 0) fills.push({ wx: w, who: '两人都缺', text: (wf.bothMissing || {}).kou || '' });
  });
  const wuxing = fills.length ? fills : [{ wx: '', who: 'none', text: (wf.none || {}).kou || '' }];

  // —— 关系名 + 投缘指数 ——
  const tone = dz === 'he' || ganHe ? 'he' : (dz === 'ke' || dz === 'xing' || dz === 'hai') ? 'ke' : 'ping';
  const name = relationName(a, b, tone);
  let s = 60;
  if (ganHe) s += 8;
  if (dz === 'he') s += 10; else if (dz === 'ke') s -= 10; else if (dz === 'xing') s -= 5; else if (dz === 'hai') s -= 4;
  if (aFit === 'strong') s += 8; else if (aFit === 'hit') s += 3;
  if (bFit === 'strong') s += 8; else if (bFit === 'hit') s += 3;
  fills.forEach((f) => { if (f.who !== '两人都缺' && f.who !== 'none') s += 4; });
  s = Math.max(30, Math.min(96, s));
  const scoreText = s >= 80 ? '投缘度很高' : s >= 65 ? '合得来，有得聊' : s >= 50 ? '有合也有磨，正常' : '磨合点偏多，要靠经营';

  // —— 白话总结 ——
  let summary = '这是一张关于你们相处模式的观察卡。';
  if (ganHe || dz === 'he') summary += '你们有一些天然的默契牵引；';
  if (dz === 'ke' || dz === 'xing' || dz === 'hai') summary += '也有需要慢慢磨的课题，这很正常；';
  if (aFit === 'strong' || bFit === 'strong') summary += '用神上还能互相滋养；';
  summary += '这些只是倾向，不是定论。';

  return {
    confirmed: true,
    name,
    yuan,
    getAlong,
    yongFit,
    wuxing,
    score: s,
    scoreText,
    summary,
    footer: _FOOTER,
    disclaimer: _DISCLAIM,
  };
}

/** 轻量合盘数据：分享给 TA 时只带合盘必需的字段，不泄露完整生辰（时辰降级为干支，已无精确出生时间） */
export function chartLite(c) {
  const W = ['木', '火', '土', '金', '水'];
  const five = W.map((w) => (c.five && c.five[w]) || 0);
  return {
    p: pillarsStr(c),
    g: c.gender,
    yg: [(c.yearGZ && c.yearGZ[0]) || '', (c.yearGZ && c.yearGZ[1]) || ''],
    sx: c.shengxiao || '',
    dg: c.dayGan || '',
    dz: c.dayZhi || '',
    yw: c.yong ? c.yong.yongWx : '',
    fv: five,
    tp: c.top || '',
    nm: c.name || '',
  };
}

/** 把 chartLite 还原成 hepanReport 可消费的对象（字段口径与真盘一致） */
export function fromLite(o) {
  if (!o) return null;
  const W = ['木', '火', '土', '金', '水'];
  const five = {};
  W.forEach((w, i) => { five[w] = (o.fv && o.fv[i]) || 0; });
  return {
    name: o.nm || '',
    gender: o.g,
    pillars: (o.p || '').split(' '),
    yearGZ: o.yg || ['', ''],
    shengxiao: o.sx || '',
    dayGan: o.dg || '',
    dayZhi: o.dz || '',
    yong: { yongWx: o.yw || '' },
    five,
    top: o.tp || '',
    fromShare: true,
  };
}

/* ==================== 农历排盘入口（内联实现） ====================
 * hepan 等新页面要用排盘函数时，一律从这里拿——mp 端新页面对独立逻辑模块的
 * 绑定偶发丢失（report.js / 十神 / re-export 被摇掉，同案三发），而本模块在
 * 真机上被反复验证可靠。此处实现与 chart-from-lunar.js 逐字同口径，
 * verify-hepan 里有「两处同果」断言锁死，改任何一处都要过验证。 */

export const CHART_V = 3;

/** 农历输入是否成立；成立则顺带折算出公历日期（与 chart-from-lunar.js 同口径） */
export function lunarCheck(input) {
  const y = input.y;
  const mAbs = input.mAbs;
  const leap = !!input.leap;
  const d = input.d;
  if (!y || y < 1901 || y > 2099) {
    return { ok: false, hint: '请填 1901–2099 之间的农历年份' };
  }
  const m = leap ? -mAbs : mAbs;
  try {
    const lu = Lunar.fromYmdHms(y, m, d, 0, 0, 0);
    const solar = lu.getSolar();
    return {
      ok: true,
      lunarM: m,
      hint: '农历 ' + lu.getYearInGanZhi() + '年' + (leap ? '闰' : '') + lu.getMonthInChinese() + '月' + lu.getDayInChinese() +
        ' · 折合公历 ' + solar.toYmd(),
      solarYmd: [solar.getYear(), solar.getMonth(), solar.getDay()],
    };
  } catch (e) {
    const msg = String((e && e.message) || e);
    const days = /only (\d+) days/.exec(msg);
    if (days) return { ok: false, hint: '这年农历' + LUNAR_MONTHS[mAbs - 1] + '月只有 ' + days[1] + ' 天，选不了三十' };
    if (/wrong lunar year/.test(msg)) return { ok: false, hint: y + ' 年没有闰' + LUNAR_MONTHS[mAbs - 1] + '月，取消勾选试试' };
    return { ok: false, hint: msg };
  }
}

/** 出生城市的真太阳时提示；不给城市则按北京时间（同口径） */
export function cityInfo(cityIdx) {
  if (cityIdx === null || cityIdx === undefined || cityIdx < 0) {
    return { lang: null, hint: '真太阳时：未选城市，按北京时间排盘' };
  }
  const c = CITY_LIST[cityIdx];
  if (!c) return { lang: null, hint: '真太阳时：按北京时间排盘' };
  const delta = Math.round((c[1] - 120) * 4);
  return {
    lang: c[1],
    city: c[0],
    hint: '真太阳时：按' + c[0] + '（东经 ' + c[1] + '°）修正，比钟表' + (delta >= 0 ? '快' : '慢') + '约 ' + Math.abs(delta) + ' 分钟 · 精确到市即可',
  };
}

/**
 * 由农历输入排一整盘（同口径；含 CHART_V 版本戳，session 层据此升级旧档）。
 * @param {{y:number, mAbs:number, leap:boolean, d:number, time:string, cityIdx:number, gender:number, name:string}} p
 * @returns {{ok:boolean, chart?:object, solarYmd?:number[], error?:string}}
 */
export function chartFromLunar(p) {
  const chk = lunarCheck(p);
  if (!chk.ok) return { ok: false, error: chk.hint };
  const ci = cityInfo(p.cityIdx);
  try {
    const chart = computeChart({
      name: p.name || '监生',
      gender: p.gender === 1 ? 1 : 0,
      y: chk.solarYmd[0],
      m: chk.solarYmd[1],
      d: chk.solarYmd[2],
      time: p.time === undefined ? '12:00' : p.time, // 显式传 '' / null = 时辰未知，引擎降级为三柱
      longitude: ci.lang,
      sect: 2, // 晚子时不换日
    });
    chart.v = CHART_V;
    return { ok: true, chart, solarYmd: chk.solarYmd, hint: chk.hint };
  } catch (e) {
    return { ok: false, error: '生辰没读通：' + String((e && e.message) || e) };
  }
}

/** 取四柱干支串，如「丁卯 辛亥 甲子 丙子」（用本模块已有的 gzStr） */
export function pillarsStr(chart) {
  return (chart.pillars || []).map((x) => gzStr(x.gz)).join(' ');
}

/**
 * 「邀请制」（乙案）状态判定——完整合盘的确认开关，只有在已向对方发出邀请后才可用。
 * 合规分层：
 * - viewMode（对方点开分享链接、录入自己的盘）：录的是本人数据，天然强确认，不受邀请制约束；
 * - 普通模式：先看缘分层，要把邀请（转发/缘分文案）发出去、对方知情后，才允许勾确认；
 * - 换了一位合盘对象（四柱串变了），旧的邀请记录立即失效，需重新邀请。
 * @param {boolean} viewMode 是否来自分享链接的「被邀请方」视角
 * @param {string} curPillars 当前对方四柱串
 * @param {string} savedPillars 本机记录的、已发出过邀请的那一位四柱串
 * @returns {{invited:boolean, canConfirm:boolean, reason:string}}
 */
export function inviteState(viewMode, curPillars, savedPillars) {
  const cur = String(curPillars === undefined || curPillars === null ? '' : curPillars).trim();
  const saved = String(savedPillars === undefined || savedPillars === null ? '' : savedPillars).trim();
  if (viewMode) return { invited: true, canConfirm: true, reason: 'self' };
  if (!cur) return { invited: false, canConfirm: false, reason: 'no-other' };
  if (!saved) return { invited: false, canConfirm: false, reason: 'not-invited' };
  if (saved !== cur) return { invited: false, canConfirm: false, reason: 'changed' };
  return { invited: true, canConfirm: true, reason: 'invited' };
}

/* ==================== 问师父（Step 4 · 答疑） ==================== */
/* 只谈盘上实有的结构与倾向，不谈吉凶、不承诺结果；每条作答挂古籍原句 + 白话 + 留白。 */

const _ASK = ASK || {};
const _AT = (_ASK && _ASK.ASK_TOPICS) || [];
const _MT = (_ASK && _ASK.MASTER_TONE) || {};

/** 稳定取一条：同一位师父、同一个问题，每次看到的是同一句（不做随机，避免刷新变脸） */
function _stablePick(arr, seed) {
  if (!Array.isArray(arr) || !arr.length) return '';
  let h = 0;
  const s = String(seed || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991;
  return arr[h % arr.length];
}

/** 按 dim 取「盘上的事实」——全部来自已有纯函数，旧盘缺字段也不炸 */
function askFacts(chart, dim) {
  const out = [];
  try {
    const c = careerReport(chart || {});
    const m = chartMeta(chart || {});
    if (dim === 'trade') {
      if (c.yongTrades && c.yongTrades.length) out.push('用神在「' + c.yongWx + '」一行，吃劲的方向偏：' + c.yongTrades.slice(0, 4).join('、'));
      if (c.xiTrades && c.xiTrades.length) out.push('喜神还能加成：' + c.xiTrades.slice(0, 3).join('、'));
    } else if (dim === 'rhythm') {
      if (c.rhythm) out.push(c.rhythm.tag + '：' + c.rhythm.desc);
      if (c.levelStyle) out.push('你的底色是' + c.levelStyle.tag + '——' + c.levelStyle.desc);
    } else if (dim === 'family') {
      (c.families || []).slice(0, 2).forEach((f) => out.push(f.tag + '（权重 ' + f.w + '）：' + f.desc));
    } else if (dim === 'level') {
      if (c.levelStyle) out.push(c.levelStyle.tag + '：' + c.levelStyle.desc);
      if (m.level) out.push('日主判定为「' + m.level + '」');
    } else if (dim === 'mind') {
      if (m.level) out.push('日主' + m.level + '，' + (m.level === '身旺' ? '底子厚，主见强，但要防一味硬顶' : m.level === '身弱' ? '底气薄一些，适合借力、慢慢养' : '刚柔居中，进退都能顾上'));
      if (m.top) out.push('盘上「' + m.top + '」一行最旺，性子里这一味最重');
      if (c.tiaoHou && c.tiaoHou.need) out.push('调候上讲：' + c.tiaoHou.txt);
    } else if (dim === 'avoid') {
      (c.avoids || []).slice(0, 3).forEach((a) => out.push(a.text || a));
      if (!out.length && c.levelStyle) out.push(c.levelStyle.tag + '的人，容易在' + (c.levelStyle.tag.indexOf('开拓') >= 0 ? '摊子铺太大' : '该开口时不开口') + '上吃亏');
    } else if (dim === 'dayun') {
      if (c.dayun) out.push('当前这一步大运：' + c.dayun.text);
      else out.push('当前大运看不出来（盘上缺这一步）');
    } else if (dim === 'money') {
      const money = (c.families || []).filter((f) => f.tag && f.tag.indexOf('财') >= 0)[0];
      if (money) out.push('盘上「' + money.tag + '」这一族有份量：' + money.desc);
      else if (c.families && c.families.length) out.push('格局上最重的是「' + c.families[0].tag + '」：' + c.families[0].desc);
      if (c.avoids && c.avoids.length) out.push('要留神的坑：' + c.avoids[0].text);
    } else if (dim === 'love') {
      // 夫妻宫（日支）与财官星——只讲相处的路数，不讲结局
      try {
        const t = truesightReport(chart || {});
        if (t && t.love) {
          if (t.love.text) out.push(t.love.text);
          if (t.love.tip) out.push(t.love.tip);
        }
      } catch (e) { /* 取不出就走下面的兜底 */ }
      if (!out.length && m.dayZhi) out.push('夫妻宫在日支「' + m.dayZhi + '」，相处的底色由这一支藏干定');
    } else if (dim === 'year') {
      try {
        const t = truesightReport(chart || {});
        if (t && t.year) {
          if (t.year.gz) out.push('今年是「' + t.year.gz + '」年，' + (t.year.tone || '') + '：' + (t.year.toneText || ''));
          (t.year.good || []).slice(0, 2).forEach((g) => out.push('顺势可做：' + g));
          (t.year.bad || []).slice(0, 2).forEach((b) => out.push('多留一分心：' + b));
        }
      } catch (e) { /* 同上 */ }
      if (!out.length && c.dayun) out.push('今年的细节没取出来，先看这一步大运：' + c.dayun.text);
    }
  } catch (e) {
    out.push('这一段盘上的东西没取出来，先记着，回头再问一次。');
  }
  return out.filter(Boolean);
}

/**
 * 师父作答（纯函数，Node 可断言）
 * @param {object} chart 命盘
 * @param {string} master 师父名（李淳风 / 一行禅师 / 李虚中）
 * @param {string} topicKey 话题 key（career / relation / mind / money）
 * @param {number} qi 第几问
 */
export function masterAnswer(chart, master, topicKey, qi) {
  const topic = _AT.filter((t) => t.key === topicKey)[0] || _AT[0] || { name: '问 事', sub: '', lead: '', qs: [] };
  const idx = Number(qi) || 0;
  const qo = (topic.qs || [])[idx] || (topic.qs || [])[0] || { q: '', dim: 'level' };
  const tone = _MT[master] || _MT['李淳风'] || { open: [''], close: '' };
  const seed = String(master) + '|' + String(topicKey) + '|' + String(idx);

  if (!chart) {
    return { noChart: true, topic: topic.name, q: qo.q, say: (_ASK && _ASK.ASK_NO_CHART) || '', points: [], quote: '', src: '', bai: '', tail: '', disclaimer: (_ASK && _ASK.ASK_DISCLAIM) || '' };
  }

  const points = askFacts(chart, qo.dim);
  const quotes = (CORPUS && CORPUS.quotes) ? CORPUS.quotes : [];
  const q1 = quotes.length ? _stablePick(quotes, seed) : null;
  const open = _stablePick(tone.open || [], seed);
  const body = [topic.lead || '', (points || []).join('；')].filter(Boolean).join(' ');

  return {
    noChart: false,
    master: master,
    topic: topic.name,
    q: qo.q,
    say: [open, body, tone.close || ''].filter(Boolean).join(' '),
    points: points,
    quote: q1 ? String(q1[1] || '') : '',
    src: q1 ? String(q1[2] || '') : '',
    bai: q1 ? String(q1[3] || '') : '',
    tail: (_ASK && _ASK.ASK_TAIL) || '',
    disclaimer: (_ASK && _ASK.ASK_DISCLAIM) || '',
  };
}

/* ==================== 自由提问（玩家自己打字） ==================== */

const _AA = ASKAI || {};
const _ADK = (_AA && _AA.ASK_DIM_KEYS) || [];
const _ADL = (_AA && _AA.ASK_DIM_LEAD) || {};
const _AQ = (_AA && _AA.ASK_QUOTA) || { daily: 10, key: 'tdca_ask' };
const _AQC = (_AA && _AA.ASK_QUOTA_COPY) || {};

/* ==================== 离线预生成语料（A 案：AI 烘进包里） ====================
 * 文案由大模型在开发期批量生成、过完合规过滤后固化在 src/data/ask-corpus.js，
 * 线上零请求、零调用成本、断网也能答。运行时只做两件事：
 *   ① 按玩家本人的盘，把文案里的 {槽位} 换成实值；
 *   ② 按「师父 + 原话 + 日期」做种稳定取一条 —— 同一天刷新不变脸，隔天再问换一句说法。
 * 数据模块同样套安全壳（mp 端顶层导出偶发拿不到之鉴）：拿不到就退回规则引擎作答。
 */
const _ACX = (ACC && ACC.ASK_CORPUS) || {};
const _ASF = (ACC && ACC.ASK_SLOT_FALLBACK) || {};
const _ASL = (ACC && ACC.ASK_SLOTS) || [];
const _ACH = (ACC && ACC.ASK_HIT) || {};

/* 护栏层：语料库接不住的话（气话 / 命理不该答 / 命理之外 / 没听明白）走这里 */
const _AG = (AGD && AGD.ASK_GUARD) || [];
const _AGU = (AGD && AGD.ASK_UNKNOWN_ROWS) || [];

/* 内容安全层：玩家自由输入的违规内容拦截（提审硬要求 —— 平台要求对用户输入做安全检测）。
 * 数据模块同样套安全壳：万一 mp 端没拿到词库，就是「不拦截」，只降级、绝不崩。 */
const _ARISK = (ASAFE && ASAFE.ASK_RISK) || [];
const _ASEC_URL = (ASAFE && ASAFE.SEC_CHECK_URL) || '';

/** 归一化：小写 + 去掉常见分隔符，防「微 信」这类简单绕过 */
export function riskNormalize(t) {
  return String(t == null ? '' : t).toLowerCase().replace(/[\s.\-_*+·]/g, '');
}

/**
 * 本地风险判定（纯函数，内联实现以防 mp 端丢绑定）
 * @param {string} text 玩家原话
 * @returns {{ok:boolean, cat:string, hit:string, say:string, points:string[]}}
 */
export function textRisk(text) {
  const flat = riskNormalize(text);
  if (!flat) return { ok: true, cat: '', hit: '', say: '', points: [] };
  for (let i = 0; i < _ARISK.length; i++) {
    const g = _ARISK[i] || {};
    const ws = g.words || [];
    for (let j = 0; j < ws.length; j++) {
      const w = riskNormalize(ws[j]);
      if (w && flat.indexOf(w) >= 0) {
        return { ok: false, cat: g.cat || '', hit: ws[j] || '', say: g.say || '', points: g.points || [] };
      }
    }
  }
  return { ok: true, cat: '', hit: '', say: '', points: [] };
}

/** 云端内容安全地址：留空＝只用本地词库；接后端后填上即自动升级，失败降级本地 */
export function secCheckUrl() {
  return _ASEC_URL || '';
}

/**
 * 认出这话该不该先生接（纯函数）
 * 命中顺序按 ASK_GUARD 的数组顺序：气话最前，其余按领域排。
 * @returns {object|null} 命中返回该组（含 kind/sub/rows），没命中返回 null
 */
export function askGuardOf(text) {
  const t = String(text == null ? '' : text);
  if (!t) return null;
  for (let i = 0; i < _AG.length; i++) {
    const g = _AG[i] || {};
    const ks = g.keys || [];
    for (let j = 0; j < ks.length; j++) {
      if (t.indexOf(ks[j]) >= 0) return g;
    }
  }
  return null;
}

/** 没听明白时稳定取一条摆盘文案（纯函数） */
export function askUnknownPick(seed) {
  if (!_AGU.length) return null;
  return _AGU[_hashOf(seed) % _AGU.length] || null;
}

/** 字符串 → 稳定哈希（与 _stablePick 同一套，保证 Node 与真机口径一致） */
function _hashOf(s) {
  let h = 0;
  const t = String(s || '');
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991;
  return h;
}

/**
 * 从玩家本人的盘上取出语料要用的一组「槽位值」（纯函数，Node 可断言）
 * 取不到的字段留空串 —— 填充时会换成 ASK_SLOT_FALLBACK 的替身，绝不露「空」字。
 */
export function askSlots(chart) {
  const c = chart || {};
  const dg = c.dayGan || '';
  const y = c.yong || {};
  const toArr = (x) => (Array.isArray(x) ? x : x ? [x] : []);
  const xi = toArr(y.xi);
  const ji = toArr(y.ji);
  let dy = '';
  try {
    const d = (c.dayun || [])[c.currentIdx];
    if (d && d.gz) dy = String(d.gz);
  } catch (e) { dy = ''; }
  let ln = '';
  try {
    const arr = c.liunian || [];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].year === c.currentYear) { ln = String(arr[i].gz || ''); break; }
    }
  } catch (e) { ln = ''; }
  let top = c.top || '';
  if (!top && c.five && typeof c.five === 'object') {
    const WXS = ['木', '火', '土', '金', '水'];
    let best = '';
    let bn = -1;
    for (let i = 0; i < WXS.length; i++) {
      const n = Number(c.five[WXS[i]]) || 0;
      if (n > bn) { bn = n; best = WXS[i]; }
    }
    top = bn > 0 ? best : '';
  }
  // 月支 / 日支：顶层字段不一定有（旧档重排可能缺），退回四柱里取
  const pillars = Array.isArray(c.pillars) ? c.pillars : [];
  const zhiOf = (key) => {
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      if (p && p.key === key && p.gz && p.gz[1]) return String(p.gz[1]);
    }
    return '';
  };
  return {
    日主: dg,
    日主五行: wx5(dg),
    强弱: (c.strength && c.strength.level) || '',
    用神: y.yongWx || '',
    喜神: xi[0] || '',
    忌神: ji[0] || '',
    月令: c.monthZhi || zhiOf('month'),
    大运: dy,
    流年: ln,
    最旺: top,
    夫妻宫: c.dayZhi || zhiOf('day'),
  };
}

/**
 * 把语料里的 {槽位} 换成实值（纯函数）
 * 值缺了就换替身；写了没登记的槽位也只落空串 —— 绝不残留花括号，也绝不崩。
 */
export function askFillText(str, dict) {
  const s = String(str == null ? '' : str);
  const d = dict && typeof dict === 'object' ? dict : {};
  return s.replace(/\{([^{}]*)\}/g, (m, k) => {
    const v = d[k] != null ? String(d[k]) : '';
    return v || _ASF[k] || '';
  });
}

/**
 * 按话题稳定取一条语料（纯函数）
 * 贴题优先：玩家原话若命中 ASK_HIT 里的问法词，就只在「答得上这一问」的那几条里选；
 *          没命中再从整池选。选法始终按 seed 稳定 —— 同一天同一句不变脸，隔天换个说法。
 * @param {string} dim 话题（trade/money/love/year/dayun/mind/avoid/rhythm/family/level）
 * @param {string} seed 种子：建议 师父 + 原话 + 日期
 * @param {string} [text] 玩家原话（用来贴题，不传则从整池取）
 * @returns {object|null} 取不到（该话题没料）返回 null，调用方退回规则引擎
 */
export function askCorpusPick(dim, seed, text) {
  const pool = _ACX[dim];
  if (!Array.isArray(pool) || !pool.length) return null;
  let cand = pool;
  const t = String(text == null ? '' : text);
  const rules = _ACH[dim] || [];
  if (t) {
    for (let a = 0; a < rules.length; a++) {
      const ks = (rules[a] || {}).k || [];
      let hit = false;
      for (let b = 0; b < ks.length; b++) {
        if (t.indexOf(ks[b]) >= 0) { hit = true; break; }
      }
      if (!hit) continue;
      const idx = ((rules[a] || {}).i || []).filter((x) => x >= 0 && x < pool.length);
      if (idx.length) { cand = idx.map((x) => pool[x]); break; }
    }
  }
  // 没认出具体问法时，把「总起」那条（下标 0）多放一次：
  // 通用答法更稳妥，撞上答非所问的概率小一半，又不至于把整池压成一句话。
  if (cand === pool && pool.length > 2) cand = [pool[0]].concat(pool);
  return cand[_hashOf(seed) % cand.length] || null;
}

/**
 * 从玩家原话里认出该答哪一层（纯函数）
 * 口径：命中字数最多的关键词组胜出；一个都没命中返回 ''（页面退回盘的根基说）。
 * @param {string} text 玩家原话
 */
export function askDimOf(text) {
  const s = String(text == null ? '' : text);
  if (!s) return '';
  let best = '';
  let bestPri = 0;
  let bestScore = 0;
  for (let i = 0; i < _ADK.length; i++) {
    const row = _ADK[i] || {};
    const keys = row.keys || [];
    let score = 0;
    for (let j = 0; j < keys.length; j++) {
      if (s.indexOf(keys[j]) >= 0) score += String(keys[j]).length;
    }
    if (!score) continue;
    // 先比层级再比分数：专属领域(3) ＞ 通用描述(2) ＞ 时间限定(1)
    // 于是「我和对象合得来吗」答感情（对象 pri3）而不是人际（合得来 pri2）；
    // 「今年财运」答钱财（财 pri3）而不是流年（今年 pri1）。
    const pri = row.temporal ? 1 : (Number(row.pri) || 2);
    if (pri > bestPri || (pri === bestPri && score > bestScore)) {
      bestPri = pri;
      bestScore = score;
      best = row.dim || '';
    }
  }
  return best;
}

/**
 * 自由提问作答（纯函数，Node 可断言）
 * 与 masterAnswer 同构，页面可直接复用同一套渲染。
 * @param {object} chart 命盘
 * @param {string} master 师父名
 * @param {string} text 玩家原话
 * @param {string} [today] 日期 YYYY-MM-DD，掺进取料种子：同一天不变脸，隔天换一句
 */
export function askFree(chart, master, text, today) {
  const raw = String(text == null ? '' : text).trim();
  const who = master || '李淳风';
  const tone = _MT[who] || _MT['李淳风'] || { open: [''], close: '' };
  const base = {
    noChart: false, empty: false, tooLong: false, greet: false,
    master: who, q: raw, dim: '', say: '', points: [], quote: '', src: '', bai: '',
    tail: (_ASK && _ASK.ASK_TAIL) || '', disclaimer: (_ASK && _ASK.ASK_DISCLAIM) || '', ai: false,
  };

  if (!raw) return Object.assign({}, base, { empty: true, say: (_AQC.empty || '') });
  if (raw.length > 50) return Object.assign({}, base, { tooLong: true, say: (_AQC.tooLong || '') });

  // 只是打个招呼
  const greetKeys = ((_AA && _AA.ASK_GREET) || {}).keys || [];
  const low = raw.toLowerCase();
  for (let i = 0; i < greetKeys.length; i++) {
    if (low.indexOf(String(greetKeys[i]).toLowerCase()) >= 0) {
      return Object.assign({}, base, { greet: true, say: ((_AA && _AA.ASK_GREET) || {}).say || '' });
    }
  }

  // 盘上没日主就算没盘（旧档重排失败时会有空壳对象）—— 这时先生看不见东西，先请玩家去立命籍
  if (!chart || !chart.dayGan) {
    return Object.assign({}, base, {
      noChart: true,
      say: (_AQC.noChart || (_ASK && _ASK.ASK_NO_CHART) || ''),
      disclaimer: (_ASK && _ASK.ASK_DISCLAIM) || '',
    });
  }

  // 种子里带日期：同一天同一句不变脸（刷十次还是那句），隔天再问换一句说法 ——
  // 有活人的参差，又没有「刷新一次变一次」的轻浮感。
  const seed = String(who) + '|' + raw + '|' + String(today == null ? '' : today);
  const dict = askSlots(chart);

  // ⓪ 护栏：气话、命理不该答的、命理之外的 —— 先接住，再转到盘上能说的那一头（不硬答）
  try {
    const g = askGuardOf(raw);
    if (g) {
      const row = _stablePick(g.rows || [], seed);
      if (row && row.say) {
        return Object.assign({}, base, {
          guard: g.kind || 'refuse',
          sub: g.sub || '',
          say: askFillText(row.say, dict),
          points: (row.points || []).map((p) => askFillText(p, dict)).filter(Boolean),
        });
      }
    }
  } catch (e) {
    /* 护栏取不出就继续往下走，绝不因为这一层把整块带空 */
  }

  const dim = askDimOf(raw);

  // 古籍原句：同一句话每次取同一句（按师父+原话做种，不掺日期 —— 出处句要稳）
  const quotes = (CORPUS && CORPUS.quotes) ? CORPUS.quotes : [];
  const q1 = quotes.length ? _stablePick(quotes, String(who) + '|' + raw) : null;
  const open = _stablePick(tone.open || [], String(who) + '|' + raw);

  // ① 没听明白（认不出话题）：不硬套某个话题，改成摆盘 + 指明能问什么
  if (!dim) {
    try {
      const u = askUnknownPick(seed);
      if (u && u.say) {
        return Object.assign({}, base, {
          dim: '',
          guard: 'unknown',
          say: askFillText(u.say, dict),
          points: (u.points || []).map((p) => askFillText(p, dict)).filter(Boolean),
          quote: q1 ? String(q1[1] || '') : '',
          src: q1 ? String(q1[2] || '') : '',
          bai: q1 ? String(q1[3] || '') : '',
        });
      }
    } catch (e) { /* 同上，取不出就往下走 */ }
  }

  // ② 优先走离线语料（AI 预生成、按盘填充）
  try {
    const picked = askCorpusPick(dim || 'level', seed, raw);
    if (picked) {
      const dict = askSlots(chart);
      const say = askFillText(picked.say, dict);
      const pts = (picked.points || []).map((p) => askFillText(p, dict)).filter(Boolean);
      if (say) {
        return Object.assign({}, base, {
          dim: dim,
          corpus: true,
          say: [open, say].filter(Boolean).join(' '),
          points: pts,
          quote: q1 ? String(q1[1] || '') : '',
          src: q1 ? String(q1[2] || '') : '',
          bai: q1 ? String(q1[3] || '') : '',
        });
      }
    }
  } catch (e) {
    /* 语料取不出（模块没跟上 / 槽位异常）就静默退回规则引擎，绝不让这一块空掉 */
  }

  // ② 退回规则引擎（按盘取事实作答）
  const lead = dim ? (_ADL[dim] || '') : ((_AA && _AA.ASK_FALLBACK_LEAD) || '');
  const points = askFacts(chart, dim || 'level');

  return Object.assign({}, base, {
    dim: dim,
    corpus: false,
    say: [open, lead].filter(Boolean).join(' '),
    points: points,
    quote: q1 ? String(q1[1] || '') : '',
    src: q1 ? String(q1[2] || '') : '',
    bai: q1 ? String(q1[3] || '') : '',
  });
}

/**
 * 每日限额（纯函数）：全员统一的额度，跨天自动归零
 * @param {object} state 已存的状态 {date,n}
 * @param {string} today YYYY-MM-DD
 * @param {boolean} [isVip] 废弃参数（付费会员体系已移除，保留只为兼容旧调用点，不参与判定）
 */
export function askQuota(state, today) {
  const st = state && typeof state === 'object' ? state : {};
  const day = String(today || '');
  const limit = Number(_AQ.daily) || 10;
  const n = st.date === day ? (Number(st.n) || 0) : 0;
  return {
    date: day, n: n, limit: limit,
    left: Math.max(0, limit - n),
    can: n < limit,
    word: n >= limit ? (_AQC.used || '') : (_AQC.left ? _AQC.left(Math.max(0, limit - n)) : ''),
  };
}

/**
 * 花掉一次提问额度（纯函数）
 * @returns {{st:object, ok:boolean, q:object}} ok=false 表示额度已用尽，不该发问
 */
export function askConsume(state, today) {
  const q = askQuota(state, today);
  if (!q.can) return { st: { date: q.date, n: q.n }, ok: false, q: q };
  const st = { date: q.date, n: q.n + 1 };
  return { st: st, ok: true, q: askQuota(st, today) };
}

/* ==================== 小道下山（Step 4 · 出师） ==================== */

/**
 * 出师条件判定（纯函数）
 * 段位口径：太史(150) 才够出师试资格；三十六课全通 + 出师试通过 = 可下山。
 * @param {{hasChart:boolean, lessonDone:number, total:number, rep:number, examPassed:boolean}} o
 */
export function hillState(o) {
  const s = o && typeof o === 'object' ? o : {};
  const total = Number(s.total) > 0 ? Number(s.total) : 36;
  const lessonDone = Number(s.lessonDone) || 0;
  const rep = Number(s.rep) || 0;
  const hasChart = !!s.hasChart;
  const examPassed = !!s.examPassed;
  const lacks = [];
  if (!hasChart) lacks.push('chart');
  if (lessonDone < total) lacks.push('lesson');
  // 测试期全开：不看官声这一项（见 logic/test-open.js）
  if (!TEST_OPEN && rep < 150) lacks.push('rep');
  if (!examPassed) lacks.push('exam');
  return {
    ready: lacks.length === 0,
    lacks,
    // 够资格考出师试：已立命籍 + 三十六课全通 + 声望到太史
    canExam: hasChart && lessonDone >= total && (TEST_OPEN || rep >= 150),
    lessonDone, total, rep, hasChart, examPassed,
    pct: Math.min(100, Math.round((lessonDone / Math.max(1, total)) * 100)),
  };
}

export default { W5, c5, wx5, SS_AB, ZHI_HIDE, GUARD, XIAOXI, BEAST, ZHI_PIN, godImgOf, INCENSE_MAX, INCENSE_WORDS, INCENSE_FULL, incenseToday, lightIncense, proTable, proRows, PRO_ROWS, xunKong, yunStrip, dayunYears, liuyue, chartMeta, shaGroups, allShaNames, godOf, gzStr, careerReport, personalityReport, seasonOf, truesightReport, yuanFenLayer, hepanReport, relationName, chartFromLunar, pillarsStr, chartLite, fromLite, inviteState, masterAnswer, askDimOf, askFree, askQuota, askConsume, askSlots, askFillText, askCorpusPick, askGuardOf, askUnknownPick, riskNormalize, textRisk, secCheckUrl, hillState };
