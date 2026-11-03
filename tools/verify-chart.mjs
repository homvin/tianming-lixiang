// 命籍细盘新增报告验收：yunStrip 气象挂接 + 关系/健康/感情纯函数
// 跑法：node tools/verify-chart.mjs
import { chartFromLunar } from '../src/logic/chart-from-lunar.js';
import { yunStrip, relationReport, healthReport, loveReport, shaGroups, chartMeta, careerReport } from '../src/logic/chart-view.js';
import { CITY_LIST } from '../src/data/constants.js';

let n = 0, bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

const FZ = CITY_LIST.findIndex((c) => c[0] === '福州');
head('排盘与报告（主人盘：1987 农历九月二十 23:00 福州，女）');
const mine = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: FZ, gender: 0, name: '主人' });
ok(mine.ok, '排盘成功', mine.error);
const chart = mine.chart;

// yunStrip 挂接气象 / 流年断语
const yun = yunStrip(chart, 2026);
ok(yun.dayun.length > 0, '大运条带非空', yun.dayun.length);
ok(yun.dayun.every((d) => 'tone' in d && 'qxText' in d), '每个大运格都带 tone / qxText');
ok(yun.dayun.every((d) => ['顺', '平', '压'].includes(d.tone) && typeof d.qxText === 'string' && d.qxText.length > 0), '大运 tone 取值合法（顺/平/压）且 qxText 非空');
ok(yun.liunian.length > 0, '流年条带非空', yun.liunian.length);
ok(yun.liunian.every((x) => 'tone' in x && Array.isArray(x.good) && Array.isArray(x.bad)), '每个流年格都带 tone / good / bad');

// 盘面关系
const rel = relationReport(chart);
ok(Array.isArray(rel), 'relationReport 返回数组');
ok(rel.length > 0, '盘面关系非空', rel.length);
ok(rel.every((r) => r.type && r.name && r.color), '每条关系都有 type / name / color');
ok(rel.every((r) => ['合', '冲', '刑', '害', '破', '生', '克'].includes(r.type)), '关系类型在合冲刑害破生克之内', rel.map((r) => r.type).join(','));

// 健康趋势
const hp = healthReport(chart);
ok(hp.title === '健康', '健康卡标题正确', hp.title);
ok(Array.isArray(hp.points) && hp.points.length > 0, '健康卡有分项', hp.points.length);
ok(hp.points.every((p) => p.label && p.text), '健康卡每项都有 label / text');
ok(/不构成任何医疗建议/.test(hp.tip || ''), '健康卡带医疗免责声明');

// 感情·婚姻
const lv = loveReport(chart);
ok(lv.title === '感情', '感情卡标题正确', lv.title);
ok(Array.isArray(lv.points) && lv.points.length > 0, '感情卡有分项', lv.points.length);
ok(lv.points.every((p) => p.label && p.text), '感情卡每项都有 label / text');

// 神煞释义
const shas = shaGroups(chart, 2026);
ok(Array.isArray(shas), 'shaGroups 返回数组');
ok(shas.length > 0, '神煞分组非空', shas.length);
ok(shas.every((g) => g.grp && g.color && Array.isArray(g.items) && g.items.length > 0), '每组神煞都有 grp/color/items');
ok(shas.every((g) => g.items.every((it) => it.n && it.src !== undefined)), '每条神煞都有名称 n 与出处 src');

// 安全降级：脏数据不崩
head('脏数据降级');
ok(Array.isArray(relationReport(null)) && relationReport(null).length === 0, 'relationReport(null) 返回空数组不崩');
const hpSafe = healthReport({});
ok(hpSafe && Array.isArray(hpSafe.points) && hpSafe.points.length === 0, 'healthReport 空盘降级为空分项');
const lvSafe = loveReport({});
ok(lvSafe && Array.isArray(lvSafe.points) && lvSafe.points.length === 0, 'loveReport 空盘降级为空分项');
const yunSafe = yunStrip({}, 2026);
ok(yunSafe.dayun.length === 0 && yunSafe.liunian.length === 0, 'yunStrip 空盘降级不乱画');
ok(Array.isArray(shaGroups(null, 2026)) && shaGroups(null, 2026).length === 0, 'shaGroups(null) 安全降级为空');

// 命籍页主述白话化（防术语回潮：2026-11-03 主人点名"00后看不懂"）
head('命籍页主述白话化（防术语回潮）');
const meta2 = chartMeta(chart);
const career2 = careerReport(chart);
ok(meta2 && typeof meta2.baihua === 'string' && meta2.baihua.length > 0, 'chartMeta 产出 baihua');
ok(/你这人/.test(meta2.baihua), 'baihua 以口语开场', (meta2.baihua || '').slice(0, 12));
ok(!/纳音|平衡点|日主属/.test(meta2.baihua || ''), 'baihua 不含「纳音/平衡点/日主属」术语', meta2.baihua);
ok(career2 && typeof career2.summary === 'string' && career2.summary.length > 0, 'careerReport 产出 summary');
ok(/你这人/.test(career2.summary || ''), 'career.summary 以口语开场', (career2.summary || '').slice(0, 12));
ok(!/(日主|用神|喜神)\s*[（([「]/.test(career2.summary || ''), 'career.summary 主述不出现「日主/用神/喜神」带（或「括号术语', career2.summary);

console.log('\n===== 结果 =====');
console.log((bad === 0 ? '全部通过 ✓' : '有 ' + bad + ' 项未过 ✗') + '（共 ' + n + ' 项）');
process.exit(bad === 0 ? 0 : 1);
