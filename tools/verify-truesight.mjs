// 本命真解验收：十章数据层 + 报告纯函数 + 关卡 + 合规
// 跑法：node tools/verify-truesight.mjs
import { chartFromLunar } from '../src/logic/chart-from-lunar.js';
import { truesightReport } from '../src/logic/chart-view.js';
import TRUE from '../src/data/truesight.js';
import { CITY_LIST } from '../src/data/constants.js';

let n = 0, bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

const FZ = CITY_LIST.findIndex((c) => c[0] === '福州');
const WX = ['木', '火', '土', '金', '水'];
const GANS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];

/* ---------- 1. 数据层自洽 ---------- */
head('真解数据层');
const ORDER = TRUE.TRUE_ORDER;
ok(ORDER.length === 10, '十章目录', ORDER.length);
ok(ORDER.map((c) => c.idx).join('') === '壹贰叁肆伍陆柒捌玖拾', '章序号从壹到拾', ORDER.map((c) => c.idx).join(''));
ok(ORDER.every((c) => c.key && c.title && c.sub), '每章都有 key / title / sub');
const freeKeys = ORDER.filter((c) => c.free).map((c) => c.key);
ok(freeKeys.length === 3, '免费速览三章', freeKeys.join('/'));
ok(freeKeys.join(',') === 'overview,persona,career', '免费章为总览 / 性格 / 事业', freeKeys.join(','));
ok(ORDER.filter((c) => !c.free).length === 7, '付费章七章');

ok(WX.every((w) => (TRUE.WX_LACK[w] || '').length > 15), '五行缺的白话齐全', WX.filter((w) => !(TRUE.WX_LACK[w] || '').length).join('/'));
ok(WX.every((w) => (TRUE.WX_MANY[w] || '').length > 10), '五行偏盛白话齐全');
ok(['旺', '相', '休', '囚', '死'].every((s) => (TRUE.WX_STATE_BAI[s] || '').length > 5), '旺相休囚死都有白话');
ok(['both', 'zheng', 'pian', 'none'].every((k) => (TRUE.WEALTH_STYLE[k] || '').length > 15), '财星四档路数齐全');
ok(['f', 'm'].every((g) => ['has', 'heavy', 'none'].every((k) => (TRUE.LOVE_STAR[g] || {})[k])), '财与情：男女各三档措辞齐全');
ok(['顺', '平', '压'].every((t) => TRUE.LUCK_TONE[t] && TRUE.YEAR_TONE[t]), '大运 / 流年三档基调齐全');
ok(TRUE.TIAOHOU_WEN && TRUE.TIAOHOU_SRC.indexOf('滴天髓') >= 0, '调候挂《滴天髓》原句');
ok(TRUE.SS_WEN && TRUE.SS_SRC.indexOf('三命通会') >= 0, '十神挂《三命通会》原句');
ok(TRUE.WEALTH_WEN && TRUE.WEALTH_SRC.indexOf('三命通会') >= 0, '财星挂《三命通会》原句');
ok(TRUE.TRUE_DISCLAIMER.length > 30 && TRUE.LOCK_TEXT.length > 30, '免责与解锁说明非空');

/* ---------- 2. 主人盘十章 ---------- */
head('本命真解（主人盘：1987 农历九月二十 23:00 福州）');
const mine = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: FZ, gender: 0, name: '主人' });
ok(mine.ok, '排盘成功', mine.error);
const r = truesightReport(mine.chart);
ok(r.ready === true, '报告 ready');
['overview', 'element', 'persona', 'talent', 'career', 'wealth', 'love', 'luck', 'year', 'sha', 'life'].forEach((k) => {
  ok(!!r[k], '章·' + k + ' 有内容');
});

// 壹
ok(r.overview.gz === '丁卯 辛亥 甲子 丙子', '壹 · 四柱串', r.overview.gz);
ok(r.overview.dayGan === '甲' && r.overview.dayWx === '木', '壹 · 日主甲木');
ok(r.overview.level === '身旺' && r.overview.yongWx === '土', '壹 · 身旺、用神土', r.overview.level + '/' + r.overview.yongWx);
ok(Array.isArray(r.overview.xi) && r.overview.xi.length >= 1 && Array.isArray(r.overview.ji), '壹 · 喜忌成组', JSON.stringify(r.overview.xi));
ok(r.overview.xunkong.length >= 1 && r.overview.xunkong[0].name === '空亡', '壹 · 空亡带出');
// 贰
ok(r.element.five && Object.keys(r.element.five).length === 5, '贰 · 五行分布五项');
ok(r.element.lack.length === 1 && r.element.lack[0].wx === '土', '贰 · 缺水？实为缺土', r.element.lack.map((l) => l.wx).join(''));
ok(r.element.manyText.length > 8, '贰 · 偏盛文案');
ok(r.element.state.length === 5, '贰 · 旺相休囚死五行全', r.element.state.length);
ok(r.element.tiaohou && r.element.tiaohou.need === '火', '贰 · 调候喜火', r.element.tiaohou && r.element.tiaohou.need);
// 叁
ok(r.persona.base && r.persona.base.gan === '甲木', '叁 · 底色甲木', r.persona.base && r.persona.base.gan);
ok(r.persona.season && r.persona.season.key === '冬', '叁 · 四时气质属冬');
ok(!('charge' in r.persona), '叁 · 充电/耗神挪到拾章，不重复');
// 肆
ok(r.talent.families.length >= 1 && r.talent.families[0].tag, '肆 · 十神家族有标签', r.talent.families.length);
ok(r.talent.wen.length > 20, '肆 · 带六神定义原句');
// 伍
ok(r.career.yongTrades.length > 0, '伍 · 用神行业有清单', r.career.yongTrades.length);
ok(r.career.env && r.career.rhythm && r.career.avoids.length > 0, '伍 · 环境 / 节奏 / 避坑齐');
// 陆
ok(r.wealth.key === 'none' && r.wealth.stars.length === 0, '陆 · 主人盘财星不显', r.wealth.key);
ok(r.love.stars.join('') === '正官七杀', '陆 · 坤造夫星取官杀', r.love.stars.join(''));
ok(r.love.tip.length > 10, '陆 · 感情措辞非空');
// 柒
ok(r.luck.curGz === '乙卯', '柒 · 当前乙卯运', r.luck.curGz);
ok(r.luck.steps.length >= 6, '柒 · 大运步数', r.luck.steps.length);
ok(r.luck.steps.filter((s) => s.cur).length === 1, '柒 · 当前运唯一命中', r.luck.steps.filter((s) => s.cur).length);
ok(r.luck.steps.every((s) => s.toneTag), '柒 · 每步都有基调标签');
// 捌
ok(r.year.gz === '丙午', '捌 · 流年丙午', r.year.gz);
ok(r.year.toneText.length > 8, '捌 · 流年基调白话');
ok(r.year.good.length + r.year.bad.length > 0, '捌 · 流年有条目');
// 玖
ok(r.sha.items.length === 6 && r.sha.total >= 6, '玖 · 取六条神煞', r.sha.items.length + '/' + r.sha.total);
ok(r.sha.items.every((s) => s.wen && s.src && s.bai), '玖 · 每条都带原句 / 出处 / 白话');
// 拾
ok(r.life.charge.length > 8 && r.life.drains.length > 0, '拾 · 充电与耗神齐');
ok(r.life.tiaohou.length > 10, '拾 · 调候建议非空');
ok(/文化学习|自我观察/.test(r.disclaimer), '带免责防线');

/* ---------- 3. 十天干全覆盖 ---------- */
head('十天干全覆盖');
const base = {
  strength: { level: '中和' }, yong: { yongWx: '土', xi: ['金'], ji: ['水'] },
  shishen: { count: { 正官: 1 }, spouseStar: ['正官'], spouseN: 1, hasSpouse: true },
  five: { 木: 1, 火: 1, 土: 1, 金: 1, 水: 1 }, missing: [], top: '木',
  wxState: [{ wx: '木', state: '旺', rank: 0 }], tiaohou: { need: '火', key: '平', txt: '调候测试文案' },
  dayun: [{ gz: '甲子', startAge: 3, endAge: 12, startYear: 2000, endYear: 2009, ssGan: '比肩' }], currentIdx: 0,
  dayunQixiang: [{ gz: '甲子', age: '3–12 岁', ss: '比肩', tone: '平', text: '平运测试' }],
  liunianNotes: [{ year: 2026, gz: '丙午', good: ['顺势一条'], bad: ['留意一条'], tone: '顺' }],
  currentYear: 2026, currentYearGZ: '丙午', spouseText: '夫妻宫测试文案', dayMasterText: '日主测试文案',
};
let ganOk = true, ganMsg = '';
GANS.forEach((g) => {
  const rr = truesightReport({ ...base, dayGan: g, pillars: [{ gz: g + '子' }, { gz: '丙寅' }, { gz: g + '子' }, { gz: g + '子' }] });
  if (!rr.ready) { ganOk = false; ganMsg += g + '(未ready) '; }
  else if (!rr.overview || !rr.persona || !rr.career) { ganOk = false; ganMsg += g + '(缺章) '; }
});
ok(ganOk, '十个日主都能出十章报告', ganMsg);

/* ---------- 4. 财星分支 ---------- */
head('财星路数分支');
const wCase = (count) => truesightReport({ ...base, dayGan: '甲', shishen: { ...base.shishen, count }, pillars: [{ gz: '甲子' }, { gz: '丙寅' }, { gz: '甲子' }, { gz: '甲子' }] }).wealth;
ok(wCase({ 正财: 1, 偏财: 1 }).key === 'both', '正财+偏财 → both');
ok(wCase({ 正财: 2 }).key === 'zheng', '只有正财 → zheng');
ok(wCase({ 偏财: 1 }).key === 'pian', '只有偏财 → pian');
ok(wCase({ 正官: 2 }).key === 'none', '无财星 → none');
ok(wCase({ 正财: 1, 偏财: 1 }).stars.join('') === '正财偏财', '财星清单正确');

/* ---------- 5. 感情分支（男女 × 三档） ---------- */
head('财与情措辞分支');
const loveCase = (gender, shishen) => truesightReport({ ...base, dayGan: '甲', gender, shishen, pillars: [{ gz: '甲子' }, { gz: '丙寅' }, { gz: '甲子' }, { gz: '甲子' }] }).love;
ok(loveCase(0, { count: {}, spouseStar: ['正官'], spouseN: 1, hasSpouse: true }).tip === TRUE.LOVE_STAR.f.has, '坤造 · 夫星一位 → has');
ok(loveCase(0, { count: {}, spouseStar: ['正官', '七杀'], spouseN: 2, hasSpouse: true }).tip === TRUE.LOVE_STAR.f.heavy, '坤造 · 官杀偏重 → heavy');
ok(loveCase(0, { count: {}, spouseStar: [], spouseN: 0, hasSpouse: false }).tip === TRUE.LOVE_STAR.f.none, '坤造 · 夫星不显 → none');
ok(loveCase(1, { count: {}, spouseStar: ['正财'], spouseN: 1, hasSpouse: true }).tip === TRUE.LOVE_STAR.m.has, '乾造 · 妻星一位 → has');
ok(loveCase(1, { count: {}, spouseStar: [], spouseN: 0, hasSpouse: false }).tip === TRUE.LOVE_STAR.m.none, '乾造 · 妻星不显 → none');

/* ---------- 6. 降级：绝不抛错 ---------- */
head('降级盘安全');
const hard = [null, undefined, {}, { dayGan: '甲' }, { dayGan: '甲', pillars: [] }, { dayGan: '甲', pillars: [{}, {}, {}, {}], strength: {}, yong: {}, shishen: {} }];
let dOk = true, dMsg = '';
hard.forEach((c, i) => {
  try {
    const rr = truesightReport(c);
    if (!rr || !Array.isArray(rr.order) || rr.order.length !== 10) { dOk = false; dMsg += '#' + i + ' 结构不全 '; }
  } catch (e) { dOk = false; dMsg += '#' + i + ' 抛错:' + e.message + ' '; }
});
ok(dOk, '空盘 / 半截盘走报告不抛错且结构完整', dMsg);
ok(truesightReport({}).ready === false, '无四柱时 ready=false（页面走空态）');
ok(truesightReport({ dayGan: '甲', pillars: [{}] }).ready === true, '有四柱即出报告（半截盘也尽力出）');
ok(truesightReport({}).order.length === 10, '未 ready 也给出完整目录（页面不塌）');

/* ---------- 7. 合规：自写文案禁用词扫描（古籍原句豁免） ---------- */
head('禁用词扫描（自写文案，古籍原句豁免）');
const BANNED = ['克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百'];
const texts = [];
WX.forEach((w) => texts.push(TRUE.WX_LACK[w], TRUE.WX_MANY[w]));
['旺', '相', '休', '囚', '死'].forEach((s) => texts.push(TRUE.WX_STATE_BAI[s]));
['both', 'zheng', 'pian', 'none'].forEach((k) => texts.push(TRUE.WEALTH_STYLE[k]));
['f', 'm'].forEach((g) => ['has', 'heavy', 'none'].forEach((k) => texts.push(TRUE.LOVE_STAR[g][k])));
['顺', '平', '压'].forEach((t) => texts.push(TRUE.LUCK_TONE[t], TRUE.YEAR_TONE[t]));
texts.push(TRUE.TRUE_DISCLAIMER, TRUE.LOCK_TEXT);
ORDER.forEach((c) => texts.push(c.title, c.sub));
const hits = [];
texts.forEach((t) => {
  if (typeof t !== 'string') return;
  BANNED.forEach((b) => { if (t.indexOf(b) >= 0) hits.push(b + '：「' + t.slice(0, 26) + '」'); });
});
ok(hits.length === 0, '自写文案无禁用词（克/冲/凶/散/离/注定/必定/一定/百分百）', hits.join(' ; '));

/* ---------- 汇总 ---------- */
console.log('\n============================');
console.log(bad === 0 ? '全部通过 ✅  ' + n + '/' + n : '有 ' + bad + ' 条未通过 ❌  （共 ' + n + ' 条）');
console.log('============================');
process.exit(bad === 0 ? 0 : 1);
