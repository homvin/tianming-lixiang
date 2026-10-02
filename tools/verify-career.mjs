// 职业天赋报告验收：数据映射 + 报告纯函数
// 跑法：node tools/verify-career.mjs
import { chartFromLunar } from '../src/logic/chart-from-lunar.js';
import { careerReport } from '../src/logic/report.js';
import { careerReport as careerReportFromView } from '../src/logic/chart-view.js';
import { W5_TRADE, SS_FAMILY, FAMILY_TALENT, LEVEL_STYLE, W5_ENV, LEVEL_RHYTHM, W5_AVOID, CAREER_DAYUN } from '../src/data/career.js';
import { CITY_LIST } from '../src/data/constants.js';

let n = 0, bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

const FZ = CITY_LIST.findIndex((c) => c[0] === '福州');

/* ---------- 1. 数据层自洽 ---------- */
head('职业天赋数据层');
const WX = ['木', '火', '土', '金', '水'];
ok(WX.every((w) => Array.isArray(W5_TRADE[w]) && W5_TRADE[w].length >= 4), '五行→行业映射齐全（各≥4项）');
ok(Object.keys(SS_FAMILY).length === 10, '十神→家族映射覆盖十个十神', Object.keys(SS_FAMILY).length);
ok(new Set(Object.values(SS_FAMILY)).size === 5, '家族归为五类（官杀/印/财/食伤/比劫）');
ok(Object.keys(FAMILY_TALENT).length === 5 && Object.keys(LEVEL_STYLE).length === 3, '天赋家族×强弱风格数量正确');
ok(SS_FAMILY['正官'] === '官杀' && SS_FAMILY['伤官'] === '食伤' && SS_FAMILY['劫财'] === '比劫', '十神归类口径正确');

/* ---------- 2. 主人盘（身旺）报告 ---------- */
head('职业天赋报告（主人盘：1987 农历九月二十 23:00 福州）');
const mine = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: FZ, gender: 0, name: '主人' });
ok(mine.ok, '排盘成功', mine.error);
const rep = careerReport(mine.chart);
ok(rep.dayGan === '甲' && rep.dayWx === '木', '日主甲木读出', rep.dayGan + rep.dayWx);
ok(rep.level === '身旺' && rep.levelStyle.tag === LEVEL_STYLE['身旺'].tag, '身旺→开拓主导型', rep.levelStyle.tag);
ok(rep.yongWx === '土', '用神为土', rep.yongWx);
ok(Array.isArray(rep.yongTrades) && rep.yongTrades.length >= 4, '用神行业方向≥4项', rep.yongTrades.join('/'));
ok(rep.yongTrades.every((t) => W5_TRADE['土'].includes(t)), '用神行业确实取自土行映射');
ok(Array.isArray(rep.xiTrades), '喜神行业方向生成', rep.xiTrades.join('/'));
ok(rep.families.length > 0 && rep.families[0].key && rep.families[0].tag, '格局天赋至少取到一类', JSON.stringify(rep.families[0]));
ok(rep.families.every((f) => typeof f.weight === 'number' && f.weight > 0), '家族权重为正整数');
ok(typeof rep.summary === 'string' && rep.summary.indexOf(rep.levelStyle.tag) >= 0 && rep.summary.indexOf(rep.yongWx) >= 0, '白话总结串起了风格与用神');
ok(/不构成任何职业|文化学习|自我观察/.test(rep.disclaimer), '带职业免责防线');

/* ---------- 3. 强弱分支差异 ---------- */
head('强弱风格分支');
// 构造两个最小盘：仅强弱不同，其余同 — 验证分支取对
const base = { dayGan: '甲', strength: { level: '身旺' }, yong: { yongWx: '土', xi: ['金'], ji: ['水', '火'] }, shishen: { count: { 正官: 1, 食神: 2 } } };
const weak = careerReport({ ...base, strength: { level: '身弱' } });
ok(weak.levelStyle.tag === LEVEL_STYLE['身弱'].tag, '身弱→稳扎借力型', weak.levelStyle.tag);
const mid = careerReport({ ...base, strength: { level: '中和' } });
ok(mid.levelStyle.tag === LEVEL_STYLE['中和'].tag, '中和→灵活适配型', mid.levelStyle.tag);

/* ---------- 4. 十神家族聚合顺序 ---------- */
head('格局天赋聚合');
// 食神×2 + 伤官×1 → 食伤族权重3；正官×1 → 官杀权重1；食伤应排前
const fam = careerReport({ dayGan: '乙', strength: { level: '中和' }, yong: { yongWx: '火', xi: [], ji: [] }, shishen: { count: { 食神: 2, 伤官: 1, 正官: 1 } } }).families;
ok(fam[0].key === '食伤' && fam[0].weight === 3, '食伤族聚合为权重3且排第一', JSON.stringify(fam[0]));

/* ---------- 5. 模块同源（mp 端 report.js 引用丢失之鉴） ---------- */
head('careerReport 双出口同源');
ok(typeof careerReportFromView === 'function', 'chart-view.js 也导出 careerReport');
ok(careerReportFromView === careerReport, 'report.js 薄转发与 chart-view 实现是同一个函数');
// 降级盘也绝不抛错（旧结构盘兼容）
const oldShape = { dayGan: '甲', pillars: [] };
let degradedOk = false;
try { const d = careerReport(oldShape); degradedOk = d && d.summary && d.summary.length > 10 && d.ready === true; }
catch (e) { degradedOk = false; }
ok(degradedOk, '旧结构盘走 careerReport 不抛错且 summary 完整');

/* ---------- 6. 加深维度：环境 / 节奏 / 避坑 / 当前大运 ---------- */
head('报告加深维度（独立报告页用）');
ok(WX.every((w) => W5_ENV[w] && W5_ENV[w].tag && W5_ENV[w].text), '五行→环境氛围映射齐全（五×tag/text）');
ok(WX.every((w) => typeof W5_AVOID[w] === 'string' && W5_AVOID[w].length > 6), '五行→避坑提示齐全');
ok(Object.keys(LEVEL_RHYTHM).length === 3, '强弱→工作节奏共三档', Object.keys(LEVEL_RHYTHM).join('/'));
ok(Object.keys(CAREER_DAYUN).length === 10, '十神→事业语境覆盖十个十神', Object.keys(CAREER_DAYUN).length);

ok(rep.env && rep.env.tag === W5_ENV['土'].tag, '环境氛围取用神五行（土）', rep.env && rep.env.tag);
ok(rep.rhythm && rep.rhythm.tag === LEVEL_RHYTHM['身旺'].tag, '工作节奏取日主强弱（身旺）', rep.rhythm && rep.rhythm.tag);
ok(Array.isArray(rep.avoids), '避坑提示为数组', JSON.stringify(rep.avoids));
ok(rep.avoids.every((a) => a.wx && a.text && (rep.ji || []).indexOf(a.wx) >= 0), '避坑项全部来自忌神五行', rep.avoids.map((a) => a.wx).join('/'));
// 忌神为空时避坑也应安全为空（不抛错、不塞默认值）
const noJi = careerReport({ dayGan: '甲', strength: { level: '身旺' }, yong: { yongWx: '土', xi: [], ji: [] }, shishen: { count: {} } });
ok(Array.isArray(noJi.avoids) && noJi.avoids.length === 0, '无忌神时避坑为空数组（不硬塞）');

ok(rep.dayun !== null && rep.dayun !== undefined, '主人盘取到当前大运');
ok(rep.dayun && rep.dayun.gz && rep.dayun.gz.length === 2, '当前大运干支有效', rep.dayun && rep.dayun.gz);
ok(rep.dayun && rep.dayun.ss && Object.keys(CAREER_DAYUN).indexOf(rep.dayun.ss) >= 0, '大运天干十神有效（' + (rep.dayun ? rep.dayun.ss : '') + '）');
ok(rep.dayun && typeof rep.dayun.career === 'string' && rep.dayun.career.length > 0, '大运事业语境非空', rep.dayun && rep.dayun.career);
ok(rep.dayun && rep.dayun.age && /岁/.test(rep.dayun.age), '大运年龄段有输出', rep.dayun && rep.dayun.age);
// 无大运数据（降级盘）不抛错
ok(careerReport(oldShape).dayun === null, '无大运数据的盘 dayun 为 null（不抛错）');

/* ---------- 汇总 ---------- */
console.log('\n============================');
console.log(bad === 0 ? '全部通过 ✅  ' + n + '/' + n : '有 ' + bad + ' 条未通过 ❌  （共 ' + n + ' 条）');
console.log('============================');
process.exit(bad === 0 ? 0 : 1);
