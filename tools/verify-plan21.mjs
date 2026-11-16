// 二十一日 · 养成计划 验收（2026-10-04）
// 跑法：node tools/verify-plan21.mjs
//
// 管的是主人 2026-10-04 拍板的三件事：
//   ① 二十一日 = 日课的新主体（四课 / 随时课**撤下入口、代码一行不删**）
//   ② 21 条任务全部来自素材，不借四课池、不借随时课池
//   ③ 起居注改造成二十一日的账本
//
// 三条最容易悄悄坏掉的口径，断言务必钉死：
//   · 一天三件、做成两件 = 达成（只做主线不算）；
//   · 补卡**不发官声、不给灵泉**（否则补卡就是刷分口子）；
//   · 本层**不写** tdca_course / tdca_anytime（老用户此前打过的卡不抹、也不混进来）。

import { readFileSync } from 'node:fs';
import {
  PLAN_TASKS, PLAN_TOTAL, PLAN_PER_DAY, PLAN_PASS, PLAN_STAGES, GANGS, PLAN_COLS,
  PLAN_MEND_FREE, PLAN_MEND_MAX, PLAN_MEND_COST, PLAN_BREAK_AT,
  PLAN_REP, PLAN_REP_CAP, PLAN_SPRING_PER, PLAN_SPRING_DAY_CAP, PLAN_SPRING_STAGE,
  PLAN_BADGE, PLAN_MINI_FALLBACK, PLAN_DISCLAIMER,
  PLAN_TEST_OPEN, PLAN_REVIEW_DAYS, PLAN_REVIEW_ASK,
  PLAN_STUDY_DAYS, PLAN_GO_ROUTES, PLAN_DAY_WORDS,
} from '../src/data/plan21.js';
import {
  stageIndexOf, taskOf, keyTask, tasksOfDay, isReviewDay, isStudyDay, dayCard, todayIndexOf, doneSetOf,
  missedOf, curDayOf, isBroken, progressOf, repForDay, springForDay,
  gangStatOf, gangWordOf, planSummary, planCellLevel, daySeed, dayWordOf,
} from '../src/logic/plan21.js';
import { makeScan } from './_ban.mjs';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }
const scan = makeScan(A);
const rd = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

/** 第 i 天 = 2026-10-01 + i（跨月也对） */
const DAY = (i) => new Date(Date.UTC(2026, 9, 1) + Number(i) * 86400000).toISOString().slice(0, 10);
const sig = (list) => list.map((a) => a.t).join('/');

/* ---------- 壹 · 任务表结构 ---------- */
// ⚠️ 2026-10-04 主人令：严格按素材 —— 21 天 × 三列（养生 / 养心 / 养行）= 63 条，逐格照抄。
head('壹 · 任务表（21 天 × 三列 = 63 条，逐条验结构）');
A(PLAN_TASKS.length === PLAN_TOTAL * PLAN_PER_DAY, '任务 63 条', PLAN_TASKS.length);
const GK = GANGS.map((g) => g.key);
const COL_GANG = {};
PLAN_COLS.forEach((c) => { COL_GANG[c.col] = c.gang; });
const KS = new Set();
PLAN_TASKS.forEach((t, i) => {
  const tag = '第' + t.d + '天·第' + t.col + '列';
  A(t.d >= 1 && t.d <= PLAN_TOTAL, tag + ' 天序号合法', t.d);
  A([1, 2, 3].indexOf(t.col) >= 0, tag + ' 列号合法', t.col);
  A(t.k === t.d * 10 + t.col, tag + ' 唯一键 = d*10+col', t.k);
  A(!KS.has(t.k), tag + ' 唯一键不重复', t.k);
  KS.add(t.k);
  A(!!t.t && !!t.mini && !!t.hint, tag + ' 标题/最小版/提示齐备');
  A(t.gang === COL_GANG[t.col], tag + ' 纲与列一一对应', t.gang + '/' + COL_GANG[t.col]);
  A(GK.indexOf(t.gang) >= 0, tag + ' 纲在三纲之内', t.gang);
  A(['易', '中', '难'].indexOf(t.hard) >= 0, tag + ' 难度标记合法', t.hard);
  A(['action', 'timer', 'link'].indexOf(t.kind) >= 0, tag + ' 形态合法', t.kind);
  if (t.kind === 'timer') A(Number(t.min) > 0, tag + ' 计时任务有分钟数', t.min);
  else if (t.kind === 'link') A(!!t.go && !!t.gobtn, tag + ' 跳转任务有去处与按钮字', t.go + '|' + t.gobtn);
  else A(Number(t.hold) > 0, tag + ' 起身任务有秒数', t.hold);
  // ⚠️ 只有学习格才允许带跳转：别让别的格长出按钮来
  if (t.kind !== 'link') A(!t.go && !t.gobtn, tag + ' 非跳转任务不带 go', t.go);
  // 出处纪律：有原句就必须有出处；没把握的一律**双双留空**，绝不硬编古籍原句
  A(!!t.quote === !!t.src, tag + ' 原句与出处同有同无', t.quote + '|' + t.src);
  scan(tag, t.t + t.mini + t.hint + t.quote + (t.bai || '') + (t.src || ''));
});
// 63 条标题两两不同（素材没有重复格）
A(new Set(PLAN_TASKS.map((t) => t.t)).size === 63, '63 条动作两两不同',
  new Set(PLAN_TASKS.map((t) => t.t)).size);
// 唯一键反查
A(keyTask(11) && keyTask(11).t === PLAN_TASKS[0].t, 'keyTask 能反查任务');
A(keyTask(999) === null, 'keyTask 越界返回 null');

head('壹·二 · 三阶段（素材三周）');
PLAN_STAGES.forEach((s, i) => {
  A(s.to - s.from + 1 === 7, s.name + ' 阶段 7 天', s.from + '-' + s.to);
  A(s.i === i, s.name + ' 下标连续', s.i);
  const inStage = PLAN_TASKS.filter((t) => t.d >= s.from && t.d <= s.to);
  A(inStage.length === 21, s.name + ' 恰好 21 条（7 天 × 3 列）', inStage.length);
  inStage.forEach((t) => A(stageIndexOf(t.d) === i, '第' + t.d + '天归属 ' + s.name));
});
A(PLAN_STAGES[0].from === 1 && PLAN_STAGES[2].to === 21, '三阶段覆盖 1–21');

head('壹·三 · 难度曲线（开局要必胜，难的都在后面）');
[1, 2, 3].forEach((d) => {
  tasksOfDay(d).forEach((t) => A(t.hard === '易', '第 ' + d + ' 天三件都是易', t.t + ':' + t.hard));
});
const hardDays = PLAN_TASKS.filter((t) => t.hard === '难').map((t) => t.d);
A(hardDays.length > 0, '有难度的格子', hardDays.length);
A(Math.min.apply(null, hardDays) >= 8, '难的不出现在第一周', Math.min.apply(null, hardDays));
const w1 = PLAN_TASKS.filter((t) => t.d <= 7);
const w3 = PLAN_TASKS.filter((t) => t.d >= 15);
const avg = (a) => a.reduce((s, t) => s + ({ 易: 1, 中: 2, 难: 3 }[t.hard] || 0), 0) / a.length;
A(avg(w3) > avg(w1), '第三周平均难度高于第一周', avg(w1).toFixed(2) + ' → ' + avg(w3).toFixed(2));

head('壹·四 · 不借四课的池子');
const P21_SRC = rd('src/data/plan21.js');
// ⚠️ 只查 import 语句：注释里提到 daycourse 是说明「为什么不共用」，不算引用
A(!/from ['"].*daycourse/.test(P21_SRC), '数据层不 import daycourse（四课）');
A(!/from ['"].*daycourse/.test(rd('src/logic/plan21.js').slice(0, 0) + P21_SRC), '数据层不引用四课');
const LOGIC21 = rd('src/logic/plan21.js');
A(/dayGap/.test(LOGIC21) && !/COURSES|ANYTIME|punch\b/.test(LOGIC21.replace(/course-clock/g, '')),
  '逻辑层只借 dayGap，不碰四课的课程表与打卡');
const DAYCOURSE = rd('src/data/daycourse.js');
PLAN_TASKS.forEach((t) => {
  A(DAYCOURSE.indexOf(t.t) < 0, '「' + t.t + '」不是四课/随时课里的动作');
});

/* ---------- 贰 · 每日三件 ---------- */
head('贰 · 每日三件（素材那一行三格，三格平权）');
[1, 5, 8, 14, 20, 21].forEach((d) => {
  const c = dayCard(d, DAY(0));
  const tag = '第' + d + '天';
  A(!!c && c.items.length === PLAN_PER_DAY, tag + ' 摆出三件', c && c.items.length);
  A(c.items.every((x) => x.d === d), tag + ' 三件都是这一天的格子');
  A(c.items.map((x) => x.col).join(',') === '1,2,3', tag + ' 列序是养生/养心/养行',
    c.items.map((x) => x.col).join(','));
  A(c.items.map((x) => x.gang).join(',') === '养生,养心,养行', tag + ' 三纲各一件',
    c.items.map((x) => x.gang).join(','));
  A(new Set(c.items.map((x) => x.k)).size === 3, tag + ' 三件不重复');
  A(sig(dayCard(d, DAY(0)).items) === sig(c.items), tag + ' 同一天摆出的三件稳定');
  A(sig(dayCard(d, DAY(9)).items) === sig(c.items), tag + ' 换一天摆出的仍是这三件（不再轮换）');
});
// 天天三件，21 天全覆盖
for (let d = 1; d <= PLAN_TOTAL; d++) {
  const c = dayCard(d, DAY(0));
  A(!!c && c.items.length === 3, '第' + d + '天有三件', c && c.items.length);
}
A(dayCard(0) === null && dayCard(22) === null, '越界返回 null');

head('贰·二 · 复盘日（第 7 / 14 / 21 天）');
A(PLAN_REVIEW_DAYS.join(',') === '7,14,21', '复盘日是 7/14/21', PLAN_REVIEW_DAYS.join(','));
[7, 14, 21].forEach((d) => {
  A(isReviewDay(d), '第 ' + d + ' 天是复盘日');
  A(dayCard(d).review === true, '第 ' + d + ' 天的卡带复盘标记');
});
[1, 6, 8, 13, 15, 20].forEach((d) => {
  A(!isReviewDay(d), '第 ' + d + ' 天不是复盘日');
  A(dayCard(d).review === false, '第 ' + d + ' 天的卡不带复盘');
});
A(PLAN_REVIEW_ASK.length === 3, '三周各一句复盘提问', PLAN_REVIEW_ASK.length);
A(PLAN_REVIEW_ASK.every((s) => !!s && s.length > 4), '三句提问都有内容');
A(daySeed('2026-10-02') - daySeed('2026-10-01') === 1, '日期种子逐日 +1');

/* ---------- 叁 · 达成线与结算 ---------- */
head('叁 · 达成线');
A(PLAN_PASS === 2, '做成两件 = 达成', PLAN_PASS);
A(PLAN_PER_DAY === 3, '一天三件', PLAN_PER_DAY);
A(PLAN_PASS < PLAN_PER_DAY, '达成线低于三件（60% 就算赢）');

head('叁·二 · 灵泉（按增量给，当日封顶 3）');
A(springForDay(1, 1) === PLAN_SPRING_PER, '做成一件 +1', springForDay(1, 1));
A(springForDay(1, 2) === 2 * PLAN_SPRING_PER, '做成两件 +2', springForDay(1, 2));
A(springForDay(1, 3) === PLAN_SPRING_DAY_CAP, '做成三件 +3（封顶）', springForDay(1, 3));
A(springForDay(1, 9) === PLAN_SPRING_DAY_CAP, '超过三件仍封顶', springForDay(1, 9));
A(springForDay(7, 2) === 2 + PLAN_SPRING_STAGE, '阶段完成额外 +2', springForDay(7, 2));
A(springForDay(14, 3) === 3 + PLAN_SPRING_STAGE, '第 14 天三件全做 +5', springForDay(14, 3));
A(springForDay(8, 2) === 2, '非阶段日不给阶段奖励', springForDay(8, 2));

head('叁·三 · 官声（封顶 127，重开不再发，补卡不发）');
const S0 = { start: DAY(0), rec: {}, mended: [], mends: 3, paidMends: 0, round: 1, fin: false };
A(repForDay(S0, 1, false) === PLAN_REP.day, '普通一天 +2', repForDay(S0, 1, false));
A(repForDay(S0, 7, false) === PLAN_REP.day + PLAN_REP.stage, '第 7 天 +2+15', repForDay(S0, 7, false));
A(repForDay(S0, 14, false) === PLAN_REP.day + PLAN_REP.stage, '第 14 天 +2+15', repForDay(S0, 14, false));
A(repForDay(S0, 21, false) === PLAN_REP.day + PLAN_REP.stage + PLAN_REP.fin, '第 21 天 +2+15+40',
  repForDay(S0, 21, false));
A(repForDay(S0, 1, true) === 0, '补卡不发官声', repForDay(S0, 1, true));
const S_DONE = Object.assign({}, S0, { rec: { [DAY(0)]: { d: 1, n: 2 } } });
A(repForDay(S_DONE, 1, false) === 0, '同一格不重复发', repForDay(S_DONE, 1, false));
const S_R2 = Object.assign({}, S0, { round: 2 });
A(repForDay(S_R2, 21, false) === 0, '重开后不再发官声', repForDay(S_R2, 21, false));
A(PLAN_REP_CAP === 127, '官声封顶 127', PLAN_REP_CAP);
let total = 0;
for (let d = 1; d <= 21; d++) total += repForDay(S0, d, false);
A(total === PLAN_REP_CAP, '逐天累加正好等于封顶', total);

/* ---------- 肆 · 进度与补卡 ---------- */
head('肆 · 进度推进（按日历天，一天一格）');
const mk = (start, rec, mended, extra) => Object.assign(
  { start: start, rec: rec || {}, mended: mended || [], mends: PLAN_MEND_FREE, paidMends: 0, round: 1, fin: false },
  extra || {},
);
A(todayIndexOf(mk(DAY(0)), DAY(0)) === 1, '开课当天是第 1 天');
A(todayIndexOf(mk(DAY(0)), DAY(6)) === 7, '第七天是第 7 天', todayIndexOf(mk(DAY(0)), DAY(6)));
A(todayIndexOf(mk(DAY(0)), DAY(40)) === 21, '超过 21 天封顶在 21', todayIndexOf(mk(DAY(0)), DAY(40)));

const S1 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 2 } });
A(curDayOf(S1, DAY(1)) === 2, '第二天该做第 2 天', curDayOf(S1, DAY(1)));
A(missedOf(S1, DAY(1)).length === 0, '没落下就没有要补的');
A(isBroken(S1, DAY(1)) === false, '没落下不算中止');

const S2 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 2 } });
A(missedOf(S2, DAY(3)).join(',') === '2,3', '第四天回头看，落了第 2、3 天', missedOf(S2, DAY(3)).join(','));
A(curDayOf(S2, DAY(3)) === 2, '当前该补第 2 天', curDayOf(S2, DAY(3)));
A(isBroken(S2, DAY(3)) === false, '落两天还没中止');
A(missedOf(S2, DAY(4)).length === 3, '落三天', missedOf(S2, DAY(4)).length);
A(isBroken(S2, DAY(4)) === true, '连断三天 → 中止（可重开）');
A(isBroken(S2, DAY(4)) === (missedOf(S2, DAY(4)).length >= PLAN_BREAK_AT), '中止判定与门槛一致');

const S3 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 2 } }, [2, 3]);
A(missedOf(S3, DAY(3)).length === 0, '补上之后就没有落下的了');
A(Object.keys(doneSetOf(S3)).length === 3, '补的格子也算达成天数', Object.keys(doneSetOf(S3)).length);
A(doneSetOf(S3)[2].mend === true, '补的格子带补卡标记');

head('肆·一·五 · 只做一件不算达成（但件数照记）');
const S_HALF = mk(DAY(0), { [DAY(0)]: { d: 1, n: 1, items: [11] } });
A(Object.keys(doneSetOf(S_HALF)).length === 0, '只做一件 → 不算达成');
A(progressOf(S_HALF, DAY(1)).doneN === 0, '进度条不跳', progressOf(S_HALF, DAY(1)).doneN);
A(curDayOf(S_HALF, DAY(1)) === 1, '第二天仍在做第 1 天', curDayOf(S_HALF, DAY(1)));
const smh = planSummary(S_HALF);
A(smh.days === 0, '累计天数 0', smh.days);
A(smh.items === 1, '做过的那 1 件仍记在账上', smh.items);
A(smh.full === 0, '不算三件全做');
const S_FULL1 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 3, items: [11, 12, 13] } });
A(Object.keys(doneSetOf(S_FULL1)).length === 1, '做成两件以上 → 算达成');
A(planSummary(S_FULL1).full === 1, '三件全做记 1 天', planSummary(S_FULL1).full);

head('肆·二 · 补卡口径');
A(PLAN_MEND_FREE === 3, '免费补 3 次', PLAN_MEND_FREE);
A(PLAN_MEND_MAX === 3, '之后最多再补 3 次', PLAN_MEND_MAX);
A(PLAN_MEND_COST === 10, '补一次 10 官声', PLAN_MEND_COST);

head('肆·三 · 进度总览');
const P1 = progressOf(S2, DAY(3));
A(P1.doneN === 1, '已达成 1 天', P1.doneN);
A(P1.pct === Math.round((1 / 21) * 100), '百分比按 21 天算', P1.pct);
A(P1.stageDone.length === 3, '三阶段都有进度');
A(P1.stageDone[0].total === 7, '每阶段 7 格', P1.stageDone[0].total);
const P_ALL = progressOf(
  mk(DAY(0), Object.fromEntries(Array.from({ length: 21 }, (_, i) => [DAY(i), { d: i + 1, n: 2 }]))), DAY(20),
);
A(P_ALL.finished === true, '21 格全达成 = 通关');
A(P_ALL.doneN === 21, '通关时达成 21 天');
A(progressOf(mk(DAY(0)), DAY(0)).finished === false, '刚开课不算通关');
A(progressOf(null, DAY(0)).doneN === 0, 'state 传 null 不崩');

/* ---------- 伍 · 三纲统计 ---------- */
head('伍 · 三纲统计（行为统计：养生 / 养心 / 养行 各做成多少件）');
/** 造一份「21 天每天做成第 1、2 列」的档（items 存唯一键 k） */
const mkAll = (cols) => mk(DAY(0), Object.fromEntries(
  Array.from({ length: 21 }, (_, i) => [DAY(i), {
    d: i + 1, n: cols.length, items: cols.map((c) => (i + 1) * 10 + c),
  }]),
));
const S_ALL = mkAll([1, 2]);
const gs = gangStatOf(S_ALL);
A(gs.length === GANGS.length, '三纲都在', gs.length);
A(gs.reduce((a, b) => a + b.n, 0) === 42, '三纲件数合计 = 42（21 天 × 2 件）',
  gs.reduce((a, b) => a + b.n, 0));
for (let i = 1; i < gs.length; i++) A(gs[i - 1].n >= gs[i].n, '按做得多少降序', gs.map((x) => x.key + x.n).join(','));
A(gs.find((g) => g.key === '养生').n === 21, '做成第 1 列 → 养生记 21 件',
  gs.find((g) => g.key === '养生').n);
A(gs.find((g) => g.key === '养心').n === 21, '做成第 2 列 → 养心记 21 件',
  gs.find((g) => g.key === '养心').n);
A(gs.find((g) => g.key === '养行').n === 0, '没做第 3 列 → 养行 0 件',
  gs.find((g) => g.key === '养行').n);
// 三件全做的档：三纲各 21
const gs3 = gangStatOf(mkAll([1, 2, 3]));
A(gs3.every((g) => g.n === 21), '三件全做时三纲各 21', gs3.map((x) => x.key + x.n).join(','));
// ⚠️ 老档没有 items 字段（旧版只记件数）也不能崩
A(gangStatOf(mk(DAY(0), { [DAY(0)]: { d: 1, n: 2 } })).length === GANGS.length, '老档无 items 不崩');
const w = gangWordOf(S_ALL);
A(/这二十一日/.test(w), '通关小结有话', w);
A(!/命|运|注定/.test(w), '小结不夹带命理判断', w);
A(gangWordOf(mk(DAY(0))) === '', '没达成时小结为空');

/* ---------- 陆 · 起居注口径 ---------- */
head('陆 · 起居注（二十一日的账本）');
const sm = planSummary(S_ALL);
A(sm.days === 21, '达成天数 21', sm.days);
A(sm.items === 42, '21 天每天两件 = 42 件', sm.items);
A(sm.full === 0, '都没做到三件 → 三全 0 天', sm.full);
const sm3 = planSummary(
  mk(DAY(0), Object.fromEntries(Array.from({ length: 21 }, (_, i) => [DAY(i), { d: i + 1, n: 3 }]))),
);
A(sm3.items === 63, '三件全做满 = 63 件', sm3.items);
A(sm3.full === 21, '三全 21 天', sm3.full);
A(planCellLevel(0) === 0, '日历格 0 件 → 档 0');
A(planCellLevel(1) === 1, '1 件 → 档 1');
A(planCellLevel(2) === 2, '2 件 → 档 2（达成）');
A(planCellLevel(3) === 3, '3 件 → 档 3');
A(planCellLevel(9) === 3, '超出仍封顶 3');
A(planSummary(null).days === 0, 'state 传 null 不崩');

/* ---------- 柒 · 接线（读源码文本断言） ---------- */
head('柒 · 接线与零破坏');
const STORE = rd('src/store/plan21.js');
const PROG = rd('src/store/progress.js');
const SYNC = rd('src/store/sync.js');
const HOME = rd('src/pages/home/home.vue');
const COURSE = rd('src/pkg-school/pages/course/course.vue');
const JOURNAL = rd('src/pkg-school/pages/journal/journal.vue');
const PANE = rd('src/components/plan21-pane/plan21-pane.vue');
const PAGES = rd('src/pages.json');

A(/tdca_plan21/.test(STORE) || /load\('plan21'/.test(STORE), '存档层用 plan21 键');
A(/plan21:\s*'tdca_plan21'/.test(PROG), "progress 的 KEY 表登记了 plan21 → tdca_plan21");
A(/tdca_plan21/.test(SYNC), '云同步白名单加了 tdca_plan21（否则换设备丢进度）');
A(/save\('plan21'/.test(STORE), '存档走 progress 的 save（不会落到物理键 plan21 上）');

// ⚠️ 零破坏：本层绝不写四课 / 随时课的键（注释里提到键名是说明用途，故按「带引号的字符串常量」查）
A(!/['"]tdca_course['"]/.test(STORE), '二十一日不写 tdca_course（老日课的账不混进来）');
A(!/['"]tdca_anytime['"]/.test(STORE), '二十一日不写 tdca_anytime');
A(!/punchCourse|anytimeDone/.test(STORE), '二十一日不调用四课 / 随时课的打卡函数');
A(/tdca_notes/.test(STORE), '灵泉仍走 tdca_notes（与四课同一口子）');

// 2026-11-16 主人拍板「先把二十一日隐藏」：两道门由单一开关收起，代码一行不删、翻回 false 即恢复。
const CM = rd('src/data/copy-mode.js');
A(/export const PLAN21_HIDDEN = true/.test(CM), '显示层单一开关 PLAN21_HIDDEN 置为隐藏态（恢复只翻这一处）');
A(/plan21-pane/.test(HOME) && /二十一日/.test(HOME), '府邸源码仍留「二十一日」面板与代码（隐藏非删除）');
A(/shownTabs/.test(HOME) && /t\.key !== 'course'/.test(HOME), '府邸底部格经 shownTabs 过滤收起（flex 自动铺满）');
A(!/<course-pane/.test(HOME), '府邸不再挂 course-pane（四课入口撤下）');
A(/plan21-pane/.test(COURSE) && /这一块先收着/.test(COURSE), '独立页源码仍留面板、隐藏时显示中性兜底卡');
A(/PLAN21_HIDDEN/.test(COURSE) && /backHome/.test(COURSE), '独立页读同一开关且有「回府邸」出口');
A(/planProgress|planTotal|planRecentDays/.test(JOURNAL), '起居注读二十一日的账');
A(/doneSetOf|gangStatOf/.test(JOURNAL), '起居注有二十一日的册与三纲');
A(/二 十 一 日/.test(PAGES), 'pages.json 标题已改');

head('柒·二 · 返回键口径（2026-10-04 主人定：H5 返回键一律返回上一页，浮层不算一页）');
A(/onBackPress/.test(HOME) && /ref="plan21"/.test(HOME), '府邸挂 onBackPress 并持有面板 ref');
A(/onBackPress/.test(COURSE), '独立日课页也挂 onBackPress');
A(/backClose/.test(PANE), '面板有 backClose（返回键的兜）');
A(/closeNote\(\); return true/.test(PANE), '知时帖开着时返回键先收帖');
A(/showModal/.test(PANE) && /先走/.test(PANE), '计时在走时先问一句，不默默丢掉时间');
A(/return false/.test(PANE), '没有浮层时放行（走 uni 默认返回上一页）');
const CPANE = rd('src/components/course-pane/course-pane.vue');
A(/backClose/.test(CPANE), '旧四课面板留了同口径的 backClose（撤入口留代码，行为一致）');

head('柒·三 · 严格按素材（2026-10-04 主人令：照抄三张周表，不重排、不加减）');

// 三纲分布：素材一天三格 → 三纲各 21
const gangN = {};
PLAN_TASKS.forEach((t) => { gangN[t.gang] = (gangN[t.gang] || 0) + 1; });
A(gangN['养生'] === 21, '养生 21 条（每天一格）', gangN['养生']);
A(gangN['养心'] === 21, '养心 21 条', gangN['养心']);
A(gangN['养行'] === 21, '养行 21 条', gangN['养行']);
A(Object.keys(gangN).reduce((a, k) => a + gangN[k], 0) === 63, '三纲合计 63');

// 每天三格的标题对账。
// ⚠️ 养行列的 6 天（4/9/12/16/18/21）已按主人 10-04 令换成「学本事」，下面第三列就是**改后**的标题；
//    其余 15 天仍是素材原文逐字。改任务时这张表是第一道闸。
const RAW = [
  ['起床后喝一杯温水', '深呼吸3次再开始', '站起来伸个懒腰'],
  ['比平时早睡15分钟', '写下1件顺利的事', '走5分钟路'],
  ['上午吃一份水果', '对自己说“不急”', '整理手边1分钟'],
  ['睡前泡脚5分钟', '安静待2分钟', '翻开书院，上一课'],        // 学①
  ['上下午各喝1杯水', '写3件感恩的事', '缓步走10分钟'],
  ['睡前30分钟放下手机', '闭眼发呆5分钟', '爬楼梯代替电梯'],
  ['泡一杯养生茶', '给自己一个拥抱', '拉伸5分钟'],
  ['喝养生茶（枸杞/菊花）', '写一段情绪日记', '快走15分钟'],
  ['按揉合谷穴', '做一次4-7-8呼吸法', '把上一课再看一遍'],      // 学②
  ['晚餐七分饱', '列出3件放下的事', '站立20分钟'],
  ['11点前入睡', '吃饭时专心吃一口', '缓步走20分钟'],
  ['早餐喝杂粮粥', '对镜子微笑1分钟', '抄一句今天学到的'],      // 学③
  ['晒太阳15分钟', '写一句自我肯定', '做15分钟家务'],
  ['睡前泡脚15分钟', '睡前冥想10分钟', '做20个开合跳'],
  ['早睡+早起15分钟', '写给三个月后的自己', '晨练20分钟'],
  ['一天喝够8杯水', '睡前感恩3件事', '学一课，答完课后的问'],   // 学④
  ['午餐加彩虹蔬菜', '断网1小时', '做瑜伽/八段锦'],
  ['睡前不玩手机', '自我对话5分钟', '问师父一个问题'],          // 学⑤
  ['晚餐轻断食', '写情绪释放清单', '爬山/长走'],
  ['全身拉伸', '睡前冥想15分钟', '整理房间'],
  ['制定长期养生计划', '写21天总结', '定下下个月的学程'],       // 学⑥
];
RAW.forEach((row, i) => {
  const d = i + 1;
  const items = tasksOfDay(d);
  A(items.length === 3, '第' + d + '天三格', items.length);
  row.forEach((word, j) => {
    A(items[j] && items[j].t === word, '第' + d + '天第' + (j + 1) + '格 = 「' + word + '」',
      items[j] ? items[j].t : '(缺)');
  });
});

// 两处合规改字（禁用单字 / 佛家语），不能误写回原词
A(!JSON.stringify(PLAN_TASKS).includes('散步'), '全表无禁用单字（步行动作写「缓步走」）');
A(!JSON.stringify(PLAN_TASKS).includes('正念'), '不用「正念」（改「专心」）');
// 素材那两处静坐类动作保留原词
A(/睡前冥想10分钟/.test(tasksOfDay(14)[1].t), '第 14 天养心 = 素材原词');
A(/睡前冥想15分钟/.test(tasksOfDay(20)[1].t), '第 20 天养心 = 素材原词');

head('柒·三 · 养行接「学本事」（主人 2026-10-04 令：接上学，但别整列都是课）');

// 学习格 = 带 tag「学」的那几格
const ST = PLAN_TASKS.filter((t) => t.tag === '学');
A(ST.length === 6, '学习格 6 天（三周递进 1+2+3）', ST.length);
A(ST.every((t) => t.col === 3 && t.gang === '养行'), '学习格只在养行列，养生养心不动',
  ST.map((t) => t.col).join(','));
// ⚠️ 别整列都是课：养行 21 格里还有 15 天是素材原动作
const XING = PLAN_TASKS.filter((t) => t.col === 3);
A(XING.length === 21, '养行 21 格', XING.length);
A(XING.filter((t) => !t.tag).length === 15, '养行里 15 天仍是素材原动作', XING.filter((t) => !t.tag).length);
A(ST.length / XING.length < 0.5, '学习格不到养行的一半（不是整列上课）', ST.length + '/' + XING.length);
// 三周递进：第一周 1 天、第二周 2 天、第三周 3 天
PLAN_STAGES.forEach((s, i) => {
  const c = ST.filter((t) => t.d >= s.from && t.d <= s.to).length;
  A(c === i + 1, s.name + ' 有 ' + (i + 1) + ' 个学习格', c);
});
// 天序号与 isStudyDay 一致（页面/统计都靠它认）
A(ST.map((t) => t.d).sort((a, b) => a - b).join(',') === PLAN_STUDY_DAYS.slice().sort((a, b) => a - b).join(','),
  'PLAN_STUDY_DAYS 与实际学习格一致', PLAN_STUDY_DAYS.join(','));
// ⚠️ isStudyDay 判的是「这一天的**养行格**是不是接学本事」，只拿养行列对，别拿三列一起比
XING.forEach((t) => {
  A(isStudyDay(t.d) === (t.tag === '学'), '第' + t.d + '天养行 isStudyDay 与标记一致', t.tag);
});
// 换了学习格的六天里，三处带古籍出处的养行格（第 3 / 17 / 20 天）必须是原文 —— 出处链不能断
[[3, '整理手边1分钟'], [17, '做瑜伽/八段锦'], [20, '整理房间']].forEach((p) => {
  const it = tasksOfDay(p[0])[2];
  A(it.t === p[1], '第 ' + p[0] + ' 天养行仍是素材原文「' + p[1] + '」', it.t);
  A(!!it.quote && !!it.src, '第 ' + p[0] + ' 天养行的出处还在', it.quote);
});
// 学习格分两种形态：跳转的（去学 / 温课 / 答问 / 问师父）与动笔的（抄一句 / 定学程）
const ST_LINK = ST.filter((t) => t.kind === 'link');
const ST_WRITE = ST.filter((t) => t.kind !== 'link');
A(ST_LINK.length === 4, '4 天是真跳过去做的', ST_LINK.length);
A(ST_WRITE.length === 2, '2 天是动笔写的（抄一句 / 定学程）', ST_WRITE.length);
A(ST_WRITE.every((t) => t.kind === 'action' && Number(t.hold) > 0), '动笔的两件走起身口径');
A(ST_LINK.every((t) => !!t.gobtn && /去/.test(t.gobtn)), '跳转的四件按钮字是「去…」', ST_LINK.map((t) => t.gobtn).join(','));
// ⚠️ 2026-10-04 主人令：要**真实记录是否过关** —— 学习格必须带 check（对账键），
//    没有的格一律不许带（防别的格长出「自动记上」的口子）
A(ST_LINK.every((t) => ['lesson', 'ask'].indexOf(t.check) >= 0),
  '跳转的四件都带 check（lesson / ask）', ST_LINK.map((t) => t.check).join(','));
PLAN_TASKS.forEach((t) => {
  if (t.kind !== 'link') A(!t.check, '第' + t.d + '天非跳转任务不带 check', t.check);
});
A(ST.filter((t) => t.check === 'lesson').length === 3, '学完一课对账的 3 天（4 / 9 / 16）');
A(ST.filter((t) => t.check === 'ask').length === 1, '问师父对账的 1 天（18）');

// 跳转的去处必须在 pages.json 里真有这一页（改路径忘了建页 = 点了白点）
const PJ = JSON.parse(rd('src/pages.json'));
const routes = (PJ.pages || []).map((p) => '/' + p.path);
(PJ.subPackages || []).forEach((sp) => {
  (sp.pages || []).forEach((p) => routes.push('/' + sp.root + '/' + p.path));
});
Object.keys(PLAN_GO_ROUTES).forEach((k) => {
  A(routes.indexOf(PLAN_GO_ROUTES[k]) >= 0, '跳转去处 ' + k + ' 在 pages.json 里有这一页', PLAN_GO_ROUTES[k]);
});
ST_LINK.forEach((t) => {
  A(routes.indexOf(t.go) >= 0, '第' + t.d + '天跳转页存在', t.go);
  A(t.go.indexOf('/pkg-') === 0, '第' + t.d + '天跳的是分包页（带 root，不然白屏）', t.go);
});

// 学习格的「记上」只认学习足迹：真学完一课（答问全对）/ 真问出去一句，回来自动对账
const PROG_SRC = rd('src/store/progress.js');
const SYNC_SRC = rd('src/store/sync.js');
const SLOG = rd('src/store/studylog.js');
A(SLOG.indexOf('tdca_studylog') >= 0 || /KEY_LOG = 'studylog'/.test(SLOG), '足迹账本落在 tdca_studylog');
A(/export function studyLog/.test(SLOG), '足迹有写入接口');
A(/export function studyOf/.test(SLOG), '足迹有读取接口');
A(/kind !== 'lesson' && kind !== 'ask'/.test(SLOG), '只认 lesson / ask 两种账，脏数据进不来');
A(/keys.length > 60/.test(SLOG), '账本只留 60 天（防键越长越大）');
A(/studylog: 'tdca_studylog'/.test(PROG_SRC), '键已登记 progress.js KEY 表（不登记会落到物理键分家）');
A(/'tdca_studylog'/.test(SYNC_SRC), '键已进 sync.js 白名单（不进换设备丢账）');

// 挂点一：quiz 交卷全对才算「学完一课」（答错重来不算学完）
const QUIZ = rd('src/pkg-school/pages/quiz/quiz.vue');
A(/import \{ studyLog \} from '\.\.\/\.\.\/\.\.\/store\/studylog\.js'/.test(QUIZ), 'quiz 页接了足迹账本');
const qa = QUIZ.indexOf('if (v.allRight) {');
const ql = QUIZ.indexOf("studyLog('lesson')");
A(qa >= 0 && ql > qa && ql - qa < 400, '足迹记在「答问全对」分支里（真实过关才记账）', qa + '/' + ql);

// 挂点二：问师父真问出去才算（被内容安全拦下的不算）
const ASK = rd('src/pkg-tool/pages/ask/ask.vue');
A(/import \{ studyLog \} from '\.\.\/\.\.\/\.\.\/store\/studylog\.js'/.test(ASK), '问师父页接了足迹账本');
A(/studyLog\('ask'\)/.test(ASK), '问出去一句记一笔 ask');
A(/guard === 'risk'/.test(ASK) && ASK.indexOf("studyLog('ask')") > ASK.indexOf("guard === 'risk'"),
  '被拦下的不算一问（risk 拦截在记账之前）');

// 面板：回来自动对账 —— 足迹够了自动记上，不够就还是「去…」，白点记不上
A(/canCheck\(/.test(PANE), '面板按足迹判定能不能记上');
A(/autoCheckStudy/.test(PANE), '面板回来时自动对账');
A(/studyOf/.test(PANE), '面板读的是学习足迹账本');
A(/goLink\(/.test(PANE) && /navigateTo/.test(PANE), '学习格点了真跳页');
A(/doneLink\(/.test(PANE) && /commitDone/.test(PANE), '记上走的是同一条结算口子');
A(/gobtn/.test(PANE), '按钮字取自任务自己的 gobtn');

// ⚠️ 两个宿主页都必须在 onShow 转发面板 refresh（2026-10-04 主人实测踩坑）：
//    面板只在 active 翻转（watch）与 mounted 时刷；tab 一直停在「二十一日」时，
//    从问师父 / 学本事 navigateBack 回来，宿主 onShow 不转发就永远不对账，
//    玩家得手动刷新才记上。course.vue（独立页）与 home.vue（内嵌 tab 实例）都要钉死。
const COURSE_P = rd('src/pkg-school/pages/course/course.vue');
A(/onShow\(\)/.test(COURSE_P) && /\$refs\.cp\.refresh\(\)/.test(COURSE_P), 'course.vue onShow 转发面板 refresh');
A(/onShow\(\)/.test(HOME) && /\$refs\.plan21[\s\S]{0,40}refresh\(\)/.test(HOME), 'home.vue onShow 转发面板 refresh（内嵌 tab 实例）');
// ⚠️ 别用「N 个字符内」这种距离断言 —— 往 refresh 里加两行就顶破了（2026-10-04 踩过）。
//    改成切出 refresh 函数体（到第一个 }\n 为止）再判里面有没有对账调用。
const rseg0 = PANE.slice(PANE.indexOf('refresh() {'));
const rend = rseg0.indexOf('\n    },\n');
A(rend > 0 && rseg0.slice(0, rend).indexOf('autoCheckStudy()') > 0,
  '对账挂在 refresh 流水线内（onShow 转发后必然跑到）');

// 测试跳日：开关开着期间可用；关掉后三个函数内部守卫生效
A(typeof PLAN_TEST_OPEN === 'boolean', '测试开关是布尔值', typeof PLAN_TEST_OPEN);
A(/PLAN_TEST_OPEN/.test(P21_SRC), '数据层有测试开关');
A(/planTestJump|planTestNext|planTestReset/.test(STORE), '存档层有三个跳日函数');
const guardN = (STORE.match(/if \(!PLAN_TEST_OPEN\)/g) || []).length;
A(guardN >= 2, '跳日与重置各带开关守卫（关掉后点了也不生效）', guardN);
A(/v-if="testOpen"/.test(PANE), '调试条仅在开关开着时渲染');
A(/testOpen: !!PLAN_TEST_OPEN/.test(PANE), '面板从数据层读开关，不写死');
// ⚠️ 别断言开关必须 false —— 主人测试期间它是 true，钉死会立刻红。只钉「可关」。
A(/PLAN_TEST_OPEN = /.test(P21_SRC), '开关是一处赋值，测完改这一处即关闭');

head('柒·四 · 复盘落盘（第 7 / 14 / 21 天写下的那句）');
A(/planReviewSave/.test(STORE), '存档层有复盘写入');
A(/planReviewOf/.test(STORE), '存档层有复盘读取');
A(/review:/.test(STORE), '存档结构带 review 字段');
A(/review/.test(PANE) && /saveReview/.test(PANE), '面板接了复盘输入与保存');
A(/textarea/.test(PANE), '复盘用的是多行输入');
A(/PLAN_REVIEW_DAYS/.test(STORE), '存档层认复盘日');

head('柒·五 · 每日一句话（主人 2026-10-04 拟的 21 句，摆在「第 N 天」下面）');
// 主人原文逐句对账，一字不许改（含第 10 天的中文引号）
const RAW_WORDS = [
  '开始了，就已经赢过昨天的自己。',
  '不用多做，做完就好。',
  '简单的重复，正在悄悄改变你。',
  '你不需要很厉害才开始，你需要开始才会很厉害。',
  '身体在适应，心也在安静下来。',
  '今天做到的，是明天的基础。',
  '第一周完成，你比想象中更有韧性。',
  '新鲜感会退，习惯会留下。',
  '不是每天都想坚持，而是每天都选择继续。',
  '你正在把“想做”变成“在做”。',
  '慢一点没关系，方向对了就好。',
  '身体知道你在对它好。',
  '情绪稳了，日子就顺了。',
  '两周了，你已经不是开始时的你。',
  '最后一周，把习惯变成自然。',
  '你坚持的每一天，都在为未来铺路。',
  '不是任务在推你，是你在带自己走。',
  '越到最后，越要温柔地对自己。',
  '快到了，但不必急，稳稳走完。',
  '明天就是终点，也是新的起点。',
  '你完成了。请记住这种感觉。',
];
A(PLAN_DAY_WORDS.length === PLAN_TOTAL, '一句话共 21 句', PLAN_DAY_WORDS.length);
PLAN_DAY_WORDS.forEach((w, i) => {
  const tag = '第' + (i + 1) + '天那句';
  A(w === RAW_WORDS[i], tag + ' 与主人原文逐字一致', w);
  A(String(w).length >= 6 && String(w).length <= 30, tag + ' 长短得当（6–30 字）', String(w).length);
  scan(tag, w);
});
// 取用口径：一律走 dayWordOf，越界返空不兜第 1 天
for (let d = 1; d <= PLAN_TOTAL; d++) {
  A(dayWordOf(d) === PLAN_DAY_WORDS[d - 1], '第' + d + '天 dayWordOf 取到本天那句');
}
[0, -1, 22, 99, NaN, undefined, null, 'x'].forEach((d) => {
  A(dayWordOf(d) === '', 'dayWordOf(' + String(d) + ') 越界返空，不兜成第 1 天', JSON.stringify(dayWordOf(d)));
});
// 面板：挂在「第 N 天」那行下面，且跳日/达成换页时跟着换
A(/td-word/.test(PANE) && PANE.indexOf('td-day') < PANE.indexOf('td-word'), '一句话摆在「第 N 天」那行下面');
A(/dayWordOf/.test(PANE), '面板走 dayWordOf 取句，不按下标硬取');
// ⚠️ 2026-10-05 起做成之后统一走 refresh，只有一处赋值 —— 别再退回「达成时单独刷一次」的老路
const WSET = (PANE.match(/dayWord = dayWordOf/g) || []).length;
A(WSET === 1 && /refresh\(\)[\s\S]*dayWord = dayWordOf/.test(PANE), '这句话只在 refresh 里刷新（一处为准）', WSET);
A(/dayWord/.test(PANE) && /v-if="dayWord"/.test(PANE), '取不到句子时不显空行');

head('柒·六 · 当天锁定（主人 2026-10-05 令：当天摆出来的三件，当天内不许变）');
// 今天已经开做 → 当前格钉死在「今天做的那一格」：做成 1 件 / 2 件达成 / 3 件，都是同一格
const L1 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 1, items: [11] } });
A(curDayOf(L1, DAY(0)) === 1, '做成 1 件：还在第 1 天', curDayOf(L1, DAY(0)));
const L2 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 2, items: [11, 12] } });
A(curDayOf(L2, DAY(0)) === 1, '做成 2 件达成：仍在第 1 天，不跳第 2 天', curDayOf(L2, DAY(0)));
const L3 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 3, items: [11, 12, 13] } });
A(curDayOf(L3, DAY(0)) === 1, '三件全做：仍在第 1 天', curDayOf(L3, DAY(0)));
A(sig(dayCard(curDayOf(L3, DAY(0)), DAY(0)).items) === sig(dayCard(1, DAY(0)).items),
  '做成三件后摆出来的还是同一天那三件');
// 补做前面漏掉的格：今天补做的是第 2 天 → 当天锁在第 2 天，不跳回第 1 天也不跳到第 3 天
const L4 = mk(DAY(0), { [DAY(3)]: { d: 2, n: 2, items: [21, 22] } }, [1]);
A(curDayOf(L4, DAY(3)) === 2, '补做第 2 天并达成：当天仍锁在第 2 天', curDayOf(L4, DAY(3)));
A(curDayOf(L4, DAY(4)) === 3, '到明天才往下走到第 3 天', curDayOf(L4, DAY(4)));
// 没开做还是老规矩：先补前面漏的，没有就做今天
const L5 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 2 }, [DAY(1)]: { d: 2, n: 2 } }, []);
A(curDayOf(L5, DAY(2)) === 3, '前面都做完了就做今天那一格', curDayOf(L5, DAY(2)));
const L6 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 2 } });
A(curDayOf(L6, DAY(2)) === 2, '漏了第 2 天 → 回头补第 2 天（当天没开做时才这样）', curDayOf(L6, DAY(2)));
A(/当天锁定/.test(LOGIC21) && /rec\[today\]/.test(LOGIC21), '锁定写在 logic 层的 curDayOf 里');

// 面板：做成之后必须整块刷（旧写法达成时只刷 cur 不刷 card → 标题换了、三件没换）
const cd = PANE.slice(PANE.indexOf('commitDone() {'));
const cdEnd = cd.indexOf('\n    },\n');
const cdBody = cd.slice(0, cdEnd);
A(/this\.refresh\(\)/.test(cdBody), '做成后走 refresh 整块刷');
A(!/const p2 = planProgress\(\)/.test(cdBody), '不再有「只刷 cur 不刷 card」的分支');
A(/refresh\(\)/.test(cdBody) && cdBody.indexOf('planDone(') < cdBody.indexOf('this.refresh()'),
  '先记上再刷，顺序对的');

/* ---------- 捌 · 合规 ---------- */
head('捌 · 合规扫描');
scan('数据层', P21_SRC);
scan('面板', PANE);
scan('提示', PLAN_MINI_FALLBACK + PLAN_DISCLAIMER);
// 2026-10-04 主人令：今日卡上那句副标题（做熟的开始 · 做成两件就算今天来过）删掉，别回潮
A(P21_SRC.indexOf('PLAN_SLOGAN') < 0 && P21_SRC.indexOf('PLAN_SUB') < 0, '数据层已无 slogan/sub 旧常量');
A(PANE.indexOf('td-sub') < 0 && PANE.indexOf('PLAN_SLOGAN') < 0, '今日卡副标题行已删（主人标红 2026-10-04）');
A(PLAN_DISCLAIMER.indexOf('医生') >= 0, '免责里提醒身体不适去看医生');
PLAN_TASKS.forEach((t) => {
  A(!/疗效|调理|改善/.test(t.t + t.hint + (t.bai || '')), '第' + t.d + '天不写疗效');
});

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
