/* 题库池 · 质量基线校验（2026-09-29 题库加厚：数量已达标，短板在题型质量）
 * 主人红线：测验题必须经过真正推理判断，禁止照搬图表型（读盘即得）。
 * 本脚本把这条红线写成断言，防回归：
 *   ① 每课题池 ≥50（容量地板）
 *   ② 考点槽位配比：L3 两步推理占比达标、L1 查表型不超上限
 *   ③ 兜底基础题（_fb，与盘无关的填空）占比 ≤3%——旧逻辑随机抽全库，
 *      导致断局堂考卷里掉出「月支丑是几月」这类蒙学堂题
 *   ④ 池内无重题、题干不空、正解恒在选项
 */
import { buildPool, pickQuestions, attachProgress, CURRICULUM, KEY_LV, VARIANT_OF } from '../src/logic/quiz.js';

let n = 0; let bad = 0;
function A(ok, name) {
  n++;
  if (!ok) { bad++; console.log('❌ ' + name); } else console.log('✅ ' + name);
}
console.log('===== 题库池·质量基线 =====');

const HALLN = ['蒙学堂', '识盘堂', '断局堂'];
const LV = KEY_LV || {};

/* ---------- 一、考点分级表完整 ---------- */
const allKeys = {};
CURRICULUM.forEach((c) => (c.keys || []).forEach((k) => { allKeys[k] = 1; }));
const unreg = Object.keys(allKeys).filter((k) => !LV[k]);
A(unreg.length === 0, '全部考点已在 KEY_LV 登记分级' + (unreg.length ? '（漏：' + unreg.join(',') + '）' : ''));
A(Object.keys(LV).filter((k) => LV[k] === 3).length >= 24,
  'L3 两步推理考点 ≥24 个（实为 ' + Object.keys(LV).filter((k) => LV[k] === 3).length + '）');
/* 题面变体覆盖（2026-09-29b）：每个核心考点至少 3 种问法，否则提高 L3 占比＝把同一道题刷三遍 */
const vg = {};
Object.keys(VARIANT_OF || {}).forEach((k) => { (vg[VARIANT_OF[k]] = vg[VARIANT_OF[k]] || []).push(k); });
const thin = Object.keys(vg).filter((g) => vg[g].length < 3);
A(thin.length === 0, '每个核心考点题面变体 ≥3 种（' + Object.keys(vg).map((g) => g + ':' + vg[g].length).join(' ') + '）');
A(Object.keys(vg).length >= 6, '核心考点分组 ≥6 组（实为 ' + Object.keys(vg).length + '）');

/* ---------- 二、容量地板：每课 ≥50 ---------- */
let minPool = 9999, minName = '';
const pools = {};
for (const c of CURRICULUM) {
  let pool = [];
  try { pool = buildPool(c) || []; } catch (e) { pool = []; }
  pools[c.id] = pool;
  if (pool.length < minPool) { minPool = pool.length; minName = c.name || ('课' + c.id); }
}
A(minPool >= 50, '每课题池 ≥50（最小 ' + minPool + '：' + minName + '）');
A(CURRICULUM.length === 36, '课程总数 36');

/* ---------- 三、题面自洽：题干不空、正解在选项、同盘内无重题 ----------
 * 口径说明（2026-09-29b）：buildPool 改为「盘内去重」后，跨盘允许出现同题干的题
 * ——月支只有 12 种取值，24 张盘必然撞题干，若强行全局去重，一张盘就只剩 6~7 题，
 *   抽 10 题时得靠填空题补数。真正要卡的是「同一张盘里不许出两道一样的题」。 */
let badQ = 0, dupQ = 0;
for (const c of CURRICULUM) {
  const pool = pools[c.id] || [];
  const seen = {};
  for (const t of pool) {
    if (!t || !t.q || !t.ans) { badQ++; continue; }
    if (!Array.isArray(t.opts) || t.opts.indexOf(t.ans) < 0) { badQ++; continue; }
    const k = (t._h || 'hand') + '||' + String(t.q) + '||' + String(t.ans);
    if (seen[k]) dupQ++; else seen[k] = 1;
  }
}
A(badQ === 0, '题面自洽：无空题、正解恒在选项（异常 ' + badQ + '）');
A(dupQ === 0, '同一张盘内无重题（重复 ' + dupQ + '）');

/* ---------- 三·补：一张盘要撑得起 10 题的卷子 ----------
 * 若每盘题数 <10，pickQuestions 会用与盘无关的填空题补数——断局堂卷面就会掉出蒙学堂题。 */
let panMin = 999, panAvg = 0, panN = 0;
for (const c of CURRICULUM) {
  if (c.hall === 0) continue;
  const g = {};
  // 手编案例题的 _h 是 CASE+课号（不是真盘），不计入「每张盘能出几题」
  (pools[c.id] || []).forEach((t) => { if (t._h && !t._case) (g[t._h] = g[t._h] || []).push(t); });
  const sizes = Object.keys(g).map((k) => g[k].length);
  if (!sizes.length) continue;
  panMin = Math.min(panMin, Math.min(...sizes));
  panAvg += sizes.reduce((a, b) => a + b, 0) / sizes.length;
  panN++;
}
A(panMin >= 10, '每张盘都能凑满 10 题（最小 ' + panMin + ' 题）');
A(panN === 26, '识盘·断局 26 课都按盘出题（实为 ' + panN + '）');

/* ---------- 四、兜底基础题占比（与盘无关的填空，越少越好） ---------- */
let fbAll = 0, poolAll = 0;
for (const c of CURRICULUM) {
  const pool = pools[c.id] || [];
  poolAll += pool.length;
  fbAll += pool.filter((t) => t._fb).length;
}
const fbPct = poolAll ? (fbAll / poolAll) * 100 : 0;
A(fbPct <= 3, '兜底基础题占比 ≤3%（实为 ' + fbPct.toFixed(1) + '%，' + fbAll + '/' + poolAll + '）');

/* ---------- 四·补：抽出来的卷面，绝大多数题目要落在真实盘上 ----------
 * 与「每张盘凑满 10 题」互为表里：盘够了，卷面才不必靠填空题凑数。 */
/* 2026-09-29 口径修正：手编案例题也带 _h（组号 CASE+课号），但它们自带盘面、与卷首客人无关，
 * 用 _h 判断会把手编题也算成「出自真实盘」，断言失真。改用 _g（依盘题才挂客人对象）统计。
 * 每卷掺 ≤2 道案例题，故客人盘题的合理下限是 7 成；同时新增「案例题必现」断言。 */
attachProgress({ seen: {}, pan: {}, caseSeen: {} }, () => {});
let qAll = 0, qPan = 0, qCase = 0;
const hasAsk = {};
for (const id of [11, 13, 18, 25, 30, 36]) {
  const c = CURRICULUM.filter((x) => x.id === id)[0];
  let r = null;
  try { r = pickQuestions(c, 10); } catch (e) { r = null; }
  if (!r || !r.qs) continue;
  qAll += r.qs.length;
  qPan += r.qs.filter((t) => t._g).length;
  qCase += r.qs.filter((t) => t._case).length;
  if ((c.ask || []).length && !r.qs.some((t) => t._case)) hasAsk[id] = 1;
}
A(qAll > 0 && qPan / qAll >= 0.7,
  '卷面七成以上题目出自客人盘（实为 ' + (qAll ? ((qPan / qAll) * 100).toFixed(0) : '0') + '%，' + qPan + '/' + qAll + '）');
A(qCase > 0, '手编案例题已进卷面（断局堂每卷 1~2 道，共 ' + qCase + ' 道）');
A(Object.keys(hasAsk).length === 0, '每课（有手编题的）卷面必带案例题（漏课：' + Object.keys(hasAsk).join(',') + '）');

/* ---------- 五、考点槽位配比：L3 推理达标、L1 查表不超 ---------- */
function slots(c, lv) { return (c.keys || []).filter((k) => LV[k] === lv).length; }
let hall1Bad = 0, hall2Bad = 0, l1Over = 0;
for (const c of CURRICULUM) {
  if (c.hall === 1) {
    if (slots(c, 3) < 3) hall1Bad++;
    if (slots(c, 1) > 4) l1Over++;
  } else if (c.hall === 2) {
    if (slots(c, 3) < 4) hall2Bad++;
    if (slots(c, 1) > 3) l1Over++;
  }
}
A(hall1Bad === 0, '识盘堂每课 L3 两步推理槽位 ≥3（越界 ' + hall1Bad + ' 课）');
A(hall2Bad === 0, '断局堂每课 L3 两步推理槽位 ≥4（越界 ' + hall2Bad + ' 课）');
A(l1Over === 0, 'L1 查表型槽位不超上限（识盘 ≤4 / 断局 ≤3，越界 ' + l1Over + ' 课）');

const s36 = CURRICULUM.filter((c) => c.id === 36)[0];
A(slots(s36, 3) >= 6, '出师试（课36）L3 推理槽位 ≥6（毕业考推理拉满，实为 ' + slots(s36, 3) + '）');

/* ---------- 六、合规：题面无绝对化／迷信断语 ---------- */
const BAN = /(必死|一定发|必定|铁定|灾祸|大凶|必富|必贵|克死|短命)/;
let banHit = 0;
for (const c of CURRICULUM) {
  (pools[c.id] || []).forEach((t) => {
    const s = String(t.q || '') + String(t.exp || '') + (t.opts || []).join('');
    if (BAN.test(s)) banHit++;
  });
}
A(banHit === 0, '题面无绝对化／封建迷信用语（命中 ' + banHit + '）');

/* ---------- 七、手编推理题专项（2026-09-29 加厚二期：断局堂 12 课 × 6 道） ----------
 * 旧 buildPool 只让蒙学堂吃 c.ask，识盘/断局堂写了手编题也抽不到——
 * 故此处不仅查题写没写，还查它有没有真正进池（防止接线再次断掉）。 */
const duanju = CURRICULUM.filter((c) => c.hall === 2);
let askFew = 0, askNotInPool = 0, askNoSource = 0, askBan = 0, askBad = 0, askTotal = 0;
for (const c of duanju) {
  const ask = c.ask || [];
  if (ask.length < 5) askFew++;
  const poolQ = {};
  (pools[c.id] || []).forEach((t) => { poolQ[String(t.q)] = 1; });
  for (const a of ask) {
    askTotal++;
    if (!a || !a.q || !a.ans || !Array.isArray(a.opts) || a.opts.indexOf(a.ans) < 0) { askBad++; continue; }
    if (!poolQ[String(a.q)]) askNotInPool++;
    if (!/《[^》]+》/.test(String(a.exp || ''))) askNoSource++;
    if (BAN.test(String(a.q) + String(a.exp) + (a.opts || []).join(''))) askBan++;
  }
}
A(duanju.length === 12, '断局堂 12 课齐备（实为 ' + duanju.length + '）');
A(askFew === 0, '断局堂每课手编推理题 ≥5 道（越界 ' + askFew + ' 课，共 ' + askTotal + ' 道）');
A(askBad === 0, '手编题题面自洽：题干、选项、正解齐全（异常 ' + askBad + '）');
A(askNotInPool === 0, '手编题已真正并入题池可抽到（未入池 ' + askNotInPool + '——若此项红，即 buildPool 的 ask 接线又断了）');
A(askNoSource === 0, '手编题解析均挂古籍原句（缺溯源 ' + askNoSource + '）');
A(askBan === 0, '手编题合规：无绝对化／迷信断语（命中 ' + askBan + '）');

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
