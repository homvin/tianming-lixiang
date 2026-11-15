/**
 * 江氏小六壬 · 引擎与起课链路防回归（2026-11-15 新增）
 *
 * 对应《给阿辰_历象改江氏小六壬_交接任务书》第 8.1 节（≥16 条）与第 8.4 节
 * （长期防线）。verify-all.mjs 自动扫 tools/verify-*.mjs，无需改 package.json。
 *
 * 四组防线：
 *   [一] 两转与数字入口：占事永不三转、数字入口永不跳过取余、四道原书课例
 *        + 第五道防串门对照题；
 *   [二] 四层盘面：隔位排地支／六亲／六神／五星，三者起点不同源，标准验算盘逐格对；
 *   [三] 用神断课：主答案经用神、末宫不是答案、天空不下定论、
 *        v3.1 改由**该科专属分类断法**出话、旧 72 格提醒层已整块下线；
 *   [四] 两套不并存 / 合规 / 分端：物理隔离旧表、课程一致性显式标注、禁词零命中、
 *        H5-only、每日次数与官声不变、下册整册零进产品。
 *
 * 【2026-11-15 v3.1】解读层翻面：duan/bai/yi 不再取 JS_GODS，改取 JS_FENLEI；
 * 新增第二层对象位、headline、dirNote / qiNote。起课算法五项一字未动。
 * 【2026-11-15 v4】第二层改「换太极点 → 六亲整盘重贴」：用神类别与断法表恒由主科定，
 * selfPalace 绝不覆写。转太极亦属解读层，两转 / 取余 / 四层起点仍一字未动。
 *
 * ⚠️ 断言按整串／整值匹配，改文案或改算法要先同步这里，**别调松阈值**。
 * ⚠️ 本脚本不依赖测试期开关 test-open.js，开关开或关都应该全绿。
 */

import {
  jiangWalk, jiangMod6, jiangPan,
  qiKeJiangByDay, qiKeJiangByNum, qiKeJiangToday, qiKeJiangByMing,
  jiangKinds, jiangKindOf, jiangYongPalace, jiangHelp, keAnswerJiang, jiangRotate,
} from '../src/logic/liuren-jiang.js';
import {
  JS_GODS, JS_ZHI, JS_ZHI_WX, JS_SHEN_BY_ZHI, JS_SHEN_CN, JS_QIN_CN,
  JS_STARS, JS_STAR_CN, JS_STAR_WX, JS_YONGSHEN, JS_OBJECTS, JS_LEAN_BY_GOD,
  JS_DIR_NOTE, JS_DIR_SRC, JS_QI_NOTE, JS_QI_KONG, JS_QI_NO_KIND,
  JS_COURSE_NOTE, JS_SRC, JS_DISCLAIMER, JS_SCOPE_NOTE,
} from '../src/data/liuren-jiang.js';
import { ASK_KINDS } from '../src/data/liuren-ask.js';
import { JS_FENLEI, JS_FENLEI_SRC } from '../src/data/liuren-jiang-fenlei.js';
import { makeScan } from './_ban.mjs';
import { readFileSync } from 'node:fs';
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

/* 展示文案的硬禁＋狠词：与 verify-liuren-ask 同一把尺子（单字扫，逐字避让）。
 * 宫名常量属固定名，按任务书 6.2 允许保留，故不在本表扫描范围内。 */
const HARD = [
  '克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百',
  '灾', '祸', '死', '亡', '鬼', '瘟', '官非', '破财', '血光', '牢狱',
];
const G = (i) => JS_GODS[i].n;
const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const EXAM = R('src/pkg-school/pages/exam/exam.vue');
const JSD = R('src/data/liuren-jiang.js');
const JSL = R('src/logic/liuren-jiang.js');
const OLDJ = R('src/logic/liuren.js');
const OLDX = R('src/data/liuren-xiao.js');
const PALM = R('src/components/liuren-palm/liuren-palm.vue');
const CM = R('src/data/copy-mode.js');
const QUOTA = R('src/logic/ke-quota.js');

/* ==================== [一] 两转与数字入口 ==================== */
head('一] 两转与数字入口（占事永不三转）');

let routeBad = 0;
let stepBad = 0;
for (let d = 1; d <= 30; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    if (!k.jiang || !Array.isArray(k.route) || k.route.length !== 3) routeBad++;
    if (!Array.isArray(k.steps) || k.steps.length !== 2) stepBad++;
  }
}
for (let num = 1; num <= 120; num++) {
  const k = qiKeJiangByNum(num, num % 12);
  if (!k.jiang || !Array.isArray(k.route) || k.route.length !== 3) routeBad++;
}
A(routeBad === 0, '任意日／时／报数输入，占事一律两转（route.length === 3；三转即判失败）',
  '不符 ' + routeBad);
A(stepBad === 0, '任意课都只有两步演算（日起一转、时辰一转）', '不符 ' + stepBad);
A([1, 3, 7, 15, 30].every((d) => {
  const k = qiKeJiangByDay(d, 4);
  return k.route[0] === 0 && k.route[1] === k.dayPalace && k.route[2] === k.selfPalace;
}), 'route 三点依次是 [大安起点, 日落之宫, 自身原点]');

A(jiangMod6(98) === 2 && jiangMod6(6) === 6 && jiangMod6(7) === 1 && jiangMod6(0) === 6
  && jiangMod6(-7) === 1,
'数字入口 n÷6 取余：98→2、6→6（余 0 作 6）、7→1、0→6');
const k98 = qiKeJiangByNum(98, 4);
A(k98.rawNum === 98 && k98.dayNum === 2 && k98.dayPalace === jiangWalk(0, 2),
  '报数 98 先取余成 2 再起第一转，不直接当步数', 'dayNum=' + k98.dayNum);
const k2 = qiKeJiangByNum(2, 4);
A(k2.dayPalace === k98.dayPalace && k2.selfPalace === k98.selfPalace
  && JSON.stringify(k2.pan) === JSON.stringify(k98.pan),
  '98 与 2 起出同一盘（取余不被跳过）');
A(jiangMod6(88) === 4 && jiangMod6(98) === 2,
  'OCR 校正：88 实余 4、98 实余 2（不照抄原书误识的 88）');

/* 四道原书课例（任务书 3.1）。江氏占事只看日、不看月，故一律走 ByDay/ByNum。 */
const ex1 = qiKeJiangByDay(5, 4);   // 三月初五辰时
const ex2 = qiKeJiangByDay(3, 4);   // 「大」3 画，辰时
const ex3 = qiKeJiangByNum(16, 9);  // 「道」16 画，酉时
const ex4 = qiKeJiangByNum(98, 4);  // 报数 98，辰时
A(ex1.dayPalace === 4 && ex1.selfPalace === 2,
  '课例1 三月初五辰时 → 小吉 / 速喜', G(ex1.dayPalace) + ' / ' + G(ex1.selfPalace));
A(ex2.dayPalace === 2 && ex2.selfPalace === 0,
  '课例2「大」3 画辰时 → 速喜 / 大安', G(ex2.dayPalace) + ' / ' + G(ex2.selfPalace));
A(ex3.dayPalace === 3 && ex3.selfPalace === 0,
  '课例3「道」16 画酉时 → 赤口 / 大安', G(ex3.dayPalace) + ' / ' + G(ex3.selfPalace));
A(ex4.dayPalace === 1 && ex4.selfPalace === 5,
  '课例4 报数 98 辰时 → 留连 / 空亡', G(ex4.dayPalace) + ' / ' + G(ex4.selfPalace));
A(qiKeJiangByDay(5, 4).selfPalace !== qiKeJiangByMing(3, 5, 4).selfPalace,
  '第一转按日不按月（同输入占事与占命落宫不同）');

/* 第五道防串门对照题：九月初三寅时（v1 题面误写「冬月初八戌时」，按算式校正） */
const two = qiKeJiangByDay(3, 2);
const three = qiKeJiangByMing(9, 3, 2);
A(two.selfPalace === 4 && three.selfPalace === 0 && two.selfPalace !== three.selfPalace,
  '对照题 九月初三寅时：两转得小吉、三转得大安（转数错一步整盘全偏）',
  G(two.selfPalace) + ' vs ' + G(three.selfPalace));
A(two.route.length === 3 && three.route.length === 4 && three.ming === true,
  '占命三转留函数不接页面（route 四点、标 ming）');
A(KEX.indexOf('qiKeJiangByMing') < 0 && JSL.indexOf('留函数不接页面') >= 0,
  '占命入口确实没挂到起课页（引擎注释与页面双重确认）');
const today = qiKeJiangToday(4);
A(today.jiang && today.route.length === 3 && typeof today.lunarNote === 'string'
  && today.lunarNote.length > 0,
  '按今日农历日仍是两转，并带月日说明（不让人以为是填生日）', today.lunarNote);

/* ==================== [二] 四层盘面 ==================== */
head('二] 四层盘面（三者起点不同源）');

let starBad = 0;
let selfBad = 0;
for (let d = 0; d < 6; d++) {
  for (let s = 0; s < 6; s++) {
    for (let h = 0; h < 12; h++) {
      const p = jiangPan(d, s, h);
      if (p[d].star !== 'mu') starBad++;
      if (p[s].zhi !== JS_ZHI[h] || p[s].qin !== 'zishen') selfBad++;
    }
  }
}
A(starBad === 0, '五星起点永远是日落之宫 dayPalace（432 组全对）', '不符 ' + starBad);
A(selfBad === 0, '自身原点永远在 selfPalace，安时支、标「你自己」（432 组全对）', '不符 ' + selfBad);

let zhiBad = 0;
for (let h = 0; h < 12; h++) {
  const p = jiangPan(0, 3, h);
  const arr = [0, 1, 2, 3, 4, 5].map((i) => p[i].zhi);
  const parity = JS_ZHI.indexOf(p[3].zhi) % 2;
  if (new Set(arr).size !== 6 || arr.some((z) => JS_ZHI.indexOf(z) % 2 !== parity)) zhiBad++;
}
A(zhiBad === 0, '隔位排地支：六格跳两支，一盘只六支且同阴阳（12 时辰全覆盖）', '不符 ' + zhiBad);

/* 标准验算盘（正月初六戌时）：初六落空亡、戌时落赤口 */
const std = qiKeJiangByDay(6, 10);
const EXPECT = [
  [3, '戌', 'zishen', 'tengshe', 'shui'],
  [4, '子', 'qicai', 'xuanwu', 'tiankong'],
  [5, '寅', 'guangui', 'qinglong', 'mu'],
  [0, '辰', 'xiongdi', 'gouchen', 'huo'],
  [1, '午', 'fumu', 'zhuque', 'tu'],
  [2, '申', 'zisun', 'baihu', 'jin'],
];
A(std.dayPalace === 5 && std.selfPalace === 3,
  '标准盘：初六落空亡、戌时落赤口', G(std.dayPalace) + ' / ' + G(std.selfPalace));
A(EXPECT.every((e) => std.pan[e[0]].zhi === e[1]), '标准盘 · 地支逐格对（戌子寅辰午申）');
A(EXPECT.every((e) => std.pan[e[0]].qin === e[2]), '标准盘 · 六亲逐格对（戌土为我）');
A(EXPECT.every((e) => std.pan[e[0]].shen === e[3]), '标准盘 · 六神逐格对（按地支固定表）');
A(EXPECT.every((e) => std.pan[e[0]].star === e[4]), '标准盘 · 五星逐格对（空亡起木）');

A(Object.keys(JS_SHEN_BY_ZHI).length === 12
  && JS_ZHI.every((z) => !!JS_SHEN_BY_ZHI[z])
  && Object.values(JS_SHEN_BY_ZHI).every((s) => !!JS_SHEN_CN[s]),
  '六神固定表 12 支全覆盖，六种性质各有替换词');
A(JSL.indexOf('shen: JS_SHEN_BY_ZHI[zhi]') >= 0,
  '六神按地支配表取，不是循环起神（源码级守护）');
A(JSL.indexOf('JS_ZHI_WX[JS_ZHI[h]]') >= 0 && JSL.indexOf('const me = JS_ZHI_WX[JS_ZHI[h]]') >= 0,
  '六亲以时辰地支五行为「我」现场算（源码级守护）');
A(JSL.indexOf("pan[(d + k) % N].star = JS_STARS[k]") >= 0,
  '五星自 dayPalace 顺排（源码级守护，不与 selfPalace 混用）');
A(JS_STARS.join('/') === 'mu/huo/tu/jin/shui/tiankong'
  && new Set(JS_STARS).size === 6
  && [0, 1, 2, 3, 4, 5].every((d) => {
    const p = jiangPan(d, 2, 4);
    return new Set([0, 1, 2, 3, 4, 5].map((i) => p[i].star)).size === 6;
  }),
  '五星序列木火土金水天空，六宫不重不漏');

/* 三者不同源：换时辰只动六亲、换日落宫只动五星、地支只决定六神 */
const pH1 = jiangPan(5, 3, 4);   // 辰时（土）
const pH2 = jiangPan(5, 3, 2);   // 寅时（木）——五行不同，六亲才真的会变
A(pH1[0].qin !== pH2[0].qin && pH1[0].shen !== pH2[0].shen && pH1[0].star === pH2[0].star,
  '换时辰（不同五行）：六亲与地支／六神跟着变，五星不动');
const pD1 = jiangPan(0, 3, 4);
const pD2 = jiangPan(5, 3, 4);
A(pD1[0].star !== pD2[0].star && pD1[0].qin === pD2[0].qin && pD1[0].zhi === pD2[0].zhi,
  '换日落之宫：五星整盘移位，地支与六亲不动');

A(JS_STAR_WX.tiankong === '' && jiangHelp('tiankong', '木').help === 'kong'
  && jiangHelp('tiankong', '木').note.indexOf('不下定论') >= 0,
  '天空不参与帮压，且不下定论');
A(jiangHelp('mu', '火').help === 'bang' && jiangHelp('jin', '木').help === 'ya'
  && jiangHelp('mu', '木').help === 'ping',
  '帮／压／平三态分明（受帮省力、受压费劲、不偏不倚）');

/* ==================== [三] 用神断课 ==================== */
head('三] 用神断课（末宫不是答案）');

const KEYS = ASK_KINDS.map((k) => k.k);
A(KEYS.length === ASK_KINDS.length && KEYS.every((k) => {
  const y = JS_YONGSHEN[k];
  return y && ['qin', 'shen', 'gong'].indexOf(y.type) >= 0 && y.key && y.cn;
}), '每科各自映射一张用神名牌，类型只许 qin／shen／gong（数量由清单派生）');
A(KEYS.every((k) => JS_YONGSHEN[k].key !== 'xiongdi'),
  '无任何科取同辈位（33% 必现率会重新引回断课断链）');
A(keAnswerJiang(std, '') === null && keAnswerJiang(null, 'xunwu') === null
  && keAnswerJiang({ jiang: false, pan: {} }, 'xunwu') === null,
  '未挑科／空课／旧课一律返回 null（页面据此只给盘面）');
const allAns = KEYS.map((k) => keAnswerJiang(std, k));
A(allAns.every((a) => a && a.yongPalace >= 0 && a.yongPalace < 6),
  '十二科在同一课上都能定位用神临宫');
A(allAns.every((a, i) => a.yongPalace === jiangYongPalace(std, JS_YONGSHEN[KEYS[i]])),
  '答案的用神临宫与独立定位函数逐科一致（不是随手挑宫）');
A(allAns.every((a) => a.fang === JS_GODS[a.yongPalace].pos),
  '用神临哪一宫，那一宫的方位就是答案方位');
A(JSL.indexOf('JS_FENLEI[k.k]') >= 0 && JSL.indexOf('duan: c.duan') >= 0
  && JSL.indexOf('绝不把 selfPalace') >= 0,
  '主答案取该科专属分类断法（源码级：不是通用六宫义、也不是 selfPalace 的断辞）');
const offSelf = KEYS.map((k) => keAnswerJiang(std, k)).filter((a) => a && a.yongPalace !== std.selfPalace);
A(offSelf.length > 0 && offSelf.every((a) => a.duan === JS_FENLEI[a.kind][JS_GODS[a.yongPalace].k].duan
  && a.duan !== JS_GODS[std.selfPalace].duan),
  '末宫不是答案：用神与自身不同宫时，断语随该科专属读法走', '不同宫 ' + offSelf.length + ' 科');
A(JS_GODS.every((g) => g.duan !== JS_GODS[std.selfPalace].duan || g.k === JS_GODS[std.selfPalace].k),
  '六宫读法各不相同（不会碰巧与自身宫同句而蒙混过关）');

A(allAns.every((a) => a.bai.indexOf('该盯的是') >= 0 && a.bai.indexOf(a.yongshen.cn) >= 0),
  '白话先点明这一问该盯哪张名牌，再讲落宫');
A(allAns.every((a) => a.selfNote.indexOf('你自己站在') >= 0 && a.starNote && a.shenNote && a.yi),
  '答案含自身、头顶那层、事情性质与怎么做四段');
let kongCase = null;
for (let d = 0; d < 6 && !kongCase; d++) {
  for (let h = 0; h < 12 && !kongCase; h++) {
    const k = qiKeJiangByDay(d + 1, h);
    const a = keAnswerJiang(k, 'qiucai');
    if (a && k.pan[a.yongPalace].star === 'tiankong') kongCase = a;
  }
}
A(!!kongCase && kongCase.help === 'kong' && kongCase.starNote.indexOf('不下定论') >= 0
  && kongCase.qiNote === JS_QI_KONG,
  '天空临用神宫时，答案只说空着、不下定论，应期也不下量级判断');
/* v3.1：旧 72 格提醒层整块下线；主答案三段改由该科专属分类断法产出。 */
A(allAns.every((a) => a.rhythm === undefined
  && a.duan === JS_FENLEI[a.kind][JS_GODS[a.yongPalace].k].duan
  && a.yi === JS_FENLEI[a.kind][JS_GODS[a.yongPalace].k].yi),
  '主答案三段逐格取自该科专属分类断法，旧提醒层已退出返回值');
A(KEX.indexOf('ans.rhythm') < 0 && KEX.indexOf('节 奏 提 醒') < 0
  && JSL.indexOf('ASK_TABLE') < 0 && JSL.indexOf('rhythm') < 0,
  '旧 72 格提醒卡与 rhythm 字段整块下线（校验不再替旧框架背书）');
A(JS_GODS.map((g) => g.k).every((g) => JS_FENLEI.xiangchu[g].duan !== JS_FENLEI.qiucai[g].duan),
  '一票否决换汤不换药：同一宫下「姻缘」与「求财」也给出不同的话');
/* 一句话结论：明确倾向、含该科专属断辞，且不带自身宫名 */
A(Object.keys(JS_LEAN_BY_GOD).length === 6, '结论倾向词由用神临宫派生（六宫各一词）');
A(allAns.every((a) => a.headline && a.headline.indexOf(a.duan.replace(/。$/, '')) >= 0
  && Object.values(JS_LEAN_BY_GOD).some((w) => a.headline.indexOf(w) === 0)),
  '每科都有一句明确倾向的收束判断，且含该科专属断辞');
A(allAns.every((a) => a.headline.indexOf(JS_GODS[std.selfPalace].n) < 0),
  '结论句不含自身宫名（末宫只是坐标原点）');
A(allAns.every((a) => a.fenleiShort && a.fenleiSrc
  && a.fenleiShort === JS_FENLEI_SRC[a.kind].short),
  '答案带该科断法短名与出处（问的不同、读法不同）');
/* 方向 / 应期两个常驻段：两套并存、互不赋值 */
A(allAns.every((a) => a.dirNote === JS_DIR_NOTE[std.selfPalace] && a.dirNote && a.dirNote !== a.fang),
  '方向常驻段恒由自身宫派生，与配表方位互不赋值');
A(allAns.every((a) => a.qiNote && a.qiNote !== a.fang && a.fang === JS_GODS[a.yongPalace].pos),
  '应期常驻段非空、fang 恒等于用神临宫的配表方位');
/* 第二层「问的是谁」v4：换的是看盘的原点，不是用神；断法表恒由主科定 */
const OBJ = (JS_OBJECTS || []).filter((o) => o.qin);
A(OBJ.length === 5 && OBJ.every((o) => o.qin !== 'xiongdi'),
  '对象位只留五个 100% 必现位，不含同辈位');
const QIN_KEYS = KEYS.filter((k) => JS_YONGSHEN[k].type === 'qin');
const NON_QIN = KEYS.filter((k) => JS_YONGSHEN[k].type !== 'qin');
const REAL_OBJ = OBJ.filter((o) => o.qin !== 'zishen');
A(QIN_KEYS.length + NON_QIN.length === KEYS.length && QIN_KEYS.length > 0,
  '六亲类 / 非六亲类主科由用神类型派生（不写死科目数量）');
let objBad = 0;
let objTotal = 0;
let movedCnt = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    KEYS.forEach((kk) => OBJ.forEach((o) => {
      objTotal++;
      const a = keAnswerJiang(k, kk, o.k);
      const ys = JS_YONGSHEN[kk];
      const wantRotate = ys.type === 'qin' && o.qin !== 'zishen';
      if (!a || !(a.yongPalace >= 0 && a.yongPalace < 6) || a.kind !== kk
        || a.objectKey !== o.k || a.yongshen.key !== ys.key
        || a.yongshen.type !== ys.type || a.rotated !== wantRotate
        || (wantRotate && !(a.taijiPalace >= 0))
        || (!wantRotate && a.taijiPalace !== -1)
        || a.duan !== JS_FENLEI[kk][JS_GODS[a.yongPalace].k].duan) objBad++;
      if (a && wantRotate && a.yongPalace !== a.yongPalaceBefore) movedCnt++;
    }));
  }
}
A(objBad === 0, '主科 × 对象位 × 72 盘穷举：用神与断法恒由主科定，只有六亲类真换原点',
  objTotal + ' 组 / 不符 ' + objBad);
A(movedCnt === QIN_KEYS.length * REAL_OBJ.length * 72,
  '六亲类 × 真对象位 × 72 盘：用神落宫全部移动（转太极真生效）',
  movedCnt + ' / ' + (QIN_KEYS.length * REAL_OBJ.length * 72));
A(KEYS.every((kk) => JS_FENLEI[kk] && Object.keys(JS_FENLEI[kk]).length === 6),
  '断法表仍按主科取，未因换原点另起一套');
/* 转太极：三个原点分开，四层只动六亲 */
const rot = jiangRotate(std, 1, '帮你的人');
A(rot && rot.rotated === true && rot.selfPalace === std.selfPalace
  && rot.dayPalace === std.dayPalace
  && rot.taijiPalace === 1 && rot.taijiName === '帮你的人'
  && rot.pan[1].qin === 'zishen' && rot.pan[1].zhi === std.pan[1].zhi
  && [0, 1, 2, 3, 4, 5].every((i) => rot.pan[i].zhi === std.pan[i].zhi
    && rot.pan[i].wx === std.pan[i].wx && rot.pan[i].shen === std.pan[i].shen
    && rot.pan[i].star === std.pan[i].star && rot.pan[i].step === std.pan[i].step),
  '转太极：selfPalace / dayPalace 原值带回，新增 taijiPalace，四层其余字段逐格不动');
A(JSL.indexOf('jiangRotate(ke, t, obj.n)') >= 0
  && (JSL.match(/jiangRotate\(/g) || []).length === 2,
  '转太极已接进解读层，且只在断课函数里调用一次（不再只是留个数据口）');
A(KEX.indexOf('jiangRotate') < 0,
  '起课页不直接调转太极（只由解读层内聚，页面拿答案字段展示）');
A(JSL.indexOf('fromObject') < 0 && JSL.indexOf("ys = obj") < 0,
  '对象位覆盖用神的旧分支已整块摘掉（源码级）');

/* ==================== [四] 两套不并存 / 合规 / 分端 ==================== */
head('四] 两套不并存 / 合规 / 分端');

const OLD_FNS = ['qiKeByNums', 'qiKeByOne', 'qiKeTodayByShichen', 'qiKeBySolar',
  'keTriAnswer', 'askKinds', 'godLean', 'keOverview'];
/* ⚠️ keAnswer 是 keAnswerJiang 的子串，不能拿 indexOf 直接判，要按整词边界查。 */
A(OLD_FNS.every((f) => KEX.indexOf(f) < 0)
  && !/(?<![A-Za-z])keAnswer(?![A-Za-z])/.test(KEX),
  '起课页不引用任何旧马前课引擎函数（keAnswer 按整词边界判，不误伤江氏函数）');
A(KEX.indexOf('liuren-tri') < 0 && KEX.indexOf('ASK_TABLE') < 0
  && KEX.indexOf('liuren-ask-legacy') < 0 && JSL.indexOf('liuren-ask-legacy') < 0
  && KEX.indexOf('三 宫 同 参') < 0,
  '旧三宫组合表与 72 格断辞一旦被页面或引擎重新引用即判失败');
A(KEX.indexOf('notes2') >= 0 && KEX.indexOf('往哪边留意') >= 0
  && KEX.indexOf('这一阵的量级') >= 0,
  '两个常驻段（方向 / 应期）已上结果页，旧提醒卡位置由它接替');
A(OLDJ.indexOf('deprecated') >= 0 && OLDX.indexOf('deprecated') >= 0
  && R('src/data/liuren-tri.js').indexOf('deprecated') >= 0,
  '旧引擎／旧六宫表／三宫组合表均已标 deprecated 归档');
A(JSD.indexOf("from './liuren-xiao.js'") < 0
  && JSL.indexOf("from '../data/liuren-xiao.js'") < 0,
  '江氏配表与引擎物理隔离旧表（配表、断辞、读法不交叉引用）');
A(JS_GODS.length === 6 && JS_GODS.every((g, i) => {
  const w = [
    { nums: [1, 4, 7], wx: '木', pos: '东' },
    { nums: [2, 5, 8], wx: '火', pos: '东南 · 南' },
    { nums: [3, 6, 9], wx: '阳土', pos: '南 · 西南' },
    { nums: [1, 4, 7], wx: '金', pos: '西' },
    { nums: [2, 5, 8], wx: '水', pos: '西北 · 北' },
    { nums: [3, 6, 9], wx: '阴土', pos: '北 · 东北' },
  ][i];
  return g.idx === i && g.nums.join() === w.nums.join() && g.wx === w.wx && g.pos === w.pos;
}), '六宫配表逐条等于江氏校订要目（定数／五行／方位）');
A(JS_GODS.filter((g) => !!g.posPending).length === 4
  && JS_GODS.every((g) => (g.pos.indexOf('·') >= 0) === !!g.posPending),
  '方位两可写法逐条标待核，不择一取定');
A(JS_GODS.every((g) => g.duan && g.bai && g.yi && g.xiang),
  '六宫各有本义与行事节奏（只讲分寸，不判成败）');

/* 过渡期一致性：一期只换引擎 + 起课页，课程仍教三转，必须显式标注 */
A(JS_COURSE_NOTE.indexOf('不同源') >= 0 && JS_COURSE_NOTE.indexOf('两转') >= 0
  && EXAM.indexOf('JS_COURSE_NOTE') >= 0 && EXAM.indexOf('courseNote') >= 0
  && EXAM.indexOf('jnote') >= 0,
  '课程／引擎一致性：考选-六壬门口挂出「两套起法不同源」显式标注');
A(['src/data/liuren-course.js', 'src/logic/quiz-liuren.js', 'src/data/liuren-gong-kepu.js',
  'src/data/liuren-xiao-pedia.js', 'src/data/liuren-jue.js'].every((p) => {
    const t = R(p);
    return t.indexOf('过渡期') >= 0 && t.indexOf('JS_COURSE_NOTE') >= 0;
  }), '课程／题库／科普／口诀文件头都写明过渡期口径');

/* 掌诀三点自适应 */
A(PALM.indexOf('r.length - 1') >= 0 && PALM.indexOf('r.forEach') >= 0
  && PALM.indexOf("from '../../data/liuren-jiang.js'") >= 0
  && PALM.indexOf('自身原点') >= 0,
  '掌诀图按 route.length 自适应三点，题注写明「自身原点」而非答案');
A(KEX.indexOf(':route="cur.route"') >= 0 && KEX.indexOf(':name="cur.name"') >= 0
  && JSL.indexOf('route: [0, dayPalace, selfPalace]') >= 0,
  '起课页喂给掌诀图的正是两转三点路线');

/* 分端与既有口径不动 */
A(KEX.indexOf('// #ifdef H5') >= 0 && KEX.indexOf('<!-- #ifdef H5 -->') >= 0
  && KEX.indexOf('KE_NUM_NOTE') >= 0
  && CM.indexOf('占事以日与时两转落定') >= 0,
  'H5-only 起课块（条件编译），报数脚注走分端常量且已改两转口径');
A(QUOTA.indexOf("BASE_DAILY = { xiao: 2, da: 3 }") >= 0 && QUOTA.indexOf('KE_COST = 10') >= 0
  && KEX.indexOf("keTake('xiao'") >= 0 && KEX.indexOf('官声') >= 0,
  '每日 2 次 / 官声 10 换一次不变，超次仍以官声换、绝不提钱');
A(R('src/logic/test-open.js').indexOf('TEST_OPEN_MANUAL') >= 0
  && JSL.indexOf('test-open') < 0 && JSD.indexOf('test-open') < 0,
  '本套断言不依赖测试期开关（开关开或关都应全绿）');

/* 下册整册零进产品 + 个体化科目红线 */
const XIA_CE = ['化解', '符咒', '开光', '做法事', '禳解', '鬼祟', '生男生女'];
A(XIA_CE.every((w) => KEX.indexOf(w) < 0 && SHOW_TEXT().indexOf(w) < 0),
  '下册化解／符咒／仪式类内容零进产品（页面与展示文案双扫）');
A(JS_SCOPE_NOTE.indexOf('不设疾病') >= 0
  && KEYS.every((k) => ['bing', 'jibing', 'jiankang', 'hehun', 'hunyin'].indexOf(k) < 0)
  && Object.keys(JS_YONGSHEN).every((k) => k.indexOf('bing') < 0),
  '不设疾病／身体／婚姻合婚类科目（边界写进代码）');
A(JS_SRC.indexOf('江氏') >= 0 && JS_SRC.indexOf('OCR') >= 0
  && JS_DISCLAIMER.indexOf('不能替代现实判断') >= 0
  && KEX.indexOf('{{ cur.src }}{{ cur.disclaimer }}') >= 0,
  '溯源如实写影印 OCR 转写稿，全页只留一处出处＋免责');

/* 合规扫描：全库 BANNED / 吉凶语境 + 展示文案 HARD 单字 */
scan('江氏配表与溯源', JSD);
scan('江氏引擎', JSL);
scan('起课页（江氏两转）', KEX);
scan('江氏展示文案', SHOW_TEXT());
const ALL_ANS_TEXT = [];
const OBJ_SHORT = JS_OBJECTS.filter((o) => o.qin).slice(0, 2).map((o) => o.k);
for (let d = 1; d <= 6; d++) {
  const k = qiKeJiangByDay(d, 10);
  KEYS.forEach((kk) => {
    ALL_ANS_TEXT.push(JSON.stringify(keAnswerJiang(k, kk)));
    OBJ_SHORT.forEach((o) => ALL_ANS_TEXT.push(JSON.stringify(keAnswerJiang(k, kk, o))));
  });
}
const ansText = ALL_ANS_TEXT.join('\n');
const hardHit = HARD.filter((w) => SHOW_TEXT().indexOf(w) >= 0 || ansText.indexOf(w) >= 0);
A(hardHit.length === 0, '江氏展示文案、分类断法表与全部答案 · 硬禁／狠词单字零命中', hardHit.join('、'));
A(ansText.indexOf('空亡') < 0, '新拼的读法句子里只写「空」，不带六宫固定名进句');
A(ansText.indexOf('算命') < 0 && ansText.indexOf('占卜') < 0,
  '答案对象里不出现自曝工具类的词');

function SHOW_TEXT() {
  const cells = Object.keys(JS_FENLEI).map((k) => Object.keys(JS_FENLEI[k])
    .map((g) => JS_FENLEI[k][g].duan + JS_FENLEI[k][g].bai + JS_FENLEI[k][g].yi).join('\n')).join('\n');
  return [
    JS_GODS.map((g) => g.xiang + g.duan + g.bai + g.yi + g.pos + (g.posPending || '')).join('\n'),
    Object.values(JS_QIN_CN).join('\n'),
    Object.values(JS_SHEN_CN).join('\n'),
    Object.values(JS_STAR_CN).join('\n'),
    Object.values(JS_YONGSHEN).map((y) => y.cn).join('\n'),
    Object.values(JS_LEAN_BY_GOD).join('\n'),
    JS_OBJECTS.map((o) => o.n + o.cn).join('\n'),
    ASK_KINDS.map((k) => k.n + k.sub + k.guide).join('\n'),
    cells,
    Object.values(JS_FENLEI_SRC).map((s) => s.short + s.src).join('\n'),
    JS_DIR_NOTE.join('\n'), JS_DIR_SRC,
    JS_QI_NOTE.join('\n'), JS_QI_KONG, JS_QI_NO_KIND,
    JS_SRC, JS_DISCLAIMER, JS_COURSE_NOTE, JS_SCOPE_NOTE,
  ].join('\n');
}

console.log('\n----------------------------------------');
if (bad === 0) console.log('江氏小六壬防回归全绿：' + n + ' 条断言');
else console.log('江氏小六壬防回归有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
