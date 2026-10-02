// 课程层：知识点卷轴、解锁判定、评卷通关、藏书阁发放
// 主人注意：与 quiz.js 一样是纯逻辑层，Node 里就能跑断言
//
// 【多课程化 · 2026-10-01】
// 原先 CURRICULUM / HALLS 是全局单例，只能装八字一门课。现改为按 courseId 分派，
// 课程定义在 data/courses.js。**所有函数的 courseId 都是最后一个可选参数，默认八字**，
// 所以八字侧的既有调用点一行都不用改 —— 这是零破坏的关键。
//
// 进度存储的两条路（详见 courses.js 顶部约定）：
//   八字  → p.lesson        （历史字段，8 处引用，结构绝不能动）
//   其余  → p.lessonX[课程id]

import { TRE_ITEMS } from '../data/treasury.js';
import { courseOf, lessonIn, kpIn, DEFAULT_COURSE } from '../data/courses.js';
import { MENG_KP, SHI_KP } from '../data/knowledge.js';
import { CURRICULUM, HALLS } from '../data/curriculum.js';

/** 一页放几条知识点（对应原型的「手机一屏」口径） */
export const KP_PER_PAGE = 5;

/**
 * 取某课程的进度对象（扁平 { 课id: 1 }）
 * 八字走 p.lesson（历史字段），其余走 p.lessonX[courseId]。只读，缺省返回 {}。
 */
export function progOf(prog, courseId) {
  const cid = courseId || DEFAULT_COURSE;
  const p = prog || {};
  if (courseOf(cid).legacy) return p.lesson || {};
  return (p.lessonX && p.lessonX[cid]) || {};
}

/**
 * 写某课程的进度（就地改 prog，由调用方负责 saveProg）
 * @param {Object} prog 存档
 * @param {string} courseId
 * @param {number|string} id 课 id
 * @param {*} v 一般为 1
 */
export function setLesson(prog, courseId, id, v) {
  const cid = courseId || DEFAULT_COURSE;
  if (courseOf(cid).legacy) {
    if (!prog.lesson || typeof prog.lesson !== 'object') prog.lesson = {};
    prog.lesson[id] = v;
    return prog;
  }
  if (!prog.lessonX || typeof prog.lessonX !== 'object') prog.lessonX = {};
  if (!prog.lessonX[cid] || typeof prog.lessonX[cid] !== 'object') prog.lessonX[cid] = {};
  prog.lessonX[cid][id] = v;
  return prog;
}

/** 某课程已通几课（跨课程统计用） */
export function lessonDoneCount(prog, courseId) {
  return Object.keys(progOf(prog, courseId)).length;
}

export function lessonOf(id, courseId) {
  return lessonIn(courseId || DEFAULT_COURSE, id);
}

/** 该课的卷轴知识点；25 课以后（断局堂）没有卷轴，只有下场断局 */
export function kpOf(id, courseId) {
  const cid = courseId || DEFAULT_COURSE;
  // 八字沿用原优先级（MENG 优先于 SHI），保证与改造前逐字一致
  if (courseOf(cid).legacy) {
    const k = String(id);
    return MENG_KP[k] || SHI_KP[k] || [];
  }
  return kpIn(cid, id);
}

export function kpCount(id, courseId) {
  return kpOf(id, courseId).filter((x) => x.t).length;
}

/** 卷轴分页：按条切分，小节标题不单独占一页（会黏在下一组正文前面） */
export function kpPages(items, perPage) {
  const per = perPage || KP_PER_PAGE;
  const flat = [];
  let pendingTitle = null;
  (items || []).forEach((it) => {
    if (it.sec) {
      pendingTitle = it.sec;
      return;
    }
    flat.push({ t: it.t, s: it.s, sec: pendingTitle });
    pendingTitle = null;
  });
  const pages = [];
  for (let i = 0; i < flat.length; i += per) pages.push(flat.slice(i, i + per));
  return pages.length ? pages : [[]];
}

/** 该学堂共几课、已通几课 */
export function hallStat(hall, progLesson, courseId) {
  const cid = courseId || DEFAULT_COURSE;
  const list = courseOf(cid).curriculum.filter((c) => c.hall === hall);
  const done = list.filter((c) => progLesson && progLesson[c.id]).length;
  return { total: list.length, done, locked: done < list.length && !list.some((c) => c.id === 1) };
}

/** 测试期全开开关（2026-09-29 主人指示：三十六课全部打开，便于直测出师试与值房当班；
 *  转正时改回 false 即恢复「前一课通过才解锁」的次第门，别处不用动） */
// 2026-10-02 20:45 阿达：主人准备提审小程序，按正式口径关闭此开关
// （三十六课恢复「前一课通过才解锁」的次第门，出师试资格恢复）。
export const ALL_OPEN = false;

/** 解锁：第一课永远可学，其余要前一课通过（ALL_OPEN 期间全部开放） */
export function unlocked(c, progLesson, courseId) {
  if (!c) return false;
  if (ALL_OPEN) return true;
  // 六壬等新课：每门课的第一课都从自己的最小 id 起算，不跟八字串
  if (courseId && courseId !== DEFAULT_COURSE) {
    const first = courseOf(courseId).curriculum.map((x) => x.id).sort((a, b) => a - b)[0];
    if (c.id === first) return true;
    return !!(progLesson && progLesson[c.id - 1]);
  }
  if (c.id === 1) return true;
  return !!(progLesson && progLesson[c.id - 1]);
}

/**
 * 评卷：全对才通过
 * @returns {{allRight:boolean, firstTime:boolean, gain:number, wrong:number[]}}
 */
export function grade(c, res, progLesson) {
  const firstTime = !(progLesson && progLesson[c.id]);
  const allRight = res.length > 0 && res.every(Boolean);
  const wrong = [];
  res.forEach((r, i) => {
    if (!r) wrong.push(i);
  });
  // 五题各 +1，全对再 +1；重刷不计
  const gain = allRight ? (firstTime ? res.length + 1 : 0) : 0;
  return { allRight, firstTime, gain, wrong };
}

/** 通过课后发放藏书阁：按课程配置的 tab / 件数发 */
export function grantTre(c, ownedKeys, courseId) {
  if (!c) return [];
  const co = courseOf(courseId || DEFAULT_COURSE);
  const hi = Number(c.hall) || 0;
  const tab = co.treTab[hi] || co.treTab[0];
  const take = co.treTake[hi] || co.treTake[0] || 1;
  const pool = (TRE_ITEMS[tab] || []).filter((it) => (ownedKeys || []).indexOf(it.k) < 0);
  return pool.slice(0, take);
}

export { HALLS, CURRICULUM };
export default {
  lessonOf, kpOf, kpCount, kpPages, hallStat, unlocked, grade, grantTre,
  progOf, setLesson, lessonDoneCount, HALLS, KP_PER_PAGE,
};
