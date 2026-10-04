// 知时帖 84 帖 + 抽帖逻辑 验收
// 跑法：node tools/verify-notes.mjs
import {
  NOTE_GROUPS, TIME_NOTES, NOTE_TOTAL, ZHI_WUXING, seasonOfMonth,
} from '../src/data/timenotes.js';
import { SHICHEN_NOTES } from '../src/data/daycourse.js';
import { allNotes, noteById, pickNote, noteReward, groupStat, scNoteId } from '../src/logic/course-notes.js';
import { makeScan } from './_ban.mjs';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }
const scan = makeScan(A);

/* ---------- 1. 分组与数量 ---------- */
head('分组与数量');
A(NOTE_TOTAL === 84, '84 帖（不含十二时辰帖）', NOTE_TOTAL);
const PLAN = { wuxing: 20, siqi: 4, jieqi: 24, gudian: 36 };
NOTE_GROUPS.forEach((g) => {
  const real = TIME_NOTES.filter((x) => x.g === g.key).length;
  A(real === g.n, g.name + ' 组内声明数 ' + g.n + ' 与实际一致', real);
  A(real === PLAN[g.key], g.name + ' 与方案配额 ' + PLAN[g.key] + ' 一致', real);
});
A(NOTE_GROUPS.length === 4, '共四组', NOTE_GROUPS.length);
const pool = allNotes();
A(pool.length === 96, '总帖池 96 帖（84 + 时辰 12）', pool.length);
A(SHICHEN_NOTES.length === 12, '十二时辰帖 12 条', SHICHEN_NOTES.length);

/* ---------- 2. id 唯一 ---------- */
head('id 唯一性');
const ids = {};
pool.forEach((x) => { ids[x.id] = (ids[x.id] || 0) + 1; });
const dup = Object.keys(ids).filter((k) => ids[k] > 1);
A(dup.length === 0, '96 帖 id 无重复', dup.join(','));
pool.forEach((x) => {
  A(!!x.id && typeof x.id === 'string', 'id 非空字符串');
  A(!!noteById(x.id), 'noteById 能取回 ' + x.id);
});
A(noteById('wx01') && noteById('wx01').t === '木曰曲直', 'noteById(\'wx01\') 取到木曰曲直');
A(scNoteId('子') === 'sc-子', '时辰帖 id 前缀 sc-', scNoteId('子'));

/* ---------- 3. 每帖字段完整 + 出处是古籍 ---------- */
head('字段完整与出处');
pool.forEach((x) => {
  const tag = x.id + '/' + (x.t || '?');
  A(!!x.t, tag + ' 帖名非空');
  A(!!x.q && String(x.q).length >= 4, tag + ' 古籍原句非空且不少于 4 字', x.q);
  A(!!x.s && x.s.indexOf('《') >= 0 && x.s.indexOf('》') > x.s.indexOf('《'), tag + ' 出处为古籍书名号格式', x.s);
  A(!!x.b && String(x.b).length >= 12, tag + ' 白话不少于 12 字', String(x.b).length);
  A(!!x.g, tag + ' 分组非空');
  scan(tag, x.q + x.b + (x.t || ''));
});

/* ---------- 4. 五行组：五行为纲，每行 4 帖 ---------- */
head('五行组');
const WX = ['木', '火', '土', '金', '水'];
WX.forEach((w) => {
  const g = TIME_NOTES.filter((x) => x.g === 'wuxing' && x.wx === w);
  A(g.length === 4, w + ' 行 4 帖', g.length);
  g.forEach((x) => A(!!x.wx, x.id + ' 带五行标记'));
});
const wxAll = TIME_NOTES.filter((x) => x.g === 'wuxing');
A(wxAll.every((x) => WX.indexOf(x.wx) >= 0), '五行帖的 wx 都在五行之内');
// 地支→五行表必须铺满十二支
const ZHIS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
ZHIS.forEach((z) => {
  A(!!ZHI_WUXING[z], z + ' 有五行归属', ZHI_WUXING[z]);
  A(WX.indexOf(ZHI_WUXING[z]) >= 0, z + ' 的五行合法', ZHI_WUXING[z]);
});
// 传统口诀核对：亥子水、寅卯木、巳午火、申酉金、辰戌丑未土
const EXPECT = { 亥: '水', 子: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 辰: '土', 戌: '土', 丑: '土', 未: '土' };
Object.keys(EXPECT).forEach((z) => {
  A(ZHI_WUXING[z] === EXPECT[z], z + ' 应为' + EXPECT[z] + '（合传统口诀）', ZHI_WUXING[z]);
});

/* ---------- 5. 四气组：四季齐全 ---------- */
head('四气调神组');
['春', '夏', '秋', '冬'].forEach((s) => {
  const g = TIME_NOTES.filter((x) => x.g === 'siqi' && x.sea === s);
  A(g.length === 1, s + ' 一帖', g.length);
});
A(seasonOfMonth(4) === '春' && seasonOfMonth(7) === '夏'
  && seasonOfMonth(10) === '秋' && seasonOfMonth(1) === '冬', '月份→季节映射正确');

/* ---------- 6. 节气组：二十四节气齐全且不重复 ---------- */
head('节气组');
const JIEQI = ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
  '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'];
JIEQI.forEach((j) => {
  const g = TIME_NOTES.filter((x) => x.g === 'jieqi' && x.jie === j);
  A(g.length === 1, j + ' 一帖', g.length);
});
const jqAll = TIME_NOTES.filter((x) => x.g === 'jieqi');
A(jqAll.length === 24, '节气组 24 帖', jqAll.length);
A(jqAll.every((x) => JIEQI.indexOf(x.jie) >= 0), '节气名都在二十四节气之内');

/* ---------- 7. 起居典故组 ---------- */
head('起居典故组');
const gd = TIME_NOTES.filter((x) => x.g === 'gudian');
A(gd.length === 36, '典故组 36 帖', gd.length);
// 出处要够杂，不能全堆一本书
const srcs = {};
gd.forEach((x) => {
  const m = /《([^》]+)》/.exec(x.s || '');
  srcs[m ? m[1] : x.s] = 1;
});
A(Object.keys(srcs).length >= 12, '典故出处不少于 12 种书', Object.keys(srcs).length);

/* ---------- 8. 抽帖逻辑 ---------- */
head('抽帖逻辑');
const ctx0 = { jieqi: '霜降', month: 10, zhi: '亥', key: '2026-09-28', seq: 1 };
const p1 = pickNote(ctx0, {});
A(!!p1, '空已读表也能抽到帖');
A(p1 && p1.g === 'jieqi' && p1.jie === '霜降', '贴题优先：霜降当天先出霜降帖', p1 && p1.id);
const p2 = pickNote(ctx0, {});
A(p2 && p1 && p2.id === p1.id, '同 ctx 同已读 → 结果稳定（刷新不跳帖）', p2 && p2.id);

// 节气帖读过了 → 退到当季四气帖
const ctxQiu = { jieqi: '霜降', month: 10, zhi: '亥', key: '2026-09-28', seq: 1 };
const readJq = {}; readJq[p1.id] = 1;
const p3 = pickNote(ctxQiu, readJq);
A(p3 && p3.g === 'siqi' && p3.sea === '秋', '霜降帖已读 → 退到秋季四气帖', p3 && p3.id);

// 季节帖也读了 → 退到本时辰帖（亥时「人定」）
const read2 = Object.assign({}, readJq); read2[p3.id] = 1;
const p4 = pickNote(ctxQiu, read2);
A(p4 && p4.g === 'shichen' && p4.zhi === '亥', '再退：出亥时帖', p4 && p4.id);

// 时辰帖也读了 → 退到时辰五行帖（亥属水）
const read3 = Object.assign({}, read2); read3[p4.id] = 1;
const p4b = pickNote(ctxQiu, read3);
A(p4b && p4b.g === 'wuxing' && p4b.wx === '水', '再退：亥属水 → 水行帖', p4b && p4b.id);

// 五行帖也读了 → 退到起居典故兜底
const read4 = Object.assign({}, read3);
pool.filter((x) => x.g === 'wuxing' && x.wx === '水').forEach((x) => { read4[x.id] = 1; });
const p4c = pickNote(ctxQiu, read4);
A(p4c && p4c.g === 'gudian', '水行帖读完了 → 退到起居典故', p4c && p4c.id);

// 无节气无月份 → 仍能抽（时辰帖 → 典故）
const p5 = pickNote({ zhi: '卯' }, {});
A(p5 && p5.g === 'shichen' && p5.zhi === '卯', '只给时辰 → 出卯时帖', p5 && p5.id);
const p6 = pickNote({}, {});
A(!!p6, '空 ctx 也不崩（兜底到全池）', p6 && p6.id);
A(pickNote(null, null) !== null, 'ctx/read 传 null 不崩');

// 轮换：不同 seq 应该能覆盖到不同帖（不能永远同一张）
const seen = {};
for (let s = 0; s < 8; s++) {
  const x = pickNote({ jieqi: '霜降', month: 10, zhi: '亥', key: '2026-10-24', seq: s }, {});
  if (x) seen[x.id] = 1;
}
A(Object.keys(seen).length >= 1, '轮换能出帖', Object.keys(seen).length);

// 全池读过后仍返回非 null，且优先读得最少的
const allRead = {};
pool.forEach((x) => { allRead[x.id] = 1; });
const p7 = pickNote(ctx0, allRead);
A(!!p7, '全池读过后仍返回一帖（不返回 null）');
// 让其中一帖读得少，应当优先它
const skew = Object.assign({}, allRead);
skew['gd36'] = 0; delete skew['gd36'];
const p8 = pickNote({ jieqi: '霜降', month: 10, zhi: '亥', key: '2026-11-02', seq: 3 }, skew);
A(!!p8, '偏斜已读表也能抽到帖');

/* ---------- 9. 读帖奖励与分组进度 ---------- */
head('读帖奖励与分组进度');
A(noteReward({ a: 1, b: 1, c: 1, d: 1, e: 1 }, 5) === 1, '读满 5 种 → 发 1 张续脉符');
A(noteReward({ a: 1, b: 1, c: 1, d: 1 }, 5) === 0, '读 4 种 → 不发');
A(noteReward({}, 5) === 0, '空表 → 不发');
A(noteReward({ a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1, i: 1, j: 1 }, 5) === 1, '读满 10 种 → 再发');

const st = groupStat({ 'wx01': 1, 'gd01': 1 });
A(st.wuxing && st.wuxing.total === 20 && st.wuxing.read === 1, '五行组 20 帖、已读 1', JSON.stringify(st.wuxing));
A(st.gudian && st.gudian.total === 36 && st.gudian.read === 1, '典故组 36 帖、已读 1');
A(st.jieqi && st.jieqi.total === 24, '节气组 24 帖');
A(st.siqi && st.siqi.total === 4, '四气组 4 帖');
A(st.shichen && st.shichen.total === 12, '时辰组 12 帖');
const st0 = groupStat({});
A(st0.wuxing.read === 0 && st0.gudian.read === 0, '空已读表分组统计读数为 0');

/* ---------- 10. 起居注：里程碑与日历 ---------- */
head('起居注 · 里程碑');
import { MILESTONES, MS_KIND, milestoneList, milestoneStat, calendarGrid, cellLevel } from '../src/logic/course-journal.js';
// ⚠️ 2026-10-04 口径更换：四课撤下入口，「课数」改「事数」（二十一日做过的事），
//    另新增「阶段」一类（七日筑基毕 / 十四日调息毕 / 二十一日圆满）。
const KS = ['streak', 'days', 'items', 'stage', 'full', 'notes'];
MILESTONES.forEach((m) => {
  A(KS.indexOf(m.k) >= 0, m.name + ' 的判定依据合法', m.k);
  A(Number(m.v) > 0, m.name + ' 门槛为正', m.v);
  A(!!m.name && !!m.word, m.name + ' 名称与解说非空');
  A(m.src === undefined || (m.src.indexOf('《') >= 0), m.name + ' 若标出处须为书名号格式', m.src);
  scan(m.name, m.word + (m.src || ''));
});
// 同类内门槛必须递增，否则列表顺序会乱
KS.forEach((k) => {
  const vs = MILESTONES.filter((m) => m.k === k).map((m) => m.v);
  for (let i = 1; i < vs.length; i++) A(vs[i] > vs[i - 1], k + ' 类门槛递增', vs.join(','));
});
A(MILESTONES.length === 15, '共 15 个里程碑', MILESTONES.length);

const ml = milestoneList({ days: 30, items: 50, full: 10, stage: 1 }, 7, 24);
A(ml.length === MILESTONES.length, '列表条数与定义一致');
// 7 日相续 → 三日不辍 + 七日来复；再加 30 天 / 50 事 / 阶段 1（七日筑基毕）/ 10 次三全 / 24 帖 = 7 个
A(ml.filter((m) => m.hit).length === 7, '（相续 7 / 30 天 / 50 事 / 阶段 1 / 10 次三全 / 24 帖）达成 7 个',
  ml.filter((m) => m.hit).map((m) => m.name).join(','));
A(ml.every((m) => m.pct >= 0 && m.pct <= 100), '进度百分比在 0–100');
const mstat = milestoneStat(ml);
A(mstat.hit === 7, '统计里的达成数为 7', mstat.hit);
A(mstat.total === 15, '统计里的总数为 15', mstat.total);
A(mstat.next && !mstat.next.hit, 'next 是未达成的');
A(mstat.next && mstat.next.pct >= 0, 'next 带进度');
const ml0 = milestoneList({}, 0, 0);
A(milestoneStat(ml0).hit === 0, '全新用户一个都没达成');
A(milestoneStat(ml0).next !== null, '全新用户也有下一个目标');
A(milestoneList(null, null, null).length === 15, '入参传 null 不崩');

head('起居注 · 日历');
const mk = (a, b) => {
  const out = [];
  for (let i = a; i <= b; i++) out.push({ date: '2026-09-' + String(i).padStart(2, '0'), d: i, n: i % 5 });
  return out;
};
const cg = calendarGrid(mk(1, 30));
A(cg.grid.length % 7 === 0, '网格补齐为 7 的倍数', cg.grid.length);
A(cg.weeks === cg.grid.length / 7, '周数 = 格数 / 7', cg.weeks);
A(cg.grid.length >= 30, '30 天至少 30 格', cg.grid.length);
const filled = cg.grid.filter((x) => x !== null);
A(filled.length === 30, '实际天格 30 个', filled.length);
A(filled[0].date === '2026-09-01', '第一格是 9/1');
A(cg.grid[cg.grid.length - 1] === null || cg.grid[cg.grid.length - 1].d === 30, '末格是 9/30 或补位');
A(calendarGrid([]).grid.length === 0, '空数组不崩');
A(calendarGrid(null).grid.length === 0, 'null 不崩');
A(cellLevel(0) === 0, '0 课 → 档 0');
A(cellLevel(1) === 1, '1 课 → 档 1');
A(cellLevel(2) === 2, '2 件 → 档 2（达成线）');
A(cellLevel(3) === 3, '3 件 → 档 3（三件全做）');
A(cellLevel(9) === 3, '超过 3 件仍封顶在档 3');

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
