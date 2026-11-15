/**
 * 江氏小六壬 · 分类断法与解读层防回归（2026-11-15 v3.1 新增）
 *
 * 对应《给阿辰_问的方向框架改造_交接任务书》§5、§8 与《开工前必读》§7 三条自证断言。
 * verify-all.mjs 自动扫 tools/verify-*.mjs，无需改 package.json。
 *
 * 九组防线：
 *   [一] 清单与表结构：逐 key 对齐定稿、格数派生、72 句两两不等、无同辈位
 *   [二] 864 组穷举：主科 × 12 时辰 × 6 日落之宫，一律非 null、盘面恰好两行高亮
 *   [三] 对象层穷举：第二层换原点重贴 × 主科 × 72 盘，用神与断法恒由主科定
 *   [四] 14 入口必现率：12 主科 + 方向 + 应期，72/72 全落地
 *   [五] 方位两套：dirNote 恒由自身宫、fang 恒由用神临宫，互不赋值
 *   [六] 起课算法未动：432 盘与课体哈希与改造前逐位一致；天空不下量级
 *   [七] 源码级守护：主链路不读归档表、无 rhythm、无主科数量硬编码
 *   [八] 合规：全表与全部答案对象零硬禁／狠词／自曝词
 *   [九] 主人复现课：报数 12 + 申时 + 姻缘，首屏给结论、同课换科给不同的话
 *
 * ⚠️ 断言按整串／整值匹配；哈希基线来自改造前的 src/logic/liuren-jiang.js，
 *    **别调松阈值，也别改基线** —— 那等于放起课算法偷偷变掉。
 */

import {
  jiangWalk, jiangMod6, jiangPan, qiKeJiangByDay, qiKeJiangByNum,
  jiangKinds, jiangObjects, jiangYongPalace, jiangHelp, keAnswerJiang,
} from '../src/logic/liuren-jiang.js';
import {
  JS_GODS, JS_YONGSHEN, JS_OBJECTS, JS_LEAN_BY_GOD,
  JS_DIR_NOTE, JS_DIR_SRC, JS_QI_NOTE, JS_QI_KONG, JS_QI_NO_KIND,
  JS_STARS, JS_STAR_WX, JS_SRC, JS_DISCLAIMER,
} from '../src/data/liuren-jiang.js';
import { ASK_KINDS, ASK_YONGSHEN } from '../src/data/liuren-ask.js';
import {
  JS_FENLEI, JS_FENLEI_SRC, JS_FENLEI_COUNT,
} from '../src/data/liuren-jiang-fenlei.js';
import { makeScan } from './_ban.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __d = dirname(fileURLToPath(import.meta.url));
const R = (p) => readFileSync(join(__d, '..', p), 'utf8');
let n = 0;
let bad = 0;
function A(cond, title, extra) {
  n++;
  if (cond) console.log('  ✓ ' + title + (extra ? '  「' + extra + '」' : ''));
  else { bad++; console.log('  ✗ ' + title + (extra ? '  「' + extra + '」' : '')); }
}
const scan = makeScan(A);
const head = (t) => console.log('\n' + t.replace(/^(.)\]\s*/, '[$1] '));

const HARD = [
  '克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百',
  '灾', '祸', '死', '亡', '鬼', '瘟', '官非', '破财', '血光', '牢狱',
];
const BAN = ['算命', '占卜', '改运', '转运', '化煞', '趋吉避凶', '测一测', '算一算', '开光', '做法事'];
const GOD_KEYS = JS_GODS.map((g) => g.k);
const KEYS = ASK_KINDS.map((k) => k.k);
const OBJ = JS_OBJECTS.filter((o) => o.qin);
const SPEC_KEYS = [
  'xunwu', 'chuxing', 'yinxin', 'qiucai', 'qiuzhi', 'xiangchu',
  'guiren', 'taozhai', 'cisong', 'xunren', 'xushi', 'zhiye',
];

/* ==================== [一] 清单与表结构 ==================== */
head('一] 清单与分类断法表结构');

A(KEYS.join('/') === SPEC_KEYS.join('/'), '主科逐 key 与 v3.1 §4.2.1 定稿一致', KEYS.join('/'));
A(jiangKinds().length === KEYS.length, '引擎清单与数据层同长（由清单派生）');
A(KEYS.every((k) => ASK_YONGSHEN[k] === JS_YONGSHEN[k].key),
  'ASK_YONGSHEN 与 JS_YONGSHEN 逐科一致（单一事实源不打架）');
A(Object.keys(JS_YONGSHEN).length === KEYS.length
  && KEYS.every((k) => ['qin', 'shen', 'gong'].indexOf(JS_YONGSHEN[k].type) >= 0),
  '用神映射表逐项齐全，类型只许 qin／shen／gong');
A(KEYS.every((k) => JS_YONGSHEN[k].key !== 'xiongdi')
  && OBJ.every((o) => o.qin !== 'xiongdi'),
  '主科与对象位均不含同辈位（33% 必现率的断链根已拔掉）');
A((ASK_KINDS.find((k) => k.k === 'xiangchu') || {}).n === '姻缘'
  && JS_YONGSHEN.xiangchu.key === 'qinglong',
  '「姻缘」二字按主人拍板保留，用神改取参看的那一神');
A(jiangObjects().length === JS_OBJECTS.length && OBJ.length === 5,
  '第二层对象位一期已上，且只列五个 100% 必现位');

A(Object.keys(JS_FENLEI).length === KEYS.length
  && KEYS.every((k) => JS_FENLEI[k] && Object.keys(JS_FENLEI[k]).length === GOD_KEYS.length),
  '每科都有六格专属断法（由主科数 × 六宫派生）');
A(JS_FENLEI_COUNT === KEYS.length * GOD_KEYS.length,
  '实有格数与派生格数一致', String(JS_FENLEI_COUNT) + ' = ' + KEYS.length + ' × ' + GOD_KEYS.length);
A(KEYS.every((k) => GOD_KEYS.every((g) => {
  const c = JS_FENLEI[k][g];
  return c && c.duan && c.bai && c.yi;
})), '每格三字段非空（收束句 / 白话 / 宜忌）');
A(Object.keys(JS_FENLEI_SRC).length === KEYS.length
  && KEYS.every((k) => JS_FENLEI_SRC[k].short && JS_FENLEI_SRC[k].src),
  '每科一条断法短名与出处');

const allDuan = [];
KEYS.forEach((k) => GOD_KEYS.forEach((g) => allDuan.push(JS_FENLEI[k][g].duan)));
A(new Set(allDuan).size === allDuan.length, '全部收束句两两不等',
  String(new Set(allDuan).size) + '/' + allDuan.length);
A(allDuan.every((d) => JS_GODS.every((g) => g.duan !== d)),
  '收束句均不等于通用六宫义（通用义已降为语料层）');
const SAME_YS = [['yinxin', 'xunren'], ['qiucai', 'taozhai'], ['qiuzhi', 'zhiye']];
A(SAME_YS.every(([a, b]) => GOD_KEYS.every((g) => JS_FENLEI[a][g].duan !== JS_FENLEI[b][g].duan)),
  '同用神不同科逐宫断辞互不相同（求财 / 讨账是两套话）');

/* ==================== [二] 864 组穷举 ==================== */
head('二] 主科 × 12 时辰 × 6 日落之宫 穷举');

let total = 0;
let nullBad = 0;
let palaceBad = 0;
let highlightBad = 0;
let fieldBad = 0;
let headlineBad = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    KEYS.forEach((kk) => {
      total++;
      const a = keAnswerJiang(k, kk);
      if (!a || a.kind !== kk) { nullBad++; return; }
      if (!(a.yongPalace >= 0 && a.yongPalace < GOD_KEYS.length)) palaceBad++;
      // 盘面高亮：自身恰好一行、用神恰好一行（页面 panRows 的同款判定）
      const rows = JS_GODS.map((g, i) => ({ self: i === k.selfPalace, yong: i === a.yongPalace }));
      if (rows.filter((r) => r.self).length !== 1 || rows.filter((r) => r.yong).length !== 1) highlightBad++;
      const c = JS_FENLEI[kk][GOD_KEYS[a.yongPalace]];
      if (a.duan !== c.duan || a.yi !== c.yi || a.bai.indexOf(c.bai) < 0
        || a.rhythm !== undefined) fieldBad++;
      if (!a.headline || a.headline.indexOf(c.duan.replace(/。$/, '')) < 0
        || a.headline.indexOf(JS_GODS[k.selfPalace].n) >= 0) headlineBad++;
    });
  }
}
A(total === KEYS.length * 12 * GOD_KEYS.length,
  '穷举组数由清单长度派生', String(total) + ' = ' + KEYS.length + ' × 12 × ' + GOD_KEYS.length);
A(nullBad === 0, '所有组合 keAnswerJiang 均返回非 null（含主人那课）', '不符 ' + nullBad);
A(palaceBad === 0, '用神临宫恒在 0–5 之间', '不符 ' + palaceBad);
A(highlightBad === 0, '盘面恰好高亮自身一行、用神一行', '不符 ' + highlightBad);
A(fieldBad === 0, '主答案三段逐格取自该科专属断法，且无 rhythm', '不符 ' + fieldBad);
A(headlineBad === 0, '每组都有一句收束判断，且结论句不含自身宫名', '不符 ' + headlineBad);

/* ==================== [三] 对象层穷举（v4：换原点，不换用神） ==================== */
head('三] 第二层「问的是谁」穷举 · 转太极重贴');

let objTotal = 0;
let objBad = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    KEYS.forEach((kk) => OBJ.forEach((o) => {
      objTotal++;
      const a = keAnswerJiang(k, kk, o.k);
      const ys = JS_YONGSHEN[kk];
      const wantRotate = ys.type === 'qin' && o.qin !== 'zishen';
      if (!a || a.kind !== kk || a.objectKey !== o.k || a.yongshen.key !== ys.key
        || a.rotated !== wantRotate || !(a.yongPalace >= 0)
        || a.duan !== JS_FENLEI[kk][GOD_KEYS[a.yongPalace]].duan
        || a.dirNote !== JS_DIR_NOTE[k.selfPalace]) objBad++;
    }));
  }
}
A(objTotal === KEYS.length * 12 * GOD_KEYS.length * OBJ.length,
  '对象层组数由清单 × 时辰 × 日落之宫 × 对象位派生', String(objTotal));
A(objBad === 0, '换原点后仍由本科断法出话，用神类别与自身坐标都不动', '不符 ' + objBad);

/* ==================== [四] 14 入口必现率 ==================== */
head('四] 12 主科 + 2 常驻段 · 72 盘必现率');

const HIT = {};
KEYS.forEach((k) => { HIT[k] = 0; });
let dirHit = 0;
let qiHit = 0;
let panCount = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    panCount++;
    KEYS.forEach((kk) => { if (keAnswerJiang(k, kk)) HIT[kk]++; });
    const any = keAnswerJiang(k, KEYS[0]);
    if (any && any.dirNote && any.dirNote === JS_DIR_NOTE[k.selfPalace]) dirHit++;
    if (any && any.qiNote && any.qiNote !== any.fang) qiHit++;
  }
}
A(panCount === 72, '统计覆盖 72 盘（12 时辰 × 6 日落之宫）', String(panCount));
A(KEYS.every((k) => HIT[k] === panCount),
  '12 主科用神全部 72/72 = 100% 可落宫', KEYS.map((k) => k + ':' + HIT[k]).join(' '));
A(dirHit === panCount && qiHit === panCount,
  '方向 / 应期两个常驻段同样 72/72 全落地', '方向 ' + dirHit + ' / 应期 ' + qiHit);
A(KEYS.length + 2 === 14, '可问入口合计 14（12 主科 + 2 常驻段）', String(KEYS.length + 2));

/* ==================== [五] 方位两套并存 ==================== */
head('五] 方位两套（互不赋值）');

let fangBad = 0;
let dirBad = 0;
let qiBad = 0;
let kongBad = 0;
let kongCases = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    KEYS.forEach((kk) => {
      const a = keAnswerJiang(k, kk);
      if (!a) return;
      if (a.fang !== JS_GODS[a.yongPalace].pos) fangBad++;
      if (a.dirNote !== JS_DIR_NOTE[k.selfPalace] || !a.dirNote || a.dirNote === a.fang) dirBad++;
      if (!a.qiNote || a.qiNote === a.fang || a.qiNote === a.dirNote) qiBad++;
      if (k.pan[a.yongPalace].star === 'tiankong') {
        kongCases++;
        if (a.help !== 'kong' || a.qiNote !== JS_QI_KONG) kongBad++;
      } else if (a.qiNote !== JS_QI_NOTE[a.yongPalace]) {
        qiBad++;
      }
    });
  }
}
A(fangBad === 0, 'fang 恒等于用神临宫的六宫配表方位', '不符 ' + fangBad);
A(dirBad === 0, 'dirNote 恒由自身宫派生、恒非空、从不与 fang 同值', '不符 ' + dirBad);
A(qiBad === 0, 'qiNote 恒由用神临宫定数派生、恒非空、从不与 fang / dirNote 同值', '不符 ' + qiBad);
A(kongCases > 0 && kongBad === 0,
  '天空临用神宫时 help=kong、qiNote 不下量级判断', kongCases + ' 组 / 不符 ' + kongBad);
A(R('src/logic/liuren-jiang.js').indexOf("JS_DIR_NOTE[ke.selfPalace]") >= 0
  && R('src/logic/liuren-jiang.js').indexOf('JS_QI_NOTE[p]') >= 0,
  '源码级：方向取自身宫、应期取用神临宫，两条派生不交叉');

/* ==================== [六] 起课算法未动 ==================== */
head('六] 起课算法逐位回归（改造前基线）');

/* 改造前（2026-11-15 16:47 取）的两个 SHA256，来自同一套穷举式子。
 * 解读层改造不得触碰 jiangWalk / jiangMod6 / jiangPan / twoTurn / buildJiang。 */
const PAN_BASE = 'ab5c6a9f66e0507e7586e37dbcb76b27dfce66a2c67953bb4094d30202d06352';
const QIKE_BASE = 'a7b54daf2697cadf6b22e3b69064ecc9856f90d416da82a69c374170af792f37';
let panS = '';
for (let d = 0; d < 6; d++) {
  for (let s = 0; s < 6; s++) {
    for (let h = 0; h < 12; h++) panS += JSON.stringify(jiangPan(d, s, h));
  }
}
let qiS = '';
for (let d = 1; d <= 30; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    qiS += [k.dayPalace, k.selfPalace, k.route.join(''), k.steps.map((x) => x.to).join('')].join('|') + ';';
  }
}
for (let num = 1; num <= 120; num++) {
  const k = qiKeJiangByNum(num, num % 12);
  qiS += [k.rawNum, k.dayNum, k.dayPalace, k.selfPalace].join('|') + ';';
}
A(createHash('sha256').update(panS).digest('hex') === PAN_BASE,
  '432 组四层盘面与改造前逐字节一致（隔位 / 六亲 / 六神 / 五星起点未动）');
A(createHash('sha256').update(qiS).digest('hex') === QIKE_BASE,
  '360 组农历日课 + 120 组报数课的落宫与两转来路逐字节一致');
A(jiangWalk(0, 1) === 0 && jiangWalk(3, 7) === 3 && jiangWalk(5, 12) === 4
  && jiangMod6(98) === 2 && jiangMod6(6) === 6 && jiangMod6(-7) === 1,
  '顺数与 n÷6 取余（余 0 当 6）基准值未动');
A(JS_STARS.join('/') === 'mu/huo/tu/jin/shui/tiankong' && JS_STAR_WX.tiankong === ''
  && jiangHelp('tiankong', '木').help === 'kong',
  '五星序列与天空不参与帮压的口径未动');
A([0, 1, 2, 3, 4, 5].every((d) => jiangPan(d, 2, 4)[d].star === 'mu'),
  '五星起点恒为「日」那一转的落宫 dayPalace（不是第一转、也不是自身宫）');

/* ==================== [七] 源码级守护 ==================== */
head('七] 源码级守护与数量红线');

const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const JSL = R('src/logic/liuren-jiang.js');
const JSD = R('src/data/liuren-jiang.js');
const FENLEI_SRC = R('src/data/liuren-jiang-fenlei.js');
const ASK_SRC_FILE = R('src/data/liuren-ask.js');
const LEGACY = R('src/data/liuren-ask-legacy.js');
A(JSL.indexOf('ASK_TABLE') < 0 && JSL.indexOf('liuren-ask-legacy') < 0
  && JSL.indexOf('rhythm') < 0,
  '江氏引擎不再 import 旧读法表、不再有旧提醒层');
A(KEX.indexOf('ASK_TABLE') < 0 && KEX.indexOf('rhythm') < 0
  && KEX.indexOf('节 奏 提 醒') < 0,
  '起课页不再引用旧读法表、旧提醒卡已整块下线');
A(FENLEI_SRC.indexOf('liuren-ask-legacy') < 0
  && FENLEI_SRC.indexOf('liuren-xiao.js') < 0,
  '分类断法表不与马前课一系配表／读法交叉引用');
A(LEGACY.indexOf('deprecated') >= 0
  && R('src/logic/liuren.js').indexOf('liuren-ask-legacy.js') >= 0
  && R('src/data/liuren-xiao-pedia.js').indexOf('liuren-ask-legacy.js') >= 0,
  '旧 72 格归档模块只被知识层（题库 / 科普）引用');
A(JSL.indexOf('JS_FENLEI[k.k]') >= 0 && JSL.indexOf('duan: c.duan') >= 0
  && JSL.indexOf('yi: c.yi') >= 0,
  '源码级：主答案三段取自该科专属断法');
A(JSL.indexOf('keAnswerJiang(ke, kind, objectKey)') >= 0,
  '源码级：断课函数接得住第二层对象位');
const NUM_FILES = [
  'src/data/liuren-ask.js', 'src/data/liuren-jiang.js', 'src/logic/liuren-jiang.js',
  'src/pkg-tool/pages/kex/kex.vue', 'tools/verify-liuren-ask.mjs',
  'tools/verify-liuren-jiang.mjs', 'tools/verify-jiang-fenlei.mjs',
];
const hardNum = NUM_FILES.filter((f) => /\b(?:ASK_KINDS|KEYS)\b[^\n]{0,40}===\s*12/.test(R(f)));
A(hardNum.length === 0, '源码与校验里主科数量硬编码（=== 12）零处', hardNum.join(', '));
A(ASK_SRC_FILE.indexOf('ASK_KINDS.length') >= 0,
  '清单文件头写明数量由 ASK_KINDS.length 派生');
A(KEX.indexOf('v-for="o in objects"') >= 0 && KEX.indexOf('pickObject(o.k)') >= 0,
  '第二层对象选择器一期已挂页面');
A(KEX.indexOf('class="hlcard"') >= 0 && KEX.indexOf('{{ headline }}') >= 0,
  '一句话结论卡已上，且独立于盘面表');
{
  const pHl = KEX.indexOf('class="hlcard"');
  const pPan = KEX.indexOf('六 宫 · 四 层 盘 面');
  A(pHl >= 0 && pPan >= 0 && pHl < pPan, '结论永远先于盘面（结果区顺序防回归）');
}

/* ==================== [八] 合规 ==================== */
head('八] 合规（A 档全软化 · 连注释一起读）');

const cellsText = KEYS.map((k) => GOD_KEYS.map((g) => {
  const c = JS_FENLEI[k][g];
  return c.duan + c.bai + c.yi;
}).join('\n')).join('\n');
const showText = [
  cellsText,
  Object.values(JS_FENLEI_SRC).map((s) => s.short + s.src).join('\n'),
  Object.values(JS_LEAN_BY_GOD).join('\n'),
  JS_DIR_NOTE.join('\n'), JS_DIR_SRC, JS_QI_NOTE.join('\n'), JS_QI_KONG, JS_QI_NO_KIND,
  JS_OBJECTS.map((o) => o.n + o.cn).join('\n'),
  ASK_KINDS.map((k) => k.n + k.sub + k.guide).join('\n'),
  JS_SRC, JS_DISCLAIMER,
].join('\n');
let ansAll = '';
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    KEYS.forEach((kk) => { ansAll += JSON.stringify(keAnswerJiang(k, kk)); });
  }
}
A(HARD.filter((w) => showText.indexOf(w) >= 0 || ansAll.indexOf(w) >= 0).length === 0,
  '全表与 864 组答案 · 硬禁／狠词单字零命中',
  HARD.filter((w) => showText.indexOf(w) >= 0 || ansAll.indexOf(w) >= 0).join('、'));
A(BAN.filter((w) => showText.indexOf(w) >= 0 || ansAll.indexOf(w) >= 0).length === 0,
  '全表与 864 组答案 · 自曝工具类词零命中');
A(ansAll.indexOf('空亡') < 0, '新拼的读法句子里只写「空」，不带六宫固定名进句');
scan('分类断法表与展示文案', showText);
scan('分类断法表源文件', FENLEI_SRC);
scan('主科清单源文件', ASK_SRC_FILE);
scan('江氏配表源文件', JSD);
scan('江氏引擎源文件', JSL);
scan('起课页源文件', KEX);
A(['生男生女', '胎儿性别', '合婚', '化解', '符咒', '禳解'].every((w) =>
  FENLEI_SRC.indexOf(w) < 0 && ASK_SRC_FILE.indexOf(w) < 0 && KEX.indexOf(w) < 0),
  '下册整册与个体化／性别类条目零进产品');

/* ==================== [九] 主人复现课自证 ==================== */
head('九] 主人复现课（报数 12 + 申时 + 姻缘）三条自证');

const k12 = qiKeJiangByNum(12, 8);
const a12 = keAnswerJiang(k12, 'xiangchu');
A(!!a12 && !!a12.headline && a12.headline.indexOf(JS_GODS[k12.selfPalace].n) < 0,
  '自证① 答案卡第一句是收束判断，不再掉进六行裸表兜底', a12 && a12.headline.slice(0, 30));
const b12 = keAnswerJiang(k12, 'qiucai');
A(!!b12 && a12.duan !== b12.duan,
  '自证② 同一课「姻缘」与「求财」给出不同的话（专属断辞已进主链路）',
  a12.duan.slice(0, 14) + ' / ' + b12.duan.slice(0, 14));
A(JS_GODS.map((g) => g.k).every((g) => JS_FENLEI.xiangchu[g].duan !== JS_FENLEI.qiucai[g].duan)
  && KEYS.every((k) => HIT[k] === panCount),
  '自证③ 864 组不断链、14 入口 100% 必现、校验里无 === 12 硬编码');
A(a12.dirNote && a12.qiNote && a12.fenleiShort && a12.fang
  && a12.dirNote !== a12.fang,
  '复现课两常驻段、断法短名与配表方位齐备且两套不串');

console.log('\n----------------------------------------');
if (bad === 0) console.log('江氏分类断法与解读层防回归全绿：' + n + ' 条断言');
else console.log('江氏分类断法与解读层防回归有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
