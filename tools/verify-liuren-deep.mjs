/**
 * 小六壬「三传分科深读」校验（2026-11-13 新增）
 *
 * 背景：主人对照外部问答的输出定调——分科读法要像拆案一样把三传逐宫拆开讲
 * （起传管开局、中传管过程、终传管收尾），末尾给实操与应期。
 * 数据在 src/data/liuren-deep.js（DEEP 12 科 × 6 宫 × 3 位 + DEEP_TIME 12 × 6 应期），
 * 引擎 keDeepAnswer 按位次取格，页面「拆开看」卡渲染。
 * 本脚本守四件事：
 *   ① 数据层齐全：12 科键与 ASK_KINDS 对齐，每科 6 宫键与六神对齐，qi/cheng/zhong 非空；
 *   ② 应期齐全：DEEP_TIME 同样 12 × 6 全覆盖、非空；
 *   ③ 引擎接线：12 科 × 6×6×6 = 2592 种三传落法全部命中（无缺格降级），
 *      不选科返回 null（页面降级路径）；
 *   ④ 文案合规：整文件过禁词扫描 + 硬禁单字扫描（逐字避让，不放宽阈值）；
 *   ⑤ 页面接线：kex.vue 渲染「拆开看」卡（deepRead）。
 *
 * ⚠️ 断言按整键匹配，改键名或改科清单要先同步这里。
 */

import { DEEP, DEEP_TIME } from '../src/data/liuren-deep.js';
import { keDeepAnswer, qiKeByNums, qiKeByOne } from '../src/logic/liuren.js';
import { LIU_GODS } from '../src/data/liuren-xiao.js';
import { ASK_KINDS } from '../src/data/liuren-ask.js';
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
const KINDS = (ASK_KINDS || []).map((x) => x.k);

console.log('\n[一] 数据层：DEEP 12 科 × 6 宫 × 3 位');

A(KINDS.length === 12, 'ASK_KINDS 十二科', KINDS.join('/'));
const deepKeys = Object.keys(DEEP || {});
A(deepKeys.length === 12, 'DEEP 十二科', deepKeys.sort().join('/'));
A(KINDS.every((k) => deepKeys.indexOf(k) >= 0), 'DEEP 科键与 ASK_KINDS 对齐');

let missingCells = [];
deepKeys.forEach((kd) => {
  const t = DEEP[kd] || {};
  GODS.forEach((g) => {
    const c = t[g];
    if (!c || !c.qi || !c.cheng || !c.zhong) missingCells.push(kd + '/' + g);
  });
});
A(missingCells.length === 0, 'DEEP 每科六宫 qi/cheng/zhong 全非空', missingCells.join(','));

/* 位次形制：每段带位置开头（起传「开局」、中传「中段」、终传「这一课收在」） */
let badShape = 0;
deepKeys.forEach((kd) => {
  GODS.forEach((g) => {
    const c = DEEP[kd][g];
    if (!/^开局/.test(String(c.qi || '')) || !/^中段/.test(String(c.cheng || '')) ||
        !(/^收在/.test(String(c.zhong || '')) || /这一课收在/.test(String(c.zhong || '')))) badShape++;
  });
});
A(badShape === 0, '三段形制一致（开局/中段/这一课收在）', '不合规条数 ' + badShape);

console.log('\n[二] 应期：DEEP_TIME 12 科 × 6 宫');

const timeKeys = Object.keys(DEEP_TIME || {});
A(timeKeys.length === 12, 'DEEP_TIME 十二科');
A(KINDS.every((k) => timeKeys.indexOf(k) >= 0), 'DEEP_TIME 科键与 ASK_KINDS 对齐');
let missingTime = [];
timeKeys.forEach((kd) => {
  GODS.forEach((g) => {
    if (!String((DEEP_TIME[kd] || {})[g] || '')) missingTime.push(kd + '/' + g);
  });
});
A(missingTime.length === 0, 'DEEP_TIME 每宫应期非空', missingTime.join(','));

console.log('\n[三] 文案合规');

scan('liuren-deep.js 整文件', R('src/data/liuren-deep.js'));
const deepText = deepKeys.map((kd) => GODS.map((g) => {
  const c = DEEP[kd][g];
  return c.qi + c.cheng + c.zhong;
}).join('')).join('') + timeKeys.map((kd) => GODS.map((g) => DEEP_TIME[kd][g]).join('')).join('');
const hardHits = HARD.filter((w) => deepText.indexOf(w) >= 0);
A(hardHits.length === 0, 'DEEP + DEEP_TIME 正文零命中单字狠词', hardHits.join('、'));

console.log('\n[四] 引擎接线：keDeepAnswer');

/* 12 科 × 216 种三传落法全命中（route[0] 恒为起宫 0，p1/p2/p3 全遍历） */
let missRoute = 0;
let sample = null;
KINDS.forEach((kd) => {
  for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
    const ke = qiKeByNums(a + 1, b + 7, c + 13);
    if (!ke || !ke.route || ke.route.length < 4) { missRoute++; continue; }
    const d = keDeepAnswer(ke, kd);
    if (!d) { missRoute++; continue; }
    if (d.list.length !== 3 || d.list.some((x) => !x.t || !x.j)) missRoute++;
    if (!d.zong) missRoute++;
    if (!d.steps || d.steps.length !== 3) missRoute++;
    if (!d.timing) missRoute++;
    if (!sample && kd === 'qiucai') sample = d;
  }
});
A(missRoute === 0, '12 科 × 216 落法全命中、三段(判断+因果)+总断+实操+应期齐', '异常落法 ' + missRoute);

A(sample && sample.list[0].role === '起传' && sample.list[1].role === '中传' && sample.list[2].role === '终传',
  '位次角色为起传/中传/终传');
A(sample && sample.zong && typeof sample.zong === 'string' && sample.zong.length > 4,
  '总断非空且为 verdict 句式', sample && sample.zong);
A(qiKeByOne(5) && keDeepAnswer(qiKeByOne(5), '') === null, '不选科返回 null（页面降级路径）');

console.log('\n[五] 页面接线：kex.vue');

const kexSrc = R('src/pkg-tool/pages/kex/kex.vue');
A(kexSrc.indexOf('keDeepAnswer') >= 0, 'kex.vue 引入 keDeepAnswer');
A(kexSrc.indexOf('拆 开 看') >= 0 && kexSrc.indexOf('deepRead') >= 0, 'kex.vue 渲染「拆开看」卡');
A(kexSrc.indexOf('实 操 · 就 三 条') >= 0 && kexSrc.indexOf('应期：') >= 0, '实操三条与应期都在卡内');
A(kexSrc.indexOf('dk-zong') >= 0 && kexSrc.indexOf('总 断') >= 0, '「拆开看」卡渲染总断行');
A(kexSrc.indexOf('dk-j') >= 0 && kexSrc.indexOf('判 断') >= 0 && kexSrc.indexOf('d.j') >= 0, '「拆开看」每段渲染判断（d.j）');
/* 掌诀图位置：必须落在答案卡注释之前（结果区第一个板块，2026-11-13 主人定） */
const palmIdx = kexSrc.indexOf('<liuren-palm');
const ansIdx = kexSrc.indexOf('④-A 答案卡');
A(palmIdx >= 0 && ansIdx >= 0 && palmIdx < ansIdx, '掌诀卡在结果区第一个板块（答案卡之前）');
A(kexSrc.indexOf('④-1.5') < 0, '深读折叠区不再含掌诀卡');

console.log('\n===== 三传分科深读 · 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad ? 1 : 0);
