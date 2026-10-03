// 日课 · 十二时辰与四课 验收：数据完整 + 真太阳时 + 打卡与相续 + 中医合规词扫描
// 跑法：node tools/verify-course.mjs
import {
  COURSE_DISCLAIMER, SHICHEN, JING_SONG, FOUR_SEASONS,
  COURSES, COURSE_TOTAL, COURSE_PASS, SHICHEN_NOTES, ACT_KINDS, ANYTIME, ANYTIME_MAX,
} from '../src/data/daycourse.js';
import {
  taskCreate, taskElapsed, taskLeft, taskProgress,
  taskPause, taskResume, taskQuit, taskCanFinish, taskLeaveWord, waitingLines,
} from '../src/logic/course-timer.js';
import {
  pad2, todayKey, dayGap, solarTst, shichenIndex, shichenAt, noteOfZhi,
  courseStatus, courseOf, openCourse, courseList,
  doneCount, isPass, isPerfect, springOf, punch, streakUpdate, mendStreak,
} from '../src/logic/course-clock.js';
import { makeScan } from './_ban.mjs';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

/* 合规扫描器：禁用词表在 tools/_ban.mjs，与 verify-notes 共用同一份 */
const scan = makeScan(A);

/* ---------- 1. 十二时辰表 ---------- */
head('十二时辰表');
A(SHICHEN.length === 12, '十二时辰共 12 条', SHICHEN.length);
const ZHIS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
SHICHEN.forEach((s, i) => {
  A(s.i === i, '第 ' + i + ' 条序号对齐', s.i);
  A(s.zhi === ZHIS[i], '第 ' + i + ' 条地支为' + ZHIS[i], s.zhi);
  A(!!s.name && !!s.jing && !!s.jingFull, s.zhi + '时古名/经络非空');
  A(!!s.span && s.span === pad2(s.start) + ':00–' + pad2(s.end) + ':00', s.zhi + '时段串与起止一致', s.span);
  const len = s.end > s.start ? s.end - s.start : s.end + 24 - s.start;
  A(len === 2, s.zhi + '时辰跨两小时', len);
});
const cover = new Set();
SHICHEN.forEach((s) => { for (let k = 0; k < 2; k++) cover.add((s.start + k) % 24); });
A(cover.size === 24, '十二时辰铺满 24 小时且不重叠', cover.size);

/* ---------- 2. 一日四课 ---------- */
head('一日四课');
A(COURSES.length === COURSE_TOTAL, '四课共 4 条', COURSES.length);
A(COURSE_PASS === 3 && COURSE_TOTAL === 4, '完成 3 课即功成、4 课为圆满（2026-09-29 主人拍板）');
let prevEnd = -1;
COURSES.forEach((c) => {
  A(!!courseOf(c.key), '课 ' + c.key + ' 可按 key 取回');
  A(c.win[0] < c.win[1] && c.win[0] >= 0 && c.win[1] <= 1440, c.name + '窗口在当日范围内', JSON.stringify(c.win));
  A(c.win[0] >= prevEnd, c.name + '窗口与前一课不重叠', c.win[0] + ' / ' + prevEnd);
  prevEnd = c.win[1];
  A(shichenAt(Math.floor(c.win[0] / 60)).zhi === c.zhi, c.name + '窗口落在其所属时辰「' + c.zhi + '」');
  // 2026-10-03 主人定：池扩到 6 个，每天按「课+日期」摆 3 个（pickActs），天天来不重样
  A(Array.isArray(c.acts) && c.acts.length === 6, c.name + '动作池 6 个', c.acts && c.acts.length);
  A(c.acts.filter((a) => a.kind === 'timer').length >= 2, c.name + '池里至少 2 个计时陪伴项');
  A(c.acts.filter((a) => a.kind === 'action').length >= 2, c.name + '池里至少 2 个起身项');
  c.acts.forEach((a) => {
    const tag = c.name + '·' + a.t;
    A(!!a.t && !!a.hint, tag + ' 有名称与提示');
    A(!!ACT_KINDS[a.kind], tag + ' 形态合法', a.kind);
    if (a.kind === 'timer') A(a.min >= 1 && a.min <= 15, tag + ' 计时 1–15 分钟', a.min);
    else A(a.hold >= 30 && a.hold <= 120, tag + ' 起身课最小停留 30–120 秒', a.hold);
    scan(tag, a.t + a.hint);
  });
  A(c.acts.some((a) => a.kind === 'timer'), c.name + '至少有一个计时陪伴项（不能只靠点一下）');
  A(!!c.quote && !!c.src && !!c.bai && !!c.tip, c.name + '原句/出处/白话/小贴士齐全');
  scan(c.name + '文案', c.quote + c.bai + c.tip);
  A(c.src.indexOf('《') === 0, c.name + '出处带书名号', c.src);
});
A(COURSES[0].win[0] === 300, '朝课 05:00 起');
A(COURSES[3].win[1] === 1439, '夜课收在 23:59 前');

/* ---------- 3. 知时帖 ---------- */
head('十二时辰知时帖');
A(SHICHEN_NOTES.length === 12, '知时帖 12 条', SHICHEN_NOTES.length);
SHICHEN_NOTES.forEach((t) => {
  const s = SHICHEN[ZHIS.indexOf(t.zhi)];
  A(!!s, t.zhi + '帖对应时辰存在');
  A(s && s.name === t.name && s.span === t.span, t.zhi + '帖的时辰名与时段同源（防手改走样）', t.span);
  A(!!t.quote && !!t.src && !!t.bai, t.zhi + '帖原句/出处/白话非空');
  A(t.src.indexOf('《') === 0, t.zhi + '帖出处带书名号', t.src);
  A(t.jing === (s && s.jing), t.zhi + '帖经络与时辰表一致', t.jing);
  scan(t.zhi + '帖', t.quote + t.bai);
  A(noteOfZhi(t.zhi) === t, t.zhi + '帖可按地支取回');
});
A(!!JING_SONG.text && JING_SONG.text.indexOf('亥焦子胆丑肝通') >= 0, '纳地支歌完整');
A(JING_SONG.text.indexOf('肺寅大卯胃辰宫') >= 0, '纳地支歌自寅起');
A(FOUR_SEASONS.text.indexOf('朝则为春，日中为夏，日入为秋，夜半为冬') >= 0, '一日四时原句完整');
scan('免责声明', COURSE_DISCLAIMER);
A(COURSE_DISCLAIMER.indexOf('不构成医疗建议') >= 0, '免责声明写明不构成医疗建议');
A(COURSE_DISCLAIMER.indexOf('正规医疗机构') >= 0, '免责声明给出就医出口');

/* ---------- 4. 时辰判定 ---------- */
head('时辰判定');
A(shichenIndex(0) === 0, '0 点属子', shichenIndex(0));
A(shichenIndex(23) === 0, '23 点属子（子时跨日）', shichenIndex(23));
A(shichenIndex(1) === 1 && shichenIndex(2) === 1, '1–2 点属丑');
A(shichenIndex(5) === 3, '5 点属卯');
A(shichenIndex(12) === 6, '12 点属午');
A(shichenIndex(18) === 9, '18 点属酉');
A(shichenIndex(22) === 11, '22 点属亥');
for (let h = 0; h < 24; h++) {
  A(shichenAt(h).zhi === ZHIS[shichenIndex(h)], h + ' 点的时辰对象与序号一致');
}

/* ---------- 5. 真太阳时 ---------- */
head('真太阳时（这是差异化卖点，必须准）');
const bj = new Date(2026, 8, 28, 12, 0, 0);
const tBj = solarTst(bj, 116.41);
A(shichenAt(tBj.hour).zhi === '午', '北京 12:00 → 午时', tBj.str);
const tSh = solarTst(bj, 121.47);
A(shichenAt(tSh.hour).zhi === '午', '上海 12:00 → 午时', tSh.str);
const tWlmq = solarTst(bj, 87.62);
A(shichenAt(tWlmq.hour).zhi === '巳', '乌鲁木齐 12:00 → 真太阳时落巳时（比北京时间差一个时辰）', tWlmq.str + ' ' + shichenAt(tWlmq.hour).name);
A(tWlmq.minutes < tBj.minutes, '西边真太阳时晚于东边', tWlmq.str + ' vs ' + tBj.str);
A(solarTst(bj, null).hour === solarTst(bj, 120).hour, '未给经度按东经 120° 计');
A(solarTst(bj, 87.62).clockStr === '12:00', 'clockStr 保留钟表时间', solarTst(bj, 87.62).clockStr);
A(todayKey(bj) === '2026-09-28', '日期键格式 YYYY-MM-DD', todayKey(bj));

/* ---------- 6. 四课窗口 ---------- */
head('四课窗口判定');
A(openCourse(360) && openCourse(360).key === 'zhao', '06:00 开着朝课');
A(openCourse(720) && openCourse(720).key === 'wu', '12:00 开着午课');
A(openCourse(1080) && openCourse(1080).key === 'xi', '18:00 开着夕课');
A(openCourse(1320) && openCourse(1320).key === 'ye', '22:00 开着夜课');
A(openCourse(180) === null, '凌晨 3 点没有开放的课（不打扰睡觉）');
A(openCourse(960) === null, '16:00 落在午课与夕课之间，不开课');
A(courseStatus('zhao', 600, null) === 'after', '10:00 朝课已过');
A(courseStatus('zhao', 60, null) === 'before', '01:00 朝课未到');
A(courseStatus('zhao', 360, { zhao: true }) === 'done', '打过卡即为 done（优先于窗口）');
const list = courseList(1080, { zhao: true });
A(list.length === 4 && list[0].status === 'done' && list[2].status === 'open', '课程列表状态正确', list.map((x) => x.status).join('/'));

/* ---------- 7. 打卡与灵泉 ---------- */
head('打卡与灵泉');
A(doneCount(null) === 0, '空记录 0 课');
let r = punch(null, 'zhao');
A(doneCount(r) === 1, '打一课后为 1', doneCount(r));
A(doneCount(punch(r, 'zhao')) === 1, '重复打卡不重复计数');
A(doneCount(punch(r, 'nope')) === 1, '非法课 key 不入账');
A(!isPass(r) && !isPass(punch(r, 'wu')), '两课还未功成（门槛 3 课）');
A(isPass(punch(punch(r, 'wu'), 'xi')), '三课即功成');
let full = punch(punch(punch(punch(null, 'zhao'), 'wu'), 'xi'), 'ye');
A(isPerfect(full), '四课圆满');
A(springOf(r) === 1 && springOf(punch(r, 'wu')) === 2, '一课一滴灵泉');
A(springOf(full) === 6, '圆满 4 滴 + 额外 2 滴', springOf(full));

/* ---------- 8. 相续（连击） ---------- */
head('相续：断签降 3，不归零');
A(dayGap('2026-09-28', '2026-09-29') === 1, '相邻一天差 1');
A(dayGap('2026-09-30', '2026-10-01') === 1, '跨月差 1', dayGap('2026-09-30', '2026-10-01'));
A(dayGap('2026-09-28', '2026-09-28') === 0, '同一天差 0');
A(dayGap('2026-09-28', 'bad') === null, '非法键返回 null');
A(streakUpdate({}, '2026-09-28').n === 1, '首日相续 1');
A(streakUpdate({ last: '2026-09-27', n: 5 }, '2026-09-28').n === 6, '连着一天 +1');
A(streakUpdate({ last: '2026-09-28', n: 5 }, '2026-09-28').n === 5, '同日再打不加');
A(streakUpdate({ last: '2026-09-26', n: 5 }, '2026-09-28').n === 2, '隔一天没打 → 降 3');
A(streakUpdate({ last: '2026-09-20', n: 10, best: 10 }, '2026-09-28').n === 7, '断 8 天 → 10 降为 7，不归零');
A(streakUpdate({ last: '2026-09-20', n: 2 }, '2026-09-28').n === 1, '低天数断签保底 1，不出现负数');
A(streakUpdate({ last: '2026-09-20', n: 10, best: 12 }, '2026-09-28').best === 12, 'best 只升不降');
A(streakUpdate({ last: '2026-09-27', n: 5, best: 5 }, '2026-09-28').best === 6, '连续时 best 同步上升');
A(streakUpdate({ last: '', n: 0 }, '2026-09-28').n === 1, '空 last 视为首日');
A(streakUpdate({ last: '2026-09-29', n: 5 }, '2026-09-28').n === 5, '日期倒退不动（防改系统时间刷）');
A(mendStreak({ last: '2026-09-28', n: 7, best: 7 }, 0).ok === false, '没符不能补签');
const md = mendStreak({ last: '2026-09-28', n: 7, best: 7 }, 2);
A(md.ok === true && md.state.n === 10 && md.mends === 1, '补签恢复 3 日并扣一张符', md.state.n);

/* ---------- 9. 打卡过程化：不是点一下就完成 ---------- */
head('打卡过程化（主人提的核心问题）');
const T0 = 1000000;
const tk = taskCreate({ t: '闭目养神十分钟', kind: 'timer', min: 10 }, T0);
A(tk.kind === 'timer' && tk.target === 600, '计时课目标 600 秒', tk.target);
A(taskElapsed(tk, T0) === 0, '刚起步 0 秒');
A(taskElapsed(tk, T0 + 120000) === 120, '过了两分钟算 120 秒');
A(taskCanFinish(tk, T0 + 599000) === false, '差一秒也不算完成');
A(taskCanFinish(tk, T0 + 600000) === true, '满十分钟才放行');
A(taskLeft(tk, T0 + 120000) === 480, '剩余 480 秒', taskLeft(tk, T0 + 120000));
A(taskProgress(tk, T0 + 300000) === 0.5, '进度 0.5', taskProgress(tk, T0 + 300000));
A(taskProgress(tk, T0 + 900000) === 1, '超时进度封顶 1，不溢出');

const tp = taskPause(tk, T0 + 120000);
A(tp.since === null, '暂停后停止计时');
A(taskElapsed(tp, T0 + 600000) === 120, '暂停期间不涨（防挂着 App 白拿时间）', taskElapsed(tp, T0 + 600000));
A(taskCanFinish(tp, T0 + 600000) === false, '一直挂着不点继续，到不了终点');
const tr = taskResume(tp, T0 + 600000);
A(taskElapsed(tr, T0 + 660000) === 180, '继续后接着算', taskElapsed(tr, T0 + 660000));

const tq = taskQuit(tk, T0 + 60000);
A(tq.quit === 1 && tq.since === null, '切后台即暂停，并记一次离开');
A(taskQuit(tq, T0 + 60000).quit === 1, '已暂停时再退一次不重复计数');

const ta = taskCreate({ t: '喝一杯温水', kind: 'action', hold: 45 }, T0);
A(ta.target === 45, '起身课门槛 45 秒', ta.target);
A(taskCanFinish(ta, T0 + 10000) === false, '10 秒就点完成不给过（防秒点）');
A(taskCanFinish(ta, T0 + 45000) === true, '过了 45 秒才放行');
A(taskCreate({ t: '坏数据', kind: 'nope' }, T0).kind === 'action', '非法形态兜底为起身课');
A(taskCreate(null, T0).target === 0, '空动作不崩');

const lw = taskLeaveWord(tk, T0 + 120000);
A(lw.indexOf('明天接着来') >= 0, '中途退出的提示给出明日出口', lw);
A(['失败', '作废', '惩罚', '扣分', '前功尽弃'].filter((w) => lw.indexOf(w) >= 0).length === 0, '退出提示不含负面评判', lw);
A(taskLeaveWord(tk, T0 + 600000).indexOf('完成') >= 0, '做完了提示去点完成');

A(waitingLines(['a', 'b', 'c'], 0, 120) === 'a', '等待页起手第一句');
A(waitingLines(['a', 'b', 'c'], 250, 120) === 'c', '250 秒轮到第三句');
A(waitingLines(['a', 'b', 'c'], 360, 120) === 'a', '循环回到第一句（十分钟能读五句）');
A(waitingLines([], 0, 120) === null, '空句库不出错');

/* ---------- 10. 全局合规扫描 ---------- */
head('合规：全量文案扫描');
const ALL = [COURSE_DISCLAIMER, JING_SONG.text, JING_SONG.src, FOUR_SEASONS.text, FOUR_SEASONS.src]
  .concat(SHICHEN.map((s) => s.name + s.jing + s.jingFull))
  // ⚠️ acts 是对象数组，直接 join 会变成 [object Object] 扫了个寂寞 —— 拼 t+hint 才是真扫
  .concat(COURSES.map((c) => c.name + c.tip + c.bai + c.quote + c.src + c.acts.map((a) => a.t + a.hint).join('')))
  .concat([ANYTIME.name + ANYTIME.desc + ANYTIME.acts.map((a) => a.t + a.hint).join('')])
  .concat(SHICHEN_NOTES.map((t) => t.name + t.quote + t.src + t.bai + t.jing + t.jingFull));
ALL.forEach((s, i) => scan('第 ' + (i + 1) + ' 段', s));
A(ALL.every((s) => String(s).trim().length > 0), '无空文案');

console.log('\n----------------------------------------');
console.log(bad === 0 ? '日课验收全绿：' + n + ' 条断言' : '✗ 失败 ' + bad + ' / ' + n + ' 条');
process.exit(bad === 0 ? 0 : 1);
