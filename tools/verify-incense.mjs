// 本命神 · 每日三炷香 验收：纯函数行为 + 地支图路径约定 + 禁用词扫描
// 跑法：node tools/verify-incense.mjs
import {
  INCENSE_MAX, INCENSE_WORDS, INCENSE_FULL,
  incenseToday, lightIncense,
  ZHI_PIN, godImgOf, BEAST, GUARD, godOf,
} from '../src/logic/chart-view.js';

let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

/* 禁用词：命理只作参照，不许断言吉凶、不许把话说死 */
const BAN = ['克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百'];
function scan(tag, txt) {
  const s = String(txt === undefined || txt === null ? '' : txt);
  const hit = BAN.filter((w) => s.indexOf(w) >= 0);
  A(hit.length === 0, tag + ' 不应出现禁用词「' + hit.join('、') + '」（片段：' + s.slice(0, 30) + '）');
}

/* ---------- 1. 常量 ---------- */
head('香火常量');
A(INCENSE_MAX === 3, '每天三炷（INCENSE_MAX=3）', INCENSE_MAX);
A(Object.keys(INCENSE_WORDS).length === 3, '三炷各有祝语', Object.keys(INCENSE_WORDS).length);
[1, 2, 3].forEach((i) => {
  A(!!INCENSE_WORDS[i], '第 ' + i + ' 炷祝语非空');
  scan('第 ' + i + ' 炷祝语', INCENSE_WORDS[i]);
});
scan('上满提示', INCENSE_FULL);
A(INCENSE_FULL.indexOf('明日再来') >= 0, '上满提示给出「明日再来」的出口');

/* ---------- 2. incenseToday：跨天归零与坏档降级 ---------- */
head('incenseToday 归零与降级');
A(incenseToday(null, 'D1').n === 0, '无档 → 0 炷');
A(incenseToday(undefined, 'D1').n === 0, 'undefined → 0 炷');
A(incenseToday({ date: 'D1', n: 2 }, 'D1').n === 2, '同日读档保留计数');
A(incenseToday({ date: 'D0', n: 2 }, 'D1').n === 0, '跨天自动归零');
A(incenseToday({ date: 'D1', n: 99 }, 'D1').n === 3, '超上限夹回 3');
A(incenseToday({ date: 'D1', n: -5 }, 'D1').n === 0, '负数坏档 → 0');
A(incenseToday({ date: 'D1', n: 'x' }, 'D1').n === 0, '非数字坏档 → 0');
A(incenseToday({ date: 'D1', n: 2.7 }, 'D1').n === 2, '小数向下取整');

/* ---------- 3. lightIncense：上一炷的完整生命周期 ---------- */
head('lightIncense 一天三炷');
const D = '2026-09-27';
let s = { date: D, n: 0 };
let r = lightIncense(s, D);
A(r.lit === true && r.state.n === 1, '第一炷点上（n=1）', JSON.stringify(r));
A(r.word === INCENSE_WORDS[1], '第一炷报第一炷祝语', r.word);
r = lightIncense(r.state, D);
A(r.lit === true && r.state.n === 2, '第二炷点上（n=2）');
A(r.word === INCENSE_WORDS[2], '第二炷报第二炷祝语');
r = lightIncense(r.state, D);
A(r.lit === true && r.state.n === 3, '第三炷点上（n=3）');
A(r.word === INCENSE_WORDS[3], '第三炷报第三炷祝语');
const full = r.state;
r = lightIncense(full, D);
A(r.lit === false, '第四炷被温和拦下（lit=false）');
A(r.word === INCENSE_FULL, '拦下时报上满提示', r.word);
A(r.state.n === 3, '拦下时计数不再涨');
A(full.n === 3 && JSON.stringify(full) === JSON.stringify(r.state), '拦下时不改写状态');
r = lightIncense({ date: D, n: 3 }, '2026-09-28');
A(r.lit === true && r.state.n === 1 && r.state.date === '2026-09-28', '次日重新可上，从第一炷起');

/* ---------- 4. 神像路径约定 ---------- */
head('神像位约定');
A(Object.keys(ZHI_PIN).length === 12, '十二地支拼音映射齐全', Object.keys(ZHI_PIN).length);
A(new Set(Object.keys(ZHI_PIN)).size === 12, '映射无重复键');
const BEAST_KEYS = Object.keys(BEAST).sort().join('');
const PIN_KEYS = Object.keys(ZHI_PIN).sort().join('');
A(BEAST_KEYS === PIN_KEYS, '映射键与生肖表口径一致');
A(Object.keys(GUARD).sort().join('') === PIN_KEYS, '映射键与守护神表口径一致');
Object.keys(ZHI_PIN).forEach((z) => {
  A(/^[a-z]+$/.test(ZHI_PIN[z]), '地支 ' + z + ' 拼音为纯小写字母', ZHI_PIN[z]);
});

/* godImgOf：有年支出 /static/gods/{拼音}.png，无年支空串 */
const mk = (zhi) => ({ pillars: [{ gz: ['甲', zhi] }], dayGan: '甲' });
A(godImgOf(mk('子')) === '/static/gods/zi.png', '子年 → /static/gods/zi.png', godImgOf(mk('子')));
A(godImgOf(mk('酉')) === '/static/gods/you.png', '酉年 → you.png（赵公明）', godImgOf(mk('酉')));
A(godImgOf({ pillars: [] }) === '', '无四柱 → 空串（页面走占位框）');
A(godImgOf({}) === '', '空盘 → 空串（不抛错）');
A(godImgOf(null) === undefined || godImgOf(null) === '', 'null 盘不抛错');

/* 2026-09-29：神名去掉日主五行尾缀（主人拍板），只留守护神尊号 */
const g = godOf(mk('卯'));
A(g.name === '灵宝天尊', '卯 → 灵宝天尊封号（不带·甲木）', g.name);
A(g.name.indexOf('甲') < 0 && g.name.indexOf('木') < 0, '神名里没有日主与五行字残留', g.name);

/* 神像图：H5/App 用包内图，小程序不打包（体积让给内容）—— Node 侧取到的是包内路径 */
A(/static\/gods\/mao\.png/.test(String(godImgOf(mk('卯')))), 'H5/App 神像走包内图', godImgOf(mk('卯')));

console.log((bad ? '❌' : '✅') + ' 本命神香火断言 ' + n + ' 条' + (bad ? '，失败 ' + bad + ' 处' : '，全部通过'));
process.exit(bad ? 1 : 0);
