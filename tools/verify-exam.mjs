/* 考选专项校验：整章混合二十题 + 80% 过线 + 重考递减 + 官声发放 */
import {
  EXAM_N, EXAM_PASS, EXAM_CREDIT, lessonsOf, hallDone, hallDoneN,
  creditOf, mkExam, gradeExam, examList,
} from '../src/logic/exam.js';
import { attachProgress } from '../src/logic/quiz.js';

let n = 0; let bad = 0;
function A(ok, name) {
  n++;
  if (!ok) { bad++; console.log('❌ ' + name); } else console.log('✅ ' + name);
}

console.log('===== 考选（章节 Boss）校验 =====');

/* ---------- 一、规则常量 ---------- */
A(EXAM_N === 20, '每场考选 20 题');
A(EXAM_PASS === 16, '通过线 16 题（80%）');
A(EXAM_PASS / EXAM_N === 0.8, '过线比例正是八成');
A(EXAM_CREDIT.join(',') === '50,20,10', '官声发放 50 / 20 / 10');
A(creditOf(1) === 50 && creditOf(2) === 20 && creditOf(3) === 10 && creditOf(9) === 10, '第几次通过对应第几档，封底 +10');

/* ---------- 二、章节与开门条件 ---------- */
const N010 = lessonsOf(0).length, N1 = lessonsOf(1).length, N2 = lessonsOf(2).length;
A(N010 === 10 && N1 === 14 && N2 === 12, '三章课程数：蒙学 10 / 识盘 14 / 断局 12（合计 ' + (N010 + N1 + N2) + ' 课）');
const pAll = {};
lessonsOf(0).concat(lessonsOf(1), lessonsOf(2)).forEach((c) => { pAll[c.id] = 1; });
A(hallDone(0, pAll) && hallDone(1, pAll) && hallDone(2, pAll), '整章通关即开考');
A(!hallDone(0, {}), '一课没过不给考');
A(hallDoneN(0, { 1: 1, 2: 1 }) === 2, '已通课数计数正确');
// 蒙学堂差一课不给考
const p9 = {};
lessonsOf(0).slice(0, 9).forEach((c) => { p9[c.id] = 1; });
A(!hallDone(0, p9), '差一课未通关仍不给考');

/* ---------- 三、出卷：整章混合 20 题 ---------- */
attachProgress({}, function () {});
const t0 = Date.now();
const ex = mkExam(0, pAll);
const cost = Date.now() - t0;
A(!!ex && ex.qs.length === EXAM_N, '蒙学堂考选出满 20 题');
A(ex.qs.every((t) => t.q && t.opts && t.opts.indexOf(t.ans) >= 0), '每题都有题干、选项，答案必在选项中');
A(ex.qs.every((t) => Array.isArray(t.opts) && new Set(t.opts).size === t.opts.length), '选项无重复');
A(ex.qs.every((t) => t.hint && t.exp), '每题都带先生的提示与讲解');
const lids = new Set(ex.qs.map((t) => t._lid));
A(lids.size >= 6, '整章混合：二十题覆盖 ' + lids.size + ' 课（≥6）');
const keys = ex.qs.map((t) => t.q + '||' + t.ans);
A(new Set(keys).size === keys.length, '同场考选不出现重题');
A(cost < 8000, '出卷耗时 ' + cost + 'ms（< 8s）');

// 后面两章（真实排盘题）也要能出满，且客人盘信息齐全
const ex1 = mkExam(1, pAll);
const ex2 = mkExam(2, pAll);
A(!!ex1 && ex1.qs.length === EXAM_N, '识盘堂考选出满 20 题');
A(!!ex2 && ex2.qs.length === EXAM_N, '断局堂考选出满 20 题');
A(!!mkExam(0, {}) === false, '未通关不出卷（返回 null）');

/* ---------- 四、评卷：80% 过线 ---------- */
const mkPicks = (rightN, total) => {
  const p = [];
  for (let i = 0; i < total; i++) p.push(i < rightN);
  return p;
};
const g14 = gradeExam(ex.qs, mkPicks(14, 20));
const g16 = gradeExam(ex.qs, mkPicks(16, 20));
const g20 = gradeExam(ex.qs, mkPicks(20, 20));
const g0 = gradeExam(ex.qs, mkPicks(0, 20));
A(g16.passed === true && g16.rate === 80, '答对 16 题（80%）正好过线');
A(g14.passed === false, '答对 14 题不过线');
A(g20.passed === true && g20.rate === 100, '二十题全对：满分通过');
A(g0.passed === false && g0.wrong.length === 20, '零分：不过，错题全是 20 道');
A(g14.wrong.length === 6, '错题索引记录正确');

/* ---------- 五、重考不卡进度 ---------- */
const list = examList({}, {});
A(list.length === 3, '书院门口摊三章考选');
A(list.every((x) => x.open === false && x.passed === false), '未通关时三章都锁着');
const list2 = examList(pAll, { 0: { tries: 2, passed: true, best: 18 } });
A(list2[0].open === true && list2[0].passed === true && list2[0].best === 18 && list2[0].tries === 2, '已考过的章节显示记录');
A(list2[1].open === true && list2[1].passed === false, '第一章考过不影响第二章照常开门');

/* ---------- 六、测试期放行（forceOpen） ---------- */
const listF = examList({}, {}, true);
A(listF.every((x) => x.open === true), 'forceOpen：未通关也三章全开（测试期放行）');
const exF = mkExam(0, {}, true);
A(!!exF && exF.qs.length === EXAM_N, 'forceOpen：未通关也能出满 20 题供测');
A(!!mkExam(0, {}, true) !== false, 'forceOpen 短路：未通关不再返回 null');

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
