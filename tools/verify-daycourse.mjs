// 日课增量验收 · 动作池轮换 + 随时课 + 知时帖常驻入口（2026-10-03）
// 跑法：node tools/verify-daycourse.mjs
//
// 这一层管的是「2026-10-03 主人定的三条增量」：
//   ① 四课动作池 3 → 6，每天按「课 + 日期」摆 3 个（天天来不重样）
//   ② 随时课兜空档：不拘时辰，但**不计四课进度、不给灵泉**，只保相续 + 弹一帖
//   ③ 知时帖开常驻入口（今日一帖 / 帖柜页）—— 96 帖此前只有打完一课才弹一张
// ②是防刷的核心，断言务必钉死：随时课一旦算进四课或给灵泉，整套经济就漏了。

import { readFileSync } from 'node:fs';
import {
  COURSES, COURSE_TOTAL, COURSE_PASS, ACT_KINDS, ANYTIME, ANYTIME_MAX,
} from '../src/data/daycourse.js';
import {
  pickActs, courseList, courseOf, anytimeCount, anytimeLeft, anytimeTake, anytimeCard,
  punch, doneCount, isPass, isPerfect, springOf,
} from '../src/logic/course-clock.js';
import { allNotes, notesOfGroup, noteDecorate } from '../src/logic/course-notes.js';
import { makeScan } from './_ban.mjs';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }
const scan = makeScan(A);

/** 真实连续日期（跨月也算对）：第 i 天 = 2026-10-01 + i */
const DAY = (i) => new Date(Date.UTC(2026, 9, 1) + Number(i) * 86400000).toISOString().slice(0, 10);
const sig = (list) => list.map((a) => a.t).join('/');

/* ---------- 壹 · 动作池 ---------- */
head('壹 · 四课动作池（6 个，每天摆 3 个）');
COURSES.forEach((c) => {
  A(c.acts.length === 6, c.name + ' 动作池 6 个', c.acts.length);
  const ts = new Set(c.acts.map((a) => a.t));
  A(ts.size === 6, c.name + ' 池内动作不重名', ts.size);
  c.acts.forEach((a) => {
    const tag = c.name + '·' + a.t;
    A(!!a.t && !!a.hint, tag + ' 有名称与提示');
    A(!!ACT_KINDS[a.kind], tag + ' 形态合法', a.kind);
    if (a.kind === 'timer') A(a.min >= 1 && a.min <= 15, tag + ' 计时 1–15 分钟', a.min);
    else A(a.hold >= 30 && a.hold <= 120, tag + ' 起身课 30–120 秒', a.hold);
    scan(tag, a.t + a.hint);
  });
});

/* ---------- 贰 · pickActs 轮换 ---------- */
head('贰 · 稳定轮换（同日不跳、隔日换一批、全池可达）');
COURSES.forEach((c) => {
  const d = DAY(3);
  A(sig(pickActs(c.key, d)) === sig(pickActs(c.key, d)), c.name + ' 同一天两次抽结果一致（刷新不跳）');
  const got = pickActs(c.key, d);
  A(got.length === 3, c.name + ' 默认摆 3 个', got.length);
  A(new Set(got.map((a) => a.t)).size === 3, c.name + ' 摆出来的 3 个互不重复');
  A(got.every((a) => c.acts.indexOf(a) >= 0), c.name + ' 摆出来的都在池内');

  // 隔日必进一格 → 池 6 个应是 6 种组合、6 天一轮（起点算法踩过坑，详见 pickActs 注释）
  const combos = new Set();
  const seenT = new Set();
  for (let i = 0; i < 60; i++) {
    const p = pickActs(c.key, DAY(i));
    combos.add(sig(p));
    p.forEach((a) => seenT.add(a.t));
  }
  A(combos.size === 6, c.name + ' 60 天里轮出 6 种组合（不会天天老三样）', combos.size);
  A(seenT.size === 6, c.name + ' 全池 6 个动作都露过面', seenT.size);
  // 相邻两天只换一件：既「明天不一样」，又不至于一天全陌生
  const a0 = pickActs(c.key, DAY(0)).map((x) => x.t);
  const a1 = pickActs(c.key, DAY(1)).map((x) => x.t);
  A(a0.filter((t) => a1.indexOf(t) >= 0).length === 2, c.name + ' 相邻两天重叠两件、换一件', a0 + ' → ' + a1);
});

/* 老签名零破坏：courseList 不传 dayKey 也要能用（老调用点一行没改） */
head('贰·补 · 老签名零破坏');
const l1 = courseList(700, {});
A(Array.isArray(l1) && l1.length === COURSE_TOTAL, 'courseList(minutes, rec) 仍可用', l1 && l1.length);
A(l1.every((c) => Array.isArray(c.acts) && c.acts.length === 3), '两参数调用时每课仍摆 3 个动作');
const l2 = courseList(700, {}, DAY(9));
A(l2.every((c) => Array.isArray(c.acts) && c.acts.length === 3), '带 dayKey 调用时每课摆 3 个动作');

/* ---------- 叁 · 随时课 ---------- */
head('叁 · 随时课（不计四课 / 不给灵泉 / 有日上限）');
A(ANYTIME.key === 'any' && !!ANYTIME.name && !!ANYTIME.desc, '随时课有 name/desc');
A(ANYTIME.acts.length >= 6, '随时课动作池 ≥6', ANYTIME.acts.length);
A(new Set(ANYTIME.acts.map((a) => a.t)).size === ANYTIME.acts.length, '随时课池内不重名');
ANYTIME.acts.forEach((a) => {
  const tag = '随时课·' + a.t;
  A(!!a.t && !!a.hint, tag + ' 有名称与提示');
  A(!!ACT_KINDS[a.kind], tag + ' 形态合法', a.kind);
  if (a.kind === 'timer') A(a.min >= 1 && a.min <= 15, tag + ' 计时 1–15 分钟', a.min);
  else A(a.hold >= 30 && a.hold <= 120, tag + ' 起身课 30–120 秒', a.hold);
  scan(tag, a.t + a.hint);
});
scan('随时课说明', ANYTIME.name + ANYTIME.desc);
A(ANYTIME_MAX >= 1 && ANYTIME_MAX <= 5, '每日上限在 1–5 之间', ANYTIME_MAX);

/* ⚠️ 核心防刷：随时课绝不能算进四课 */
A(courseOf(ANYTIME.key) === null, '随时课不是四课之一（courseOf 取不到）');
const rec0 = { zhao: true, wu: true };
const recAny = punch(rec0, ANYTIME.key);
A(doneCount(recAny) === 2, 'punch 打不进随时课（doneCount 仍是 2）', doneCount(recAny));
A(isPass(recAny) === isPass(rec0) && isPerfect(recAny) === isPerfect(rec0), '功成/圆满判定不受随时课影响');
A(springOf(recAny) === springOf(rec0), '灵泉结算不受随时课影响（随时课不给灵泉）');
A(COURSE_PASS === 3 && COURSE_TOTAL === 4, '功成门槛仍是四课的 3/4（未被随时课改动）');

/* 计次与封顶 */
A(anytimeCount(null, '2026-10-03') === 0, '老档没有随时课记录 → 0 次（零破坏）');
A(anytimeCount({ date: '2026-10-03', n: 2 }, '2026-10-03') === 2, '同日读到已做次数');
A(anytimeCount({ date: '2026-10-01', n: 2 }, '2026-10-03') === 0, '跨日自动清零');
A(anytimeLeft({ date: '2026-10-03', n: 0 }, '2026-10-03') === ANYTIME_MAX, '剩余次数初始为上限');
let rec1 = { date: '2026-10-03', n: 0 };
for (let i = 0; i < ANYTIME_MAX; i++) {
  const r = anytimeTake(rec1, '2026-10-03');
  A(r.added === true, '第 ' + (i + 1) + ' 次做成了', r.added);
  rec1 = r;
}
A(rec1.n === ANYTIME_MAX, '做到上限时次数 = ' + ANYTIME_MAX, rec1.n);
const over = anytimeTake(rec1, '2026-10-03');
A(over.added === false && over.n === ANYTIME_MAX, '超过上限不再入账（防刷）', over.n);
A(anytimeLeft(rec1, '2026-10-03') === 0, '满额后剩余 0');
const nextDay = anytimeTake(rec1, '2026-10-04');
A(nextDay.added === true && nextDay.n === 1, '次日重新计次', nextDay.n);

const card = anytimeCard('2026-10-03');
A(card.key === ANYTIME.key && card.acts.length === 3, '随时课卡片带 3 个动作', card.acts && card.acts.length);
A(sig(card.acts) === sig(anytimeCard('2026-10-03').acts), '随时课同一天摆出的动作稳定');
A(sig(card.acts) !== sig(anytimeCard('2026-10-04').acts), '随时课隔天换一批');
const anyT = new Set();
for (let i = 0; i < 30; i++) anytimeCard(DAY(i)).acts.forEach((a) => anyT.add(a.t));
A(anyT.size === ANYTIME.acts.length, '随时课全池都轮得到', anyT.size);

/* ---------- 肆 · 知时帖常驻入口 ---------- */
head('肆 · 知时帖入口与帖柜');
const pool = allNotes();
A(pool.length === 96, '帖池仍是 96 帖', pool.length);
const GROUPS = { shichen: 12, wuxing: 20, siqi: 4, jieqi: 24, gudian: 36 };
Object.keys(GROUPS).forEach((g) => {
  A(notesOfGroup(g).length === GROUPS[g], g + ' 分组取到 ' + GROUPS[g] + ' 帖', notesOfGroup(g).length);
});
A(notesOfGroup('all').length === 96, '全部取到 96 帖', notesOfGroup('all').length);
A(notesOfGroup().length === 96, '不传分组默认全量（零破坏）');
notesOfGroup('all').forEach((x) => {
  A(!!x.tag && !!x.sub, '帖 ' + x.id + ' 有角标与副题');
});
A(noteDecorate(pool[0]).tag === pool[0].zhi, '时辰帖角标是地支');

/* ---------- 伍 · 页面接线（源码级） ---------- */
head('伍 · 页面接线');
const PANE = readFileSync(new URL('../src/components/course-pane/course-pane.vue', import.meta.url), 'utf8');
const NOTES = readFileSync(new URL('../src/pkg-school/pages/notes/notes.vue', import.meta.url), 'utf8');
const PAGES = readFileSync(new URL('../src/pages.json', import.meta.url), 'utf8');
const SYNC = readFileSync(new URL('../src/store/sync.js', import.meta.url), 'utf8');
const STORE = readFileSync(new URL('../src/store/course.js', import.meta.url), 'utf8');

A(/anytimeDone/.test(PANE), '日课页真的调了 anytimeDone');
A(/anytimeStat/.test(PANE), '日课页读随时课状态 anytimeStat');
A(/openAny/.test(PANE) && /随时课/.test(PANE), '日课页有随时课卡与入口方法');
A(/readTodayNote/.test(PANE) && /今日一帖/.test(PANE), '日课页有「今日一帖」常驻入口');
A(/\/pkg-school\/pages\/notes\/notes/.test(PANE), '日课页跳帖柜的路径是单 root 分包路径');
A(/anytimeDone/.test(STORE) && /tdca_anytime/.test(STORE), 'store/course.js 有随时课存档键');
A(/tdca_anytime/.test(SYNC), '云同步白名单带上 tdca_anytime（否则换设备丢当天次数）');
A(/pages\/notes\/notes/.test(PAGES), 'pages.json 注册了帖柜页');
A(/readNote/.test(NOTES) && /notesOfGroup/.test(NOTES), '帖柜页读了帖并记已读');
// ⚠️ 踩过一次：时辰 12 帖不在 NOTE_GROUPS（那张表只有 84 帖的四组），
//    照抄 NOTE_GROUPS 做分组就会漏掉「时辰」这一格，96 帖少 12 帖没入口。
A(/shichen/.test(NOTES) && /时辰/.test(NOTES), '帖柜页补了时辰分组（NOTE_GROUPS 里没有它）');
A(/COURSE_DISCLAIMER/.test(NOTES), '帖柜页带中医内容免责声明');
scan('帖柜页文案', NOTES.slice(0, 6000));

console.log('\n----------------------------------------');
console.log(bad === 0 ? '日课增量验收全绿：' + n + ' 条断言' : '✗ 失败 ' + bad + ' / ' + n + ' 条');
process.exit(bad === 0 ? 0 : 1);
