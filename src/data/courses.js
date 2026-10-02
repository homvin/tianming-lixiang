// 课程注册表 —— 多课程化的单一事实源
// ---------------------------------------------------------------------------
// 【为什么要这个文件】
// 原先 HALLS / CURRICULUM 是全局单例，硬编码八字三堂 36 课，进度 p.lesson 也没有
// 课程维度。加第二门课（六壬）必须先把课程层「多课程化」，否则六壬的课会跟八字的
// 课撞 id、抢进度、串学堂。
//
// 【零破坏约定 · 改这块前务必读】
// 1. 八字课的进度仍然落在存档的 p.lesson（扁平 { 课id: 1 }）—— 这是历史字段，
//    全库 8 处读写都认它，**绝不能改结构**，否则老用户进度全丢。
// 2. 第二门课起，进度落在 p.lessonX[课程id]（同构的扁平对象）。
//    读的时候统一走 logic/lesson.js 的 progOf(prog, courseId)，它会按课程自动分派。
// 3. 所有课程层函数都把 courseId 作为**最后一个可选参数**，默认 'bazi'。
//    所以八字侧的既有调用点一行都不用改 —— 这是向后兼容的关键。
//
// 【加一门新课的三步】
//   ① 在下面 COURSES 里加一条（id / name / halls / curriculum / kp / treTab）
//   ② 课程数据文件自带 HALLS 与 CURRICULUM，在 courses.js 里 import 进来
//   ③ 书院页加个课程切换入口；其余（考选/值房/问师父/师傅）靠 courseId 自动分流

import { HALLS as HALLS_BAZI, CURRICULUM as CURRICULUM_BAZI } from './curriculum.js';
import { MENG_KP, SHI_KP } from './knowledge.js';
import { HALLS_LIUREN, CURRICULUM_LIUREN, LIUREN_KP } from './liuren-course.js';
import { HALLS_DA, CURRICULUM_DA, LIUREN_DA_KP } from './liuren-da-course.js';
// 课程 id 常量移出到 course-ids.js（避免与课程数据文件循环依赖），此处 re-export 保持接口不变
import { C_BAZI, C_LIUREN, DEFAULT_COURSE } from './course-ids.js';
export { C_BAZI, C_LIUREN, DEFAULT_COURSE };

/**
 * 课程表
 * @typedef {Object} Course
 * @property {string} id      课程 id，存档键
 * @property {string} name    课程名（对外展示）
 * @property {string} sub     副标题
 * @property {string} note    书院页顶部的先生口吻（按课程不同）
 * @property {string} master  该课师傅的 key（对应 data/masters.js）
 * @property {string} teacher 该课师傅的对外称呼（值房点拨按钮、当值说明里用）
 * @property {boolean} open   是否上线（false = 书院里不显示，用来占位而不暴露）
 * @property {Array}  halls   学堂数组 [{ n, sub, c, need }]
 * @property {Array}  curriculum 课程序列，元素含 { id, hall, name, aim, src, keys, ask }
 * @property {boolean} needGuest 讲课前要不要先摆一盘客人的命籍（八字识盘/断局堂要，六壬不要）
 * @property {Object} kp      卷轴知识点（按课 id 索引）
 * @property {string[]} treTab  按 hall 下标对应的藏书阁 tab（通关发收集品用）
 * @property {number[]} treTake 按 hall 下标对应的发放件数
 * @property {boolean} legacy  true = 进度落在 p.lesson（仅八字）
 */
const COURSES = [
  {
    id: C_BAZI,
    name: '八字',
    sub: '四柱 · 十神 · 神煞',
    note: '先生说：前面的没学会，后面的先看不懂——按顺序来。',
    master: 'lichunfeng',
    teacher: '李淳风',
    // 值房当值说明里那句「练的是什么」，按课程给（八字读盘 / 六壬读课）
    dutyScope: '日主、旺衰、十神、五行生克',
    open: true,
    legacy: true, // 进度落 p.lesson —— 历史包袱，勿动
    needGuest: true, // 识盘堂 / 断局堂要先摆客人的盘
    halls: HALLS_BAZI,
    curriculum: CURRICULUM_BAZI,
    // 蒙学堂用 MENG_KP，识盘/断局用 SHI_KP。
    // ⚠️ 合并顺序必须是「SHI 在前、MENG 在后」——原逻辑是 `MENG_KP[k] || SHI_KP[k]`，
    // 即同名 key 以 MENG_KP 为准。若反着写，识盘堂知识点会盖掉蒙学堂的。
    kp: Object.assign({}, SHI_KP, MENG_KP),
    treTab: ['card', 'shen', 'nayin'],
    treTake: [3, 2, 5],
  },
  // ------------------------------------------------------------------
  // 六壬：分段落地。先小六壬 12 课（入门），再大六壬 24 课（进阶）。
  // 内容未就绪前先占位（open:false），架构先行，不影响八字侧任何行为。
  {
    id: C_LIUREN,
    name: '六壬',
    sub: '小六壬入门 · 大六壬进阶',
    note: '小六壬十二课：先认六个宫，再学着把课起出来——按顺序来。',
    master: 'shaoyanhe',
    teacher: '邵彦和',
    dutyScope: '月将、四课、三传、课体',
    // 2026-10-01 主人拍板「一起做」：小六壬 12 课随书院课程切换入口一并上线。
    // 大六壬 24 课进来后接在同一门课的第二堂，入口不用再动。
    open: true,
    legacy: false,
    needGuest: false, // 六壬起课不摆命籍
    // 2026-10-01 大六壬堂一（起课堂 8 课）接在同一门课下：小六壬堂 hall 0，起课堂 hall 1。
    // 堂二/堂三（识课堂、断课堂）随课程数据落地后自动长出，本文件不必再改。
    // 只挂已有课的堂：堂二/堂三的课程数据落地后自动长出来，这里不用改
    halls: HALLS_LIUREN.concat(HALLS_DA.filter((h, i) => CURRICULUM_DA.some((c) => c.hall === i + 1))),
    curriculum: CURRICULUM_LIUREN.concat(CURRICULUM_DA),
    // 知识点：小六壬与大六壬按课 id 分区（1–12 / 13–36），互不覆盖
    kp: Object.assign({}, LIUREN_KP, LIUREN_DA_KP),
    treTab: ['card'], // 待定：六壬收集品（课体谱 / 天将谱 / 月将谱）
    treTake: [3],
  },
];

/** 取课程定义；找不到就退回默认课程，绝不返回 null（调用点不必判空） */
export function courseOf(id) {
  const k = id || DEFAULT_COURSE;
  return COURSES.filter((c) => c.id === k)[0] || COURSES[0];
}

/** 已上线的课程（书院据此渲染课程切换） */
export function openCourses() {
  return COURSES.filter((c) => c.open);
}

/** 全部课程 id */
export function courseIds() {
  return COURSES.map((c) => c.id);
}

/** 该课程序列中某 id 的课 */
export function lessonIn(courseId, id) {
  const c = courseOf(courseId);
  return c.curriculum.filter((x) => x.id === Number(id))[0] || null;
}

/** 该课程的卷轴知识点 */
export function kpIn(courseId, id) {
  const c = courseOf(courseId);
  return c.kp[String(id)] || [];
}

export { COURSES };
export default { courseOf, openCourses, courseIds, lessonIn, kpIn, COURSES, C_BAZI, C_LIUREN, DEFAULT_COURSE };
