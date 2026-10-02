// 课程层 · 多课程化架构验收
// 跑法：node tools/verify-curriculum.mjs
//
// 【这个文件守什么】
// 加第二门课（六壬）必须先把课程层从「单例」改成「按 courseId 分派」。
// 这类改造最怕的是**悄悄改坏八字课**——所以这里的核心断言是：
//   「改造后的函数，在默认参数（=八字）下，必须与原单例逻辑逐条逐字一致」。
// 一旦八字侧的课表/知识点/发奖有任何偏差，这里立刻变红。
//
// 【何时收紧】新课上线后，把「六壬 open=false」那条断言改成校验它已填齐。

import { CURRICULUM, HALLS, MENG, REST, MENG_EXTRA } from '../src/data/curriculum.js';
import { MENG_KP, SHI_KP } from '../src/data/knowledge.js';
import { TRE_ITEMS } from '../src/data/treasury.js';
import { COURSES, courseOf, openCourses, courseIds, C_BAZI, C_LIUREN, DEFAULT_COURSE } from '../src/data/courses.js';
import {
  lessonOf, kpOf, kpCount, kpPages, hallStat, unlocked, grade, grantTre,
  progOf, setLesson, lessonDoneCount, KP_PER_PAGE,
} from '../src/logic/lesson.js';
import { ensure as ensureProg } from '../src/store/progress.js';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

head('一、课程注册表');
A(COURSES.length >= 2, '注册表至少两门课（八字 + 六壬占位）', '现有 ' + COURSES.length);
A(DEFAULT_COURSE === C_BAZI, '默认课程是八字（不传 courseId 时行为不变）');
A(courseOf().id === C_BAZI, 'courseOf() 缺省回落到八字，不返回 null');
A(courseOf('不存在的课').id === C_BAZI, '未知 courseId 也回落到八字（调用点不必判空）');
A(courseIds().indexOf(C_LIUREN) >= 0, '六壬课程已登记');
// 2026-10-01 主人拍板「一起做」：小六壬 12 课随书院课程切换入口一并上线，
// 故开放课程由 1 门变 2 门。以后再新课（大六壬第二堂）也是在这条断言上长出来。
A(openCourses().length === 2
  && openCourses()[0].id === C_BAZI
  && openCourses()[1].id === C_LIUREN,
  '开放两门课：八字 + 六壬（顺序固定，八字在前为默认）',
  openCourses().map((c) => c.id).join('/'));
COURSES.forEach((c) => {
  A(!!c.id && !!c.name, '课程有 id 与名称：' + c.id);
  A(Array.isArray(c.halls), '课程有学堂定义：' + c.id);
  A(Array.isArray(c.curriculum), '课程有课程序列：' + c.id);
  A(!!c.kp && typeof c.kp === 'object', '课程有知识点表：' + c.id);
  A(Array.isArray(c.treTab) && c.treTab.length > 0, '课程有藏书阁 tab 配置：' + c.id);
  A(Array.isArray(c.treTake) && c.treTake.length === c.treTab.length,
    'treTab 与 treTake 等长：' + c.id, c.treTab.length + ' vs ' + c.treTake.length);
});

head('二、零破坏：八字课表与改造前逐条一致');
A(courseOf(C_BAZI).curriculum === CURRICULUM, '八字 curriculum 直接引用原 CURRICULUM（同一对象，不可能漂移）');
A(courseOf(C_BAZI).halls === HALLS, '八字 halls 直接引用原 HALLS');
A(CURRICULUM.length === 36, '八字共 36 课', CURRICULUM.length);
A(HALLS.length === 3, '八字共 3 堂', HALLS.length);
CURRICULUM.forEach((c) => {
  const got = lessonOf(c.id);
  A(got === c, '第 ' + c.id + ' 课 lessonOf 取到同一对象（默认参数）');
  A(lessonOf(c.id, C_BAZI) === c, '第 ' + c.id + ' 课 lessonOf 显式传八字也一致');
});
A(lessonOf(999) === null, '不存在的课返回 null，不抛错');

head('三、零破坏：卷轴知识点与改造前逐条一致');
// 原逻辑：MENG_KP[k] || SHI_KP[k] || []。改造成合并表后，同名 key 的优先级必须仍是 MENG 优先。
const ALL_KP_IDS = Object.keys(MENG_KP).concat(Object.keys(SHI_KP));
const DUP = ALL_KP_IDS.filter((k, i) => ALL_KP_IDS.indexOf(k) !== i);
A(DUP.length === 0, 'MENG_KP 与 SHI_KP 无同名课 id（否则合并会互相覆盖）', [...new Set(DUP)].join(','));
ALL_KP_IDS.forEach((k) => {
  const oldV = MENG_KP[k] || SHI_KP[k] || [];
  const newV = kpOf(Number(k));
  A(newV === oldV, '第 ' + k + ' 课知识点与旧逻辑同一数组', '旧 ' + oldV.length + ' 条 / 新 ' + newV.length + ' 条');
  A(kpCount(Number(k)) === oldV.filter((x) => x.t).length, '第 ' + k + ' 课知识点条数一致');
});
A(kpOf(999).length === 0, '无知识点的课返回空数组');

head('四、零破坏：学堂统计与解锁');
HALLS.forEach((h, hi) => {
  const list = CURRICULUM.filter((c) => c.hall === hi);
  const st0 = hallStat(hi, {});
  A(st0.total === list.length, '第 ' + hi + ' 堂课数统计正确', st0.total + ' vs ' + list.length);
  A(st0.done === 0, '第 ' + hi + ' 堂空进度时已通 0 课');
  const full = {};
  list.forEach((c) => { full[c.id] = 1; });
  A(hallStat(hi, full).done === list.length, '第 ' + hi + ' 堂全通时 done 等于总数');
});
const c1 = CURRICULUM[0], c2 = CURRICULUM[1];
A(unlocked(c1, {}) === true, '第一课默认解锁');
A(unlocked(c2, { 1: 1 }) === true, '前一课通过则解锁（ALL_OPEN 期间恒真）');
A(unlocked(null, {}) === false, '空课不解锁');

head('五、零破坏：评卷与发奖');
const g1 = grade(c1, [true, true, true, true, true], {});
A(g1.allRight && g1.gain === 6, '全对首通：五题各+1、全对再+1 = 6', g1.gain);
const g2 = grade(c1, [true, true, true, true, true], { 1: 1 });
A(g2.allRight && g2.gain === 0, '重刷不计分', g2.gain);
const g3 = grade(c1, [true, false, true, true, true], {});
A(!g3.allRight && g3.gain === 0 && g3.wrong.join(',') === '1', '有错不通关且标出错题位', g3.wrong.join(','));
// 发奖：改造前是硬编码 hall→(tab,take)：蒙学 card/3、识盘 shen/2、断局 nayin/5
const HALL_TAB = ['card', 'shen', 'nayin'], HALL_TAKE = [3, 2, 5];
[0, 1, 2].forEach((hi) => {
  const c = CURRICULUM.filter((x) => x.hall === hi)[0];
  const got = grantTre(c, []);
  const pool = TRE_ITEMS[HALL_TAB[hi]] || [];
  A(got.length === Math.min(HALL_TAKE[hi], pool.length),
    '第 ' + hi + ' 堂发奖件数与旧逻辑一致', got.length + ' vs ' + Math.min(HALL_TAKE[hi], pool.length));
  A(got[0] === pool[0], '第 ' + hi + ' 堂发的是同一个 tab 的第一件（未被拥有时）');
});
const owned = (TRE_ITEMS.card || []).slice(0, 3).map((it) => it.k);
A(grantTre(CURRICULUM[0], owned).every((it) => owned.indexOf(it.k) < 0),
  '发奖跳过已有收集品');

head('六、进度分派：八字走 p.lesson，新课走 p.lessonX');
A(courseOf(C_BAZI).legacy === true, '八字标记为 legacy（进度落 p.lesson）');
A(courseOf(C_LIUREN).legacy === false, '六壬非 legacy（进度落 p.lessonX）');
const P = { lesson: { 1: 1, 2: 1 }, lessonX: { liuren: { 101: 1 } } };
A(progOf(P, C_BAZI) === P.lesson, '八字进度直接是 p.lesson 本体（零拷贝，写入即生效）');
A(progOf(P, C_LIUREN) === P.lessonX.liuren, '六壬进度取自 p.lessonX.liuren');
A(progOf(P) === P.lesson, '缺省 courseId 取八字进度');
A(progOf({}, C_LIUREN).length === undefined || Object.keys(progOf({}, C_LIUREN)).length === 0,
  '空存档取新课进度得空对象，不报错');

const W = {};
setLesson(W, C_BAZI, 3, 1);
A(W.lesson && W.lesson[3] === 1, '写八字进度落在 p.lesson');
A(W.lessonX === undefined || Object.keys(W.lessonX).length === 0, '写八字不污染 p.lessonX');
setLesson(W, C_LIUREN, 101, 1);
A(W.lessonX && W.lessonX.liuren && W.lessonX.liuren[101] === 1, '写六壬进度落在 p.lessonX.liuren');
A(W.lesson[101] === undefined, '写六壬不污染八字进度');
const W2 = {};
setLesson(W2, C_LIUREN, 101, 1);
A(W2.lessonX.liuren[101] === 1, '空存档写新课会自动建壳');
A(lessonDoneCount({ lesson: { 1: 1, 2: 1, 3: 1 } }, C_BAZI) === 3, '八字已通课数统计');
A(lessonDoneCount({ lessonX: { liuren: { 101: 1 } } }, C_LIUREN) === 1, '六壬已通课数统计');

head('七、老存档兼容：ensure 后不丢进度');
const OLD = { done: [], lesson: { 1: 1, 5: 1, 9: 1 } }; // 模拟老存档：只有 lesson，没有 lessonX
const fixed = ensureProg(OLD) || OLD;
A(fixed.lesson && fixed.lesson[5] === 1, '老存档的八字进度原样保留');
A(fixed.lessonX && typeof fixed.lessonX === 'object', '老存档补齐 lessonX 空壳');
A(Object.keys(fixed.lessonX).length === 0, '补齐的是空壳，不伪造任何新课进度');
A(lessonDoneCount(fixed, C_BAZI) === 3, '老存档已通课数仍为 3');

head('八、分页与常量');
A(KP_PER_PAGE === 5, '每页 5 条知识点');
const pages = kpPages(kpOf(1));
A(pages.length > 0, '第 1 课能分页');
A(pages.every((p) => p.length <= KP_PER_PAGE), '每页不超过 5 条');
A(pages.every((p) => p.every((x) => x.t)), '分页后不含孤立的小节标题行');
A(kpPages([]).length === 1 && kpPages([])[0].length === 0, '空知识点返回一页空，不崩');

console.log('\n----------------------------------------');
console.log(bad === 0 ? '课程层验收全绿：' + n + ' 条断言' : '✗ 失败 ' + bad + ' / ' + n + ' 条');
process.exit(bad === 0 ? 0 : 1);
