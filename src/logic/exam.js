/**
 * 考选 · 章节 Boss（纯计算层，零 UI 依赖，Node 可直接跑断言）
 *
 * 出处：《天命长安 · 课程化玩法方案 v2》§三
 *   学本事＝闯关 → 每章通关后开一场「考选」（原「小道下山」改名）
 *   规则：整章混合 20 题 · 答对 80%（16 题）为过 · 不过可重考 · 不阻塞下一章节
 *   产出：额外官声，首次 50 / 二次 20 / 三次起 10（封底）
 *
 * 主人注意：这里只管出题与评卷，不碰存储；存档由 store/progress.js 的 exam 系列接走（也随云同步）。
 */

import { pickQuestions, shuffleA } from './quiz.js';
import { CURRICULUM, HALLS } from '../data/curriculum.js';
import { courseOf, DEFAULT_COURSE } from '../data/courses.js';

/** 每场考选的题量与通过线（80%） */
export const EXAM_N = 20;
export const EXAM_PASS = 16;

/** 官声发放：第几次通过对应第几档，超出取最后一档（封底） */
export const EXAM_CREDIT = [50, 20, 10];

/** 章节 Professor 的一句话说明（包一层 DATA READY 的常量，方便 UI 直接摊表） */
export const EXAM_DESC = [
  '认字十课 · 天干地支阴阳五行',
  '看盘十四课 · 真实排盘上的十神与旺衰',
  '断局十二课 · 用神与相喜忌',
];

/* ⚠️ 多课程化（2026-10-02）：courseId 一律是最后一个可选参数，默认八字——
 * 八字侧既有调用点一行不改，这是零破坏的关键（详见 data/courses.js 顶部约定）。
 * 八字课表就是 courseOf('bazi').curriculum，与 CURRICULUM 同一份，行为逐字不变。 */

/** 该章共几课 */
export function lessonsOf(hall, courseId = DEFAULT_COURSE) {
  return courseOf(courseId).curriculum.filter((c) => c.hall === hall);
}

/** 该章是否全部通关（考选开门条件：不达不给考，但也不卡下一章节） */
export function hallDone(hall, pLesson, courseId = DEFAULT_COURSE) {
  const ls = lessonsOf(hall, courseId);
  if (!ls.length) return false;
  return ls.every((c) => !!(pLesson && pLesson[c.id]));
}

/** 该章已通几课 */
export function hallDoneN(hall, pLesson, courseId = DEFAULT_COURSE) {
  const ls = lessonsOf(hall, courseId);
  return ls.filter((c) => !!(pLesson && pLesson[c.id])).length;
}

/** 第 n 次（1 起）通过能拿多少官声 */
export function creditOf(tryN) {
  const i = Math.max(0, (tryN || 1) - 1);
  return EXAM_CREDIT[Math.min(i, EXAM_CREDIT.length - 1)];
}

/**
 * 出卷：把整章的课按「每课先发 ceil(20/课数) 题」铺开，再跨课洗牌取 20 题。
 * 每次都是整章混合，所以考出来的二十题必定覆盖多个 Lesson，不会偏在某一课上。
 * @returns {null|{hall:number, total:number, pass:number, qs:object[]}} 未通关返回 null
 */
export function mkExam(hall, pLesson, forceOpen = false, courseId = DEFAULT_COURSE) {
  if (!forceOpen && !hallDone(hall, pLesson, courseId)) return null;
  const lessons = lessonsOf(hall, courseId);
  const seen = {};
  const all = [];
  // 每轮每课最多 per 道，轮着抽，不让前几课一股脑占满二十题——这样每一课都能掺进来
  const per = Math.max(2, Math.ceil(EXAM_N / lessons.length));
  for (let round = 0; round < 4 && all.length < EXAM_N; round++) {
    lessons.forEach((c) => {
      let got = 0;
      let r = null;
      try {
        r = pickQuestions(c, per + 2);
      } catch (e) {
        r = null;
      }
      ((r && r.qs) || []).forEach((t) => {
        if (got >= per) return; // 本课本轮额度用完
        if (!t || !t.q || t.ans == null || !Array.isArray(t.opts)) return;
        if (t.opts.indexOf(t.ans) < 0) return;
        if (all.length >= EXAM_N) return;
        const k = t.q + '||' + t.ans;
        if (seen[k]) return; // 跨课、跨轮次都不许重题
        seen[k] = 1;
        got += 1;
        all.push(Object.assign({}, t, { _lid: c.id, _lname: c.name }));
      });
    });
  }
  return { hall: hall, total: EXAM_N, pass: EXAM_PASS, qs: shuffleA(all).slice(0, EXAM_N) };
}

/**
 * 评卷
 * @param {object[]} qs 卷面
 * @param {boolean[]} picks 每题对错
 * @returns {{right:number, total:number, rate:number, passed:boolean, wrong:number[]}}
 */
export function gradeExam(qs, picks) {
  const list = qs || [];
  const res = picks || [];
  let right = 0;
  const wrong = [];
  list.forEach((_, i) => {
    if (res[i]) right += 1;
    else wrong.push(i);
  });
  const total = list.length || EXAM_N;
  return {
    right: right,
    total: total,
    rate: total ? Math.round((right / total) * 100) : 0,
    passed: right >= EXAM_PASS,
    wrong: wrong,
  };
}

/**
 * 三章考选的门口状态（给书院列表用）
 * @param {object} pLesson 已通课程表
 * @param {object} pExams 考选记录 { hallIdx: { tries, passed, best } }
 */
export function examList(pLesson, pExams, forceOpen = false, courseId = DEFAULT_COURSE) {
  const recs = pExams || {};
  const bazi = courseOf(courseId).legacy;   // 八字沿用原 EXAM_DESC 文案，逐字不变
  return courseOf(courseId).halls.map((h, i) => {
    const r = recs[i] || {};
    return {
      hall: i,
      n: h.n,
      sub: h.sub,
      desc: bazi ? (EXAM_DESC[i] || '') : ((h.sub || '') + ' · ' + lessonsOf(i, courseId).length + ' 课混合'),
      total: lessonsOf(i, courseId).length,
      done: hallDoneN(i, pLesson, courseId),
      open: forceOpen || hallDone(i, pLesson, courseId),
      tries: r.tries || 0,
      passed: !!r.passed,
      best: r.best || 0,
    };
  });
}

export default {
  EXAM_N, EXAM_PASS, EXAM_CREDIT, EXAM_DESC,
  lessonsOf, hallDone, hallDoneN, creditOf, mkExam, gradeExam, examList,
};
