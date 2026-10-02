// 小六壬 · 起课引擎与六神表验收
// 跑法：node tools/verify-liuren.mjs
//
// 【这个文件守什么】
// ① 起法正确性 —— 逐宫顺数三步，基准案例必须落在约定宫位（改算法就会红）
// ② 版本分歧标注 —— 主人核对的四处，alt 字段必须如实写明，不能假装只有一派
// ③ 断辞尺度 —— 主人拍板 A 档全软化，狠词一个都不能留（且要过全库合规扫描器）
// ④ 溯源诚实 —— 小六壬查不到硬古籍，必须标「民间相传」，绝不假托古籍

import {
  LIU_GODS, QIKE_STEPS, SHI_CHEN, BIANTONG_NOTE, LIUREN_SRC, LIUREN_DISCLAIMER,
} from '../src/data/liuren-xiao.js';
import { qiKeByLunar, qiKeBySolar, qiKeByNums, godAt, zhiOf } from '../src/logic/liuren.js';
import { HALLS_LIUREN, CURRICULUM_LIUREN, LIUREN_KP } from '../src/data/liuren-course.js';
import { HALLS_DA, CURRICULUM_DA, LIUREN_DA_KP } from '../src/data/liuren-da-course.js';
import { buildPoolLiuren } from '../src/logic/quiz-liuren.js';
import { courseOf, openCourses } from '../src/data/courses.js';
import { C_BAZI, C_LIUREN } from '../src/data/course-ids.js';
import { progOf, setLesson, hallStat, unlocked } from '../src/logic/lesson.js';
import { makeScan } from './_ban.mjs';
import { readFileSync } from 'fs';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }
const scan = makeScan(A);

head('一、六神表');
A(LIU_GODS.length === 6, '恰好六神', LIU_GODS.length);
A(LIU_GODS.map((g) => g.n).join('') === '大安留连速喜赤口小吉空亡',
  '顺序固定为：大安→留连→速喜→赤口→小吉→空亡（顺时针掐算序，不可调换）',
  LIU_GODS.map((g) => g.n).join('→'));
LIU_GODS.forEach((g, i) => {
  A(g.idx === i, g.n + ' 的 idx 与数组下标一致', g.idx + ' vs ' + i);
  A(!!g.n && !!g.wx && !!g.pos && !!g.jiang, g.n + ' 四维度齐全（五行/方位/配神）');
  A(['木', '火', '土', '金', '水'].indexOf(g.wx) >= 0, g.n + ' 五行合法', g.wx);
  A(Array.isArray(g.nums) && g.nums.length === 3, g.n + ' 带三个应数', (g.nums || []).join(','));
  A(g.nums.every((x) => x >= 1 && x <= 10), g.n + ' 应数落在 1–10', (g.nums || []).join(','));
  A(!!g.xiang && !!g.duan && !!g.yi && !!g.bai, g.n + ' 断辞四件套齐全（意象/断语/宜忌/白话）');
  A(!!g.src && g.src.indexOf('民间相传') >= 0, g.n + ' 溯源如实标注「民间相传」，不假托古籍', g.src);
  A(g.k && /^[a-z]+$/.test(g.k), g.n + ' 有英文 key（存档/统计用）', g.k);
});
// 主人核对的两处主流取值
A(LIU_GODS[4].wx === '木', '小吉取「木」（主人核对：木为较通行一系，另有水/土说）', LIU_GODS[4].wx);
A(LIU_GODS[4].jiang === '六合', '小吉配六合');
A(LIU_GODS[5].jiang === '勾陈', '空亡配勾陈（主人核对：这是主流口诀）', LIU_GODS[5].jiang);
A(LIU_GODS[5].wx === '土' && LIU_GODS[5].pos === '中央', '空亡属土居中央（与勾陈土相配）');

head('二、版本分歧必须如实标注（不能假装只有一派）');
A(LIU_GODS[4].alt.indexOf('水') >= 0 && LIU_GODS[4].alt.indexOf('玄武') >= 0,
  '小吉 alt 写明另有一系作「属水·北方·玄武」');
A(LIU_GODS[5].alt.indexOf('螣蛇') >= 0, '空亡 alt 写明另有流派配螣蛇');
A(LIU_GODS[5].alt.indexOf('勾陈') >= 0, '空亡 alt 同时说明主流仍作勾陈（以免读者以为螣蛇也是主流）');
A(LIUREN_SRC.indexOf('未见正经古籍') >= 0 || LIUREN_SRC.indexOf('未见') >= 0,
  '溯源声明直说未见正经古籍著录', LIUREN_SRC.slice(0, 40));
A(LIUREN_SRC.indexOf('各家口诀文字略有出入') >= 0, '溯源声明说明各家文字有出入');
A(BIANTONG_NOTE.indexOf('非正统') >= 0, '变通取数法明确标注「非正统」');
A(QIKE_STEPS.length === 3, '起法三步');
A(QIKE_STEPS.every((s) => s.t.indexOf('顺时针') >= 0), '三步都写明顺时针（主人核对：逐宫顺数）');

head('三、起法正确性（逐宫顺数，基准案例）');
// 基准 1：正月初一子时 → 大安（月=1 落大安，日=1 仍大安，子时为第 1 个仍大安）
A(qiKeByLunar(1, 1, 0).name === '大安', '正月初一·子时 = 大安', qiKeByLunar(1, 1, 0).name);
// 基准 2：正月初一丑时 → 留连（子时起于日宫，丑时再进一步）
A(qiKeByLunar(1, 1, 1).name === '留连', '正月初一·丑时 = 留连（证：由日宫起子时）', qiKeByLunar(1, 1, 1).name);
A(qiKeByLunar(1, 1, 2).name === '速喜', '正月初一·寅时 = 速喜');
// 基准 3：正月初二子时 → 留连（日走一步）
A(qiKeByLunar(1, 2, 0).name === '留连', '正月初二·子时 = 留连（日数走一步）', qiKeByLunar(1, 2, 0).name);
// 基准 4：二月初一子时 → 留连（月走一步）
A(qiKeByLunar(2, 1, 0).name === '留连', '二月初一·子时 = 留连（月数走一步）', qiKeByLunar(2, 1, 0).name);
// 基准 5：七月初一子时 → 大安（走满一轮回原位）
A(qiKeByLunar(7, 1, 0).name === '大安', '七月初一·子时 = 大安（六神走满一轮）', qiKeByLunar(7, 1, 0).name);
// 十二时辰顺推：子→亥 应依次走 11 步
const XU = ['大安', '留连', '速喜', '赤口', '小吉', '空亡'];
for (let h = 0; h < 12; h++) {
  const want = XU[h % 6];
  A(qiKeByLunar(1, 1, h).name === want, '正月初一·' + zhiOf(h) + '时 = ' + want, qiKeByLunar(1, 1, h).name);
}
// 时辰名映射
A(SHI_CHEN.length === 12 && SHI_CHEN[0] === '子' && SHI_CHEN[11] === '亥', '十二时辰子起亥终');
A(zhiOf(0) === '子' && zhiOf(23 % 12) === '亥', 'zhiOf 映射正确');

head('四、边界与健壮性');
A(qiKeByLunar(12, 30, 11).name.length > 0, '十二月三十·亥时能出课（不越界）');
A(qiKeByLunar(-4, 15, 3).name.length > 0, '闰月（负数）取绝对值不崩');
A(qiKeByLunar(0, 0, 0).name.length > 0, '全零输入兜底不崩（不抛异常）');
A(qiKeByLunar(99, 99, 99).name.length > 0, '超范围输入取模不崩');
A(godAt(6) === LIU_GODS[0] && godAt(-1) === LIU_GODS[5], 'godAt 环形取位（越界回绕）');
[[1, 1, 1], [2, 3, 4], [6, 6, 6]].forEach((t) => {
  const r = qiKeByLunar(t[0], t[1], t[2]);
  A(r.steps.length === 3, '三步推演过程齐备：' + t.join('/'));
  A(r.steps[0].from === '大安', '第一步总是从大安起：' + t.join('/'));
  A(r.steps[2].to === r.name, '第三步落处即最终之课：' + t.join('/'), r.steps[2].to + ' vs ' + r.name);
});

head('五、变通取数法（主人拍板支持，须标注非正统）');
A(qiKeByNums(1, 1, 1).name === '大安', '报 1/1/1 = 大安', qiKeByNums(1, 1, 1).name);
A(qiKeByNums(1, 1, 2).name === '留连', '报 1/1/2 = 留连');
A(qiKeByNums(1, 2, 1).name === '留连', '报 1/2/1 = 留连（第二数走一步）');
A(qiKeByNums(7, 1, 1).name === '大安', '报 7/1/1 = 大安（走满一轮）');
A(qiKeByNums(1, 1, 1).biantong === true, '变通法结果带 biantong 标记（页面据此标注非正统）');
A(!qiKeByLunar(1, 1, 0).biantong, '正统法不带 biantong 标记');
A(qiKeByNums(1, 1, 1).mode === 'number' && qiKeByLunar(1, 1, 0).mode === 'lunar', 'mode 区分正统/变通');

head('六、公历入口（自动转农历 + 真太阳时）');
const r1 = qiKeBySolar(1987, 11, 11, '23:00', 119.3); // 福清经度，主人生日
A(!!r1.name, '公历能起课：' + r1.name);
A(!!r1.input && !!r1.input.lunar, '带回农历月日', JSON.stringify(r1.input && r1.input.lunar));
A(!!r1.input && !!r1.input.tst, '带回真太阳时（与排盘同一把尺子）', r1.input && r1.input.tst.str);
A(!!r1.input && typeof r1.input.lunar.m === 'number' && r1.input.lunar.m >= 1 && r1.input.lunar.m <= 12,
  '农历月落在 1–12', r1.input && r1.input.lunar.m);
// 同一天不同时刻，时辰不同则课可能不同（证明时辰真的参与了运算）
const set = new Set();
for (let h = 0; h < 24; h += 2) set.add(qiKeBySolar(1987, 11, 11, h + ':00', 120).name);
A(set.size >= 3, '同一天不同时刻能落到不同课（时辰确实参与运算）', [...set].join('/'));

head('七、断辞尺度：主人拍板 A 档全软化');
const HARD = ['血光', '牢狱', '官非', '破财', '灾', '凶', '死', '亡故', '瘟', '鬼', '祸'];
LIU_GODS.forEach((g) => {
  const all = g.xiang + g.duan + g.yi + g.bai;
  const hit = HARD.filter((w) => all.indexOf(w) >= 0);
  A(hit.length === 0, g.n + ' 断辞零狠词（A 档）', hit.length ? '命中：' + hit.join('、') : '');
  A(g.yi.indexOf('宜') >= 0, g.n + ' 给的是「宜/不宜」的行为建议，不是结果断言');
  // 不断言结果：不得出现「必定/一定/注定」这类词
  const abs = ['必定', '一定', '注定', '百分百', '必然'].filter((w) => all.indexOf(w) >= 0);
  A(abs.length === 0, g.n + ' 不断言结果（无绝对化措辞）', abs.join('/'));
});

head('八、全库合规扫描（与八字侧同一把尺子）');
[BIANTONG_NOTE, LIUREN_SRC, LIUREN_DISCLAIMER].forEach((s, i) => scan('说明文案 ' + (i + 1), s));
LIU_GODS.forEach((g) => {
  scan(g.n + ' 断辞', g.xiang + g.duan + g.yi + g.bai);
  scan(g.n + ' 溯源与分歧', g.src + g.alt);
});
scan('起法三步', QIKE_STEPS.map((s) => s.t).join(''));

/* ==========================================================================
 * 九、小六壬 12 课 —— 课程与题库
 * ========================================================================== */
head('九、12 课结构（与八字侧同构：id / hall / name / aim / src / ask）');
A(CURRICULUM_LIUREN.length === 12, '恰好 12 课', CURRICULUM_LIUREN.length);
A(CURRICULUM_LIUREN.every((c) => c.hall === 0), '全部归属小六壬堂（hall 0）');
A(CURRICULUM_LIUREN.every((c) => c.course === 'liuren'),
  '每课都带 course=liuren（buildPool 据此分流，否则会抽到八字题）');
A(CURRICULUM_LIUREN.every((c) => !!c.name && !!c.aim && !!c.src), '课名/目标/出处齐全');
A(HALLS_LIUREN.length === 1, '小六壬堂已定义（大六壬 24 课进来后追加第二堂）');
CURRICULUM_LIUREN.forEach((c) => {
  const ask = c.ask || [];
  A(ask.length >= 10, c.name + ' 手编题 ≥10 道', ask.length);
  ask.forEach((t, i) => {
    const tag = c.name + ' 第' + (i + 1) + '题';
    A(!!t.q && !!t.ans && !!t.hint && !!t.exp, tag + ' 四件套齐全（题面/答案/提示/解析）');
    A(Array.isArray(t.opts) && t.opts.length === 4, tag + ' 四个选项', (t.opts || []).length);
    A(t.opts.indexOf(t.ans) >= 0, tag + ' 正确答案在选项内', t.ans + ' not in ' + (t.opts || []).join('/'));
    A(new Set(t.opts).size === t.opts.length, tag + ' 选项互不重复', (t.opts || []).join('/'));
  });
});

head('十、手编题答案复核（用引擎自动算，防止人工数错宫位）');
/* 题干片段 → 引擎算出的期望落宫。这张表同时是防回归锁：
 * 以后若有人改了起课算法或改了题面，这里会立刻红。 */
const CHECKS = [
  ['三月起课，第一步落在哪一宫？', () => qiKeByLunar(3, 1, 0).steps[0].to],
  ['六月起课，第一步', () => qiKeByLunar(6, 1, 0).steps[0].to],
  ['七月起课，第一步', () => qiKeByLunar(7, 1, 0).steps[0].to],
  ['十一月起课，第一步', () => qiKeByLunar(11, 1, 0).steps[0].to],
  ['腊月（十二月）起课，第一步', () => qiKeByLunar(12, 1, 0).steps[0].to],
  ['三月初三起课，第二步', () => qiKeByLunar(3, 3, 0).steps[1].to],
  ['正月初一起课，第二步', () => qiKeByLunar(1, 1, 0).steps[1].to],
  ['五月初十起课，第二步', () => qiKeByLunar(5, 10, 0).steps[1].to],
  ['六月初六起课，第二步', () => qiKeByLunar(6, 6, 0).steps[1].to],
  ['八月初二起课，第二步', () => qiKeByLunar(8, 2, 0).steps[1].to],
  ['九月初九起课，第二步', () => qiKeByLunar(9, 9, 0).steps[1].to],
  ['腊月十五起课，第二步', () => qiKeByLunar(12, 15, 0).steps[1].to],
  ['二月初五起课，第二步', () => qiKeByLunar(2, 5, 0).steps[1].to],
  ['正月初一子时起课，最终', () => qiKeByLunar(1, 1, 0).name],
  ['正月初一丑时起课，最终', () => qiKeByLunar(1, 1, 1).name],
  ['九月二十子时起课，最终', () => qiKeByLunar(9, 20, 0).name],
  ['三月十五卯时起课，最终', () => qiKeByLunar(3, 15, 3).name],
  ['五月初五午时起课，最终', () => qiKeByLunar(5, 5, 6).name],
  ['七月初七申时起课，最终', () => qiKeByLunar(7, 7, 8).name],
  ['十月初十亥时起课，最终', () => qiKeByLunar(10, 10, 11).name],
  ['报「一、一、一」三数', () => qiKeByNums(1, 1, 1).name],
  ['报「三、八、二」', () => qiKeByNums(3, 8, 2).name],
  ['报「六、六、六」', () => qiKeByNums(6, 6, 6).name],
  ['农历二月十二午时问事', () => qiKeByLunar(2, 12, 6).name],
  ['农历四月初八辰时问事', () => qiKeByLunar(4, 8, 4).name],
];
const allAsk = [];
CURRICULUM_LIUREN.forEach((c) => (c.ask || []).forEach((t) => allAsk.push(t)));
CHECKS.forEach(([frag, fn]) => {
  const hit = allAsk.filter((t) => t.q.indexOf(frag) >= 0);
  A(hit.length >= 1, '验算表命中题目：' + frag, '没匹配到任何题（题面改了？验算表要同步）');
  hit.forEach((t) => {
    let want = null;
    try { want = fn(); } catch (e) { want = 'ERR'; }
    A(t.ans === want, '『' + frag + '』答案与引擎一致', '题面写 ' + t.ans + '，引擎算 ' + want);
  });
});

head('十一、题池（每课 ≥50，且必须出的是六壬题）');
CURRICULUM_LIUREN.forEach((c) => {
  let pool = [];
  try { pool = buildPoolLiuren(c); } catch (e) { pool = []; }
  A(pool.length >= 50, c.name + ' 题池 ≥50', pool.length);
  // 串味检查：题池里不得出现八字侧的典型字样
  const bazi = pool.filter((t) => /十神|纳音|日主|用神|藏干|大运|神煞/.test(t.q));
  A(bazi.length === 0, c.name + ' 题池零八字题（不串味）', bazi.length + ' 道疑似：' + (bazi[0] ? bazi[0].q : ''));
});

head('十二、卷轴知识点（每课 ≥4 条，条条挂出处）');
const SRC_OK = ['四库全书总目', '六壬大全', '吴越春秋', '越绝书', '隋志', '唐志', '宋志',
  '经籍志', '六壬断案', '大六壬', '诸葛马前课', '本项目', '本门'];
CURRICULUM_LIUREN.forEach((c) => {
  const kp = LIUREN_KP[c.id] || [];
  const real = kp.filter((x) => x.t);
  A(real.length >= 4, c.name + ' 知识点 ≥4 条', real.length);
  real.forEach((x, i) => {
    A(!!x.s, c.name + ' 知识点第' + (i + 1) + '条挂了出处', x.t.slice(0, 18));
    // 出处里若出现书名号，必须是白名单内的真实书名（小六壬不假托古籍）
    const quoted = String(x.s || '').match(/《[^》]+》/g) || [];
    const fake = quoted.filter((q) => !SRC_OK.some((k) => q.indexOf(k) >= 0));
    A(fake.length === 0, c.name + ' 知识点第' + (i + 1) + '条未假托古籍', fake.join('/'));
    scan(c.name + ' 知识点' + (i + 1), x.t + x.s);
  });
});

head('十三、课程文案全库合规扫描');
CURRICULUM_LIUREN.forEach((c) => {
  (c.ask || []).forEach((t, i) => {
    const all = t.q + (t.opts || []).join('') + t.ans + t.hint + t.exp;
    scan(c.name + ' 第' + (i + 1) + '题', all);
    const hard = HARD.filter((w) => all.indexOf(w) >= 0);
    A(hard.length === 0, c.name + ' 第' + (i + 1) + '题零狠词（A 档）', hard.join('/'));
  });
});

/* ------------------------------------------------------------------------
 * 十四、书院课程切换与进度分流（2026-10-01 主人拍板「一起做」后新增）
 * 守的是：六壬在书院真的能看见、点进去出的是六壬题、通关进度不串到八字。
 * 这三条任何一条坏了，用户都会「看着像有第二门课，用起来还是八字」。
 * ---------------------------------------------------------------------- */
head('十四、课程切换与进度分流');
const opened = openCourses().map((c) => c.id);
A(opened.indexOf(C_BAZI) >= 0 && opened.indexOf(C_LIUREN) >= 0,
  '八字与六壬都在已上线课程里（书院据此渲染切换）', opened.join('/'));
// 大六壬 24 课分批落地（堂一 8 课先行），故总数 = 小六壬 12 + 大六壬已落地数
A(courseOf(C_LIUREN).curriculum.length === 12 + CURRICULUM_DA.length,
  '六壬课程序列 = 小六壬 12 + 大六壬已落地课数', courseOf(C_LIUREN).curriculum.length);
A(CURRICULUM_LIUREN.every((c) => c.course === C_LIUREN),
  '每课都带 course=liuren（否则 buildPool 会走八字出题）');
A(courseOf(C_BAZI).needGuest === true && courseOf(C_LIUREN).needGuest === false,
  '八字要摆客人的盘、六壬不要');
A(courseOf(C_LIUREN).legacy === false, '六壬进度不落历史字段 p.lesson');

// 进度分流：写六壬绝不能弄脏八字，写八字绝不能弄脏六壬
const P0 = { lesson: {}, lessonX: {} };
setLesson(P0, C_LIUREN, 3, 1);
A(!!P0.lessonX.liuren && P0.lessonX.liuren[3] === 1, '写六壬进度落 p.lessonX.liuren');
A(Object.keys(P0.lesson).length === 0, '写六壬不动八字 p.lesson', JSON.stringify(P0.lesson));
setLesson(P0, C_BAZI, 5, 1);
A(P0.lesson[5] === 1, '写八字进度仍落 p.lesson（老字段零改动）');
A(!P0.lessonX.bazi, '写八字不会往 lessonX 里塞东西');
A(Object.keys(progOf(P0, C_LIUREN)).length === 1, 'progOf(liuren) 只认六壬那一格');

// 学堂统计与解锁按课程走，六壬不会去数八字的三十六课
const st = hallStat(0, {}, C_LIUREN);
A(st.total === 12, '六壬第一堂共 12 课（不是八字的 14/12/10）', st.total);
A(unlocked(courseOf(C_LIUREN).curriculum[0], {}, C_LIUREN) === true, '六壬第 1 课默认可学');
A(courseOf(C_LIUREN).halls.length >= 1 && !!courseOf(C_LIUREN).halls[0].n, '六壬学堂有名（书院能渲染）');

/* ------------------------------------------------------------------------
 * 十五、日课「今日一课 · 小六壬」卡（2026-10-01 挂进日课；同日晚撤出）
 * 2026-10-01 主人拍板：观象屏已有「小六壬 · 起课」卡，日课卡重复 → 从 course-pane 撤下。
 * 组件 liuren-today.vue 保留（弹层结构、合规文案仍受本段看守，便于日后他处复用），
 * 但日课不得再挂回 —— 下方有断言守着。
 * ---------------------------------------------------------------------- */
head('十五、今日一课卡（已撤出日课，组件仍看守）');
const CPANE = readFileSync(new URL('../src/components/course-pane/course-pane.vue', import.meta.url), 'utf8');
A(CPANE.indexOf('liuren-today') < 0 && CPANE.indexOf('liurenToday') < 0,
  '日课不再挂今日一课卡（与观象「小六壬 · 起课」重复，2026-10-01 主人拍板撤下）');
const CARD = readFileSync(new URL('../src/components/liuren-today/liuren-today.vue', import.meta.url), 'utf8');
scan('今日一课卡', CARD);
const HARD2 = ['血光', '牢狱', '官非', '破财', '灾', '凶', '死', '亡故', '瘟', '鬼', '祸'];
A(HARD2.filter((w) => CARD.indexOf(w) >= 0).length === 0, '今日一课卡零狠词（A 档）',
  HARD2.filter((w) => CARD.indexOf(w) >= 0).join('/'));
A(['必定', '一定', '注定', '百分百', '必然'].filter((w) => CARD.indexOf(w) >= 0).length === 0,
  '今日一课卡零绝对词');
A(CARD.indexOf('cur.disclaimer') >= 0, '今日一课卡常驻免责（只讲节奏，不承诺结果）');
A(CARD.indexOf('cur.src') >= 0, '今日一课卡常驻溯源（民间相传，不假托古籍）');
A(CARD.indexOf('非正统') >= 0, '变通取数法在卡面标注非正统');
A(CARD.indexOf('qiKeBySolar') >= 0 && CARD.indexOf('qiKeByNums') >= 0,
  '卡面同时接了正统起课与变通取数两条路');

/* ------------------------------------------------------------------------
 * 十六、邵彦和师傅位（2026-10-01 画像接入）
 * 守的是：画像 base64 就位、简历卡字段齐全、问师父名单不混入八字语料师傅。
 * ---------------------------------------------------------------------- */
head('十六、邵彦和师傅位');
import { MASTERS, avatarOf } from '../src/data/masters.js';
const SHAO = MASTERS.find((m) => m.name === '邵彦和');
A(!!SHAO, '师傅简历卡有邵彦和');
A(SHAO && SHAO.title && SHAO.quote && SHAO.bio && SHAO.tags.length >= 2, '邵彦和简历字段齐全');
A(SHAO && SHAO.askable === false, '邵彦和暂不进问师父名单（八字语料未挂，防串味）');
A(!!avatarOf('邵彦和') && avatarOf('邵彦和').indexOf('data:image/jpeg;base64,') === 0,
  '邵彦和画像 base64 就位（shifu-img.js）');
A(MASTERS.filter((m) => m.askable !== false).length === 3, '问师父名单仍只有三位八字先生');

/* ------------------------------------------------------------------------
 * 十七、六神图标（2026-10-01 主人 Gemini 出图，裁圆去背后 base64 内嵌）
 * 守的是：六 key 与六神中文名一一对应、png base64 前缀、包体上限、判空退回。
 * ---------------------------------------------------------------------- */
head('十七、六神图标');
import { GODS_IMG, godImg } from '../src/data/liuren-gods-img.js';
const GOD_KEYS = Object.keys(GODS_IMG);
A(GOD_KEYS.length === 6, '六神图标恰好六枚', GOD_KEYS.join(','));
A(LIU_GODS.every((g) => !!GODS_IMG[g.n]), '每尊六神中文名都有对应图标');
A(Object.values(GODS_IMG).every((v) => v.indexOf('data:image/png;base64,') === 0),
  '图标全部是 png base64 内嵌');
A(Object.values(GODS_IMG).reduce((s, v) => s + v.length, 0) < 300 * 1024,
  '六枚图标 base64 总量在 300KB 内（防包体失控）');
A(godImg('不存在的神') === '' && godImg('大安').length > 100, 'godImg 判空退回纯文字路径可用');
A(CARD.indexOf('godImg') >= 0 && CARD.indexOf('lrt-img') >= 0,
  '今日一课卡面已接图标（无图自动隐藏，不空占位）');

console.log('\n----------------------------------------');
console.log(bad === 0 ? '小六壬验收全绿：' + n + ' 条断言' : '✗ 失败 ' + bad + ' / ' + n + ' 条');
process.exit(bad === 0 ? 0 : 1);
