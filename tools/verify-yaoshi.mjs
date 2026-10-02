// 药石堂 · 五行养生 + 互动玩法 验收（2026-09-30 改版）
// 跑法：node tools/verify-yaoshi.mjs
//
// 盯四件事：
//   ① 文案口径：大白话在前、出处只给书名（主人 2026-09-30 定）
//   ② 合规：禁用词 + 免责行常驻 + 无个体化身体结论（第十章铁律）
//   ③ 抓药入柜：题面自洽、收药不重复、集满点亮、每日记功封顶
//   ④ 今日脉案：按日稳定、讲解与书名齐全、同一天只发一次官声

import {
  WX_HEALTH, WU_RU, YAOSHI_DISCLAIMER, wxHealthOf, SEA_WUXING, ZHI_WUXING,
} from '../src/data/wuxing-health.js';
import { HERBS, HERB_WXS, THEORY_SRC, deriveWxs, breakdown, mainOf } from '../src/data/yaoshi-herbs.js';
import { MA_CASES } from '../src/data/ma-an.js';
import {
  rowsOf, suggestOf, wangOf, todayYang, seaOfMonth, markRead, yaoshiStat, yaoshiReset, ROW_BONUS,
  herbStat, herbGot, herbReset, grabRound, submitGrab, grabLeft,
  maToday, maAnswer, maStat, maReset, todayStr,
  HERB_NEED, GRAB_PASS, GRAB_N, GRAB_DAY_CAP, MA_BONUS,
} from '../src/logic/yaoshi.js';
import { mkGuest } from '../src/logic/quiz.js';
import { COURSE_DISCLAIMER } from '../src/data/daycourse.js';
import { makeScan } from './_ban.mjs';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c || c === undefined) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

const scan = makeScan(A);
const WXS = ['木', '火', '土', '金', '水'];
const BODY = ['肝', '心', '脾', '肺', '肾'];
const YOU = ['你', '您', '你的', '您的'];
const MEDICAL = ['治疗', '治愈', '疗效', '预防', '处方', '剂量', '诊断', '医嘱', '病患', '患者'];
const TONIC = ['宜补', '宜泄', '该补', '要补', '多吃', '少吃', '进补', '调理身体', '滋补', '食疗'];

/* ---------- 1. 五格文案：大白话在前、出处只给书名 ---------- */
head('五格文案');
A(WX_HEALTH.length === 5, '五行共 5 格', WX_HEALTH.length);
A(WX_HEALTH.every((x) => WXS.indexOf(x.wx) >= 0), '五行名合法');
A(WXS.every((w) => !!wxHealthOf(w)), '每一行都能按名取到');

let missField = 0;
WX_HEALTH.forEach((x) => {
  if (!x.zang || !x.wei || !x.se || !x.zhi || !x.ji || !x.sheng) missField++;
  if (!x.say || x.say.length < 40) missField++;                 // 首屏白话要讲够
  if (!x.life || !x.lifeShort || !x.mood) missField++;
  if (!Array.isArray(x.srcs) || !x.srcs.length) missField++;
  if (!x.quote || !x.quote.text || !x.quote.src) missField++;
  if (!x.quote2 || !x.quote2.text || !x.quote2.src) missField++;
});
A(missField === 0, '每格字段齐全（五脏五味五色五志五季五音 + 白话 say/life/mood + 书名 srcs + 折叠原文）', '缺 ' + missField + ' 处');

A(WX_HEALTH.every((x) => x.srcs.every((s) => s.indexOf('《') >= 0 && s.indexOf('》') > 0)),
  '出处一律是书名号古籍（且只给书名）');
A(WX_HEALTH.every((x) => x.say.indexOf('《') < 0 && x.life.indexOf('《') < 0),
  '正文白话段不夹书名号（古文收进「看原文」；情志段允许标《素问》书名）');

let srcHit = 0;
WX_HEALTH.forEach((x) => {
  [x.quote.src, x.quote2.src].forEach((s) => { if (s.indexOf('《素问') < 0) srcHit++; });
});
A(srcHit === 0, '两条折叠原文都出自《素问》', '异常 ' + srcHit);
A(WU_RU.src.indexOf('《素问·宣明五气》') >= 0 && !!WU_RU.say && !!WU_RU.quote.text, '「五味所入」挂《素问·宣明五气》且有大白话');
A(WU_RU.say.indexOf('《') < 0, '五味所入的白话段也不夹书名号');

/* ---------- 2. 合规 ---------- */
head('合规 · 禁用词');
WX_HEALTH.forEach((x) => { scan('药石堂 · ' + x.wx + '行', [x.say, x.life, x.mood, WU_RU.say].join(' ')); });
scan('药石堂 · 折叠原文', WX_HEALTH.map((x) => x.quote.text + x.quote2.text).join(' '));

let medicalHit = [];
function checkMedical(tag, txt) {
  const h = MEDICAL.concat(TONIC).filter((w) => txt.indexOf(w) >= 0);
  if (h.length) medicalHit.push(tag + '：' + h.join('、'));
}
WX_HEALTH.forEach((x) => checkMedical(x.wx + '行', x.say + x.life + x.mood + x.srcs.join('') + WU_RU.say));
MA_CASES.forEach((c) => checkMedical('脉案' + c.id, c.scene + c.ask + c.opts.join('') + c.exp));
HERBS.forEach((h) => checkMedical('词条·' + h.name, h.tip));
A(medicalHit.length === 0, '不得出现医疗/补泻指向（不是处方、不是食疗）', medicalHit.slice(0, 4).join('；'));

/* ---------- 3. 一票否决：不得出现个体化身体结论 ---------- */
head('一票否决 · 无个体化身体结论');
let bodyHit = [];
function checkBody(tag, txt) {
  const b = BODY.filter((w) => txt.indexOf(w) >= 0);
  const y = YOU.filter((w) => txt.indexOf(w) >= 0);
  if (b.length && y.length) bodyHit.push(tag + '：' + y.join('') + ' × ' + b.join(''));
}
WX_HEALTH.forEach((x) => checkBody(x.wx + '行', [x.say, x.life, x.mood].join(' ')));
checkBody('五味所入', WU_RU.say);
HERBS.forEach((h) => checkBody('词条·' + h.name, h.tip));
A(bodyHit.length === 0, '白话里不得「第二人称 + 脏腑名」同现（身体提示一律通用）', bodyHit.slice(0, 4).join('；'));

/* ---------- 4. 免责行 ---------- */
head('免责行');
A(YAOSHI_DISCLAIMER.indexOf('不构成医疗建议') >= 0, '药石堂免责行含「不构成医疗建议」');
A(YAOSHI_DISCLAIMER.indexOf('不能替代专业医疗意见') >= 0, '含「不能替代专业医疗意见」');
A(YAOSHI_DISCLAIMER === COURSE_DISCLAIMER, '与日课免责口径一致（不另起炉灶）');

/* ---------- 5. 抓药入柜 · 词条池（四维度 · 主线 + 全景） ---------- */
head('抓药入柜 · 词条池');
A(HERBS.length >= 60, '词条池 ≥60 味真实中药（五脏对药扩池后）', HERBS.length);
let herbBad = 0;
const seenName = {};
HERBS.forEach((h) => {
  if (!h.name || !h.tip || !h.src) herbBad++;
  if (!Array.isArray(h.wxs) || h.wxs.length < 1) herbBad++;
  if (h.wxs.some((w) => WXS.indexOf(w) < 0)) herbBad++;
  // wxs 必须等于四维度推导出的集合（一致性铁律）
  const d = deriveWxs(h);
  if (d.slice().sort().join('') !== h.wxs.slice().sort().join('')) herbBad++;
  if (seenName[h.name]) herbBad++; else seenName[h.name] = 1;
});
A(herbBad === 0, '每味字段齐全、五行合法、四维度推导与 wxs 一致、主线合法、无重名', '异常 ' + herbBad);
HERB_WXS.forEach((w) => {
  const c = HERBS.filter((h) => h.wxs.indexOf(w) >= 0).length;
  A(c >= 12, w + '行（被归入的柜子）≥12 味（够刷几局不重样）', c);
  // 每行都得有一串「明确归这一行」的单选药（够宽、且面板与答案无歧义）
  const m = HERBS.filter((h) => h.wxs.length === 1 && h.wxs[0] === w).length;
  A(m >= 8, w + '行单选药 ≥8 味（单选池够宽、无歧义）', m);
});
// 至少要有「多重归属」与「五行俱全」的例子，体现灵活工具
const multi = HERBS.filter((h) => h.wxs.length >= 2).length;
A(multi >= 20, '多重归属（≥2 柜）的中药 ≥20 味', multi);
A(HERBS.some((h) => h.wxs.length === 5), '存在五行俱全的代表药（灵活工具典范）');
A(THEORY_SRC.every((s) => s.indexOf('《素问') >= 0), '四维度理论挂《素问》');

head('抓药入柜 · 一局（单选明确单行 : 多选多重归属 = 5:1）');
// ⚠️ 先固定客人再用它出题：旺行优先是「按这个客人的盘排的序」，
// 若出题用一个随机客人、断言时再 mkGuest() 另造一个，两者旺行不同，
// 断言就会随机变红（2026-10-01 修：原写法正是这个 bug，属测试脚本自身缺陷，非产品问题）。
const g0 = mkGuest();
const round = grabRound(GRAB_N, g0.r);
A(round.length === GRAB_N, '一局出 ' + GRAB_N + ' 味', round.length);
A(round.every((q) => Array.isArray(q.wxs) && q.wxs.length >= 1 && q.name && q.tip), '每味都带四维度与应入柜子集合');
A(round.every((q) => q.why && q.why.length >= 1 && q.why.every((x) => x.dim && x.val && WXS.indexOf(x.wx) >= 0)),
  '每味的维度拆解（味/色/归经/功效→五行）齐全合法');
A(round.every((q) => typeof q.multi === 'boolean'), '每题都带 multi 标记');
A(round.every((q) => !q.multi || q.wxs.length > 1), '多选题都是多重归属的药（全景 ≥2 柜）');
const multiN = round.filter((q) => q.multi).length;
const singleN = round.filter((q) => !q.multi).length;
A(multiN === Math.max(1, Math.round(GRAB_N / 6)), '一局多选数 = max(1, round(N/6)) ≈ 1/6（单选:多选=5:1）', multiN + '/' + GRAB_N);
A(singleN >= multiN * 4, '单选明显多于多选（不再满屏多选）', singleN + ':' + multiN);
const rk = round.map((q) => q.name);
A(new Set(rk).size === rk.length, '同一局不出重味');

// 旺行优先：玩家盘里哪行旺，单选就优先出主线归那行的对药（火旺→心系对药，主人思路）
// g0 就是上面出题用的那个客人，wang0 与 round 的排序依据必须同源
const wang0 = wangOf(g0.r);
A(wang0 === '' || round.filter((q) => !q.multi && q.wxs[0] === wang0).length >= 1,
  '旺行优先：单选里至少有一味主行归玩家最旺行的药', '旺行=' + (wang0 || '（无并列判不定）'));

/* ---------- 6. 抓药入柜 · 收药/点亮/封顶（多选判定） ---------- */
head('抓药入柜 · 收药与点亮');
const st0 = herbStat();
A(st0.rows.length === 5, '本草架 5 个柜子', st0.rows.length);
A(st0.rows.every((r) => r.need === HERB_NEED), '每柜需要 ' + HERB_NEED + ' 味');

// 全对一局（多选选满全景、单选对准主线）：应当收进 8 味新药
const allRight = round.map((q) => (q.multi ? q.wxs.slice() : q.wxs[0]));
const res1 = submitGrab(round, allRight);
A(res1.right === GRAB_N, '全对一局记 ' + GRAB_N + ' 味', res1.right);
A(res1.pass === true, '答对 ≥' + GRAB_PASS + ' 味即过关');
A(res1.newHerb.length > 0, '新收本草非空', res1.newHerb.length);
// 再交同一局：同一味不再重复计数
const res2 = submitGrab(round, allRight);
A(res2.newHerb.length === 0, '同一味不会重复计入（防刷）', res2.newHerb.length);
A(res2.right === GRAB_N, '重做仍能判对');

// 单选判定：纯单选项（每味只归一行），mix 混合局里也要能正确记功
const singleCtrl = [
  { name: '大枣', wxs: ['土'] },
  { name: '柴胡', wxs: ['木'] },
  { name: '白芷', wxs: ['金'] },
  { name: '熟地', wxs: ['水'] },
  { name: '青皮', wxs: ['木'] },
];
const sRight = submitGrab(singleCtrl, singleCtrl.map((q) => q.wxs[0]));
A(sRight.right === singleCtrl.length, '单选：pick 为字符串且正确即收对', sRight.right);
const sArr = submitGrab(singleCtrl, singleCtrl.map((q) => [q.wxs[0]]));
A(sArr.right === singleCtrl.length, '单选：pick 为单元素数组也对', sArr.right);
const sWrong = submitGrab(singleCtrl, singleCtrl.map((q) => '火'));
A(sWrong.right === 0, '单选：选错柜不算收对', sWrong.right);

// 单行单选：明确归一行的药，答那唯一一行算对（酸枣仁归火）
const mainCtrl = [{ name: '酸枣仁', wxs: ['火'], multi: false }];
const mOk = submitGrab(mainCtrl, ['火']);
A(mOk.right === 1, '单行单选：答唯一那行即收对（酸枣仁归火）', mOk.right);
const mBad = submitGrab(mainCtrl, ['土']);
A(mBad.right === 0, '单行单选：答错行不算收对', mBad.right);

// 多选「只选一部分」不算收对：用受控集合（每味都少选一味）
const ctrl = [
  { name: '黄连', wxs: ['火', '土'] },
  { name: '桂枝', wxs: ['金', '土', '火'] },
  { name: '当归', wxs: ['木', '火', '土', '金'] },
];
const partial = ctrl.map((q) => q.wxs.slice(0, -1));
const resP = submitGrab(ctrl, partial);
A(resP.right === 0, '多选漏选不算收对（严格精确匹配）', resP.right);
// 多选「多勾一个不该入的」也不算收对
const extra = ctrl.map((q) => {
  const w = WXS.find((x) => q.wxs.indexOf(x) < 0);
  return q.wxs.concat([w]);
});
const resE = submitGrab(ctrl, extra);
A(resE.right === 0, '多选多勾也不算收对（严格精确匹配）', resE.right);

// 把木柜喂满，验证点亮（先清已收与已点亮，避免前面提交的副作用）
herbReset();
yaoshiReset();
const mu = HERBS.filter((h) => h.wxs.indexOf('木') >= 0).slice(0, HERB_NEED + 1)
  .map((h) => ({ name: h.name, wei: (h.wei || []).join('、'), se: h.se || '', gui: h.guiFull || '', gx: h.gx || '', wxs: h.wxs.slice(), tip: h.tip, src: h.src, why: breakdown(h) }));
const res3 = submitGrab(mu, mu.map((q) => q.wxs.slice()));
A(res3.lit.indexOf('木') >= 0, '木柜集满自动点亮（一味可点亮多柜）', res3.lit.join('、'));
const st1 = herbStat();
A(st1.rows.filter((r) => r.wx === '木')[0].lit === true, '点亮状态写回本草架');
A(herbGot()[mu[0].name] === 1, '收过的药味已登记');

const left0 = grabLeft();
A(left0 >= 0 && left0 <= GRAB_DAY_CAP, '今日可记功局数在 0~' + GRAB_DAY_CAP + ' 之间', left0);
submitGrab(round, allRight);
A(grabLeft() <= left0, '交卷后今日余量不回升');
A(MA_BONUS > 0 && GRAB_PASS > 0, '脉案与抓药都有官声设置');

/* ---------- 7. 今日脉案 ---------- */
head('今日脉案');
A(MA_CASES.length >= 12, '脉案 ≥12 道', MA_CASES.length);
let maBad = 0;
const maIds = {};
MA_CASES.forEach((c) => {
  if (!c.id || maIds[c.id]) maBad++; else maIds[c.id] = 1;
  if (!c.scene || !c.ask || !c.exp) maBad++;
  if (!Array.isArray(c.opts) || c.opts.length !== 4) maBad++;
  if (c.opts.indexOf(c.ans) < 0) maBad++;
  if (!c.src || c.src.indexOf('《') < 0 || c.src.indexOf('》') < 0) maBad++;
  if (new Set(c.opts).size !== c.opts.length) maBad++;
});
A(maBad === 0, '每题：情境/问句/四选一/正解在选项/讲解/书名齐全且不重复', '异常 ' + maBad);
MA_CASES.forEach((c) => scan('脉案' + c.id, c.scene + c.ask + c.opts.join('') + c.exp));
A(MA_CASES.every((c) => c.exp.indexOf('古人') >= 0 || c.exp.indexOf('古义') >= 0 || c.exp.indexOf('属') >= 0 || c.exp.indexOf('归类') >= 0),
  '讲解一律落在「古人怎么说 / 五行归类」上');

const ids = new Set();
for (let d = 0; d < 30; d++) {
  const dt = new Date(Date.now() + d * 86400000);
  ids.add(maToday(dt).id);
}
A(ids.size >= 10, '30 天里能轮到至少 10 道不同的题（不是天天同一道）', ids.size);
const t1 = maToday();
const t2 = maToday();
A(t1.id === t2.id && t1.ans === t2.ans, '同一天取到的脉案稳定（刷新不跳题）');

maReset();
const before = maStat();
A(!before.today, '清过记录后今日未答');
const a1 = maAnswer(t1.id, t1.ans);
A(a1.ok && a1.right, '答对判定正确');
A(a1.credit > 0, '答对当天发官声', a1.credit);
const a2 = maAnswer(t1.id, t1.ans);
A(a2.credit === 0, '同一天重复作答不再发官声（防刷）', a2.credit);
A(maStat().n >= 1, '累计答题数已记', maStat().n);
A(maToday().answered === true, '今日已答标记已置位');

/* ---------- 8. 逻辑：排序、建议、今日宜养 ---------- */
head('逻辑');
const g = mkGuest();
const rows = rowsOf(g.r);
A(rows.length === 5, '一张盘出 5 行', rows.length);
A(rows.map((r) => r.wx).join('') === WXS.join(''), '五行格固定按相生序排列（不按多寡重排）');
A(rows.some((r) => r.tag === '旺') && rows.some((r) => r.tag === '弱'), '标出最旺与最弱各一行');
A(rowsOf({}).length === 0, '没有盘时不硬算（返回空，页面走兜底文案）');
A(suggestOf({}).length === 0, '没有盘时也不给建议');
const sg = suggestOf(g.r);
A(sg.length === 2 && sg.every((w) => WXS.indexOf(w) >= 0), '建议先看两格', sg.join('、'));

let yangBad = 0;
for (let m = 1; m <= 12; m++) {
  const y = todayYang(g.r, m);
  const y2 = todayYang({}, m);
  if (!y.wx || !y.short || !y.src) yangBad++;
  if (!y2.wx || !y2.short) yangBad++;
  if (WXS.indexOf(y.wx) < 0 || WXS.indexOf(y2.wx) < 0) yangBad++;
}
A(yangBad === 0, '今日宜养 12 个月都出得来（有盘/无盘各一遍）', '异常 ' + yangBad);
A(seaOfMonth(4) === '春' && seaOfMonth(7) === '夏' && seaOfMonth(10) === '秋' && seaOfMonth(1) === '冬', '月份归季正确');
A(SEA_WUXING['春'] === '木' && SEA_WUXING['冬'] === '水', '季节配行正确');
A(ZHI_WUXING['寅'] === '木' && ZHI_WUXING['子'] === '水', '地支配行正确');
A(/^\d{4}-\d{2}-\d{2}$/.test(todayStr()), '日期串格式正确', todayStr());

/* ---------- 9. 集齐奖励 ---------- */
head('集齐奖励');
try {
  WXS.forEach((w) => markRead(w));
  const st = yaoshiStat();
  A(st.done === 5, '五行点亮记 5 格', st.done);
  A(st.got === true, '集齐后奖励标记已置位（官声只发一次）');
  A(ROW_BONUS > 0, '集齐有官声奖励', ROW_BONUS);
} catch (e) {
  A(false, '点亮流程不报错', e && e.message);
}

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad ? '❌ 红 ' + bad + ' 条' : '✅ 全绿') + ' =====');
process.exit(bad ? 1 : 0);
