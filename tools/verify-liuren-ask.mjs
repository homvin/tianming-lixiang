/**
 * 小六壬「问事分科」校验（2026-11-15 江氏改造后重写页面接线段）
 *
 * 本脚本守三块，别把它们的口径混在一起：
 *   ① 数据层：十二科 × 六宫 = 72 格齐全且过合规。江氏改造后这 72 格**降级为
 *      「节奏提醒」层**（不再是主答案），但表本身仍要齐、仍要逐字避让，故断言不撤；
 *   ② 逻辑层 [三][四]：这是**旧马前课引擎的知识层归档守护**。旧 logic/liuren.js
 *      已标 deprecated，但仍供题库（quiz-liuren.js）与科普（liuren-xiao-pedia.js）
 *      生成题目，不能让它悄悄坏掉。这些断言**不代表起课页的行为**，别据此以为
 *      三转／一数法还在页面上；
 *   ③ 页面接线 [五]：按**江氏目标态**重写 —— 占事两转、六宫四层盘面、用神断课、
 *      两起法、末宫非答案。三宫同参／三起法／三数输入一律翻面成反向断言。
 *
 * 【2026-10-29 口径变更】六科 → 十二科；掌诀图按主人本日指示**重新加回**
 * （原 2026-10-02「掌诀图没用」的反向断言已翻面，改为正向断言，别再把这条当历史债务删掉）。
 *
 * 【2026-11-14】主人点名「深读一点都不准」，拆开看·三传 / 先自断再对课 /
 * 十二科全局 / 深读折叠区整块摘掉，四条存在性断言翻面为「已移除」。
 *
 * 【2026-11-15】主人拍板「一期：引擎 + 起课页」「昨日标吉凶与口诀那版作废」。
 * 起课页换江氏引擎；课程／题库／科普仍讲通行掌诀一系，过渡期靠 JS_COURSE_NOTE
 * 显式标注，不接受悄悄两套并存。
 *
 * ⚠️ 断言口径提醒（别照搬题池比对那套）：
 *    这里比的是**常量表与页面文案**，不是随机生成的题面，可以直接逐字对。
 *    禁用词用单字扫，误伤面大，写文案时逐字避让，不是靠放宽阈值蒙过去。
 */

import { ASK_KINDS, ASK_TABLE, ASK_SRC, ASK_DISCLAIMER, ASK_YONGSHEN } from '../src/data/liuren-ask.js';
import { TRI_SAME, TRI_COMBO } from '../src/data/liuren-tri.js';
/* [三][四] 守的是旧引擎的知识层归档；[五] 守的是江氏起课页。两套分开断，不交叉引用。 */
import { askKinds, askKindOf, askRead, keAnswer, keOverview, godLean, qiKeBySolar, qiKeByNums, qiKeByOne, qiKeTodayByShichen, keTriAnswer } from '../src/logic/liuren.js';
import { jiangKinds, keAnswerJiang, qiKeJiangByNum, qiKeJiangToday } from '../src/logic/liuren-jiang.js';
import { LIU_GODS } from '../src/data/liuren-xiao.js';
import { JS_GODS, JS_YONGSHEN, JS_COURSE_NOTE, JS_SRC, JS_DISCLAIMER } from '../src/data/liuren-jiang.js';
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

/* ---------------- 一、数据层：72 格齐全 ---------------- */
console.log('\n[一] 数据层：十二科 × 六宫');

A((ASK_KINDS || []).length === 12, '十二科', (ASK_KINDS || []).map((k) => k.n).join('/'));
A((ASK_KINDS || []).every((k) => k.k && k.n && k.sub && k.guide), '每科四字段齐全（key/名/副标/起课提示）');

const KEYS = (ASK_KINDS || []).map((k) => k.k);
A(new Set(KEYS).size === KEYS.length, '科 key 无重复');
// 疾病与婚姻两科不设：主人红线是不做个体化健康结论，婚姻另有两人盘面对照
A(KEYS.indexOf('bing') < 0 && KEYS.indexOf('jibing') < 0, '不设疾病科（不做个体化健康结论）');

/* 2026-11-15 江氏改造：两套共享的只有六宫次序与掌诀点位，
 * 配表／断辞／读法绝不交叉引用。十二科保留作「选方向」入口，每科映射一张用神名牌。 */
A(JS_GODS.length === 6 && JS_GODS.every((g, i) => g.k === LIU_GODS[i].k && g.idx === i),
  '江氏配表与旧表只共享六宫次序（key 与 idx 逐位一致）');
A(JS_GODS.every((g) => g.nums && g.wx && g.pos && g.duan && g.bai && g.yi),
  '江氏六宫各有定数／五行／方位与本义节奏');
A(JS_GODS.filter((g) => !!g.posPending).length === 4
  && JS_GODS.every((g) => (g.pos.indexOf('·') >= 0) === !!g.posPending),
  '方位两可写法逐条标待核，不择一取定');
A(KEYS.every((k) => JS_YONGSHEN[k] && JS_YONGSHEN[k].type && JS_YONGSHEN[k].key && JS_YONGSHEN[k].cn),
  '十二科各自映射一张用神名牌（科 → 用神）');
A(KEYS.every((k) => ASK_YONGSHEN[k] === JS_YONGSHEN[k].key),
  '数据层 ASK_YONGSHEN 与江氏配表逐科一致（单一事实源不打架）');
A(jiangKinds().length === 12 && jiangKinds().every((k) => k.k && k.n),
  '江氏引擎的十二科清单与数据层同源');

const kindText = (ASK_KINDS || []).map((k) => k.n + k.sub + k.guide).join('');
A(HARD.filter((w) => kindText.indexOf(w) >= 0).length === 0, '六科文案零硬禁零狠词',
  HARD.filter((w) => kindText.indexOf(w) >= 0).join('、'));

let cells = 0;
let missing = 0;
let thin = 0;
KEYS.forEach((k) => {
  const t = (ASK_TABLE || {})[k];
  if (!t) { missing += 6; return; }
  GODS.forEach((g) => {
    cells++;
    const c = t[g];
    if (!c) { missing++; return; }
    if (!c.duan || !c.bai || !c.yi || !c.fang) thin++;
  });
});
A(cells === 72, '读法表共 72 格（十二科 × 六宫）', String(cells));
A(missing === 0, '无缺格', '缺 ' + missing);
A(thin === 0, '每格四字段都在（断语/白话/宜忌/方位）', '残缺 ' + thin);

/* 分级：前六科基础免费、后六科标 vip（2026-10-29 定）。
 * 断的是「哪些科标了 vip」，不是「标了几条」——两个方向的数字都会漂。 */
const VIP_KEYS = (ASK_KINDS || []).filter((k) => k.vip).map((k) => k.k);
A(VIP_KEYS.length === 6, '标 vip 的科恰为六科', VIP_KEYS.join('/'));
A(['yinyuan', 'qiumou', 'wenshu', 'yitu', 'cisong', 'fangren'].every((k) => VIP_KEYS.indexOf(k) >= 0),
  'vip 科即是后加的六科（姻缘/求谋/文书/移徙/词讼/访人）');
A(['xunwu', 'chuxing', 'dengren', 'banshi', 'koushe', 'qiucai'].every((k) => VIP_KEYS.indexOf(k) < 0),
  '基础六科不标 vip（新用户进得来）');

/* ---------------- 二、合规：72 条逐条扫 ---------------- */
console.log('\n[二] 合规（A 档全软化）');

let dirty = 0;
const dirtyLog = [];
KEYS.forEach((k) => {
  GODS.forEach((g) => {
    const c = (ASK_TABLE[k] || {})[g];
    if (!c) return;
    const s = c.duan + c.bai + c.yi + c.fang;
    const hit = HARD.filter((w) => s.indexOf(w) >= 0);
    if (hit.length) { dirty++; dirtyLog.push(k + '/' + g + ':' + hit.join('、')); }
  });
});
A(dirty === 0, '72 条读法零硬禁零狠词', dirtyLog.slice(0, 3).join(' | '));

// 只讲节奏与建议，不承诺结果。
// ⚠️ 口径：「找得到 / 找不到」只有在**寻物科**里才是结果承诺，放到别科是条件句
//    （「托得着中间人的…」），故分开扫，不拿一张表套所有科。
const ASSERT_ALL = ['一定能', '肯定能', '必定成', '成不了', '会发财', '会破', '命中注定'];
const ASSERT_XUNWU = ['找得到', '找不到'];
let asserting = 0;
const assertingLog = [];
KEYS.forEach((k) => {
  GODS.forEach((g) => {
    const c = (ASK_TABLE[k] || {})[g];
    if (!c) return;
    const s = c.duan + c.bai + c.yi;
    const words = k === 'xunwu' ? ASSERT_ALL.concat(ASSERT_XUNWU) : ASSERT_ALL;
    const hit = words.filter((w) => s.indexOf(w) >= 0);
    if (hit.length) { asserting++; assertingLog.push(k + '/' + g + ':' + hit.join('、')); }
  });
});
A(asserting === 0, '读法不承诺结果、不判成败', assertingLog.slice(0, 3).join(' | '));

// 中英相邻噪声（长文生成易串入，此前踩过）
const allText = JSON.stringify(ASK_TABLE) + JSON.stringify(ASK_KINDS);
const noise = allText.match(/[一-龥][A-Za-z]{3,}|[A-Za-z]{3,}[一-龥]/g);
A(!noise, '无中英相邻噪声串入', noise ? noise.slice(0, 3).join(' ') : '');

scan('分科读法总表', allText);
scan('分科溯源与免责', ASK_SRC + ASK_DISCLAIMER);

/* ---------------- 三、逻辑层（旧引擎 · 知识层归档守护） ----------------
 * ⚠️ 以下到 [四] 结束，测的都是 logic/liuren.js（马前课三转一系）。
 * 它已标 deprecated，**起课页不再引用**，但仍给题库与科普生成题目，
 * 所以这些断言继续守着：防的是知识层被改坏，不是给三转口径背书。
 * 起课页的真实口径见 [五] 与 tools/verify-liuren-jiang.mjs。 */
console.log('\n[三] 逻辑层（归档守护）');

A(askKinds().length === 12, 'askKinds 返回十二科');
A(askKindOf('xunwu') && askKindOf('xunwu').n === '寻物', 'askKindOf 按 key 取科');
A(askKindOf('') === null && askKindOf('buzhidao') === null, '未知科返回 null（页面据此降级）');

let mismatch = 0;
KEYS.forEach((k) => {
  GODS.forEach((g, i) => {
    const a = askRead(k, g);
    const b = askRead(k, i);
    if (!a || !b || a.duan !== b.duan) mismatch++;
  });
});
A(mismatch === 0, '按 key 取与按宫索引取是同一格', '不符 ' + mismatch);
A(askRead('xunwu', 99) && askRead('xunwu', 0).duan === askRead('xunwu', 96).duan, '宫索引越界按取模回落（六宫循环）');
A(askRead('buzhidao', 'daan') === null, '未知科取读法返回 null');

const ke = qiKeBySolar(2026, 10, 2, '13:20', 120);
A(!!ke && !!ke.god, '起得出课', ke && ke.name);
A(keAnswer(ke, 'xunwu') && keAnswer(ke, 'xunwu').god === ke.name, 'keAnswer 的宫与课一致',
  keAnswer(ke, 'xunwu') && keAnswer(ke, 'xunwu').kindName + '/' + keAnswer(ke, 'xunwu').god);
A(keAnswer(ke, '') === null, '未挑科时 keAnswer 返回 null（只看本课断辞）');
A(keAnswer(null, 'xunwu') === null, '空课返回 null');

// 十二科对同一课各出一条，且各不相同（同一宫各科读法必须真的不同，否则等于没分科）
const twelve = KEYS.map((k) => (keAnswer(ke, k) || {}).duan).filter(Boolean);
A(twelve.length === 12, '同一课十二科各出一条读法', String(twelve.length));
A(new Set(twelve).size === 12, '十二科读法互不相同（分科真的分开了）', String(new Set(twelve).size));

// 六宫 × 寻物科各不同
const sixGods = [];
for (let i = 0; i < 6; i++) sixGods.push((askRead('xunwu', i) || {}).duan);
A(new Set(sixGods).size === 6, '寻物科六宫读法互不相同');

/* ---------------- 四、掌诀路线 ---------------- */
console.log('\n[四] 掌诀路线');

A(Array.isArray(ke.route) && ke.route.length === 4, '正统课带 route 且四节（起点 + 三步）',
  JSON.stringify(ke.route));
A(ke.route[0] === 0, 'route 起点固定大安（0）');
A(ke.route[3] === ke.idx, 'route 末位即落宫', ke.route[3] + ' vs ' + ke.idx);
A(ke.route.every((i) => i >= 0 && i < 6), 'route 各节都在六宫内');

const kn = qiKeByNums(3, 8, 2);
A(Array.isArray(kn.route) && kn.route.length === 4 && kn.route[3] === kn.idx, '变通取数课同样带 route',
  JSON.stringify(kn.route));

/* 2026-10-29 新增两法：一数反复 / 按时辰（正统月日时三盘） */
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

/* 十二科全局：任何一课都能给满十二句 */
const ov = keOverview(ke);
A(ov.length === 12, '全局对照给满十二科', String(ov.length));
A(ov.every((o) => o.k && o.n && o.duan), '全局对照每行都有科名与一句断');
A(keOverview(null).length === 0, '空课全局对照返回空（页面不渲染）');

/* 自断训练：六宫各有倾向，两向都得有人（全判「守」等于没训练） */
const leans = LIU_GODS.map((g) => godLean(g));
A(leans.every((x) => x && (x.lean === 'jin' || x.lean === 'shou') && x.why),
  '六宫各有进/守倾向，且都带一句理由');
A(leans.filter((x) => x.lean === 'jin').length === 2 && leans.filter((x) => x.lean === 'shou').length === 4,
  '六宫里两进四守（不是一边倒）');
A(godLean(null) === null && godLean({ k: 'buzhidao' }) === null, '未知宫返回 null（页面据 v-if 降级）');

/* 一数法全数域走一遍：末位必须等于落宫 */
let oneBad = 0;
for (let i = 1; i <= 36; i++) {
  const r = qiKeByOne(i);
  if (!r || r.route[r.route.length - 1] !== r.idx) oneBad++;
}
A(oneBad === 0, '一数法 1–36 全数域末位均等于落宫', '不符 ' + oneBad);

// 走一遍：任意月日时组合，route 末位必须等于落宫（掌诀图与落宫卡不能打架）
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

/* ---------------- 五、页面接线 ---------------- */
console.log('\n[五] 页面接线');

const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const EXAM = R('src/pkg-school/pages/exam/exam.vue');
const KPU = R('src/data/liuren-gong-kepu.js');
const KU = R('src/data/liuren-jue.js');
const JSD = R('src/data/liuren-jiang.js');
const JSL = R('src/logic/liuren-jiang.js');
const OLDJ = R('src/logic/liuren.js');

/* 2026-11-15 江氏改造：起课页物理换引擎，旧马前课引擎留给知识层。 */
A(KEX.indexOf("from '../../../logic/liuren-jiang.js'") >= 0
  && KEX.indexOf('jiangKinds') >= 0 && KEX.indexOf('keAnswerJiang') >= 0,
  '起课页只接江氏引擎（jiangKinds / keAnswerJiang）');
A(KEX.indexOf("from '../../../logic/liuren.js'") < 0
  && KEX.indexOf('keTriAnswer') < 0 && KEX.indexOf('askKinds') < 0,
  '起课页与旧马前课引擎物理断开（两套不并存）');
A(OLDJ.indexOf('deprecated') >= 0, '旧引擎已标 deprecated（知识层归档，非起课链路）');
A(KEX.indexOf("from '../../../data/liuren-jiang.js'") >= 0
  && KEX.indexOf('JS_GODS') >= 0 && KEX.indexOf('JS_GODS.map') >= 0,
  '引入江氏配表 JS_GODS（模板够不着 import，须在 computed 里用）');
A(KEX.indexOf('kinds: jiangKinds()') >= 0, '十二科清单放进 data（模板只能读 data）');
A(KEX.indexOf('v-for="k in kinds"') >= 0 && KEX.indexOf('pickKind(k.k)') >= 0, '十二科选择器渲染并可点选');
A(KEX.indexOf('v-if="kind"') >= 0 && KEX.indexOf("pickKind('')") >= 0, '有「不挑了，只看这一课」的退回口');
A(KEX.indexOf('v-if="ans"') >= 0 && KEX.indexOf('ans.kindName') >= 0, '分科读法卡按需出现（未挑科不出现）');
A(KEX.indexOf('ans.fang') >= 0, '分科读法带方位指引');
/* 2026-10-29 主人点名「重点深化小六壬」，掌诀可视化列进方向——掌诀图**重新加回**。
 * （原 2026-10-02「掌诀图没用」的反向断言就此翻面；三步演算仍不回来，那三行与三卦速览重复。） */
A(KEX.indexOf('掌 诀 · 这 一 课 走 的 路') >= 0, '掌诀图已加回（2026-10-29 主人指示）');
A(KEX.indexOf('<liuren-palm') >= 0 && KEX.indexOf('components: { LiurenPalm }') >= 0,
  '掌诀图走 liuren-palm 组件（六节方位与顺数方向单独维护）');
A(KEX.indexOf('三 步 演 算') < 0, '三步演算仍不回来（与三卦速览重复）');

/* 2026-11-15 江氏改造：三起法下线，收成两起法（报一个数 / 按今日）。
 * 一数反复、报三数、月日时三转都属马前课旁支，页面一律不接。 */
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
/* 2026-11-14 主人点名「深读一点都不准」——拆开看·三传、先自断再对课、十二科全局、深读折叠区
 * 整块摘掉（保留三宫同参独立卡，因它有独立 verify 守护且非吐槽对象）。以下四条翻面为反向断言。 */
A(KEX.indexOf('v-for="o in overview"') < 0, '十二科全局对照已随深读区移除（2026-11-14）');
A(KEX.indexOf('先 自 断') < 0 && KEX.indexOf('qzAnswer') < 0, '先自断再对课已随深读区移除');
A(KEX.indexOf("from '../../../store/membership.js'") >= 0 && KEX.indexOf('isMember()') >= 0,
  '起课页读会员态（vip 科分级）');
A(KEX.indexOf('k.vip && !member') >= 0, 'vip 科带「会」角标（未开通才显示）');
/* 双端红线复核：小六壬起课页已从页面级会员清单移出，改页内分科分级 */
const MEMJ = R('src/store/membership.js');
A(MEMJ.indexOf("'/pkg-tool/pages/kex/kex'") < 0, '小六壬不再整页拦（基础六科免费，改为页内分级）');
A(MEMJ.indexOf("'/pkg-tool/pages/ke/ke'") >= 0, '大六壬仍在会员清单（整体属进阶）');
A(KEX.indexOf('@tap="again"') >= 0, '「再测一桩」入口还在（挪到结果区末尾）');
/* 答案卡：江氏断课抬头随挑科切换。挑了科 → 用神临宫读法；
 * 没挑科 → 只给盘面，不把落宫当答案（2026-11-15 换引擎后的新形态）。 */
A(KEX.indexOf("ans.kindName + ' · 这 一 问'") >= 0 && KEX.indexOf('这 一 课 · 先 看 盘 面') >= 0,
  '答案卡抬头随挑科切换（未挑科只给盘面、不把落宫当答案）');
A(KEX.indexOf('落处只是这一课站的位置，不是答案') >= 0, '未挑科时明说末宫不是答案');
A(KEX.indexOf('ans.yongshen.cn') >= 0 && KEX.indexOf('ans.yongPalace') >= 0,
  '答案卡先给该盯的那张名牌，并按用神临宫定位');
/* 2026-10-31 主人：对照外部那份答案后重排——答案要抬头见，读法要分段，依据要收着。
 * 三条铁律在此钉死，防改回「一堆卡平铺、答案埋在第四张」。 */
A(KEX.indexOf('怎么落的') >= 0 && KEX.indexOf('v-for="(s, i) in derive"') >= 0,
  '答案卡带「怎么落的」推算来路（江氏两转：日一转、时辰一转）');
A(KEX.indexOf('const tags = [') >= 0 && KEX.indexOf("(ke.zhi || '') + '时'") >= 0,
  '推算来路标签按两转生成（第一转日／报数取余，第二转时辰）');
A(KEX.indexOf('这一句') >= 0 && KEX.indexOf('展开说') >= 0 && KEX.indexOf('怎么做') >= 0
  && KEX.indexOf('留意方位') >= 0 && KEX.indexOf('class="arl"') >= 0,
  '读法按「这一句/展开说/怎么做/留意方位」分段带标签');
{
  const pAns = KEX.indexOf('class="card godcard"');
  const pPan = KEX.indexOf('六 宫 · 四 层 盘 面');
  A(pAns >= 0 && pPan >= 0 && pAns < pPan,
    '答案卡排在六宫四层盘面之前（先看答案、再看依据）');
}
A(KEX.indexOf('v-for="(r, i) in panRows"') >= 0
  && KEX.indexOf('r.qin') >= 0 && KEX.indexOf('r.star') >= 0 && KEX.indexOf('r.shen') >= 0,
  '六宫逐宫渲染四层名牌（座位／坐着的人／头顶那层／性质）');
A(KEX.indexOf('JS_QIN_CN') >= 0 && KEX.indexOf('JS_SHEN_CN') >= 0 && KEX.indexOf('JS_STAR_CN') >= 0
  && KEX.indexOf('panFold') >= 0,
  '主行走大白话替换词，拼音术语只在二级折叠里出现');
A(KEX.indexOf('ans.rhythm.tag') >= 0 && KEX.indexOf('非原书断语') >= 0
  && KEX.indexOf('节 奏 提 醒') >= 0,
  '旧 72 格降级为节奏提醒卡，并显式标注不是原书断语');
A(KEX.indexOf('deep: false') < 0 && KEX.indexOf('v-if="deep"') < 0, '深读折叠区已移除（2026-11-14）');
A(KEX.indexOf('class="ansbody"') >= 0, '融合卡里分科读法左对齐成块');
/* 2026-10-02 主人：「免责说明也太多了，留一个就好」——原先卡内两段（ans.src/ans.disclaimer）
 * 加末尾两段（cur.src/cur.disclaimer）共四段，说的都是同一件事。
 * 现只留末尾一段（出处 + 免责合并渲染），卡内不再出现。 */
A(KEX.indexOf('ans.src') < 0 && KEX.indexOf('ans.disclaimer') < 0, '分科读法卡内不再渲染免责小字');
A(KEX.indexOf('{{ cur.src }}{{ cur.disclaimer }}') >= 0 && KEX.split('class="disc"').length - 1 === 1
  && KEX.indexOf('class="src"') < 0, '免责全页只剩末尾一段（出处与免责合并渲染）');
/* 2026-10-02 主人定的计费口径：一课只答一个方向。起完课再点方向（含「不挑了」）
 * = 要问下一桩：清掉当前课，重新点「起一课」时再计次，绝不是当场免费换读法。
 * 用方法体抽取比正则稳（verify-ke-quota 对 onLoad 的同款手法）。 */
const pi = KEX.indexOf('pickKind(k) {');
const pj = KEX.indexOf('\n    },', pi);
const pkBody = pi >= 0 && pj > pi ? KEX.slice(pi, pj) : '';
A(pkBody.length > 0 && pkBody.indexOf('this.cur = null') >= 0,
  '起课后点方向清课重问（一课只答一个方向，换方向重新起课才计次）');
A(pkBody.length > 0 && pkBody.indexOf("=== this.kind") >= 0,
  '点当前已选方向不算切换（不误清结果）');
A(KEX.indexOf('cur.god.alt') < 0 && JSD.indexOf('posPending') >= 0
  && JS_GODS.filter((g) => !!g.posPending).length === 4,
  '方位两可写法标待核，旧版本分歧卡随换表下线');
/* 2026-11-15 三转 → 两转：进页仍不起课，起课入口只有测算卡里的「起一课」，
 * 但报数收成一个数；答案改由江氏用神断课函数产出。 */
A(KEX.indexOf('@tap="qiByNum"') >= 0 && KEX.indexOf('起 一 课') >= 0,
  '测算卡有「起 一 课」入口（报数 + 挑方向之后）');
A(KEX.indexOf('keAnswerJiang(this.cur, this.kind)') >= 0,
  '答案只由江氏用神断课函数产出（不经旧查表）');
/* 科普卷轴（2026-10-29 主人定）：从起课页挪去 书院—考选—六壬 门口
 * （components/liuren-gongcard，挂 pkg-school/pages/exam 的六壬 tab）。
 * 起课页从四段收成三段，这里翻面成反向断言：科普残留必须为 0。 */
A(KEX.indexOf('liuren-xiao-pedia') < 0 && KEX.indexOf('pediaOf') < 0,
  '起课页不再引用科普数据（已挪考选-六壬）');
A(KEX.indexOf('pediaPages') < 0 && KEX.indexOf('pediaSwap') < 0 && KEX.indexOf('pediaNext') < 0,
  '起课页不再有科普的换宫/翻屏交互');
A(KEX.indexOf('六 宫 科 普') < 0, '起课页不再渲染「六宫科普」卡');
/* 科普卡本体在考选页：数据与组件各断一条（挪家不是删家，断言跟到新址上） */
A(EXAM && EXAM.indexOf('liuren-gongcard') >= 0, '六宫科普卡挂在考选页（exam.vue 引用 gongcard 组件）');
A(EXAM && EXAM.indexOf('liuren-juecard') >= 0, '六宫口诀记忆卡挂在考选-六壬门口（背一背 + 考一考）');
A(EXAM.indexOf('cid === C_LIUREN') < 0, '考选模板不得直接用 import 裸常量 C_LIUREN（Options API 模板访问不到，须经 data 暴露为 liurenId）');
A(EXAM.indexOf('cid === liurenId') >= 0, '考选模板改用 data 暴露的 liurenId 做六壬判断（修复科普卡/口诀卡静默不渲染）');
A(KU && KU.indexOf('大安') >= 0 && KU.indexOf('空亡') >= 0, '六宫口诀数据在（六宫齐全）');
A(KU && KU.indexOf('凶') < 0 && KU.indexOf('灾殃') < 0 && KU.indexOf('官非') < 0 && KU.indexOf('散') < 0 && KU.indexOf('离') < 0,
  '六宫口诀中性改写（无禁用字：凶/灾殃/官非/散/离）');
A(KPU && KPU.indexOf('六宫') >= 0, '六宫科普数据文件在（liuren-gong-kepu.js）');
A(KPU.indexOf('留连') >= 0 && KPU.indexOf('空亡') >= 0, '六宫科普覆盖六宫（不再有「正在整理」占位）');
A(KPU.indexOf("from './liuren-xiao-pedia.js'") >= 0 && KPU.indexOf('pediaOf') >= 0,
  '科普数据复用 pediaOf（不新造断语）');
/* 2026-11-15 江氏两转只有两个落宫，三传叙事的理论基础消失：
 * 三宫同参板块整体下线，改由六宫四层盘面承载。页面侧断言全部翻面为反向。 */
A(KEX.indexOf('v-for="(t, i) in triRead.list"') < 0 && KEX.indexOf('triRead') < 0,
  '三宫逐宫解释已随两转下线（页面不再渲染旧三传列表）');
/* 课历与复盘（2026-10-30 主人选）：起过的课留痕、可回看、可删 */
A(KEX.indexOf('ke-log') >= 0 && KEX.indexOf('saveThis') >= 0, '起课后自动留痕（ke-log.saveKe，计次之后写入）');
A(KEX.indexOf('openKe') >= 0 && KEX.indexOf('displayKe') >= 0, '课历可回看（点开回灌 cur，不重计次、不重起）');
A(KEX.indexOf('delThisKe') >= 0, '课历可删除单条');
/* 2026-10-31 严谨化：以下这组是旧引擎 keTriAnswer 的**归档守护**。
 * 页面已不接，但 liuren-tri.js 42 条数据仍留档，防的是知识层被改坏；
 * 起课页红线见下面四条反向断言。 */
const ke3 = qiKeByNums(3, 7, 2);
const triX = keTriAnswer(ke3, 'xunwu');
const triN = keTriAnswer(ke3, '');
A(triX.list && triX.list.length === 3, '三宫同参返回三宫（初/中/末）');
A(triX.list.every((t) => t.n && t.duan && t.role), '三宫各有宫名与本义');
A(triX.list.every((t) => t.ans && t.ans.duan), '选科时三宫各有该科读法（描述性 duan）');
A(triX.list.every((t) => !(t.ans && 'yi' in t.ans)), '三宫只在宜忌描述、不在此下硬指令（避免与落宫定论打架）');
const sSum = triX.summary;
/* 2026-11-13 翻面：三宫综合句改走「组合串读表」（data/liuren-tri.js）——
 * 旧断言检查公式串的「三宫一路落来/宜/不宜」字样，串读升级后形态变了：
 * 现在断「summary 与组合表逐字一致 + 配套纠偏行」，逐字避让由 verify-liuren-tri.mjs 全表扫。 */
const triKeys = triX.list.map((t) => t.key);
const triExpect = (triKeys[0] === triKeys[1] && triKeys[1] === triKeys[2])
  ? TRI_SAME[triKeys[2]] : TRI_COMBO[triKeys[0] + '|' + triKeys[2]];
A(triExpect && sSum === triExpect.serial, '三宫综合句来自组合串读表（初/中/末连成一条因果叙事）', sSum.slice(0, 36));
A(triExpect && !!triExpect.watch && triX.watch === triExpect.watch, '三宫综合句配套纠偏行（watch），口径是不给任何人下结论', (triX.watch || '').slice(0, 30));
A(triN.list.every((t) => !t.ans) && triN.list.every((t) => t.n && t.duan), '不选科时只给三宫本义、无科读法');
A(triX.list.every((t) => t.role === '初宫' || t.role === '中宫' || t.role === '末宫'), '三宫角色为初/中/末（落点推移，非起因/过程/结果因果时序）');
A(KEX.indexOf('三 宫 同 参') < 0 && KEX.indexOf('triRead.list') < 0,
  '起课页不再有三宫同参板块（整体下线，勿凑日宫／时宫／用神宫三卡）');
A(KEX.indexOf('三 卦') < 0, '重复的三卦速览卡不回来（与三宫同参一并下线）');
A(KEX.indexOf('t.role') < 0 && KEX.indexOf('t.ans.duan') < 0 && KEX.indexOf('triRead.summary') < 0
  && KEX.indexOf('六 宫 · 四 层 盘 面') >= 0,
  '结果区改由六宫四层盘面承载，不再逐宫渲染三传角色与综合句');
A(KEX.indexOf('t.ans.yi') < 0, '盘面不渲染旧宜忌硬指令（t.ans.yi 已移除）');

/* 过渡期一致性（主人拍板「一期：引擎 + 起课页」）：课程仍教三转，
 * 必须在考选页显式说明两套不同源，不接受悄悄两套并存。 */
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
if (bad === 0) console.log('小六壬问事分科验收全绿：' + n + ' 条断言');
else console.log('小六壬问事分科验收有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
