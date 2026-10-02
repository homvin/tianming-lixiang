/**
 * 六壬闭环校验：考选 + 值房当班接课程分流（2026-10-02）
 *
 * 这一层守的是四件事：
 *   ① 六壬卷子必须是六壬题 —— 大六壬 24 课曾缺 `course` 标记，buildPool 认不出它，
 *      整池掉进八字分支，手编题之外全靠蒙学堂「地支配生肖」凑数；考选/值房一开闸，
 *      六壬学生考的就是八字卷。这条最要命，故放在最前面。
 *   ② 考选与值房的战绩按课程分账 —— 六壬记的功不能串到八字账上（反之亦然）。
 *   ③ 页面接线 —— 书院带 course 进两页，两页按 cid 取进度与先生名。
 *   ④ 分端口径不改：本轮只动逻辑与文案，不涉及 H5/小程序差异。
 *
 * 八字侧零破坏：所有新参数都是末位可选、默认八字，老调用点行为逐字不变
 * （verify-exam / verify-duty / verify-curriculum 各自守着八字原样，这里不重复）。
 */

import { buildPool } from '../src/logic/quiz.js';
import { mkExam, examList, lessonsOf, hallDone } from '../src/logic/exam.js';
import { mkRun, unlocked as dutyUnlocked } from '../src/logic/duty.js';
import { courseOf } from '../src/data/courses.js';
import { C_LIUREN, C_BAZI, DEFAULT_COURSE } from '../src/data/course-ids.js';
import { ALL_OPEN } from '../src/logic/lesson.js';
import { CURRICULUM_LIUREN } from '../src/data/liuren-course.js';
import { CURRICULUM_DA } from '../src/data/liuren-da-course.js';
import { prog, addExam, addDuty, dutyStat, dutyDailyLeft, dutyDailyCap, exams, resetCache, lastCourse, setLastCourse, creditTotal } from '../src/store/progress.js';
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
function head(t) { console.log('\n===== ' + t + ' ====='); }

const LR = courseOf(C_LIUREN);
const BZ = courseOf(C_BAZI);

/* ---------------- 一、课程标记与题池成分（最要命的一条） ---------------- */
head('一、六壬课程标记与题池成分');
const LR_ALL = LR.curriculum;
A(LR_ALL.length === 36, '六壬 36 课齐（小六壬 12 + 大六壬 24）', String(LR_ALL.length));
A(CURRICULUM_LIUREN.length === 12 && CURRICULUM_DA.length === 24, '两段课数：小六壬 12 / 大六壬 24');
A(CURRICULUM_LIUREN.every((c) => c.course === C_LIUREN), '小六壬 12 课均带 course 标记');
// ⚠️ 2026-10-02 补：大六壬 24 课此前缺这个标记，题池整池掉进八字分支
A(CURRICULUM_DA.every((c) => c.course === C_LIUREN), '大六壬 24 课均带 course 标记（缺了就出八字题）');
A(LR.halls.length === 4, '六壬四堂（小六壬堂 / 起课堂 / 识课堂 / 断课堂）', String(LR.halls.length));
const perHall = LR.halls.map((h, i) => lessonsOf(i, C_LIUREN).length);
A(perHall.join('/') === '12/8/8/8', '四堂课数 12/8/8/8', perHall.join('/'));

// 六壬每一课的题池：不许有兜底题（_fb）、不许混入蒙学堂基础题
const poolCache = {};
const poolOf = (c) => {
  const k = c.course + '#' + c.id;
  if (!poolCache[k]) poolCache[k] = buildPool(c);
  return poolCache[k];
};
let fbN = 0, mengN = 0, thinN = 0;
LR_ALL.forEach((c) => {
  const p = poolOf(c);
  fbN += p.filter((t) => t._fb).length;
  // 蒙学堂填空的典型长相：随机干支的次第/生肖/时辰题，六壬池里不该出现
  mengN += p.filter((t) => /配的生肖|在十天干里排第|在十二地支里排第|是现在的几点到几点/.test(t.q)).length;
  if (p.length < 50) thinN++;
});
A(fbN === 0, '六壬 36 课题池无兜底填空（_fb 为 0）', '命中 ' + fbN);
A(mengN === 0, '六壬 36 课题池无蒙学堂基础题混入', '命中 ' + mengN);
A(thinN === 0, '六壬 36 课题池均 ≥50 题', '不足 ' + thinN + ' 课');

/* ---------------- 二、考选分流 ---------------- */
head('二、考选 · 按课程出卷');
const listLR = examList({}, {}, true, C_LIUREN);
A(listLR.length === 4, '六壬考选四章（对应四堂）', String(listLR.length));
A(listLR.map((e) => e.n).join('/') === '小六壬堂/起课堂/识课堂/断课堂', '六壬考选章名与学堂一致',
  listLR.map((e) => e.n).join('/'));
A(listLR.every((e) => e.desc && e.desc.indexOf('课混合') >= 0), '六壬考选每章有章节说明（课数混合）');
const listBZ = examList({}, {}, true);
A(listBZ.length === 3, '八字考选仍为三章（零破坏）', String(listBZ.length));
A(listBZ[0].desc === '认字十课 · 天干地支阴阳五行', '八字考选沿用原 EXAM_DESC 文案，逐字未变', listBZ[0].desc);

/* ⚠️ 四堂逐一出卷：大六壬三堂此前整卷 0 题（pickQuestions 走八字「按盘分组」，
 *    六壬题不带 _h 被整组跳过）—— 只测一堂会漏掉另外三堂，故四堂全测。 */
const HALL_RANGE = [[1, 12], [13, 20], [21, 28], [29, 36]];
[0, 1, 2, 3].forEach((h) => {
  const ex = mkExam(h, {}, true, C_LIUREN);
  const [lo, hi] = HALL_RANGE[h];
  A(ex && ex.qs.length === 20, '六壬第' + (h + 1) + '堂考选出满 20 题（0 题＝出题分流又断了）',
    ex && String(ex.qs.length));
  A(ex.qs.every((t) => t._lid >= lo && t._lid <= hi),
    '六壬第' + (h + 1) + '堂考选题源全在本堂 ' + lo + '–' + hi + ' 课内',
    ex.qs.slice(0, 3).map((t) => t._lid).join(','));
  A(ex.qs.every((t) => t._course === C_LIUREN), '六壬第' + (h + 1) + '堂卷面全带六壬标记');
});
const exLR0 = mkExam(0, {}, true, C_LIUREN);
const exBZ0 = mkExam(0, {}, true);
A(exBZ0 && exBZ0.qs.every((t) => t._lid >= 1 && t._lid <= 10), '八字蒙学堂考选题源仍在 1–10 课内');
A(exBZ0.qs.every((t) => t._course !== C_LIUREN), '八字卷面不带六壬标记（不串课）');
// 六壬堂一的卷子不该出现八字专属措辞（日主 / 十神 / 纳音）
const baziWords = exLR0.qs.filter((t) => /日主|十神|纳音|月令/.test(t.q)).length;
A(baziWords === 0, '六壬考选卷面无八字专属措辞', '命中 ' + baziWords);

const plLR1 = {};
lessonsOf(1, C_LIUREN).forEach((c) => { plLR1[c.id] = 1; });
A(hallDone(1, plLR1, C_LIUREN) === true, '六壬堂一整章通关即开考');
A(hallDone(1, { 13: 1 }, C_LIUREN) === false, '六壬堂一只通一课不给考');
A(hallDone(0, { 1: 1 }, C_LIUREN) === false && hallDone(0, { 1: 1 }) === false,
  '未通关不给考（六壬与八字各自判自己的课）');

/* ---------------- 三、值房当班分流 ---------------- */
head('三、值房当班 · 按课程出卷');
const runLR = mkRun(0, {}, C_LIUREN);
const runBZ = mkRun(0, {});
A(runLR.qs.length === 10, '六壬当值一局 10 题', String(runLR.qs.length));
A(runLR.course === C_LIUREN, '当值局自带课程标记', runLR.course);
A(runLR.qs.every((t) => t._lid >= 1 && t._lid <= 36), '当值每题都带课号（可追溯来源）');
/* 归属核对靠题上的课程标记（_course），不比题干 —— 六壬题是随机参数生成的
 * （同一课每次出的盘/数都不一样），拿题干去比对题池必然误报。 */
A(runLR.qs.every((t) => t._course === C_LIUREN), '六壬当值 10 题全带六壬标记',
  runLR.qs.filter((t) => t._course === C_LIUREN).length + '/10');
A(runLR.qs.every((t) => {
  const c = LR_ALL.filter((x) => x.id === t._lid)[0];
  return c && c.course === C_LIUREN;
}), '当值每题的课号都落在六壬课程序列里');
const runBaziWord = runLR.qs.filter((t) => /日主|十神|纳音|月令/.test(t.q)).length;
A(runBaziWord === 0, '六壬当值卷面无八字专属措辞', '命中 ' + runBaziWord);
A(runBZ.qs.length === 10, '八字当值一局仍 10 题（零破坏）', String(runBZ.qs.length));
// 2026-10-02 20:50 阿达：按 ALL_OPEN 分支写——两侧各自验证，不删严格口径那一侧。
if (ALL_OPEN) {
  A(dutyUnlocked({}, C_LIUREN) === true, '测试期全开：六壬免出师直开（ALL_OPEN）');
  A(dutyUnlocked({}, C_BAZI) === true, '测试期全开：八字免出师直开（ALL_OPEN）');
} else {
  A(dutyUnlocked({}, C_LIUREN) === false, '正式口径：六壬未出师则值房锁着');
  A(dutyUnlocked({}, C_BAZI) === false, '正式口径：八字未出师则值房锁着');
  A(dutyUnlocked({ 36: true }, C_LIUREN) === true, '正式口径：出师后值房开锁');
  A(dutyUnlocked({ 36: true }, C_BAZI) === true, '正式口径：出师后值房开锁（八字）');
}

/* ---------------- 四、战绩分账 ---------------- */
head('四、考选 / 值房战绩按课程分账');
resetCache();
const p0 = prog();
A(!!p0.examsX && !!p0.dutyX, '老存档 ensure 自动补齐 examsX / dutyX');
addExam(0, { right: 20, total: 20, passed: true }, C_LIUREN);
A(exams(C_LIUREN)[0] && exams(C_LIUREN)[0].passed === true, '六壬考选记在 examsX.liuren 上');
A(!exams(C_BAZI)[0], '六壬的考选不串到八字账上（p.exams 仍空）');
/* 【2026-10-02】同一章当日只发一次官声。
 * 背景：官声能换解盘之后，考选重考（第三次起固定 10、无每日上限）就是印钞机——
 * 刷二十题换十点再去换解盘。这条守的是「进度照记、钱只发一次」，勿回退成每次都发。 */
const repBeforeExam = creditTotal();
const r2 = addExam(0, { right: 18, total: 20, passed: true }, C_LIUREN);
A(r2.gain === 0 && r2.dayDone === true, '同一章当日第二次考过：不再发官声（防刷）', 'gain=' + r2.gain);
A(creditTotal() === repBeforeExam, '官声总额纹丝不动', repBeforeExam + ' → ' + creditTotal());
A(r2.tries === 2 && exams(C_LIUREN)[0].best === 20, '进度照记：次数累加、最佳分保留', 'tries=' + r2.tries);
A(R('src/pkg-school/pages/exam/exam.vue').indexOf('今日官声已记过') >= 0,
  '考选页说清了「今日已记过」，不让学生以为记漏');
addDuty({ allCorrect: true, right: 10, total: 10 }, C_LIUREN);
A(dutyStat(C_LIUREN).floor === 1, '六壬记功 1 次', String(dutyStat(C_LIUREN).floor));
A(dutyStat(C_BAZI).floor === 0, '六壬的功不串到八字账上（p.duty.floor 仍 0）');
const leftLR = dutyDailyLeft(C_LIUREN);
const leftBZ = dutyDailyLeft(C_BAZI);
A(leftLR === dutyDailyCap() - 1 && leftBZ === dutyDailyCap(),
  '今日余次按课程各算各的（六壬已用 1 次、八字未用）', leftLR + ' / ' + leftBZ);
addDuty({ allCorrect: true, right: 10, total: 10 }, C_BAZI);
A(dutyStat(C_BAZI).floor === 1 && dutyStat(C_LIUREN).floor === 1, '两门功课各自记一层');
A(prog().duty.floor === 1 && prog().dutyX.liuren.floor === 1, '八字落 p.duty、六壬落 p.dutyX（历史字段未动）');

/* ---------------- 五、页面接线与文案合规 ---------------- */
head('五、接线与文案');
const SCH = R('src/pkg-school/pages/school/school.vue');
const EXV = R('src/pkg-school/pages/exam/exam.vue');
const DUV = R('src/pkg-school/pages/duty/duty.vue');
/* 2026-10-02 主人拍板：课下不再重复挂考选 / 值房 —— 府邸「书院」一级目录里已经有了。
 * 但一级目录没有课程上下文，那两个入口不带 course，六壬学生点进去会拿到八字卷。
 * 解法不是把按钮加回来，而是让三页共用「最近学的课」：学本事页切课时记下，
 * 考选 / 值房不带 course 时回落到它。这里守的是这套回落，别回退成挂两个按钮。 */
A(SCH.indexOf('/pages/exam/exam') < 0 && SCH.indexOf('/pages/duty/duty') < 0,
  '书院课下不再重复挂考选 / 值房（一级目录已有）');
A(EXV.indexOf('lastCourse()') >= 0 && DUV.indexOf('lastCourse()') >= 0,
  '考选 / 值房不带 course 时认「最近学的课」（一级目录没上下文，不能发八字卷）');
A(SCH.indexOf('setLastCourse') >= 0 && EXV.indexOf('setLastCourse') >= 0 && DUV.indexOf('setLastCourse') >= 0,
  '三页切课都写回「最近学的课」');
A(lastCourse() === DEFAULT_COURSE || lastCourse() === C_LIUREN,
  '「最近学的课」只认已上线的课程', lastCourse());
setLastCourse(C_LIUREN);
A(lastCourse() === C_LIUREN, '切到六壬后记住了六壬');
setLastCourse('nosuchcourse');
A(lastCourse() === C_LIUREN, '写入未上线的课程 id 被忽略（不会把人送进空课）');
setLastCourse(C_BAZI);
A(EXV.indexOf('q.course') >= 0 && EXV.indexOf('switchC') >= 0 && EXV.indexOf('progOf') >= 0,
  '考选页：读链接课程 + 顶部可切换 + 按课程取进度');
A(EXV.indexOf('addExam(this.hall, res, this.cid)') >= 0, '考选页：缴卷按课程记账');
A(EXV.indexOf("'一二三四五六'[e.hall]") >= 0, '考选页章号支持四章以上（六壬四堂）');
A(DUV.indexOf('q.course') >= 0 && DUV.indexOf('switchC') >= 0 && DUV.indexOf('progOf') >= 0,
  '值房页：读链接课程 + 顶部可切换 + 按课程取进度');
A(DUV.indexOf('addDuty(res, this.cid)') >= 0, '值房页：记功按课程记账');
A(DUV.indexOf('请{{ teacher }}点拨') >= 0, '点拨按钮按课程换先生（六壬是邵彦和）');
A(LR.teacher === '邵彦和' && BZ.teacher === '李淳风', '两门课各自的值房师傅', LR.teacher + ' / ' + BZ.teacher);
A(!!LR.dutyScope && LR.dutyScope.indexOf('三传') >= 0, '六壬当值说明写的是六壬内容', LR.dutyScope);
scan('六壬考选章说明', listLR.map((e) => e.desc).join(' '));
scan('六壬当值说明', LR.dutyScope + ' ' + '入值司礼监：每天可当值数次，每次十题，全部答对即记功一次、得官声。');
scan('考选页新增文案', '考选是章节的关底：整章混合二十题，答对十六题就算过。考不过可重考，不耽误下一章。');

/* ---------------- 六、八字零破坏抽查 ---------------- */
head('六、八字侧零破坏抽查');
A(DEFAULT_COURSE === C_BAZI, '默认课程仍是八字');
A(lessonsOf(0).length === lessonsOf(0, C_BAZI).length, 'lessonsOf 不带课程参数＝八字同结果');
A(examList({}, {}, true).length === BZ.halls.length, 'examList 不带课程参数＝八字三章');
A(mkRun(0, {}).course === C_BAZI, 'mkRun 不带课程参数＝八字');

console.log('\n===== 合计 ' + n + ' 条断言 =====');
if (bad === 0) console.log('六壬闭环验收全绿：' + n + ' 条断言');
else console.log('六壬闭环验收有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
