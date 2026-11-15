// 江氏小六壬 · 起课引擎（占事两转 + 四层盘面 + 用神断课）
// ---------------------------------------------------------------------------
// 【体系分界 · 必读】
// 本文件是「起一课」页的**唯一**引擎。旧通行掌诀一系（月起日、日上起时三转、
// 末宫即答案）留在 logic/liuren.js，只服务知识层题库／科普，已标 deprecated；
// 两套共享的只有掌诀点位与六宫次序，配表、断辞、读法绝不交叉引用。
// 过渡期的显式标注见 data/liuren-jiang.js 的 JS_COURSE_NOTE。
//
// 【三者起点不同源，永远别混着推】
//   ① 隔位排地支：自 selfPalace 安时支，六宫顺行每格跳两支；
//   ② 定六亲：以时辰地支五行为「我」，按生与管的现场关系算；
//   ③ 装六神：按地支配固定表，不是循环起神；
//   ④ 起五星：自 dayPalace 起木星，六宫顺行 木火土金水天空。
//
// 【合规】术语只以拼音 key 存在，展示层走 data/liuren-jiang.js 的替换词；
// 注释不抄硬禁单字；宫名常量保留，新增句子里只用「空」或「这一格空着」指代末宫。
// 末宫（selfPalace）只是坐标原点，**绝不是答案**。
//
// 【v3.1 解读层改造 · 算法一行不动】
// 主答案由「分科 → 该科专属分类断法读用神临宫 → 叠自身／五星／六神
// → 收束成一句 headline」产出，见 keAnswerJiang。
// 旧 72 格固定读法已退出主链路（独立归档、只服务知识层），旧提醒层已整块摘掉。
// 通用六宫义降为语料层，只在盘面座位与二级折叠出现，不进主答案的三段。
//
// 【v4 转太极 · 仍属解读层，算法骨架一字未动】
// 第二层「问的是谁」不再换用神：用神类别与断法表恒由主科定，对象位只改看盘的原点
// → 六亲整盘重贴 → 主科原来那张名牌在重贴盘重新落宫。三个原点永远分开：
//   dayPalace = 头顶那层的起点；selfPalace = 用户本人；taijiPalace = 本问改盯的那一头。
// selfPalace 绝不被覆写，dirNote / selfNote 一律读原盘。

import {
  JS_GODS, JS_ZHI, JS_ZHI_WX, JS_SHENG, JS_GUAN, JS_SHEN_BY_ZHI,
  JS_STARS, JS_STAR_WX, JS_STAR_CN, JS_SHEN_CN, JS_YONGSHEN,
  JS_OBJECTS, JS_LEAN_BY_GOD, JS_DIR_NOTE, JS_DIR_SRC, JS_QI_NOTE, JS_QI_KONG,
  JS_SRC, JS_DISCLAIMER,
} from '../data/liuren-jiang.js';
import { JS_FENLEI, JS_FENLEI_SRC } from '../data/liuren-jiang-fenlei.js';
import { ASK_KINDS } from '../data/liuren-ask.js';
import { Lunar } from '../engine/esm/lunar.js';

const N = 6;

/** 顺数：自 from 宫起第 1 下，走到第 step 个（1-based），返回落宫索引 */
export function jiangWalk(from, step) {
  const s = Number(step);
  if (!isFinite(s)) return ((from % N) + N) % N;
  return ((((from % N) + (s - 1)) % N) + N) % N;
}

/** 数字入口：n ÷ 6 取余，余 0 作 6（不得直接当步数） */
export function jiangMod6(n) {
  const raw = Math.abs(Math.trunc(Number(n) || 0));
  const v = raw % 6;
  return v === 0 ? 6 : v;
}

/** 六亲：以时支五行 me 为「我」，看该宫地支五行 wx 与我的关系 */
function qinOf(wx, me) {
  if (wx === me) return 'xiongdi';          // 同类
  if (JS_SHENG[wx] === me) return 'fumu';   // 生我
  if (JS_SHENG[me] === wx) return 'zisun';  // 我生
  if (JS_GUAN[wx] === me) return 'guangui'; // 管着我
  if (JS_GUAN[me] === wx) return 'qicai';   // 我管得着
  return 'xiongdi';
}

/**
 * 排盘：给六个座位发四层名牌。
 * @returns {object} pan[0..5] = { zhi, wx, qin, shen, star, step }
 */
export function jiangPan(dayPalace, selfPalace, hourIdx) {
  const h = ((Number(hourIdx) || 0) % 12 + 12) % 12;
  const d = ((Number(dayPalace) || 0) % N + N) % N;
  const s = ((Number(selfPalace) || 0) % N + N) % N;
  const me = JS_ZHI_WX[JS_ZHI[h]];
  const pan = {};
  // ① 地支 + ② 六亲 + ③ 六神：起点都是 selfPalace
  for (let k = 0; k < N; k++) {
    const p = (s + k) % N;
    const zhi = JS_ZHI[(h + 2 * k) % 12];
    const wx = JS_ZHI_WX[zhi];
    pan[p] = {
      zhi, wx,
      qin: p === s ? 'zishen' : qinOf(wx, me),
      shen: JS_SHEN_BY_ZHI[zhi],
      star: '',
      step: k,
    };
  }
  // ④ 五星：起点是 dayPalace（不是 selfPalace）
  for (let k = 0; k < N; k++) pan[(d + k) % N].star = JS_STARS[k];
  return pan;
}

/** 课体构造：两转、route 三点、盘面四层 */
function buildJiang(dayPalace, selfPalace, hourIdx, mode, extra) {
  const h = ((Number(hourIdx) || 0) % 12 + 12) % 12;
  const label = (extra && extra.dayLabel) || '这一日';
  return Object.assign({
    jiang: true,
    mode,                       // 'lunar' 农历日 | 'number' 报数
    dayPalace,                  // 第一转落宫 = 五星起点
    selfPalace,                 // 第二转落宫 = 自身 / 坐标原点（非答案）
    hourIdx: h,
    zhi: JS_ZHI[h],
    zhiStep: h + 1,             // 子1 … 亥12
    route: [0, dayPalace, selfPalace],
    steps: [
      { i: 1, from: '大安', to: JS_GODS[dayPalace].n, note: '自大安起，数到 ' + label },
      { i: 2, from: JS_GODS[dayPalace].n, to: JS_GODS[selfPalace].n,
        note: '由日落之宫起时辰，数到' + JS_ZHI[h] + '时' },
    ],
    pan: jiangPan(dayPalace, selfPalace, h),
    yongshen: '',               // 由所选科映射，见 keAnswerJiang
    name: JS_GODS[selfPalace].n, // 仅作原点标记，兼容旧图组件；答案卡不得当结论展示
    src: JS_SRC,
    disclaimer: JS_DISCLAIMER,
  }, extra || {});
}

/** 两转核心：大安起日 → 由日落之宫起时辰 */
function twoTurn(dayNum, hourIdx, mode, extra) {
  const h = ((Number(hourIdx) || 0) % 12 + 12) % 12;
  const dayPalace = jiangWalk(0, Math.abs(Number(dayNum) || 1));
  const selfPalace = jiangWalk(dayPalace, h + 1);
  return buildJiang(dayPalace, selfPalace, h, mode, extra);
}

/** 农历日起课（占事正路） */
export function qiKeJiangByDay(day, hourIdx) {
  const d = Math.abs(Number(day) || 1);
  return twoTurn(d, hourIdx, 'lunar', { dayNum: d, dayLabel: '农历 ' + d + ' 日' });
}

/** 报数起课：先 n ÷ 6 取余（余 0 作 6），余数为日 */
export function qiKeJiangByNum(n, hourIdx) {
  const raw = Math.abs(Math.trunc(Number(n) || 0));
  const rem = jiangMod6(raw);
  return twoTurn(rem, hourIdx, 'number', {
    rawNum: raw, dayNum: rem,
    dayLabel: '报数 ' + raw + '，除以 6 余 ' + rem,
  });
}

/** 今日农历日 + 自选时辰（页面「按时辰」入口，仍是两转） */
export function qiKeJiangToday(hourIdx) {
  let lu = null;
  try {
    const u = Lunar.fromDate(new Date());
    const m = u.getMonth();
    lu = { m: Math.abs(m), d: u.getDay(), leap: m < 0 };
  } catch (e) { /* 取不到农历就按初一起课，不抛 */ }
  const d = lu ? lu.d : 1;
  const r = qiKeJiangByDay(d, hourIdx);
  r.picked = true;
  r.lunarNote = lu ? ('农历 ' + lu.m + ' 月' + d + ' 日') : '农历月日未取到，按初一起课';
  return r;
}

/**
 * 占命三转（月→日→时）：**留函数不接页面**，供防串门对照断言验算。
 * 同一输入占事得 A、占命得 B，落宫不同 —— 转数错一步，整盘全偏。
 */
export function qiKeJiangByMing(month, day, hourIdx) {
  const m = Math.abs(Number(month) || 1);
  const d = Math.abs(Number(day) || 1);
  const h = ((Number(hourIdx) || 0) % 12 + 12) % 12;
  const p1 = jiangWalk(0, m);
  const p2 = jiangWalk(p1, d);
  const p3 = jiangWalk(p2, h + 1);
  const r = buildJiang(p2, p3, h, 'ming', {
    mingMonth: m, mingDay: d,
    dayLabel: m + ' 月',
  });
  r.route = [0, p1, p2, p3];
  r.ming = true;
  return r;
}

/** 主科清单（与数据层同一张表，页面选择器照这个渲染；不设格数常量） */
export function jiangKinds() { return ASK_KINDS || []; }

/** 第二层「问的是谁」（只列一盘里必现的对象位，空 key 表示不特别指定） */
export function jiangObjects() { return JS_OBJECTS || []; }

/** 按 key 取一科 */
export function jiangKindOf(k) {
  const s = String(k || '').trim();
  if (!s) return null;
  return (ASK_KINDS || []).filter((x) => x.k === s)[0] || null;
}

/** 宫名进句子时的写法：末宫只写「空」，不把六宫固定名带进新写的句子里。
 *  盘面座位列仍用完整宫名（固定名允许），这里管的是新拼的读法句子。 */
function godCn(g) { return g.k === 'kongwang' ? '空' : g.n; }

/** 找用神落在哪一宫 */
export function jiangYongPalace(ke, ys) {
  if (!ke || !ke.pan || !ys) return -1;
  if (ys.type === 'gong') {
    const i = JS_GODS.findIndex((g) => g.k === ys.key);
    return i;
  }
  for (let p = 0; p < N; p++) {
    const c = ke.pan[p];
    if (ys.type === 'qin' && c.qin === ys.key) return p;
    if (ys.type === 'shen' && c.shen === ys.key) return p;
  }
  return -1;
}

/** 五星帮压：以用神临宫的地支五行为承受方；天空不参与，不下定论 */
export function jiangHelp(star, wx) {
  const sw = JS_STAR_WX[star];
  if (!sw) return { help: 'kong', note: '这一格头顶空着，不参与帮与压，这一段先不下定论。' };
  if (JS_SHENG[sw] === wx) return { help: 'bang', note: '头顶那层帮了一把，这一段省力些。' };
  if (JS_GUAN[sw] === wx) return { help: 'ya', note: '头顶那层压了一头，这一段费劲些，慢一点更稳。' };
  return { help: 'ping', note: '头顶那层不偏不倚，按平常节奏走。' };
}

/**
 * 断课（v4 解读层）：分科 → 取用神（类别恒由主科定）→ 可换太极点重贴六亲
 *   → 该科专属断法读用神临宫 → 对照自身 / 五星 / 六神 → 收束成一句 headline
 *   → 落地动作 → 盘面只作证据。
 * ⚠️ 起课算法一字未动；本函数只管「盘排好之后怎么读」，转太极亦属解读层。
 * ⚠️ 主答案来自 data/liuren-jiang-fenlei.js，绝不把 selfPalace 宫名或通用六宫义当结论。
 * ⚠️ fang 恒为用神临宫的配表方位；dirNote 恒由自身宫派生，两套并存、互不赋值。
 * ⚠️ 第二层改的是**看盘的原点**，不是用神：对象位在原盘定位 → 六亲整盘重贴 →
 *    主科原来那张名牌在重贴盘重新落宫；用神类别与断法表一律不换。
 *    selfPalace 是用户本人，dirNote / selfNote 都读原盘，绝不覆写。
 */
export function keAnswerJiang(ke, kind, objectKey) {
  if (!ke || !ke.jiang || !ke.pan) return null;
  const k = jiangKindOf(kind);
  if (!k) return null;
  const f = JS_FENLEI[k.k];
  if (!f) return null;
  const meta = (JS_FENLEI_SRC || {})[k.k];
  const ys = JS_YONGSHEN[k.k];               // 用神类别恒由主科定，第二层不覆盖
  if (!ys) return null;
  const obj = objectKey
    ? ((JS_OBJECTS || []).filter((o) => o.k === objectKey && o.qin)[0] || null)
    : null;

  // 原盘的用神落宫：只作对照基线，不进 UI，供复盘与防回归断言。
  const yongPalaceBefore = jiangYongPalace(ke, ys);

  // 换原点：只有六亲类主科且对象位不是「自己」时才生效。
  // 「自己」位重贴后六亲与原盘逐格相同，是恒等变换，实现为不转。
  const canRotate = ys.type === 'qin' && !!obj && obj.qin !== 'zishen';
  const t = canRotate ? jiangYongPalace(ke, { type: 'qin', key: obj.qin }) : -1;
  let work = ke;
  if (canRotate && t >= 0) work = jiangRotate(ke, t, obj.n);

  // 重贴盘里重新定位主科原来那张名牌；万一找不到就回落不转并给中性说明，绝不硬凑。
  let p = jiangYongPalace(work, ys);
  let fallbackNote = '';
  if (p < 0 && work !== ke) {
    work = ke;
    p = jiangYongPalace(ke, ys);
    fallbackNote = '这一头换了原点后没找到原来那张名牌，仍按本来的位置读。';
  }
  if (p < 0) return null;

  const g = JS_GODS[p];
  const cell = work.pan[p];
  const c = f[g.k];
  if (!c) return null;
  // 五星帮压：以用神临宫的地支五行为承受方；天空不参与，不下定论。
  // 这是落地解释，不是原书原句；口径自 v1 起未改。
  const hp = jiangHelp(cell.star, cell.wx);
  const selfG = JS_GODS[ke.selfPalace];      // 自身恒读原盘，不随太极点走

  const dirNote = JS_DIR_NOTE[ke.selfPalace] || '';
  const qiNote = hp.help === 'kong' ? JS_QI_KONG : (JS_QI_NOTE[p] || '');
  const lean = JS_LEAN_BY_GOD[g.k] || '按平常节奏';
  const duanClean = String(c.duan).replace(/。$/, '');
  const firstYi = String(c.yi).split(/[；;]/)[0].replace(/[。；;]\s*$/, '');
  // 收束判断只拼已有字段，不引入新算法；倾向词与断辞同源于用神临宫，
  // 必须是一条明确倾向，不许「既好又不好」。五星那一层另在四步叠读里说明。
  const headline = lean + '——' + duanClean + '；'
    + hp.note.replace(/。$/, '') + '，' + firstYi + '。';
  // 换了原点要明说：同一科这次为什么落在另一格。只在真转时出现。
  const taijiNote = work.rotated
    ? '这一课改从「' + work.taijiName + '」那头看，六亲已重贴；同一张牌落到了「' + godCn(g) + '」这一格。'
    : fallbackNote;

  return {
    kind: k.k, kindName: k.n, kindSub: k.sub,
    yongshen: ys,
    objectKey: obj ? obj.k : '',
    objectName: obj ? obj.n : '',
    rotated: !!work.rotated,
    taijiPalace: work.rotated ? work.taijiPalace : -1,
    taijiName: work.rotated ? work.taijiName : '',
    taijiNote,
    yongPalaceBefore,
    yongPalace: p,
    yongGod: godCn(g),
    duan: c.duan,
    bai: '这一问该盯的是「' + ys.cn + '」，它落在「' + godCn(g) + '」。' + c.bai,
    yi: c.yi,
    fang: g.pos,                       // 六宫配表方位（不是原书方向断法）
    dirNote,                          // 以自身宫为坐标的相对留意方向
    dirSrc: JS_DIR_SRC,
    qiNote,                           // 以用神临宫定数为准的量级感觉
    selfNote: '你自己站在「' + godCn(selfG) + '」：' + selfG.duan,
    starNote: hp.note,
    help: hp.help,
    starCn: JS_STAR_CN[cell.star],
    shenNote: JS_SHEN_CN[cell.shen],
    headline,
    fenleiShort: meta ? meta.short : '',
    fenleiSrc: meta ? meta.src : '',
    src: JS_SRC + (meta ? ' ' + meta.src : ''),
    disclaimer: JS_DISCLAIMER,
  };
}

/**
 * 换个角度看（转太极）：只重贴六亲，四层其余字段与两个原点一律不动。
 * ⚠️ selfPalace 恒为用户本人，绝不覆写；dayPalace 是头顶那层的起点，也不动。
 *    新原点另存 taijiPalace，供答案卡说明与复盘，不当盘面卡的自身坐标。
 */
export function jiangRotate(ke, newTaijiPalace, objectName) {
  if (!ke || !ke.pan) return null;
  const p = ((Number(newTaijiPalace) || 0) % N + N) % N;
  const me = ke.pan[p].wx;                 // 新「我」= 太极点那宫的地支五行
  const pan = {};
  for (let i = 0; i < N; i++) {
    pan[i] = Object.assign({}, ke.pan[i], {
      qin: i === p ? 'zishen' : qinOf(ke.pan[i].wx, me),
      // zhi / wx / shen / star / step 一律不写，保持原值
    });
  }
  return Object.assign({}, ke, {
    taijiPalace: p,
    taijiName: objectName || '',
    pan,
    rotated: true,
    // selfPalace 与 dayPalace 原值由 Object.assign 带回，绝不覆写
  });
}

export default {
  jiangWalk, jiangMod6, jiangPan,
  qiKeJiangByDay, qiKeJiangByNum, qiKeJiangToday, qiKeJiangByMing,
  jiangKinds, jiangObjects, jiangKindOf, jiangYongPalace, jiangHelp, keAnswerJiang, jiangRotate,
};
