/**
 * 小六壬「三宫组合串读」校验（2026-11-13 新增）
 *
 * 背景：此前三宫同参的串读只按进/守个数套四档模板，宫与宫之间的因果语义
 * 没进数据（主人拿单独提问的回答对照起课页，指出「历象的回答不知所谓」）。
 * 本脚本守四件事：
 *   ① 数据层齐全：TRI_SAME 六条全同 + TRI_COMBO 三十六条首尾组合，键无缺、无重复；
 *   ② 文案合规：串读与纠偏逐条过禁词扫描（与 liuren-ask 同一把尺子，单字扫、
 *      误伤面大，写文案逐字避让而非放宽阈值——硬禁+狠词表见下方 HARD）；
 *   ③ 引擎接线：42 种落法全部命中组合表（三宫全同优先），brief/summary/watch
 *      三路输出各就各位；查不到时才允许退回进守公式（正常不触发）；
 *   ④ 页面接线：kex.vue 渲染纠偏行（triRead.watch）。
 *
 * ⚠️ 断言按整串/整键匹配，改文案或改键名要先同步这里，别调松阈值。
 */

import { TRI_SAME, TRI_COMBO } from '../src/data/liuren-tri.js';
import { keTriAnswer, qiKeByNums } from '../src/logic/liuren.js';
import { LIU_GODS } from '../src/data/liuren-xiao.js';
import { makeScan } from './_ban.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __d = dirname(fileURLToPath(import.meta.url));
const R = (p) => readFileSync(join(__d, '..', p), 'utf8');

let n = 0;
let bad = 0;
function A(cond, title, extra) {
  n++;
  if (cond) console.log('  ✓ ' + title + (extra ? '  「' + extra + '」' : ''));
  else { bad++; console.log('  ✗ ' + title + (extra ? '  「' + extra + '」' : '')); }
}

const scan = makeScan((cond, title, extra) => {
  n++;
  if (!cond) { bad++; console.log('  ✗ ' + title + (extra ? '  「' + extra + '」' : '')); }
  else console.log('  ✓ ' + title + (extra ? '  「' + extra + '」' : ''));
});

/* 硬禁 + 狠词：与小六壬 A 档同一把尺子（单字，误伤面大，逐字避让） */
const HARD = [
  '克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百',
  '灾', '祸', '死', '亡', '鬼', '瘟', '官非', '破财', '血光', '牢狱',
];

const GODS = LIU_GODS.map((g) => g.k);

console.log('\n[一] 数据层：三宫全同六条 + 首尾组合三十六条');

/* ① 键全覆盖 */
const sameKeys = Object.keys(TRI_SAME || {});
A(sameKeys.length === 6, 'TRI_SAME 六条', sameKeys.sort().join('/'));
A(GODS.every((g) => sameKeys.indexOf(g) >= 0), 'TRI_SAME 键与六神对齐');

const comboKeys = Object.keys(TRI_COMBO || {});
const wantKeys = [];
GODS.forEach((a) => GODS.forEach((b) => wantKeys.push(a + '|' + b)));
const missing = wantKeys.filter((k) => comboKeys.indexOf(k) < 0);
const extra = comboKeys.filter((k) => wantKeys.indexOf(k) < 0);
A(missing.length === 0 && extra.length === 0, 'TRI_COMBO 6×6=36 键全覆盖、无多余', (missing.concat(extra).join(',') || ''));
A(new Set(comboKeys).size === comboKeys.length, 'TRI_COMBO 键无重复');

/* ② 每条字段齐全 + 形制一致 */
let thin = 0;
const allEntries = Object.assign({}, TRI_SAME, TRI_COMBO);
Object.keys(allEntries).forEach((k) => {
  const e = allEntries[k] || {};
  const s = String(e.serial || '');
  if (!s || s.indexOf('——') < 0 || s.length < 18) thin++;
  if (!e.watch || String(e.watch).length < 10) thin++;
});
A(thin === 0, '每条串读含「定调——叙事」且纠偏非空', '不合规条数 ' + thin);

/* 全同条目用全同口吻，首尾同宫条目用兼容口吻（不许写成「三宫都是」） */
const sameOnlyDirty = GODS.filter((g) => {
  const e = (TRI_COMBO || {})[g + '|' + g];
  return e && String(e.serial || '').indexOf('三宫都是') >= 0;
});
A(sameOnlyDirty.length === 0, 'TRI_COMBO 首尾同宫条目不冒充全同口吻', sameOnlyDirty.join(','));

/* ③ 引擎：42 种落法全部命中组合表 */
console.log('\n[二] 引擎接线：三路输出');
function fakeKe(p1, p2, p3) {
  return { route: [0, p1, p2, p3], god: LIU_GODS[p3], name: LIU_GODS[p3].n, mode: 'number', biantong: true };
}
let missCombo = 0;
let emptyWatch = 0;
let badBrief = 0;
GODS.forEach((g1, i1) => GODS.forEach((g2, i2) => GODS.forEach((g3, i3) => {
  const r = keTriAnswer(fakeKe(i1, i2, i3), '');
  const expect = (i1 === i2 && i2 === i3) ? TRI_SAME[g3] : TRI_COMBO[g1 + '|' + g3];
  if (!expect) { missCombo++; return; }
  if (!r || r.summary !== expect.serial) missCombo++;
  if (!r || !r.watch || r.watch !== expect.watch) emptyWatch++;
  if (!r || !r.brief || r.brief.indexOf(expect.serial.split('——')[0]) < 0) badBrief++;
})));
A(missCombo === 0, '42 种落法全部命中组合表（summary 与数据一致）', '未命中 ' + missCombo);
A(emptyWatch === 0, '42 种落法纠偏行全部给出（watch）', '缺 ' + emptyWatch);
A(badBrief === 0, 'brief 含定调短语', '缺 ' + badBrief);

/* 路线不齐时安全返回（页面据此降级） */
const broken = keTriAnswer({ route: [0, 1] }, '');
A(broken && Array.isArray(broken.list) && broken.list.length === 0 && !broken.watch, 'route 不齐时返回空（页面降级）');

/* 主人 2026-11-13 截图那一课：22/23/13 → 赤口·留连·留连，串读必须是「先顶后缠」 */
const shot = keTriAnswer(qiKeByNums(22, 23, 13), '');
A(shot.brief.indexOf('先顶后缠') >= 0, '主人截图那课（赤口→留连→留连）串读为「先顶后缠」', shot.brief);
A(shot.watch.indexOf('下结论') >= 0, '该课纠偏守住「不给任何人下结论」');

/* ④ 合规扫描：串读 + 纠偏逐字过 */
console.log('\n[三] 合规：串读与纠偏逐字避让');
let dirty = 0;
const dirtyLog = [];
Object.keys(allEntries).forEach((k) => {
  const e = allEntries[k];
  const text = String(e.serial || '') + String(e.watch || '');
  const hit = HARD.filter((w) => text.indexOf(w) >= 0);
  if (hit.length) { dirty++; dirtyLog.push(k + ':' + hit.join('')); }
});
A(dirty === 0, '42 条串读+纠偏零硬禁零狠词', dirtyLog.slice(0, 3).join(' | '));
scan('三宫组合串读全表', JSON.stringify(allEntries));

/* ⑤ 页面接线 */
console.log('\n[四] 页面接线');
const KEX = R('src/pkg-tool/pages/kex/kex.vue');
A(KEX.indexOf('triRead.watch') >= 0, 'kex.vue 渲染纠偏行（triRead.watch）');
A(KEX.indexOf('trp-watch') >= 0, 'kex.vue 含纠偏行样式');
A(KEX.indexOf('triRead.summary') >= 0, 'kex.vue 保留串读行（triRead.summary）');

console.log('\n===== 三宫组合串读 · 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad ? 1 : 0);
