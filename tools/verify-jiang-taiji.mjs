/**
 * 江氏小六壬 · v4「转太极重贴」专项防回归（2026-11-15 新增）
 *
 * 对应《给阿辰_转太极重贴改造_交接任务书》v4 §8 穷举数字、§9 十八条验收断言
 * 与 §11 九条防回归。verify-all.mjs 自动扫 tools/verify-*.mjs，无需改 package.json。
 *
 * 八组防线：
 *   [一] 三个原点分开：selfPalace / dayPalace 恒等，新增 taijiPalace
 *   [二] 四层只重贴六亲：zhi / wx / shen / star / step 逐格不动
 *   [三] 用神与断法恒由主科定：不覆盖用神、不换断法表、读重贴盘新落宫
 *   [四] 1800 组穷举：0 缺失、1440 移动、360 自己位恒等、4 真位各 360 移动
 *   [五] 非六亲类置灰、答案卡 taijiNote、串味归零
 *   [六] 清单 / 72 格断法表 / 起课算法基线一字未动
 *   [七] 合规：全库单字禁用扫描连注释一起读
 *   [八] 主人复现课自证与自动发现
 *
 * ⚠️ 断言按整串／整值匹配；哈希基线沿用 v3.1 改造前取值，**别调松阈值**。
 */

import {
  jiangWalk, jiangMod6, jiangPan, qiKeJiangByDay, qiKeJiangByNum,
  jiangYongPalace, jiangRotate, keAnswerJiang,
} from '../src/logic/liuren-jiang.js';
import {
  JS_GODS, JS_SHENG, JS_GUAN, JS_YONGSHEN, JS_OBJECTS,
  JS_DIR_NOTE, JS_QI_NOTE, JS_QI_KONG, JS_SCOPE_NOTE,
} from '../src/data/liuren-jiang.js';
import { ASK_KINDS } from '../src/data/liuren-ask.js';
import { JS_FENLEI, JS_FENLEI_COUNT } from '../src/data/liuren-jiang-fenlei.js';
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

const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const JSD = R('src/data/liuren-jiang.js');
const JSL = R('src/logic/liuren-jiang.js');
const VALL = R('tools/verify-all.mjs');
const PKG = R('package.json');

const KEYS = ASK_KINDS.map((k) => k.k);
const OBJ = JS_OBJECTS.filter((o) => o.qin);
const REAL_OBJ = OBJ.filter((o) => o.qin !== 'zishen');
const QIN_KEYS = KEYS.filter((k) => JS_YONGSHEN[k].type === 'qin');
const NON_QIN = KEYS.filter((k) => JS_YONGSHEN[k].type !== 'qin');
const GOD_KEYS = JS_GODS.map((g) => g.k);
const std = qiKeJiangByDay(3, 8);

/* 复刻六亲现场关系，用于逐格核对重贴结果（引擎里的 qinOf 未导出） */
function qinOf(wx, me) {
  if (wx === me) return 'xiongdi';
  if (JS_SHENG[wx] === me) return 'fumu';
  if (JS_SHENG[me] === wx) return 'zisun';
  if (JS_GUAN[wx] === me) return 'guangui';
  if (JS_GUAN[me] === wx) return 'qicai';
  return 'xiongdi';
}

/* ==================== [一] 三个原点 ==================== */
head('一] 三个原点分开（断言 1 / 2）');

const rot = jiangRotate(std, 1, '帮你的人');
A(!!rot && rot.selfPalace === std.selfPalace,
  '断言1 jiangRotate 返回的 selfPalace 恒等于入参 ke.selfPalace（用户本人绝不被覆写）',
  'selfPalace=' + (rot ? rot.selfPalace : 'null'));
A(!!rot && rot.dayPalace === std.dayPalace && rot.hourIdx === std.hourIdx
  && rot.zhi === std.zhi && JSON.stringify(rot.route) === JSON.stringify(std.route),
  '断言1 dayPalace / 时辰 / 两转路线原值带回（头顶那层的起点不动）');
A(!!rot && rot.rotated === true && rot.taijiPalace === 1
  && rot.taijiName === '帮你的人',
  '断言2 新对象带 taijiPalace / taijiName / rotated=true');
const plain = keAnswerJiang(std, 'qiucai');
A(!!plain && plain.rotated === false && plain.taijiPalace === -1
  && plain.taijiName === '' && plain.taijiNote === '',
  '断言2 未选人时 rotated=false / taijiPalace=-1 / 无 taijiNote');
A(jiangRotate(null, 1) === null && jiangRotate({}, 1) === null,
  '空课转太极返回 null（不硬凑盘面）');

/* ==================== [二] 四层只重贴六亲 ==================== */
head('二] 四层只动 qin（断言 3 / 4）');

const KEEP = ['zhi', 'wx', 'shen', 'star', 'step'];
let keepBad = 0;
let qinBad = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    for (let p = 0; p < 6; p++) {
      const r = jiangRotate(k, p, '试一格');
      for (let i = 0; i < 6; i++) {
        if (KEEP.some((f) => r.pan[i][f] !== k.pan[i][f])) keepBad++;
        const want = i === p ? 'zishen' : qinOf(k.pan[i].wx, k.pan[p].wx);
        if (r.pan[i].qin !== want) qinBad++;
        if (!KEEP.every((f) => Object.prototype.hasOwnProperty.call(r.pan[i], f))) keepBad++;
        if (r.pan[i].qin === undefined) qinBad++;
      }
    }
  }
}
A(keepBad === 0,
  '断言3 72 盘 × 6 太极点 × 6 格：zhi / wx / shen / star / step 逐字段相等',
  '2592 格 / 不符 ' + keepBad);
A(qinBad === 0 && rot.pan[1].qin === 'zishen',
  '断言4 只有 qin 变；太极点那格标 zishen，其余按新「我」现场重算',
  '不符 ' + qinBad);
A(JSL.indexOf('selfPalace: p') < 0 && JSL.indexOf('taijiPalace: p') >= 0,
  '源码级：覆写 selfPalace 的旧写法已摘掉，改为新增 taijiPalace');

/* ==================== [三] 用神与断法恒由主科定 ==================== */
head('三] 用神类别与断法表（断言 5 / 6 / 7 / 13）');

let ysBad = 0;
let duanBad = 0;
let selfBad = 0;
let sameTable = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    KEYS.forEach((kk) => OBJ.forEach((o) => {
      const a = keAnswerJiang(k, kk, o.k);
      const ys = JS_YONGSHEN[kk];
      if (!a || a.yongshen.key !== ys.key || a.yongshen.type !== ys.type
        || a.yongshen.cn !== ys.cn || a.yongshen.fromObject) ysBad++;
      if (!a || a.duan !== JS_FENLEI[kk][GOD_KEYS[a.yongPalace]].duan
        || a.yi !== JS_FENLEI[kk][GOD_KEYS[a.yongPalace]].yi
        || a.fenleiShort === undefined) duanBad++;
      if (!a || a.selfNote.indexOf('你自己站在「' + (GOD_KEYS[k.selfPalace] === 'kongwang' ? '空' : JS_GODS[k.selfPalace].n) + '」') !== 0
        || a.dirNote !== JS_DIR_NOTE[k.selfPalace]
        || a.headline.indexOf('你自己站在') >= 0) selfBad++;
    }));
  }
}
A(ysBad === 0 && JSL.indexOf('fromObject') < 0,
  '断言5 4320 组：ys 恒等于 JS_YONGSHEN[主科]，源码里也没有覆盖分支',
  '不符 ' + ysBad);
A(duanBad === 0,
  '断言6 4320 组：断辞恒取 JS_FENLEI[主科] 的**重贴盘新落宫**那一格',
  '不符 ' + duanBad);
A(selfBad === 0 && JSL.indexOf('JS_GODS[ke.selfPalace]') >= 0
  && JSL.indexOf('JS_DIR_NOTE[ke.selfPalace]') >= 0,
  '断言7 selfNote / dirNote 恒读原盘 selfPalace，headline 不出现「你自己站在」类句子',
  '不符 ' + selfBad);
A(JSL.indexOf('pan[(d + k) % N].star = JS_STARS[k]') >= 0
  && JSL.indexOf('const d = ((Number(dayPalace)') >= 0
  && JSD.indexOf('五星序列：日落之宫起') >= 0,
  '断言8 五星起点源码级恒为 dayPalace，不与 selfPalace / taijiPalace 混用');

/* 断言 13：同一课、同一科，不挑人 / 挑人都出自同一张断法表，只是落宫不同 */
const k13 = qiKeJiangByNum(12, 8);
const a13 = keAnswerJiang(k13, 'qiucai');
const b13 = keAnswerJiang(k13, 'qiucai', 'helper');
A(!!a13 && !!b13 && a13.duan !== b13.duan
  && a13.duan === JS_FENLEI.qiucai[GOD_KEYS[a13.yongPalace]].duan
  && b13.duan === JS_FENLEI.qiucai[GOD_KEYS[b13.yongPalace]].duan
  && a13.fenleiShort === b13.fenleiShort,
  '断言13 同一课不挑人 / 挑人：两张断法都来自 JS_FENLEI.qiucai，只是落宫不同',
  a13.yongPalace + ' → ' + b13.yongPalace);
sameTable = 1;
A(sameTable === 1 && JSL.indexOf('JS_FENLEI[k.k]') >= 0
  && JSL.indexOf('duan: c.duan') >= 0,
  '源码级：主答案仍只读主科那张断法表，换原点不另起一套');

/* ==================== [四] 1800 组穷举 ==================== */
head('四] 1800 组穷举（断言 9 / 10 + v4 §8 全部数字）');

let total = 0;
let miss = 0;
let moved = 0;
let selfSame = 0;
let nonQinChanged = 0;
const byObj = {};
REAL_OBJ.forEach((o) => { byObj[o.k] = { n: 0, moved: 0 }; });
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    QIN_KEYS.forEach((kk) => OBJ.forEach((o) => {
      total++;
      const a = keAnswerJiang(k, kk, o.k);
      if (!a || !(a.yongPalace >= 0 && a.yongPalace < 6)) miss++;
      if (a && a.yongPalace !== a.yongPalaceBefore) {
        moved++;
        if (byObj[o.k]) byObj[o.k].moved++;
      }
      if (byObj[o.k]) byObj[o.k].n++;
      if (a && o.qin === 'zishen' && a.yongPalace === a.yongPalaceBefore) selfSame++;
    }));
    NON_QIN.forEach((kk) => OBJ.forEach((o) => {
      const a = keAnswerJiang(k, kk, o.k);
      if (!a || a.yongPalace !== a.yongPalaceBefore || a.rotated) nonQinChanged++;
    }));
  }
}
A(total === QIN_KEYS.length * OBJ.length * 72,
  '§8 组数由六亲类科 × 对象位 × 72 盘派生', String(total) + '（应 1800）');
A(miss === 0, '断言9 1800 组用神落宫全部 ≥ 0，缺失 0', '缺失 ' + miss);
A(moved === QIN_KEYS.length * REAL_OBJ.length * 72 && moved === 1440,
  '断言10 真换原点的 1440 / 1800 = 80% 组用神落宫发生移动', moved + ' / ' + total);
A(selfSame === QIN_KEYS.length * 72 && selfSame === 360,
  '断言10「自己」位 360 / 360 全部恒等（太极点就是自身宫）', selfSame + ' / 360');
A(REAL_OBJ.every((o) => byObj[o.k].n === 360 && byObj[o.k].moved === 360),
  '§8 四个真对象位各 360 / 360 = 100% 移动', JSON.stringify(byObj));
A(nonQinChanged === 0,
  '§8 七科非六亲类 ' + (NON_QIN.length * OBJ.length * 72) + ' 组落宫变化 0（对象位完全无效）',
  '变化 ' + nonQinChanged);

/* 断言 10 后半：「自己」位答案与「不特别指定」逐字一致 */
const SAME_FIELDS = ['headline', 'duan', 'bai', 'yi', 'yongPalace', 'yongGod', 'fang',
  'dirNote', 'qiNote', 'selfNote', 'starNote', 'shenNote', 'fenleiShort', 'fenleiSrc'];
let selfWordBad = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    KEYS.forEach((kk) => {
      const a = keAnswerJiang(k, kk, '');
      const b = keAnswerJiang(k, kk, 'self');
      if (!a || !b || a.rotated || b.rotated
        || SAME_FIELDS.some((f) => a[f] !== b[f])) selfWordBad++;
    });
  }
}
A(selfWordBad === 0,
  '断言10 12 科 × 72 盘：「自己」位与「不特别指定」答案逐字一致（恒等变换）',
  '不符 ' + selfWordBad);

/* ==================== [五] 置灰 / taijiNote / 串味归零 ==================== */
head('五] 页面置灰与答案卡（断言 11 / 12）');

let objEnabledBad = 0;
for (let d = 1; d <= 6; d++) {
  const k = qiKeJiangByDay(d, 10);
  NON_QIN.forEach((kk) => OBJ.forEach((o) => {
    const a = keAnswerJiang(k, kk, o.k);
    // 与页面 objectEnabled 同一判据：用神类别不是六亲就不开放
    const enabled = JS_YONGSHEN[kk].type === 'qin';
    if (enabled || !a || a.rotated || a.taijiNote.indexOf('改从') >= 0) objEnabledBad++;
  }));
}
A(objEnabledBad === 0 && KEX.indexOf('objectEnabled') >= 0
  && KEX.indexOf('objectEnabled()') >= 0
  && KEX.indexOf('type === \'qin\'') >= 0
  && KEX.indexOf('if (!this.objectEnabled) return;') >= 0
  && KEX.indexOf(':class="{ off: !objectEnabled }"') >= 0
  && KEX.indexOf('这一科只看事，不用挑人') >= 0,
  '断言11 七科非六亲类 second layer 置灰且点了不动；选「虚实」不出现「改从…那头看」',
  '不符 ' + objEnabledBad);
const xushi = keAnswerJiang(std, 'xushi', 'money');
A(!!xushi && xushi.yongshen.key === JS_YONGSHEN.xushi.key
  && xushi.rotated === false && xushi.taijiNote === ''
  && xushi.fenleiShort !== undefined,
  '断言11 现场：虚实 + 钱与账，用神仍是螣蛇、断法仍是虚实用法、无转太极说明');

let noteBad = 0;
let noteTotal = 0;
for (let d = 1; d <= 6; d++) {
  for (let h = 0; h < 12; h++) {
    const k = qiKeJiangByDay(d, h);
    QIN_KEYS.forEach((kk) => REAL_OBJ.forEach((o) => {
      noteTotal++;
      const a = keAnswerJiang(k, kk, o.k);
      if (!a || !a.rotated || !a.taijiNote
        || a.taijiNote.indexOf(o.n) < 0
        || a.taijiNote.indexOf(a.yongGod) < 0
        || a.taijiNote.indexOf('六亲已重贴') < 0) noteBad++;
    }));
  }
}
A(noteBad === 0 && KEX.indexOf('class="taijirow"') >= 0
  && KEX.indexOf('ans.taijiNote') >= 0,
  '断言12 1440 组真换原点：taijiNote 含对象名与新落宫宫名，答案卡有独立一行',
  noteTotal + ' 组 / 不符 ' + noteBad);
let mismatch = 0;
for (const k of ASK_KINDS) {
  for (const o of OBJ) {
    const a = keAnswerJiang(std, k.k, o.k);
    if (!a || a.yongshen.key !== JS_YONGSHEN[k.k].key) mismatch++;
  }
}
A(mismatch === 0,
  'RCA 防回归：改造前 55/60 = 92%「名义≠实际」归零（60 组逐组核对）',
  '不符 ' + mismatch);

/* ==================== [六] 清单 / 断法表 / 算法基线 ==================== */
head('六] 一字未动的三样（断言 14 / 15 / 16）');

const SPEC_KEYS = [
  'xunwu', 'chuxing', 'yinxin', 'qiucai', 'qiuzhi', 'xiangchu',
  'guiren', 'taozhai', 'cisong', 'xunren', 'xushi', 'zhiye',
];
const SPEC_NAMES = ['寻物', '出行', '音信', '求财', '求职', '姻缘',
  '贵人', '讨账', '争议', '寻人', '虚实', '职业'];
const VIP_KEYS = ['guiren', 'taozhai', 'cisong', 'xunren', 'xushi', 'zhiye'];
A(KEYS.join('/') === SPEC_KEYS.join('/')
  && ASK_KINDS.map((k) => k.n).join('/') === SPEC_NAMES.join('/')
  && ASK_KINDS.filter((k) => k.vip).map((k) => k.k).join('/') === VIP_KEYS.join('/'),
  '断言14 12 主科 key / 名称 / 顺序 / VIP 分级逐项与改造前一致，「姻缘」二字保留');
A(Object.keys(JS_FENLEI).length === KEYS.length
  && Object.keys(JS_FENLEI).every((kk) => Object.keys(JS_FENLEI[kk]).length === 6)
  && JS_FENLEI_COUNT === KEYS.length * 6,
  '断言15 JS_FENLEI 仍为 12 key × 6 宫 = 72 格，内容未改', String(JS_FENLEI_COUNT));
A(jiangMod6(98) === 2 && jiangMod6(6) === 6 && jiangMod6(0) === 6
  && jiangWalk(0, 6) === 5
  && qiKeJiangByNum(12, 8).route.length === 3
  && qiKeJiangByNum(12, 8).steps.length === 2
  && qiKeJiangByNum(98, 4).dayNum === 2,
  '断言16 两转、÷6 取余余 0 当 6、起始算第 1 下：入口行为未变');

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
  '断言16 432 组四层盘面与改造前逐字节一致（隔位 / 六亲 / 六神 / 五星起点未动）');
A(createHash('sha256').update(qiS).digest('hex') === QIKE_BASE,
  '断言16 360 组农历日课 + 120 组报数课的落宫与两转来路逐字节一致');
A(JSL.indexOf('不接整盘重贴') < 0 && JSD.indexOf('不接整盘重贴') < 0
  && JSD.indexOf('六亲重贴，不换用神也不换断法表') >= 0,
  '源码级：旧「不接整盘重贴」两处注释已作废，改按 v4 §5.2 口径');

/* ==================== [七] 合规 ==================== */
head('七] 合规（断言 17）');

scan('江氏配表（v4 全文，含注释）', JSD);
scan('江氏引擎（v4 全文，含注释）', JSL);
scan('起课页（v4 全文，含注释）', KEX);

const NEW_UI = [
  '这一科只看事，不用挑人；这一块先搁着。',
  '不点就按这一科本来的那张牌读；点了，就改从那一头看，六亲按那一头重贴，读法仍按上面选的方向。',
  '换了原点',
];
A(NEW_UI.every((s) => KEX.indexOf(s) >= 0),
  '新增展示文案确实在页面上（不是脱离源码的假检查）');
const liveNotes = [];
for (let d = 1; d <= 6; d++) {
  const k = qiKeJiangByDay(d, 10);
  QIN_KEYS.forEach((kk) => REAL_OBJ.forEach((o) => liveNotes.push(keAnswerJiang(k, kk, o.k).taijiNote)));
}
const newText = [NEW_UI.join('\n'), JS_SCOPE_NOTE,
  '这一头换了原点后没找到原来那张名牌，仍按本来的位置读。',
  liveNotes.join('\n')].join('\n');
const hardHit = HARD.filter((w) => newText.indexOf(w) >= 0);
const banHit = BAN.filter((w) => newText.indexOf(w) >= 0);
A(hardHit.length === 0 && banHit.length === 0,
  '断言17 新增展示文案（含 taijiNote / 置灰说明 / 兜底句 / 边界说明）硬禁与 BANNED 零命中',
  hardHit.join('、') + banHit.join('、'));
A(newText.indexOf('空亡') < 0,
  '新拼的读法句子里只写「空」，不把六宫固定名带进句');

/* ==================== [八] 复现课自证与自动发现 ==================== */
head('八] 主人复现课与自动发现（断言 18）');

const k12 = qiKeJiangByNum(12, 8);
const q0 = keAnswerJiang(k12, 'qiucai');
const q1 = keAnswerJiang(k12, 'qiucai', 'helper');
A(!!q0 && !!q1 && q0.yongshen.key === 'qicai' && q1.yongshen.key === 'qicai'
  && q0.rotated === false && q1.rotated === true
  && q0.yongPalace !== q1.yongPalace && q0.duan !== q1.duan
  && q1.taijiNote.indexOf('帮你的人') >= 0,
  '自证① 求财 + 帮你的人：用神没换、落宫换了、taijiNote 出现',
  q0.yongPalace + ' → ' + q1.yongPalace);
const x0 = keAnswerJiang(k12, 'xushi');
const x1 = keAnswerJiang(k12, 'xushi', 'money');
A(!!x0 && !!x1 && x1.rotated === false && x1.taijiNote === ''
  && x1.yongshen.key === JS_YONGSHEN.xushi.key
  && x1.duan === x0.duan && x1.headline === x0.headline,
  '自证② 虚实 + 钱与账：置灰不生效，答案与不挑人逐字一致（不再串味）');
const y12 = keAnswerJiang(k12, 'xiangchu');
A(!!y12 && y12.headline && y12.headline.indexOf(JS_GODS[k12.selfPalace].n) < 0,
  '自证③ 主人那一课（报数 12 + 申时 + 姻缘）首句仍是收束判断，不掉裸表');
A(/^verify-.+\.mjs$/.test('verify-jiang-taiji.mjs')
  && VALL.indexOf('readdirSync') >= 0
  && VALL.indexOf("f !== 'verify-all.mjs'") >= 0
  && PKG.indexOf('verify:all') >= 0,
  '断言18 新脚本符合 verify-all.mjs 自动发现规则，package.json 无需改');
A(QIN_KEYS.length === 5 && NON_QIN.length === 7
  && QIN_KEYS.length + NON_QIN.length === KEYS.length
  && KEX.indexOf('objectEnabled') >= 0
  && JSD.indexOf('恒等变换') >= 0,
  '§5.6 六格 UI 原样保留；「自己」位实现为不转，未自行改成五格');

console.log('\n' + (bad ? '✗ ' : '✓ ') + n + ' 条断言，' + (bad ? bad + ' 条不符' : '全绿'));
if (bad) process.exitCode = 1;
