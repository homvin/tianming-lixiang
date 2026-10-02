// Step 2 验收：三十六课 / 卷轴知识点 / 答题 / 结算 这条链路的数据与规则
// 跑法：npm run verify
import { CURRICULUM, HALLS } from '../src/data/curriculum.js';
import { MENG_KP, SHI_KP } from '../src/data/knowledge.js';
import { TRE_ITEMS, TRE_TOTAL } from '../src/data/treasury.js';
import {
  buildPool, pickQuestions, attachProgress, LESSON_N, mkGuest,
} from '../src/logic/quiz.js';
import {
  lessonOf, kpOf, kpPages, kpCount, unlocked, grade, grantTre, hallStat, KP_PER_PAGE, ALL_OPEN,
} from '../src/logic/lesson.js';

let n = 0;
let bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else {
    bad++;
    console.log('  ✗ ' + msg + (extra ? ' —— ' + extra : ''));
  }
}
function head(t) {
  console.log('\n===== ' + t + ' =====');
}

// 用一份干净的进度，模拟一个修习者
const PROG = { done: [], rep: 0, lesson: {}, tre: [], seen: {}, pan: {} };
attachProgress(PROG, () => {});

/* ---------- 1. 三十六课结构 ---------- */
head('三十六课结构');
ok(CURRICULUM.length === 36, '三十六课', CURRICULUM.length + ' 课');
ok(HALLS.length === 3, '三堂：蒙学 · 识盘 · 断局');
ok(CURRICULUM.filter((c) => c.hall === 0).length === 10, '蒙学堂 10 课');
ok(CURRICULUM.filter((c) => c.hall === 1).length === 14, '识盘堂 14 课');
ok(CURRICULUM.filter((c) => c.hall === 2).length === 12, '断局堂 12 课');
ok(CURRICULUM.every((c) => c.id >= 1 && c.id <= 36 && c.hall >= 0 && c.hall <= 2), '课号与学堂编号齐全');
ok(CURRICULUM.every((c) => !!(c.name && c.aim && c.src)), '每课有名目、目标、出处');
ok(CURRICULUM.filter((c) => c.hall > 0).every((c) => Array.isArray(c.keys) && c.keys.length >= 6), '实战课带考点');
ok(LESSON_N.join(',') === '5,10,10', '题量：蒙学 5 / 识盘 10 / 断局 10');

/* ---------- 2. 解锁顺序 ---------- */
head('解锁顺序');
// 2026-09-29 主人指示测试期三十六课全开（lesson.js ALL_OPEN=true），断言随行为更新；
// 转正关回 ALL_OPEN 时，把下面三行换回：第一课可学 / 第二课锁着 / 前课通过即解锁。
ok(unlocked(lessonOf(1), PROG.lesson), '第一课永远可学');
ok(unlocked(lessonOf(1), PROG.lesson), '第一课永远可学');
// 2026-10-02 20:50 阿达：主人提审，转正已把 ALL_OPEN 关回 false。
// 按开关分支写断言——两侧各自验证，**不删严格口径那一侧**（原转正说明要求换回三行，此处改为自动跟随）：
if (ALL_OPEN) {
  ok(unlocked(lessonOf(2), PROG.lesson), '测试期全开：第二课未学前课也开放（ALL_OPEN）');
} else {
  ok(!unlocked(lessonOf(2), PROG.lesson), '正式口径：前课未通过则第二课锁着');
  PROG.lesson[1] = 1;
  ok(unlocked(lessonOf(2), PROG.lesson), '正式口径：前课通过即解锁');
  delete PROG.lesson[1];
}

/* ---------- 3. 卷轴知识点 ---------- */
head('卷轴知识点');
ok(Object.keys(MENG_KP).length === 10, '蒙学十课都有知识点');
ok(Object.keys(SHI_KP).length === 14, '识盘十四课都有知识点');
ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((i) => kpCount(i) > 0), '蒙学每课知识点非空');
let kpTotal = 0;
for (let i = 1; i <= 24; i++) kpTotal += kpCount(i);
ok(kpTotal >= 230, '知识点总条数 ≥ 230', kpTotal + ' 条');
const withSrc = [];
for (let i = 1; i <= 24; i++) {
  const items = kpOf(i).filter((x) => x.t);
  if (items.length && items.every((x) => x.s)) withSrc.push(i);
}
ok(withSrc.length >= 20, '知识点普遍带古籍溯源', withSrc.length + ' 课条条溯源');
ok(kpOf(11).length > 0 && kpOf(24).length > 0, '识盘首末课知识点在');
const pages = kpPages(kpOf(1));
const flatPages = pages.reduce((a, p) => a + p.length, 0);
ok(flatPages === kpCount(1), '分页不丢条：' + flatPages + ' 条 → ' + pages.length + ' 页');
ok(pages.every((p) => p.length <= KP_PER_PAGE), '每页不超过 ' + KP_PER_PAGE + ' 条');
const big = kpPages(Array.from({ length: 23 }, (_, i) => ({ t: '第' + i + '条', s: '出处' })));
ok(big.length === 5, '23 条切成 5 页', big.length + ' 页');
const withSec = kpPages([{ sec: '一、天干' }, { t: '甲为首', s: '《书》' }, { t: '乙次之', s: '《书》' }]);
ok(withSec[0][0].t === '甲为首' && withSec[0][0].sec === '一、天干', '小节标题跟着正文走');

/* ---------- 4. 题库规模 ---------- */
head('题库规模（每课 ≥ 50）');
let minPool = 1e9;
let minAt = 0;
CURRICULUM.forEach((c) => {
  const sz = buildPool(c).length;
  if (sz < minPool) { minPool = sz; minAt = c.id; }
});
ok(minPool >= 50, '题池最小的一课也有 ' + minPool + ' 题（第 ' + minAt + ' 课）');
const sizes = CURRICULUM.map((c) => buildPool(c).length);
ok(sizes.filter((s) => s >= 50).length === 36, '三十六课题池全部达标');

/* ---------- 5. 抽题质量 ---------- */
head('抽题质量');
const c1 = lessonOf(1);
const r1 = pickQuestions(c1, LESSON_N[0]);
ok(r1.qs.length === 5, '蒙学一课抽 5 题', r1.qs.length + ' 题');
const c13 = lessonOf(13);
const r13 = pickQuestions(c13, LESSON_N[1]);
ok(r13.qs.length === 10, '识盘一课抽 10 题', r13.qs.length + ' 题');
const c25 = lessonOf(25);
const r25 = pickQuestions(c25, LESSON_N[2]);
ok(r25.qs.length === 10, '断局一课抽 10 题', r25.qs.length + ' 题');
const allQs = r1.qs.concat(r13.qs, r25.qs);
ok(allQs.every((q) => Array.isArray(q.opts) && q.opts.length >= 2), '每题至少两个选项');
ok(allQs.every((q) => q.opts.indexOf(q.ans) >= 0), '答案必在选项里');
ok(allQs.every((q) => new Set(q.opts).size === q.opts.length), '选项互不重复');
ok(allQs.every((q) => !!(q.q && q.exp)), '每题有题干与讲解');
ok(r13.qs.every((q) => !/^[「]?[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥][」]?$/.test(String(q.ans))), '答案不是裸抄一个干支字');
const guest = r13.guest;
/* 客人可能时辰未知（三柱盘），不能写死四柱 —— 裴七郎那次的教训 */
ok(guest && guest.r && guest.r.pillars.length >= 3, '识盘题带一张真实命盘（时辰未知为三柱）', guest ? guest.name + ' · ' + guest.meta : 'null');
ok(r25.guest && r25.guest.r.dayGan, '断局题也带客人盘');

/* ---------- 6. 重修撞题率 ---------- */
head('重修不撞题');
const seenOfC13 = () => (PROG.seen[13] || []).length;
const before = seenOfC13();
const rep2 = pickQuestions(c13, 10);
const overlap = rep2.qs.filter((q) => (r13.qs.map((x) => x.q || '')).indexOf(q.q) >= 0).length;
ok(seenOfC13() > before, '抽题后记进已考清单');
/* 2026-09-29b：题面变体铺开后，同一张盘能出满 12 题（旧版只剩 6~7 题，抽 10 题得靠填空题补数），
 * 撞题率从 2.5 掉到 0.5 上下。故阈值按注释承诺收回 2.5 / 1.5，并对识盘（课13）与断局（课25）各测一遍——
 * 断局堂槽位全 L3、题干依赖盘面更重，是撞题最容易抬头的地方。 */
function overlapStat(course, rounds) {
  attachProgress({ seen: {}, pan: {} }, () => {});
  let sum = 0, max = 0;
  for (let i = 0; i < rounds; i++) {
    const a2 = pickQuestions(course, 10);
    const b2 = pickQuestions(course, 10);
    const ov2 = b2.qs.filter((q) => (a2.qs.map((x) => x.q || '')).indexOf(q.q) >= 0).length;
    sum += ov2;
    if (ov2 > max) max = ov2;
  }
  return { avg: sum / rounds, max: max };
}
/* 撞题率用统计口径，不用单次采样：
 * 每次抽 10 题，连续两次的期望重叠≈100/池量，但单轮方差不小——单次断言会偶发假红。
 * 故这里卡「21 轮均值 ≤ 2.5」＋「单轮峰值 ≤ 8」：真撞题了会红，正常波动不再误报。
 * ⚠️ 2026-09-29 修抖动：统计前必须清「已考清单」。pickQuestions 会避开已考题，
 *    而本脚本前面几十条断言早已把 PROG.seen 喂撑，剩余可选题被人为收窄，
 *    重叠均值被推到 2.5~2.7 在阈值上反复横跳（约五成假红）。清空后测的才是真实撞题率。 */
const ov13 = overlapStat(c13, 21);
const ov25 = overlapStat(c25, 21);
const ovAvg = Math.max(ov13.avg, ov25.avg);
const ovMax = Math.max(ov13.max, ov25.max, overlap);
ok(ovAvg <= 2.5, '连续两次刷题重叠均值 ≤ 2.5 题（课13 ' + ov13.avg.toFixed(2) + ' / 课25 ' + ov25.avg.toFixed(2) + '）');
ok(ovMax <= 6, '连续两次刷题重叠峰值 ≤ 6 题', '峰值 ' + ovMax);
/* 2026-09-29b：阈值从 2.0 收回 1.5（变体铺开后实测 0.0~0.2，余量充足）。 */
let dupWorst = 0;
for (const course of [c13, c25]) {
  attachProgress({ seen: {}, pan: {} }, () => {});
  const P2 = { seen: {}, pan: {} };
  attachProgress(P2, () => {});
  let dupSum = 0;
  const rounds = 24;
  for (let k = 0; k < rounds; k++) {
    const prev = (P2.seen[course.id] || []).slice(-10);
    const rr = pickQuestions(course, 10);
    const keys = rr.qs.map((x) => x.q + '||' + x.ans);
    dupSum += keys.filter((x) => prev.indexOf(x) >= 0).length;
  }
  dupWorst = Math.max(dupWorst, dupSum / rounds);
}
ok(dupWorst <= 1.5, '重修平均重复 ≤ 1.5 题（课13 与课25 各 24 轮，最差 ' + dupWorst.toFixed(2) + '）');

/* ---------- 7. 评卷规则 ---------- */
head('评卷规则');
const gPass = grade(c1, [true, true, true, true, true], {});
ok(gPass.allRight && gPass.gain === 6, '五题全对：通过，声望 +6', 'gain=' + gPass.gain);
const gFail = grade(c1, [true, false, true, true, true], {});
ok(!gFail.allRight && gFail.gain === 0, '有一题错：不许过，不计声望');
ok(gFail.wrong.join(',') === '1', '错题序号记准', JSON.stringify(gFail.wrong));
ok(grade(c1, [true, true, true, true, true], { 1: 1 }).firstTime === false, '重修过的课不算首次');
ok(grade(c1, [true, true, true, true, true], { 1: 1 }).gain === 0, '重刷不计声望');
ok(!grade(c1, [], {}).allRight, '空卷不通过（防呆）');

/* ---------- 8. 藏书阁发放 ---------- */
head('藏书阁发放');
const gotMeng = grantTre(c1, PROG.tre);
ok(gotMeng.length === 3, '蒙学课发 3 件', gotMeng.length + ' 件');
ok(gotMeng.every((it) => !!(it.k && it.n)), '件件有编号与名目');
const owned1 = PROG.tre.concat(gotMeng.map((x) => x.k));
const gotAgain = grantTre(c1, owned1);
ok(gotAgain.every((it) => owned1.indexOf(it.k) < 0), '已收的不重复发放');
ok(grantTre(c13, []).length === 2, '识盘课发 2 件');
ok(grantTre(c25, []).length === 5, '断局课发 5 件');
ok(TRE_TOTAL === 111, '藏书阁共 111 件', String(TRE_TOTAL));
ok(TRE_ITEMS.nayin.length === 60 && TRE_ITEMS.card.length === 22, '纳音 60 件 · 字卡 22 件');

/* ---------- 9. 学堂进度 ---------- */
head('学堂进度');
const st0 = hallStat(0, { 1: 1, 2: 1 });
ok(st0.total === 10 && st0.done === 2, '蒙学堂 2/10', st0.done + '/' + st0.total);
ok(hallStat(1, {}).done === 0, '识盘堂初始 0');

console.log('\n===== 汇总：' + (n - bad) + '/' + n + ' 项通过，' + bad + ' 项失败 =====');
process.exit(bad ? 1 : 0);
