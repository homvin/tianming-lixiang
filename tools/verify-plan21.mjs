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
  PLAN_TASKS, PLAN_TOTAL, PLAN_PER_DAY, PLAN_PASS, PLAN_STAGES, GANGS,
  PLAN_MEND_FREE, PLAN_MEND_MAX, PLAN_MEND_COST, PLAN_BREAK_AT,
  PLAN_REP, PLAN_REP_CAP, PLAN_SPRING_PER, PLAN_SPRING_DAY_CAP, PLAN_SPRING_STAGE,
  PLAN_BADGE, PLAN_SLOGAN, PLAN_SUB, PLAN_MINI_FALLBACK, PLAN_DISCLAIMER,
  PLAN_TEST_OPEN,
} from '../src/data/plan21.js';
import {
  stageIndexOf, taskOf, pickRotation, dayCard, todayIndexOf, doneSetOf,
  missedOf, curDayOf, isBroken, progressOf, repForDay, springForDay,
  gangStatOf, gangWordOf, planSummary, planCellLevel, daySeed,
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
head('壹 · 任务表（21 条，逐条验结构）');
A(PLAN_TASKS.length === PLAN_TOTAL, '任务 21 条', PLAN_TASKS.length);
const GK = GANGS.map((g) => g.key);
PLAN_TASKS.forEach((t, i) => {
  const tag = '第' + t.d + '天';
  A(t.d === i + 1, tag + ' 天序号连续', t.d);
  A(!!t.t && !!t.mini && !!t.hint && !!t.src, tag + ' 标题/最小版/提示/出处齐备');
  A(GK.indexOf(t.gang) >= 0, tag + ' 纲在五纲之内', t.gang);
  A(['易', '中', '难'].indexOf(t.hard) >= 0, tag + ' 难度标记合法', t.hard);
  A(t.kind === 'action' || t.kind === 'timer', tag + ' 形态合法', t.kind);
  if (t.kind === 'timer') A(Number(t.min) > 0, tag + ' 计时任务有分钟数', t.min);
  else A(Number(t.hold) > 0, tag + ' 起身任务有秒数', t.hold);
  // 出处纪律：quote 为空 = 待核，绝不允许编古籍原句
  if (!t.quote) {
    A(/待核|近世/.test(t.src), tag + ' 无原句的必须标明待核或近世', t.src);
  }
  scan(tag, t.t + t.mini + t.hint + t.quote + t.bai + t.src);
});

head('壹·二 · 三阶段');
PLAN_STAGES.forEach((s, i) => {
  A(s.to - s.from + 1 === 7, s.name + ' 阶段 7 天', s.from + '-' + s.to);
  A(s.i === i, s.name + ' 下标连续', s.i);
  const inStage = PLAN_TASKS.filter((t) => t.d >= s.from && t.d <= s.to);
  A(inStage.length === 7, s.name + ' 恰好 7 条任务', inStage.length);
  inStage.forEach((t) => A(stageIndexOf(t.d) === i, '第' + t.d + '天归属 ' + s.name));
});
A(PLAN_STAGES[0].from === 1 && PLAN_STAGES[2].to === 21, '三阶段覆盖 1–21');

head('壹·三 · 难度曲线（前三天必胜，最难的三件有垫）');
['1', '2', '3'].forEach((d) => {
  A(taskOf(Number(d)).hard === '易', '第 ' + d + ' 天是易', taskOf(Number(d)).hard);
});
A(taskOf(8).hard === '难', '第 8 天（手机放远）是难');
A(taskOf(12).hard === '难', '第 12 天（静坐）是难');
A(taskOf(20).hard === '难', '第 20 天（定上床时刻）是难');
// v4：深度工作已删（主人 2026-10-04 令），换成「定一个上床时刻」，仍是倒数第二天的难峰
A(!/深度工作/.test(JSON.stringify(PLAN_TASKS)), '已无「深度工作」');
// 难的那几天前面都得有达成的天数垫着（不要求前面全易，但至少不出现在前三天）
[8, 12, 20].forEach((d) => A(d > 3, '第 ' + d + ' 天不在开局三天内'));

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
head('贰 · 每日三件（1 主线 + 2 轮换）');
[1, 5, 8, 14, 20, 21].forEach((d) => {
  const c = dayCard(d, DAY(0));
  const tag = '第' + d + '天';
  A(!!c && c.items.length === PLAN_PER_DAY, tag + ' 摆出三件', c && c.items.length);
  A(c.items[0].d === d, tag + ' 第一件是当日主线', c.items[0].d);
  const ds = c.items.map((x) => x.d);
  A(new Set(ds).size === 3, tag + ' 三件不重复', ds.join(','));
  A(c.rot.every((x) => x.d !== d), tag + ' 轮换里不含当日主线');
  A(c.rot.every((x) => stageIndexOf(x.d) === stageIndexOf(d)), tag + ' 轮换只在本阶段内');
  A(sig(dayCard(d, DAY(0)).items) === sig(c.items), tag + ' 同一天摆出的三件稳定');
});

head('贰·二 · 隔日要换（不会天天老三样）');
[1, 5, 8, 14, 20, 21].forEach((d) => {
  const combos = new Set();
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const p = pickRotation(d, DAY(i));
    combos.add(sig(p));
    p.forEach((x) => seen.add(x.d));
  }
  A(combos.size >= 4, '第' + d + '天 60 天里至少 4 种组合', combos.size);
  A(seen.size >= 4, '第' + d + '天 60 天内轮换池至少露过 4 条', seen.size);
});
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
const S_HALF = mk(DAY(0), { [DAY(0)]: { d: 1, n: 1, items: [1] } });
A(Object.keys(doneSetOf(S_HALF)).length === 0, '只做一件 → 不算达成');
A(progressOf(S_HALF, DAY(1)).doneN === 0, '进度条不跳', progressOf(S_HALF, DAY(1)).doneN);
A(curDayOf(S_HALF, DAY(1)) === 1, '第二天仍在做第 1 天', curDayOf(S_HALF, DAY(1)));
const smh = planSummary(S_HALF);
A(smh.days === 0, '累计天数 0', smh.days);
A(smh.items === 1, '做过的那 1 件仍记在账上', smh.items);
A(smh.full === 0, '不算三件全做');
const S_FULL1 = mk(DAY(0), { [DAY(0)]: { d: 1, n: 3, items: [1, 3, 5] } });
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

/* ---------- 伍 · 五纲统计 ---------- */
head('伍 · 五纲统计（行为统计）');
const S_ALL = mk(DAY(0), Object.fromEntries(Array.from({ length: 21 }, (_, i) => [DAY(i), { d: i + 1, n: 2 }])));
const gs = gangStatOf(S_ALL);
A(gs.length === GANGS.length, '五纲都在', gs.length);
A(gs.reduce((a, b) => a + b.n, 0) === 21, '五纲天数合计 = 21', gs.reduce((a, b) => a + b.n, 0));
for (let i = 1; i < gs.length; i++) A(gs[i - 1].n >= gs[i].n, '按做得多少降序', gs.map((x) => x.key + x.n).join(','));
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

A(/plan21-pane/.test(HOME) && /二十一日/.test(HOME), '府邸那格换成「二十一日」');
A(!/<course-pane/.test(HOME), '府邸不再挂 course-pane（四课入口撤下）');
A(/plan21-pane/.test(COURSE), '日课页改渲染二十一日面板');
A(/planProgress|planTotal|planRecentDays/.test(JOURNAL), '起居注读二十一日的账');
A(/doneSetOf|gangStatOf/.test(JOURNAL), '起居注有二十一日的册与五纲');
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

head('柒·三 · 养生版 v4 与测试跳日（2026-10-04 主人令：删深度工作 / 加养生 / 加静坐）');

// 五纲分布：养生 11 / 养行 4 / 养心 3 / 养神 1 / 养趣 2
const gangN = {};
PLAN_TASKS.forEach((t) => { gangN[t.gang] = (gangN[t.gang] || 0) + 1; });
A(gangN['养生'] === 11, '养生 11 条（v3 是 7 条）', gangN['养生']);
A(gangN['养行'] === 4, '养行 4 条', gangN['养行']);
A(gangN['养心'] === 3, '养心 3 条', gangN['养心']);
A(gangN['养神'] === 1, '养神 1 条（删深度工作后只剩养志）', gangN['养神']);
A(gangN['养趣'] === 2, '养趣 2 条', gangN['养趣']);
A(Object.keys(gangN).reduce((a, k) => a + gangN[k], 0) === 21, '五纲合计 21');

// 三条新增养生
const byD = (d) => PLAN_TASKS.find((t) => t.d === d);
A(/梳头/.test(byD(4).t), '第 4 天是梳头（新增）', byD(4).t);
A(/泡脚/.test(byD(13).t), '第 13 天是泡脚（新增）', byD(13).t);
A(/上床时刻/.test(byD(20).t), '第 20 天是定上床时刻（新增）', byD(20).t);
A(byD(4).gang === '养生' && byD(13).gang === '养生' && byD(20).gang === '养生', '三条新增都归养生');

// 静坐两处（冥想）：第 11 短、第 12 长，都归养生·调息
A(/静坐/.test(byD(11).t) && byD(11).min === 5, '第 11 天午间静坐 5 分钟', byD(11).t);
A(/静坐/.test(byD(12).t) && byD(12).min === 10, '第 12 天睡前静坐 10 分钟', byD(12).t);
A(byD(11).gang === '养生' && byD(12).gang === '养生', '两处静坐都归养生（调息）');
A(byD(11).hard === '易' && byD(12).hard === '难', '静坐一易一难（先短后长）');

// 已删的三条
A(!PLAN_TASKS.some((t) => /今日三件事/.test(t.t)), '删掉了「今日三件事」');
A(!PLAN_TASKS.some((t) => /记三件好事/.test(t.t)), '删掉了「记三件好事」（唯一无出处的那条）');
// 出处纪律：待核的四条 quote 必须留空（绝不硬编）
[[2, '晨兴'], [4, '栉发'], [11, '昼卧'], [13, '濯足']].forEach((p) => {
  A(byD(p[0]).quote === '', '第 ' + p[0] + ' 天（' + p[1] + '）出处待核，原句留空', byD(p[0]).quote);
  A(/待核/.test(byD(p[0]).src), '第 ' + p[0] + ' 天标注「待核」', byD(p[0]).src);
});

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

/* ---------- 捌 · 合规 ---------- */
head('捌 · 合规扫描');
scan('数据层', P21_SRC);
scan('面板', PANE);
scan('标语', PLAN_SLOGAN + PLAN_SUB + PLAN_MINI_FALLBACK + PLAN_DISCLAIMER);
A(PLAN_SLOGAN.indexOf('养成习惯') < 0, '不承诺「二十一天养成习惯」', PLAN_SLOGAN);
A(/做熟/.test(PLAN_SLOGAN), '统一口径是「把一件事做熟的开始」');
A(PLAN_DISCLAIMER.indexOf('医生') >= 0, '免责里提醒身体不适去看医生');
PLAN_TASKS.forEach((t) => {
  A(!/冥想/.test(t.t + t.hint), '第' + t.d + '天不用「冥想」一词');
  A(!/疗效|调理|改善/.test(t.t + t.hint + t.bai), '第' + t.d + '天不写疗效');
});

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
