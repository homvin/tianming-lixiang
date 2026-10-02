// 生成「《六壬断案》精选案」数据包 → src/data/liuren-duanan-cases.js
// ---------------------------------------------------------------------------
// 【为什么】堂三断课堂要带学生读邵彦和真案，前端得有一份轻量可用的案源（不放 144KB 全夹具）。
//
// 【口径 · 与引擎侧同】
//   只收「用原书月将＋占时 feeding 引擎，排出的三传与原书完全一致」的案 —— 这样学生
//   照题干条件自己排，排得出原书那一课；若引擎与原书有出入（传抄之疑），宁可不收。
//   这是 2026-10-01 立的规矩：算法一律以《六壬断案》邵彦和原案对账，不靠手算。
//
// 用法：node tools/gen-duanan-cases.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { qiKeDa } from '../src/logic/liuren-da.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const raw = JSON.parse(fs.readFileSync(path.join(root, 'tools/fixtures/liuren-duanan.json'), 'utf8'));
const cases = Array.isArray(raw) ? raw : (raw.cases || raw.items || []);

const out = [];
let skipNoChuan = 0, skipMiss = 0;
cases.forEach((c) => {
  const want = [c.chuan && c.chuan['初'], c.chuan && c.chuan['中'], c.chuan && c.chuan['末']];
  if (!want[0] || !want[1] || !want[2]) { skipNoChuan++; return; }
  let ke = null;
  try {
    ke = qiKeDa({ gan: c.gan, zhi: c.zhi, yueJiang: c.yuejiang, zhanShi: c.zhanshi });
  } catch (e) { skipMiss++; return; }
  if (!ke || !ke.chuan) { skipMiss++; return; }
  // sanChuan 返回 { chu,zhong,mo（索引）, chuName/zhongName/moName（支名） }
  const got = [ke.chuan.chuName, ke.chuan.zhongName, ke.chuan.moName];
  if (got.join('') !== want.join('')) { skipMiss++; return; }
  out.push({
    no: String(c.no),
    gan: c.gan, zhi: c.zhi,
    yj: c.yuejiang, zs: c.zhanshi,
    chu: want[0], zhong: want[1], mo: want[2],
    zong: (ke.zong && ke.zong.name) || '',
    keti: (c.keti || []).slice(0, 4),
  });
});

const body = out.map((c) => '  { no: ' + JSON.stringify(c.no) + ', gan: ' + JSON.stringify(c.gan)
  + ', zhi: ' + JSON.stringify(c.zhi) + ', yj: ' + JSON.stringify(c.yj) + ', zs: ' + JSON.stringify(c.zs)
  + ', chu: ' + JSON.stringify(c.chu) + ', zhong: ' + JSON.stringify(c.zhong) + ', mo: ' + JSON.stringify(c.mo)
  + ', zong: ' + JSON.stringify(c.zong) + ', keti: ' + JSON.stringify(c.keti) + ' },').join('\n');

const file = `// 《六壬断案》精选案 · 供课程「读案」用（由 tools/gen-duanan-cases.mjs 生成，勿手改）
// ---------------------------------------------------------------------------
// 收录口径：以原书「日干支 + 月将 + 占时」喂引擎，排出的三传须与原书完全一致才收 ——
//   学生照题面自己排，排得出邵彦和那一课。凡引擎与原书有出入者（传抄之疑），一律不收。
// 用途：堂三断课堂（课 32–34）的读案素材与题库来源。
// 案数 ${out.length} ／ 原 ${cases.length} 案（弃：原文缺传 ${skipNoChuan}、与原书不合 ${skipMiss}）

export const DUANAN_CASES = [
${body}
];

export const DUANAN_SRC = '《六壬断案》（宋 · 邵彦和）';

/** 按案号取一案 */
export function duanAnOf(no) {
  return DUANAN_CASES.filter((c) => c.no === String(no))[0] || null;
}

export default DUANAN_CASES;
`;

fs.writeFileSync(path.join(root, 'src/data/liuren-duanan-cases.js'), file, 'utf8');
console.log('收录案数', out.length, '｜弃：缺传', skipNoChuan, '｜与原书不合', skipMiss);
