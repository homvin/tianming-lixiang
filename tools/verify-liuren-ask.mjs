/**
 * 小六壬「问的方向」验收（2026-11-15 v3.1 框架改造后重写）
 *
 * 本脚本守四块，别把它们的口径混在一起：
 *   ① 数据层 [一][二]：江氏一脉的主科清单（由原书二十九项过滤而来）与
 *      **该科专属分类断法表** JS_FENLEI。主答案就出自这里，不再查通用六宫义。
 *   ② 归档层 [三][四]：旧马前课引擎 + 旧 12 科 72 格读法的**知识层守护**。
 *      它们已搬到 data/liuren-ask-legacy.js（deprecated），只服务题库与科普；
 *      这些断言不代表起课页的行为，别据此以为三转／一数法还在页面上。
 *   ③ 页面接线 [五]：按 v3.1 目标态重写 —— 主科由清单派生、第二层对象位、
 *      结论前置 / 主次分明 / 四步叠读、方向应期常驻段、旧提醒层已下线。
 *   ④ 数量红线：源码与校验里不许再出现 `=== 12` 这类把科目数当常量的写法。
 *
 * 【2026-11-15 v3.1 变更】
 * 旧清单「十二科」是马前课一系的民间问事分类，已归档；新清单按江氏上册
 * 「分类断法」条目逐项过滤。主人两条拍板：UI 保留「姻缘」二字（key 用 xiangchu）、
 * 第二层「问的是谁」一期上。旧「深读」「三宫同参」「节奏提醒」均为反向断言。
 *
 * ⚠️ 断言按整串／整值匹配，改文案或改算法要先同步这里，**别调松阈值**。
 *    禁用词用单字扫，误伤面大，写文案时逐字避让，不是靠放宽阈值蒙过去。
 */

import {
  ASK_KINDS, ASK_SRC, ASK_DISCLAIMER, ASK_YONGSHEN,
} from '../src/data/liuren-ask.js';
import {
  ASK_KINDS as LEGACY_KINDS, ASK_TABLE as LEGACY_TABLE,
} from '../src/data/liuren-ask-legacy.js';
import {
  JS_FENLEI, JS_FENLEI_SRC, JS_FENLEI_COUNT,
} from '../src/data/liuren-jiang-fenlei.js';
import { TRI_SAME, TRI_COMBO } from '../src/data/liuren-tri.js';
/* [三][四] 守的是旧引擎的知识层归档；[五] 守的是江氏起课页。两套分开断，不交叉引用。 */
import {
  askKinds, askKindOf, askRead, keAnswer, keOverview, godLean,
  qiKeBySolar, qiKeByNums, qiKeByOne, qiKeTodayByShichen, keTriAnswer,
} from '../src/logic/liuren.js';
import {
  jiangKinds, keAnswerJiang, qiKeJiangByNum, qiKeJiangToday,
} from '../src/logic/liuren-jiang.js';
import { LIU_GODS } from '../src/data/liuren-xiao.js';
import {
  JS_GODS, JS_YONGSHEN, JS_OBJECTS, JS_COURSE_NOTE, JS_SRC, JS_DISCLAIMER,
} from '../src/data/liuren-jiang.js';
import { makeScan } from './_ban.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __d = dirname(fileURLToPath(import.meta.url));
const R = (p) => readFileSync(join(__d, '..', p), 'utf8');
const scan = makeScan(A);

let n = 0;
let bad = 0;
function A(cond, title, extra) {
  n++;
  if (cond) console.log('  ✓ ' + title + (extra ? '  「' + extra + '」' : ''));
  else { bad++; console.log('  ✗ ' + title + (extra ? '  「' + extra + '」' : '')); }
}

/* 硬禁 + 狠词：与小六壬 A 档同一把尺子（单字，误伤面大，逐字避让） */
const HARD = [
  '克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百',
  '灾', '祸', '死', '亡', '鬼', '瘟', '官非', '破财', '血光', '牢狱',
];

const GODS = LIU_GODS.map((g) => g.k);

/* ---------------- 一、数据层：主科清单 + 分类断法表 ---------------- */
console.log('\n[一] 数据层：主科清单与专属分类断法');

/* v3.1 §4.2.1 定稿清单（这是**规格列表**，不是格数常量；顺序即页面顺序）。
 * 数量不写死：增删一项须改这份规格列表并回原书复核，而不是改某个 === 12。 */
const SPEC_KEYS = [
  'xunwu', 'chuxing', 'yinxin', 'qiucai', 'qiuzhi', 'xiangchu',
  'guiren', 'taozhai', 'cisong', 'xunren', 'xushi', 'zhiye',
];
const KEYS = (ASK_KINDS || []).map((k) => k.k);

A(KEYS.length === SPEC_KEYS.length, '主科数量与定稿规格一致（由清单派生，不设格数常量）',
  String(KEYS.length));
A(KEYS.join('/') === SPEC_KEYS.join('/'), '主科与 v3.1 §4.2.1 逐 key 一致', KEYS.join('/'));
A((ASK_KINDS || []).every((k) => k.k && k.n && k.sub && k.guide && k.ys),
  '每科五字段齐全（key / 名 / 副标 / 起课提示 / 用神）');
A(new Set(KEYS).size === KEYS.length, '科 key 无重复');
A(KEYS.indexOf('bing') < 0 && KEYS.indexOf('jibing') < 0,
  '不设疾病科（不做个体化健康结论）');
A(KEYS.indexOf('koushe') < 0 && KEYS.indexOf('wenshu') < 0,
  '原书无对应条目的两科已下线（口舌 / 文书）');
A(KEYS.indexOf('xushi') >= 0 && KEYS.indexOf('zhiye') >= 0,
  '原书第 18 / 24 项已入列（虚实 / 职业）');
A((ASK_KINDS.find((k) => k.k === 'xiangchu') || {}).n === '姻缘',
  '「姻缘」二字按主人拍板保留（key 仍用 xiangchu）');
A(JS_YONGSHEN.xiangchu && JS_YONGSHEN.xiangchu.key === 'qinglong',
  '相处科取参看的那一神作主用神，从根上消掉 33% 断链');

/* 2026-11-15 江氏改造：两套共享的只有六宫次序与掌诀点位，
 * 配表／断辞／读法绝不交叉引用。 */
A(JS_GODS.length === 6 && JS_GODS.every((g, i) => g.k === LIU_GODS[i].k && g.idx === i),
  '江氏配表与旧表只共享六宫次序（key 与 idx 逐位一致）');
A(JS_GODS.every((g) => g.nums && g.wx && g.pos && g.duan && g.bai && g.yi),
  '江氏六宫各有定数／五行／方位与本义节奏');
A(JS_GODS.filter((g) => !!g.posPending).length === 4
  && JS_GODS.every((g) => (g.pos.indexOf('·') >= 0) === !!g.posPending),
  '方位两可写法逐条标待核，不择一取定');
A(KEYS.every((k) => JS_YONGSHEN[k] && JS_YONGSHEN[k].type
  && JS_YONGSHEN[k].key && JS_YONGSHEN[k].cn),
  '每科各自映射一张用神名牌（科 → 用神）');
A(KEYS.every((k) => ['qin', 'shen', 'gong'].indexOf(JS_YONGSHEN[k].type) >= 0),
  '用神类型只许 qin／shen／gong');
A(KEYS.every((k) => JS_YONGSHEN[k].key !== 'xiongdi'),
  '无任何主科取同辈位（33% 必现率会重新引回断课断链）');
A(Object.keys(JS_YONGSHEN).length === KEYS.length,
  '用神映射表与主科清单逐项对齐（无余项、无缺项）');
A(KEYS.every((k) => ASK_YONGSHEN[k] === JS_YONGSHEN[k].key),
  '数据层 ASK_YONGSHEN 与江氏配表逐科一致（单一事实源不打架）');
A(jiangKinds().length === KEYS.length && jiangKinds().every((k) => k.k && k.n),
  '江氏引擎的主科清单与数据层同源');

/* 第二层对象位（主人拍板一期上） */
const OBJ = (JS_OBJECTS || []).filter((o) => o.qin);
A((JS_OBJECTS || []).length - OBJ.length === 1 && (JS_OBJECTS[0] || {}).k === '',
  '对象位首项是「不特别指定」（空 key 走本科本来的名牌）');
A(OBJ.length === 5 && OBJ.every((o) => o.k && o.n && o.cn
  && ['zishen', 'fumu', 'zisun', 'qicai', 'guangui'].indexOf(o.qin) >= 0),
  '第二层只列一盘里 100% 必现的五个对象位');
A(OBJ.every((o) => o.qin !== 'xiongdi'),
  '对象位不含同辈位（不把 33% 必现率带回页面）');

const kindText = (ASK_KINDS || []).map((k) => k.n + k.sub + k.guide).join('')
  + (JS_OBJECTS || []).map((o) => o.n + o.cn).join('');
A(HARD.filter((w) => kindText.indexOf(w) >= 0).length === 0, '主科与对象位文案零硬禁零狠词',
  HARD.filter((w) => kindText.indexOf(w) >= 0).join('、'));

/* 分类断法表：格数由清单 × 六宫派生，不设常量 */
let cells = 0;
let missing = 0;
let thin = 0;
KEYS.forEach((k) => {
  const t = (JS_FENLEI || {})[k];
  if (!t) { missing += GODS.length; return; }
  GODS.forEach((g) => {
    cells++;
    const c = t[g];
    if (!c) { missing++; return; }
    if (!c.duan || !c.bai || !c.yi) thin++;
  });
});
A(cells === KEYS.length * GODS.length,
  '分类断法格数由主科数 × 六宫派生', String(cells) + ' = ' + KEYS.length + ' × ' + GODS.length);
A(JS_FENLEI_COUNT === cells, '表内自报格数与逐格清点一致', String(JS_FENLEI_COUNT));
A(missing === 0, '无缺格', '缺 ' + missing);
A(thin === 0, '每格三字段都在（收束句 / 白话 / 宜忌）', '残缺 ' + thin);
A(Object.keys(JS_FENLEI_SRC).length === KEYS.length
  && KEYS.every((k) => JS_FENLEI_SRC[k] && JS_FENLEI_SRC[k].short && JS_FENLEI_SRC[k].src),
  '每科一条断法短名与出处（不假托古籍、不杜撰书名）');

const allDuan = [];
KEYS.forEach((k) => GODS.forEach((g) => allDuan.push(JS_FENLEI[k][g].duan)));
A(new Set(allDuan).size === allDuan.length,
  '全部收束句两两不等（分科真的分开了）', String(new Set(allDuan).size) + '/' + allDuan.length);
A(allDuan.every((d) => JS_GODS.every((g) => g.duan !== d)),
  '收束句均不等于通用六宫义（主答案不再查旧表）');
/* 同用神不同科：朱雀两科、妻财两科、官鬼两科，逐宫话都不同 */
const SAME_YS = [['yinxin', 'xunren'], ['qiucai', 'taozhai'], ['qiuzhi', 'zhiye']];
A(SAME_YS.every(([a, b]) => GODS.every((g) => JS_FENLEI[a][g].duan !== JS_FENLEI[b][g].duan)),
  '同用神不同科逐宫断辞互不相同（区分度在专属读法里）');

/* 分级：前半免费 / 后半会员研习，一律按清单的 vip 标记派生，不硬编码六个 key */
const VIP_KEYS = (ASK_KINDS || []).filter((k) => k.vip).map((k) => k.k);
const half = Math.floor(KEYS.length / 2);
A((ASK_KINDS || []).every((k, i) => !!k.vip === (i >= half)),
  '分级结构：前半免费 / 后半会员研习（按清单派生）');
A(VIP_KEYS.length > 0 && VIP_KEYS.every((k) => KEYS.indexOf(k) >= 0),
  '会员研习名单是主科清单的子集（不另写一份名单）', VIP_KEYS.join('/'));
A(KEYS.slice(0, half).every((k) => VIP_KEYS.indexOf(k) < 0),
  '前段主科不标会员（新用户进得来）');

/* 数量硬编码红线：源码与校验里不许把主科数当常量 */
const NUM_SCAN_FILES = [
  'src/data/liuren-ask.js', 'src/data/liuren-jiang.js',
  'src/logic/liuren-jiang.js', 'src/pkg-tool/pages/kex/kex.vue',
  'tools/verify-liuren-ask.mjs', 'tools/verify-liuren-jiang.mjs',
  'tools/verify-jiang-fenlei.mjs',
];
const hardNum = NUM_SCAN_FILES.filter((f) => {
  let t = '';
  try { t = R(f); } catch (e) { return false; }
  return /\b(?:ASK_KINDS|KEYS|jiangKinds\(\)|kinds)\b[^\n]{0,40}===\s*12/.test(t)
    || /length\s*===\s*12[^\n]*(?:主科|分科|清单)/.test(t);
});
A(hardNum.length === 0, '源码与校验里无主科数量硬编码（=== 12 零处）', hardNum.join(', '));

/* ---------------- 二、合规：分类断法逐条扫 ---------------- */
console.log('\n[二] 合规（A 档全软化）');

let dirty = 0;
const dirtyLog = [];
KEYS.forEach((k) => {
  GODS.forEach((g) => {
    const c = (JS_FENLEI[k] || {})[g];
    if (!c) return;
    const s = c.duan + c.bai + c.yi;
    const hit = HARD.filter((w) => s.indexOf(w) >= 0);
    if (hit.length) { dirty++; dirtyLog.push(k + '/' + g + ':' + hit.join('、')); }
  });
});
A(dirty === 0, '分类断法逐格零硬禁零狠词', dirtyLog.slice(0, 3).join(' | '));
A(Object.keys(JS_FENLEI_SRC).every((k) => HARD.every((w) => (JS_FENLEI_SRC[k].short + JS_FENLEI_SRC[k].src).indexOf(w) < 0)),
  '断法短名与出处零硬禁零狠词');

// 只讲节奏与建议，不承诺结果。「找得到 / 找不到」只在寻物科才算结果承诺。
const ASSERT_ALL = ['一定能', '肯定能', '必定成', '成不了', '会发财', '会破', '命中注定'];
const ASSERT_XUNWU = ['找得到', '找不到'];
let asserting = 0;
const assertingLog = [];
KEYS.forEach((k) => {
  GODS.forEach((g) => {
    const c = (JS_FENLEI[k] || {})[g];
    if (!c) return;
    const s = c.duan + c.bai + c.yi;
    const words = k === 'xunwu' ? ASSERT_ALL.concat(ASSERT_XUNWU) : ASSERT_ALL;
    const hit = words.filter((w) => s.indexOf(w) >= 0);
    if (hit.length) { asserting++; assertingLog.push(k + '/' + g + ':' + hit.join('、')); }
  });
});
A(asserting === 0, '断法不承诺结果、不判成败', assertingLog.slice(0, 3).join(' | '));

// 中英相邻噪声（长文生成易串入，此前踩过）
const allText = JSON.stringify([JS_FENLEI, JS_FENLEI_SRC, ASK_KINDS]);
const noise = allText.match(/[一-龥][A-Za-z]{3,}|[A-Za-z]{3,}[一-龥]/g);
A(!noise, '无中英相邻噪声串入', noise ? noise.slice(0, 3).join(' ') : '');

scan('分类断法总表', allText);
scan('分科溯源与边界', ASK_SRC + ASK_DISCLAIMER);

/* 归档层仍服务科普卷轴，逐字避让不能松 */
const legacyText = JSON.stringify(LEGACY_TABLE);
A(HARD.filter((w) => legacyText.indexOf(w) >= 0).length === 0,
  '归档的旧读法表仍零硬禁零狠词（科普在用）',
  HARD.filter((w) => legacyText.indexOf(w) >= 0).join('、'));
scan('归档分科读法', legacyText);

/* ---------------- 三、逻辑层（归档守护 · 旧马前课引擎） ----------------
 * ⚠️ 以下到 [四] 结束，测的都是 logic/liuren.js（三转一系）与
 *    data/liuren-ask-legacy.js。它们已标 deprecated，**起课页不再引用**，
 *    但仍给题库与科普生成题目，所以断言继续守着：防的是知识层被改坏。 */
console.log('\n[三] 逻辑层（归档守护）');

const LKEYS = (LEGACY_KINDS || []).map((k) => k.k);
A(askKinds().length === LEGACY_KINDS.length, '归档 askKinds 返回归档清单全量');
A(askKindOf('xunwu') && askKindOf('xunwu').n === '寻物', '归档 askKindOf 按 key 取科');
A(askKindOf('') === null && askKindOf('buzhidao') === null, '未知科返回 null（页面据此降级）');

let mismatch = 0;
LKEYS.forEach((k) => {
  GODS.forEach((g, i) => {
    const a = askRead(k, g);
    const b = askRead(k, i);
    if (!a || !b || a.duan !== b.duan) mismatch++;
  });
});
A(mismatch === 0, '按 key 取与按宫索引取是同一格', '不符 ' + mismatch);
A(askRead('xunwu', 99) && askRead('xunwu', 0).duan === askRead('xunwu', 96).duan,
  '宫索引越界按取模回落（六宫循环）');
A(askRead('buzhidao', 'daan') === null, '未知科取读法返回 null');

const ke = qiKeBySolar(2026, 10, 2, '13:20', 120);
A(!!ke && !!ke.god, '起得出课', ke && ke.name);
A(keAnswer(ke, 'xunwu') && keAnswer(ke, 'xunwu').god === ke.name, 'keAnswer 的宫与课一致',
  keAnswer(ke, 'xunwu') && keAnswer(ke, 'xunwu').kindName + '/' + keAnswer(ke, 'xunwu').god);
A(keAnswer(ke, '') === null, '未挑科时 keAnswer 返回 null（只看本课断辞）');
A(keAnswer(null, 'xunwu') === null, '空课返回 null');

const twelve = LKEYS.map((k) => (keAnswer(ke, k) || {}).duan).filter(Boolean);
A(twelve.length === LKEYS.length, '归档清单同一课各出一条读法', String(twelve.length));
A(new Set(twelve).size === LKEYS.length, '归档各科读法互不相同', String(new Set(twelve).size));

const sixGods = [];
for (let i = 0; i < 6; i++) sixGods.push((askRead('xunwu', i) || {}).duan);
A(new Set(sixGods).size === 6, '归档寻物科六宫读法互不相同');

/* ---------------- 四、掌诀路线（归档守护） ---------------- */
console.log('\n[四] 掌诀路线（归档守护）');

A(Array.isArray(ke.route) && ke.route.length === 4, '正统课带 route 且四节（起点 + 三步）',
  JSON.stringify(ke.route));
A(ke.route[0] === 0, 'route 起点固定大安（0）');
A(ke.route[3] === ke.idx, 'route 末位即落宫', ke.route[3] + ' vs ' + ke.idx);
A(ke.route.every((i) => i >= 0 && i < 6), 'route 各节都在六宫内');

const kn = qiKeByNums(3, 8, 2);
A(Array.isArray(kn.route) && kn.route.length === 4 && kn.route[3] === kn.idx, '变通取数课同样带 route',
  JSON.stringify(kn.route));

const k1 = qiKeByOne(7);
A(Array.isArray(k1.route) && k1.route.length === 3 && k1.route[2] === k1.idx,
  '一数法 route 三节（起点 + 两遍）且末位即落宫', JSON.stringify(k1.route));
A(k1.biantong === true && k1.oneNum === true, '一数法标为变通（页面须如实标注，不当正统课式）');

const ks = qiKeTodayByShichen(6);
A(Array.isArray(ks.route) && ks.route.length === 4 && ks.route[3] === ks.idx,
  '按时辰起课走月日时三盘（route 四节，末位即落宫）', JSON.stringify(ks.route));
A(ks.picked === true && typeof ks.lunarNote === 'string' && ks.lunarNote.length > 0,
  '按时辰起课带农历月日说明（不让用户以为是自己填的生日）', ks.lunarNote);
A(ks.biantong === undefined, '按时辰是正统起法，不标变通');

const ov = keOverview(ke);
A(ov.length === LEGACY_KINDS.length, '归档全局对照给满清单全量', String(ov.length));
A(ov.every((o) => o.k && o.n && o.duan), '归档全局对照每行都有科名与一句断');
A(keOverview(null).length === 0, '空课全局对照返回空（页面不渲染）');

const leans = LIU_GODS.map((g) => godLean(g));
A(leans.every((x) => x && (x.lean === 'jin' || x.lean === 'shou') && x.why),
  '六宫各有进/守倾向，且都带一句理由');
A(leans.filter((x) => x.lean === 'jin').length === 2 && leans.filter((x) => x.lean === 'shou').length === 4,
  '六宫里两进四守（不是一边倒）');
A(godLean(null) === null && godLean({ k: 'buzhidao' }) === null, '未知宫返回 null（页面据 v-if 降级）');

let oneBad = 0;
for (let i = 1; i <= 36; i++) {
  const r = qiKeByOne(i);
  if (!r || r.route[r.route.length - 1] !== r.idx) oneBad++;
}
A(oneBad === 0, '一数法 1–36 全数域末位均等于落宫', '不符 ' + oneBad);

let routeBad = 0;
for (let m = 1; m <= 12; m++) {
  for (let d = 1; d <= 30; d += 7) {
    for (let h = 0; h < 12; h++) {
      const r = qiKeBySolar(2026, m, d, (h * 2) + ':10', 120);
      if (!r || !r.route || r.route[r.route.length - 1] !== r.idx) routeBad++;
    }
  }
}
A(routeBad === 0, '全组合 route 末位均等于落宫', '不符 ' + routeBad);

/* ---------------- 五、页面接线（v3.1 目标态） ---------------- */
console.log('\n[五] 页面接线');

const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const EXAM = R('src/pkg-school/pages/exam/exam.vue');
const KPU = R('src/data/liuren-gong-kepu.js');
const KU = R('src/data/liuren-jue.js');
const JSD = R('src/data/liuren-jiang.js');
const JSL = R('src/logic/liuren-jiang.js');
const OLDJ = R('src/logic/liuren.js');
const LEGACY = R('src/data/liuren-ask-legacy.js');
const FENLEI = R('src/data/liuren-jiang-fenlei.js');

/* 起课页物理换引擎，旧马前课引擎留给知识层。 */
A(KEX.indexOf("from '../../../logic/liuren-jiang.js'") >= 0
  && KEX.indexOf('jiangKinds') >= 0 && KEX.indexOf('keAnswerJiang') >= 0,
  '起课页只接江氏引擎（jiangKinds / keAnswerJiang）');
A(KEX.indexOf("from '../../../logic/liuren.js'") < 0
  && KEX.indexOf('keTriAnswer') < 0 && KEX.indexOf('askKinds') < 0,
  '起课页与旧马前课引擎物理断开（两套不并存）');
A(OLDJ.indexOf('deprecated') >= 0 && OLDJ.indexOf('liuren-ask-legacy.js') >= 0
  && LEGACY.indexOf('deprecated') >= 0,
  '旧引擎与旧读法表均已标 deprecated，归档模块只服务知识层');
A(JSL.indexOf('liuren-ask-legacy.js') < 0 && KEX.indexOf('liuren-ask-legacy.js') < 0
  && FENLEI.indexOf('liuren-ask-legacy.js') < 0,
  '江氏起课链路（引擎／页面／分类断法）一律不 import 归档读法表');
A(KEX.indexOf("from '../../../data/liuren-jiang.js'") >= 0
  && KEX.indexOf('JS_GODS') >= 0 && KEX.indexOf('JS_GODS.map') >= 0,
  '引入江氏配表 JS_GODS（模板够不着 import，须在 computed 里用）');
A(KEX.indexOf('kinds: jiangKinds()') >= 0, '主科清单放进 data（模板只能读 data）');
A(KEX.indexOf('v-for="k in kinds"') >= 0 && KEX.indexOf('pickKind(k.k)') >= 0,
  '主科选择器渲染并可点选');
A(KEX.indexOf('objects: jiangObjects()') >= 0 && KEX.indexOf('v-for="o in objects"') >= 0
  && KEX.indexOf('pickObject(o.k)') >= 0,
  '第二层「问的是谁」选择器一期已上，且由对象位清单派生');
A(KEX.indexOf('objectKey') >= 0 && KEX.indexOf('keAnswerJiang(this.cur, this.kind, this.objectKey)') >= 0,
  '对象位接进断课函数（改盯哪张名牌，读法仍由主科定）');
A(KEX.indexOf('vipNames') >= 0 && KEX.indexOf('filter((k) => k.vip)') >= 0,
  '会员研习小字由清单派生（科目换了不用改文案）');
A(KEX.indexOf('v-if="kind"') >= 0 && KEX.indexOf("pickKind('')") >= 0,
  '有「不挑了，只看这一课」的退回口');
A(KEX.indexOf('v-if="ans"') >= 0 && KEX.indexOf('ans.kindName') >= 0,
  '分科读法卡按需出现（未挑科不出现）');
A(KEX.indexOf('ans.fang') >= 0 && KEX.indexOf('这一宫的方位') >= 0,
  '方位展示标签改为「这一宫的方位」（与方向常驻段两套并存）');
A(KEX.indexOf('掌 诀 · 这 一 课 走 的 路') >= 0, '掌诀图已加回（2026-10-29 主人指示）');
A(KEX.indexOf('<liuren-palm') >= 0 && KEX.indexOf('components: { LiurenPalm }') >= 0,
  '掌诀图走 liuren-palm 组件（六节方位与顺数方向单独维护）');
A(KEX.indexOf('三 步 演 算') < 0, '三步演算仍不回来（与三卦速览重复）');

/* 江氏占事两转：两起法（报一个数 / 按今日），三起法已下线。 */
A(KEX.indexOf('报一个数') >= 0 && KEX.indexOf("k: 'shi', n: '按今日'") >= 0
  && KEX.indexOf('报三数') < 0 && KEX.indexOf('报一数') < 0,
  '起法收成两法（报一个数 / 按今日），三起法已下线');
A(KEX.indexOf('qiKeJiangByNum') >= 0 && KEX.indexOf('qiKeJiangToday') >= 0
  && KEX.indexOf('qiKeByOne') < 0 && KEX.indexOf('qiKeTodayByShichen') < 0
  && KEX.indexOf('qiKeByNums') < 0 && KEX.indexOf('qiKeBySolar') < 0,
  '两起法接到江氏引擎（报数取余 / 今日农历日），旧三法不再引用');
A(KEX.indexOf('v-model="n1"') >= 0 && KEX.indexOf('v-model="n3"') < 0
  && KEX.indexOf('v-for="(z, i) in zhiList"') >= 0 && KEX.indexOf('zhiList: JS_ZHI') >= 0,
  '测算卡只收一个数，占事时辰选择常驻（两转的第二转）');
A(KEX.indexOf('v-for="o in overview"') < 0, '十二科全局对照已随深读区移除（2026-11-14）');
A(KEX.indexOf('先 自 断') < 0 && KEX.indexOf('qzAnswer') < 0, '先自断再对课已随深读区移除');
A(KEX.indexOf("from '../../../store/membership.js'") >= 0 && KEX.indexOf('isMember()') >= 0,
  '起课页读会员态（会员研习科分级）');
A(KEX.indexOf('k.vip && !member') >= 0, '会员研习科带「会」角标（未开通才显示）');
const MEMJ = R('src/store/membership.js');
A(MEMJ.indexOf("'/pkg-tool/pages/kex/kex'") < 0, '小六壬不再整页拦（前段免费，改为页内分级）');
A(MEMJ.indexOf("'/pkg-tool/pages/ke/ke'") >= 0, '大六壬仍在会员清单（整体属进阶）');
A(KEX.indexOf('@tap="again"') >= 0, '「再测一桩」入口还在（挪到结果区末尾）');

/* 答案卡：结论前置 / 主次分明 / 推理链固定顺序 */
A(KEX.indexOf("ans.kindName + ' · 这 一 问'") >= 0 && KEX.indexOf('这 一 课 · 先 看 盘 面') >= 0,
  '答案卡抬头随挑科切换（未挑科只给盘面、不把落宫当答案）');
A(KEX.indexOf('这一课只落下你自己这头的位置，不是答案') >= 0,
  '未挑科时明说末宫不是答案');
A(KEX.indexOf('class="hlcard"') >= 0 && KEX.indexOf('{{ headline }}') >= 0
  && KEX.indexOf('headline()') >= 0,
  '一句话结论独立加粗卡，由 computed 派生（先给判断再给证据）');
A(KEX.indexOf('ans.yongshen.cn') >= 0 && KEX.indexOf('ans.yongPalace') >= 0,
  '答案卡先给该盯的那张名牌，并按用神临宫定位');
A(KEX.indexOf('ans.fenleiShort') >= 0 && KEX.indexOf('按哪套读') >= 0,
  '挑牌后标出这一问按哪套读法（问的不同、读法不同）');
A(KEX.indexOf('怎么落的') >= 0 && KEX.indexOf('v-for="(s, i) in derive"') >= 0,
  '答案卡带「怎么落的」推算来路（江氏两转：日一转、时辰一转）');
A(KEX.indexOf('const tags = [') >= 0 && KEX.indexOf("(ke.zhi || '') + '时'") >= 0,
  '推算来路标签按两转生成（第一转日／报数取余，第二转时辰）');
A(KEX.indexOf('echoNote') >= 0 && KEX.indexOf('余 0 当 6') >= 0
  && KEX.indexOf('起始那格算第 1 下') >= 0 && KEX.indexOf('共两转') >= 0,
  '输入回显含取余结果、两转起点与两个落宫的职责');
A(KEX.indexOf('class="steps"') >= 0 && KEX.indexOf('class="sn"') >= 0
  && KEX.indexOf('这一格怎么读') >= 0 && KEX.indexOf('回头看自己') >= 0
  && KEX.indexOf('头顶那层') >= 0 && KEX.indexOf('事情性质') >= 0,
  '四步叠读固定顺序、带序号（用神临宫 → 自身 → 五星 → 性质）');
A(KEX.indexOf('class="ansbody"') >= 0, '融合卡里分科读法左对齐成块');
A(KEX.indexOf('怎么做') >= 0 && KEX.indexOf('v-for="(s, i) in doSteps"') >= 0,
  '落地动作拆成可照做的条目');
{
  const pHl = KEX.indexOf('class="hlcard"');
  const pPan = KEX.indexOf('六 宫 · 四 层 盘 面');
  const pAns = KEX.indexOf('class="card godcard"');
  A(pAns >= 0 && pHl >= 0 && pPan >= 0 && pAns < pHl && pHl < pPan,
    '结论卡排在六宫四层盘面之前（先给判断、再看证据）');
  const pSteps = KEX.indexOf('class="steps"');
  A(pHl < pSteps && pSteps < pPan, '推理链顺序：结论 → 四步叠读 → 盘面');
}
A(KEX.indexOf('v-for="(r, i) in panRows"') >= 0
  && KEX.indexOf('r.qin') >= 0 && KEX.indexOf('r.star') >= 0 && KEX.indexOf('r.shen') >= 0,
  '六宫逐宫渲染四层名牌（座位／坐着的人／头顶那层／性质）');
A(KEX.indexOf('JS_QIN_CN') >= 0 && KEX.indexOf('JS_SHEN_CN') >= 0 && KEX.indexOf('JS_STAR_CN') >= 0
  && KEX.indexOf('panFold') >= 0,
  '主行走大白话替换词，拼音术语只在二级折叠里出现');
A(KEX.indexOf('这是证据，不是答案') >= 0, '盘面卡明说「这是证据，不是答案」');
A(KEX.indexOf('deep: false') < 0 && KEX.indexOf('v-if="deep"') < 0, '深读折叠区已移除（2026-11-14）');

/* 旧提醒层整块下线；方向 / 应期两个常驻段上位 */
A(KEX.indexOf('ans.rhythm') < 0 && KEX.indexOf('节 奏 提 醒') < 0
  && KEX.indexOf('class="rhythm"') < 0 && JSL.indexOf('rhythm') < 0,
  '旧 72 格「节奏提醒」卡整块下线，主链路不再有 rhythm');
A(JSL.indexOf('ASK_TABLE') < 0 && JSL.indexOf('liuren-ask-legacy') < 0,
  '江氏引擎不再 import 旧读法表（源码级守护）');
A(JSL.indexOf('JS_FENLEI[k.k]') >= 0 && JSL.indexOf('c.duan') >= 0
  && JSL.indexOf('c.yi') >= 0,
  '主答案三段均取自该科专属分类断法（源码级守护）');
A(KEX.indexOf('notes2') >= 0 && KEX.indexOf('往哪边留意') >= 0
  && KEX.indexOf('这一阵的量级') >= 0 && KEX.indexOf('notes.dir') >= 0
  && KEX.indexOf('notes.qi') >= 0,
  '方向 / 应期两个常驻段已上，任一主科与兜底课都给');
A(KEX.indexOf('JS_DIR_NOTE') >= 0 && KEX.indexOf('JS_QI_NO_KIND') >= 0,
  '常驻段由自身宫与用神临宫分别派生（两套不互相赋值）');
A(JSL.indexOf("JS_DIR_NOTE[ke.selfPalace]") >= 0 && JSL.indexOf('JS_QI_NOTE[p]') >= 0
  && JSL.indexOf('fang: g.pos') >= 0,
  'dirNote 恒由自身宫派生、qiNote 恒由用神临宫派生、fang 恒为配表方位');

/* 免责全页仍只一处 */
A(KEX.indexOf('ans.src') < 0 && KEX.indexOf('ans.disclaimer') < 0,
  '分科读法卡内不再渲染免责小字');
A(KEX.indexOf('{{ cur.src }}{{ cur.disclaimer }}') >= 0 && KEX.split('class="disc"').length - 1 === 1
  && KEX.indexOf('class="src"') < 0, '免责全页只剩末尾一段（出处与免责合并渲染）');

/* 一课只答一个方向：换方向（含「不挑了」）与换对象都要清课重问 */
const pi = KEX.indexOf('pickKind(k) {');
const pj = KEX.indexOf('\n    },', pi);
const pkBody = pi >= 0 && pj > pi ? KEX.slice(pi, pj) : '';
A(pkBody.length > 0 && pkBody.indexOf('this.cur = null') >= 0,
  '起课后点方向清课重问（一课只答一个方向，换方向重新起课才计次）');
A(pkBody.length > 0 && pkBody.indexOf('=== this.kind') >= 0,
  '点当前已选方向不算切换（不误清结果）');
const oi = KEX.indexOf('pickObject(k) {');
const oj = KEX.indexOf('\n    },', oi);
const obBody = oi >= 0 && oj > oi ? KEX.slice(oi, oj) : '';
A(obBody.length > 0 && obBody.indexOf('this.cur = null') >= 0
  && obBody.indexOf('=== this.objectKey') >= 0,
  '换「问的是谁」与换方向同一计费口径（清课重问、点当前不算切换）');
A(KEX.indexOf('objectKey: this.objectKey') >= 0 && KEX.indexOf('this.objectKey = rec.objectKey') >= 0,
  '课历存档与回看都带上对象位（回看不串味）');
A(KEX.indexOf('cur.god.alt') < 0 && JSD.indexOf('posPending') >= 0
  && JS_GODS.filter((g) => !!g.posPending).length === 4,
  '方位两可写法标待核，旧版本分歧卡随换表下线');
A(KEX.indexOf('@tap="qiByNum"') >= 0 && KEX.indexOf('起 一 课') >= 0,
  '测算卡有「起 一 课」入口（报数 + 挑方向之后）');

/* 科普卷轴（2026-10-29 主人定）：从起课页挪去 书院—考选—六壬 门口 */
A(KEX.indexOf('liuren-xiao-pedia') < 0 && KEX.indexOf('pediaOf') < 0,
  '起课页不再引用科普数据（已挪考选-六壬）');
A(KEX.indexOf('pediaPages') < 0 && KEX.indexOf('pediaSwap') < 0 && KEX.indexOf('pediaNext') < 0,
  '起课页不再有科普的换宫/翻屏交互');
A(KEX.indexOf('六 宫 科 普') < 0, '起课页不再渲染「六宫科普」卡');
A(EXAM && EXAM.indexOf('liuren-gongcard') >= 0, '六宫科普卡挂在考选页（exam.vue 引用 gongcard 组件）');
A(EXAM && EXAM.indexOf('liuren-juecard') >= 0, '六宫口诀记忆卡挂在考选-六壬门口');
A(EXAM.indexOf('cid === C_LIUREN') < 0, '考选模板不得直接用 import 裸常量 C_LIUREN');
A(EXAM.indexOf('cid === liurenId') >= 0, '考选模板改用 data 暴露的 liurenId');
A(KU && KU.indexOf('大安') >= 0 && KU.indexOf('空亡') >= 0, '六宫口诀数据在（六宫齐全）');
A(KU && KU.indexOf('凶') < 0 && KU.indexOf('灾殃') < 0 && KU.indexOf('官非') < 0 && KU.indexOf('散') < 0 && KU.indexOf('离') < 0,
  '六宫口诀中性改写（无禁用字）');
A(KPU && KPU.indexOf('六宫') >= 0, '六宫科普数据文件在（liuren-gong-kepu.js）');
A(KPU.indexOf('留连') >= 0 && KPU.indexOf('空亡') >= 0, '六宫科普覆盖六宫');
A(KPU.indexOf("from './liuren-xiao-pedia.js'") >= 0 && KPU.indexOf('pediaOf') >= 0,
  '科普数据复用 pediaOf（不新造断语）');

/* 江氏两转只有两个落宫，三传叙事的理论基础消失 */
A(KEX.indexOf('v-for="(t, i) in triRead.list"') < 0 && KEX.indexOf('triRead') < 0,
  '三宫逐宫解释已随两转下线');
A(KEX.indexOf('ke-log') >= 0 && KEX.indexOf('saveThis') >= 0, '起课后自动留痕');
A(KEX.indexOf('openKe') >= 0 && KEX.indexOf('displayKe') >= 0, '课历可回看（不重计次、不重起）');
A(KEX.indexOf('delThisKe') >= 0, '课历可删除单条');
const ke3 = qiKeByNums(3, 7, 2);
const triX = keTriAnswer(ke3, 'xunwu');
const triN = keTriAnswer(ke3, '');
A(triX.list && triX.list.length === 3, '三宫同参返回三宫（初/中/末）');
A(triX.list.every((t) => t.n && t.duan && t.role), '三宫各有宫名与本义');
A(triX.list.every((t) => t.ans && t.ans.duan), '选科时三宫各有该科读法');
A(triX.list.every((t) => !(t.ans && 'yi' in t.ans)), '三宫只在宜忌描述、不在此下硬指令');
const sSum = triX.summary;
const triKeys = triX.list.map((t) => t.key);
const triExpect = (triKeys[0] === triKeys[1] && triKeys[1] === triKeys[2])
  ? TRI_SAME[triKeys[2]] : TRI_COMBO[triKeys[0] + '|' + triKeys[2]];
A(triExpect && sSum === triExpect.serial, '三宫综合句来自组合串读表', sSum.slice(0, 36));
A(triExpect && !!triExpect.watch && triX.watch === triExpect.watch, '三宫综合句配套纠偏行');
A(triN.list.every((t) => !t.ans) && triN.list.every((t) => t.n && t.duan), '不选科时只给三宫本义、无科读法');
A(triX.list.every((t) => t.role === '初宫' || t.role === '中宫' || t.role === '末宫'), '三宫角色为初/中/末');
A(KEX.indexOf('三 宫 同 参') < 0 && KEX.indexOf('triRead.list') < 0,
  '起课页不再有三宫同参板块');
A(KEX.indexOf('三 卦') < 0, '重复的三卦速览卡不回来');
A(KEX.indexOf('t.role') < 0 && KEX.indexOf('t.ans.duan') < 0 && KEX.indexOf('triRead.summary') < 0
  && KEX.indexOf('六 宫 · 四 层 盘 面') >= 0,
  '结果区改由六宫四层盘面承载，不再逐宫渲染三传角色与综合句');
A(KEX.indexOf('t.ans.yi') < 0, '盘面不渲染旧宜忌硬指令');

/* 过渡期一致性：课程仍教三转，必须在考选页显式说明两套不同源 */
A(JS_COURSE_NOTE.indexOf('不同源') >= 0 && JS_COURSE_NOTE.indexOf('两转') >= 0,
  '课程一致性标注写明「两转 / 不同源」');
A(EXAM.indexOf('JS_COURSE_NOTE') >= 0 && EXAM.indexOf('courseNote') >= 0
  && EXAM.indexOf('jnote') >= 0,
  '考选-六壬门口挂出「关于两套起法」显式标注');
A(['src/data/liuren-course.js', 'src/logic/quiz-liuren.js', 'src/data/liuren-gong-kepu.js',
  'src/data/liuren-xiao-pedia.js', 'src/data/liuren-jue.js'].every((p) => {
    const t = R(p);
    return t.indexOf('过渡期') >= 0 && t.indexOf('JS_COURSE_NOTE') >= 0;
  }), '课程／题库／科普／口诀文件头都写明过渡期口径');
A(R('src/data/liuren-tri.js').indexOf('deprecated') >= 0
  && R('src/data/liuren-xiao.js').indexOf('deprecated') >= 0,
  '三宫组合表与旧六宫表均已标 deprecated 归档');
A(JS_SRC.indexOf('江氏') >= 0 && JS_SRC.indexOf('OCR') >= 0
  && JS_DISCLAIMER.indexOf('不能替代现实判断') >= 0,
  '江氏溯源如实写 OCR 转写稿，免责不承诺结果');
scan('小六壬起课页（江氏两转）', KEX);

console.log('\n----------------------------------------');
if (bad === 0) console.log('小六壬问的方向验收全绿：' + n + ' 条断言');
else console.log('小六壬问的方向验收有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
