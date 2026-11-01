// Step 0 验收脚本：证明「内核 + 数据 + 语料」三层已迁出，且在命令行就能算出完整命盘
// 用法：node tools/verify-step0.mjs
// 引擎与数据层都是 ESM（package.json 为 "type": "module"）。
// 早先用 createRequire 去引 CJS 版 src/engine/bazi.js 会直接崩：
// 「require is not defined in ES module scope」——该 .js 在 type:module 下被当 ESM 解析。
// 统一改用动态 import，且引擎指到构建产物 src/engine/esm/bazi.js（有真正的 ESM export）。
import { computeChart, GAN5 } from '../src/engine/esm/bazi.js';

let pass = 0, fail = 0;
const ok = (cond, name, extra) => {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); }
};

console.log('===== Step 0 · 内核 =====');
const KB = { GAN5 };

// 主人的盘（A 案：晚子时不换日）
const mine = computeChart({ name: '主人', gender: 0, y: 1987, m: 11, d: 11, time: '23:00', longitude: 119.38, sect: 2 });
const gzJoin = (gz) => (typeof gz === 'string' ? gz : gz.join(''));
const gzStr = (r) => r.pillars.map((p) => gzJoin(p.gz)).join(' ');
console.log('  四柱：' + gzStr(mine));
console.log('  旺衰：' + mine.strength.level + '　用神：' + mine.yong.yongWx);
ok(gzStr(mine) === '丁卯 辛亥 甲子 丙子', '主人盘四柱与 A 案一致（晚子时不换日）', gzStr(mine));

console.log('===== Step 0 · 数据结构 =====');
const { CURRICULUM, HALLS } = await import('../src/data/curriculum.js');
const { MENG_KP, SHI_KP } = await import('../src/data/knowledge.js');
const { RANKS } = await import('../src/data/ranks.js');
const CORPUS = (await import('../src/data/corpus.js')).default;

ok(CURRICULUM.length === 36, '三十六课齐全', CURRICULUM.length);
ok(HALLS.length === 3, '三堂结构齐全', HALLS.length);
ok(Object.keys(MENG_KP).length >= 10, '蒙学堂知识点 ≥ 10 课', Object.keys(MENG_KP).length);
ok(Object.keys(SHI_KP).length >= 14, '识盘堂知识点 ≥ 14 课', Object.keys(SHI_KP).length);
ok(RANKS.length === 6, '司天监六段位', RANKS.length);
ok(!!CORPUS.quanheng && !!CORPUS.shashen, '古籍语料已可作为模块载入');

console.log('===== Step 0 · 完整命盘输出 =====');
const demo = { name: '测试君', gender: 0, y: 1981, m: 10, d: 16, time: '06:52', longitude: 120, sect: 2 };
const r = computeChart(demo);
console.log('  四柱　：' + gzStr(r));
console.log('  日主　：' + r.dayGan + '（' + KB.GAN5[r.dayGan] + '）');
console.log('  旺衰　：' + r.strength.level);
console.log('  用神　：' + r.yong.yongWx);
console.log('  十神　：' + r.pillars.map((p) => p.ss).join(' / '));
console.log('  大运　：' + (r.dayun || []).filter((d) => !d.pre).map((d) => d.gz).slice(0, 4).join(' → '));
console.log('  流年　：' + (r.liunian || []).slice(0, 3).map((x) => x.year + ' ' + x.gz).join(' · '));
console.log('  神煞　：' + r.pillars.map((p) => gzJoin(p.gz) + '(' + (p.sha || []).join('、') + ')').join(' '));

ok(r.pillars.length === 4 && gzJoin(r.pillars[2].gz)[0] === r.dayGan, '四柱与日柱自洽');
ok((r.dayun || []).length >= 6, '大运起出 ≥ 6 步');
ok((r.liunian || []).length >= 5, '流年序列已生成');
ok(!!r.strength.level && !!r.yong.yongWx, '旺衰与用神已判定');

console.log('\n===== 结果 =====');
console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项');
process.exit(fail ? 1 : 0);
