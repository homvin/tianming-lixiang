/* 大六壬 24 课验收（分堂落地，逐批放行）
 * ---------------------------------------------------------------------------
 * 守四条：
 *   ① 课程结构：id / hall / name / aim / src / ask 齐全，hall 归属正确，堂次连续；
 *   ② 题库规格：每课手编题 ≥10，组卷后题池 ≥50，四件套齐全，选项含正确答案；
 *   ③ 答案可信：凡参数化题的答案必须由**引擎或常量表**算出 —— 这里逐题重算一遍，
 *      发现「题干自洽而答案算错」立刻红（我手算必错，只能让机器复核）；
 *   ④ 合规：禁用词零命中、狠词与断言词零命中、溯源必挂（s 字段非空且带书名号/出处）。
 */
import { readFileSync } from 'fs';

let n = 0; let bad = 0;
function A(cond, msg, extra) {
  n++;
  if (!cond) { bad++; console.log('  ✗ ' + msg + (extra ? ' ｜ ' + extra : '')); }
}
function head(t) { console.log('\n── ' + t + ' ──'); }

const R = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const QD = await import('../src/logic/quiz-liuren-da.js');
const { CURRICULUM_DA, HALLS_DA, LIUREN_DA_KP } = await import('../src/data/liuren-da-course.js');
const { courseOf, C_LIUREN } = await import('../src/data/courses.js');
const { buildPool } = await import('../src/logic/quiz.js');
const { DA_QF } = await import('../src/logic/quiz-liuren-da.js');
const { qiKeDa, tianPan } = await import('../src/logic/liuren-da.js');
const { ZHI, GAN, GAN_JI, ZHI_IDX, GUI_REN, YUE_JIANG, TIAN_JIANG } = await import('../src/data/liuren-da-base.js');
const { makeScan } = await import('./_ban.mjs');
const scan = makeScan(A);

const CO = courseOf(C_LIUREN);

/* 一、结构 */
head('一、课程结构');
A(CURRICULUM_DA.length === 24,
  '大六壬 24 课已齐（三堂 8+8+8；减课要改这条并说明原因）', CURRICULUM_DA.length);
CURRICULUM_DA.forEach((c) => {
  A(c.id >= 13 && c.id <= 36, c.name + ' id 落在 13–36（不与小六壬 1–12 撞号）', c.id);
  A(c.hall >= 1 && c.hall <= 3, c.name + ' hall 落在 1–3（0 是小六壬堂）', c.hall);
  A(!!c.name && !!c.aim && !!c.src, c.name + ' 课名/目标/出处齐全');
  A(Array.isArray(c.ask) && c.ask.length >= 10, c.name + ' 手编题 ≥10 道', (c.ask || []).length);
});
const ids = CURRICULUM_DA.map((c) => c.id);
A(new Set(ids).size === ids.length, '课 id 不重复', ids.join(','));
// 题工厂配方表：一课一条，索引 = 课 id − 13（少一条则新课取到别人的配方 = 出错题）
A(QD.DA_TAGS.length === CURRICULUM_DA.length,
  '题工厂配方数与已落地课数对齐（DA_TAGS 索引 = id−13）', QD.DA_TAGS.length + '/' + CURRICULUM_DA.length);
A(ids.every((v, i) => i === 0 || v === ids[i - 1] + 1), '课 id 连续（解锁按 id−1 递进）', ids.join(','));
// 每一堂的课必须连续成块（否则解锁会串到上一堂去）
const hallsUsed = CURRICULUM_DA.map((c) => c.hall);
A(hallsUsed.every((v, i) => i === 0 || v >= hallsUsed[i - 1]), '堂次不回跳', hallsUsed.join(','));
A(new Set(hallsUsed).size === 3 && hallsUsed.filter((h) => h === 1).length === 8
  && hallsUsed.filter((h) => h === 2).length === 8 && hallsUsed.filter((h) => h === 3).length === 8,
  '三堂各 8 课（起课堂 / 识课堂 / 断课堂）', hallsUsed.join(','));

/* 二、接线：堂与课在注册表里 */
head('二、接线（课程注册表 / 书院）');
A(CO.halls.length === 1 + new Set(hallsUsed).size,
  '学堂数 = 小六壬堂 + 大六壬已落地堂数', CO.halls.length);
hallsUsed.forEach((h) => {
  A(!!CO.halls[h], 'hall ' + h + ' 已在注册表里（书院能渲染）', CO.halls[h] && CO.halls[h].n);
  A(CO.curriculum.filter((c) => c.hall === h).length > 0, 'hall ' + h + ' 有课');
});
CURRICULUM_DA.forEach((c) => {
  A(CO.curriculum.some((x) => x.id === c.id), '课 ' + c.id + ' 已在课程序列里');
  A((CO.kp[String(c.id)] || []).filter((x) => x.t).length >= 4,
    c.name + ' 知识点 ≥4 条（卷轴有内容可读）', (CO.kp[String(c.id)] || []).length);
});

/* 三、题库规格 */
head('三、题库规格（组卷 ≥50，四件套齐全）');
CURRICULUM_DA.forEach((c) => {
  const pool = buildPool(c);
  A(pool.length >= 50, c.name + ' 题池 ≥50', pool.length);
  A(pool.every((t) => !!t.q && !!t.ans && !!t.hint && !!t.exp), c.name + ' 题池四件套齐全');
  A(pool.every((t) => Array.isArray(t.opts) && t.opts.indexOf(t.ans) >= 0), c.name + ' 每题选项含正确答案');
  const uniq = new Set(pool.map((t) => t.q));
  A(uniq.size === pool.length, c.name + ' 题面不重复', uniq.size + '/' + pool.length);
  // 手编题必须真的进池（2026-09-29 踩过：buildPool 曾漏并 ask）
  const hand = (c.ask || []).filter((t) => pool.some((p) => p.q === t.q));
  A(hand.length >= 10, c.name + ' 手编题全部入了池', hand.length + '/' + (c.ask || []).length);
});

/* 四、答案可信：参数化题逐题用引擎复核 */
head('四、答案复核（引擎说了算，不认手算）');
function recheck(t) {
  // 题干形如：以「戌」将加「未」时起天地盘，地盘「辰」上临的是天盘哪一支？
  let m = t.q.match(/以「(.)」将加「(.)」时起天地盘，地盘「(.)」上临的是天盘哪一支/);
  if (m) {
    const pan = tianPan(ZHI_IDX[m[1]], ZHI_IDX[m[2]]);
    return { ok: ZHI[pan[ZHI_IDX[m[3]]]] === t.ans, want: ZHI[pan[ZHI_IDX[m[3]]]] };
  }
  m = t.q.match(/以「(.)」将加「(.)」时起天地盘，天盘「(.)」加临在地盘哪一支上/);
  if (m) {
    const pan = tianPan(ZHI_IDX[m[1]], ZHI_IDX[m[2]]);
    return { ok: ZHI[pan.indexOf(ZHI_IDX[m[3]])] === t.ans, want: ZHI[pan.indexOf(ZHI_IDX[m[3]])] };
  }
  m = t.q.match(/十干寄宫：日干「(.)」寄在哪一支上/);
  if (m) return { ok: ZHI[GAN_JI[m[1]]] === t.ans, want: ZHI[GAN_JI[m[1]]] };
  m = t.q.match(/日干支「(.)(.)」，(.)将加(.)时。第(.?)课/);
  if (m) {
    const r = qiKeDa({ gan: m[1], zhi: m[2], yueJiang: m[3], zhanShi: m[4] });
    const idx = { 一: 0, 二: 1, 三: 2, 四: 3 }[m[5]];
    return { ok: r.siKe[idx].shang === t.ans, want: r.siKe[idx].shang };
  }
  m = t.q.match(/「(.)」之后，用哪一月将/);
  if (m) {
    const y = YUE_JIANG.filter((x) => x.zhong === m[1])[0];
    return { ok: !!y && y.name === t.ans, want: y && y.name };
  }
  m = t.q.match(/月将「(..)」加临在地盘哪一支上（即它是哪一支）/);
  if (m) {
    const y = YUE_JIANG.filter((x) => x.name === m[1])[0];
    return { ok: !!y && ZHI[y.zhi] === t.ans, want: y && ZHI[y.zhi] };
  }
  m = t.q.match(/月将「(.)」加占时「(.)」，此课属哪种盘式/);
  if (m) {
    const same = m[1] === m[2];
    const want = same ? '伏吟' : '返吟';
    return { ok: want === t.ans, want };
  }
  m = t.q.match(/(.)将加(.)时，初传为「(.)」，中传是哪一支/);
  if (m) {
    const pan = tianPan(ZHI_IDX[m[1]], ZHI_IDX[m[2]]);
    const zhong = pan[ZHI_IDX[m[3]]];
    return { ok: ZHI[zhong] === t.ans, want: ZHI[zhong] };
  }
  m = t.q.match(/日干「(.)」，(昼夜)占，贵人在哪一支/);
  if (m) {
    const want = ZHI[GUI_REN[m[1]][m[2] === '昼' ? 0 : 1]];
    return { ok: want === t.ans, want };
  }
  m = t.q.match(/日干「(.)」，(.)将加(.)时。布十二天将后，地盘「(.)」上乘的是哪一位/);
  if (m) {
    const r = qiKeDa({ gan: m[1], zhi: '子', yueJiang: m[2], zhanShi: m[3] });
    const want = r.tianJiang.jiang[ZHI_IDX[m[4]]];
    return { ok: want === t.ans, want };
  }
  m = t.q.match(/地支「(.)」配月将时，称作什么/);
  if (m) {
    const y = YUE_JIANG.filter((x) => ZHI[x.zhi] === m[1])[0];
    return { ok: !!y && y.name === t.ans, want: y && y.name };
  }
  return null; // 非参数化题（手编题/旺衰题）不在此复核
}
let checked = 0; let wrong = 0;
Object.keys(DA_QF).forEach((k) => {
  for (let i = 0; i < 60; i++) {
    let t = null;
    try { t = DA_QF[k](); } catch (e) { t = null; }
    if (!t) continue;
    const r = recheck(t);
    if (!r) continue;
    checked++;
    if (!r.ok) { wrong++; if (wrong <= 5) console.log('  ✗ [' + k + '] ' + t.q + ' → 给 ' + t.ans + '，应为 ' + r.want); }
  }
});
A(checked > 100, '参数化题抽样复核样本足够', checked);
A(wrong === 0, '参数化题答案与引擎一致', wrong + ' 题不符');
// 布将题里，地盘某支上乘何将 —— 天将名必须在十二将之内
A(TIAN_JIANG.length === 12 && new Set(TIAN_JIANG).size === 12, '十二天将齐备且不重名');

/* 五、合规（沿用全站同一把尺子，另加六壬侧的狠词表） */
head('五、合规');
const HARD = ['血光', '牢狱', '官非', '破财', '灾', '凶', '死', '亡故', '瘟', '鬼', '祸'];
const ABS = ['必定', '一定', '注定', '百分百', '必然', '测算', '起卦', '预测', '断定'];
CURRICULUM_DA.forEach((c) => {
  (c.ask || []).forEach((t, i) => {
    const s = t.q + (t.opts || []).join('') + t.ans + t.hint + t.exp;
    scan(c.name + ' 第' + (i + 1) + '题', s);
    A(HARD.filter((w) => s.indexOf(w) >= 0).length === 0, c.name + ' 第' + (i + 1) + '题 · 零狠词',
      HARD.filter((w) => s.indexOf(w) >= 0).join('/'));
    A(ABS.filter((w) => s.indexOf(w) >= 0).length === 0, c.name + ' 第' + (i + 1) + '题 · 零断言词',
      ABS.filter((w) => s.indexOf(w) >= 0).join('/'));
  });
  (LIUREN_DA_KP[String(c.id)] || []).forEach((x, i) => {
    if (!x.t) return;
    const s = x.t + (x.s || '');
    scan(c.name + ' 知识点' + (i + 1), s);
    A(!!x.s && x.s.length > 4, c.name + ' 知识点' + (i + 1) + ' 有出处（s 字段非空）');
  });
});
// 源文件整体再扫一遍（题工厂里的题干模板也在内）
scan('大六壬题工厂', R('src/logic/quiz-liuren-da.js'));

/* 六、八字零破坏（课程层分流） */
head('六、零破坏');
const CO_BAZI = courseOf('bazi');
A(CO_BAZI.curriculum.length === 36, '八字仍 36 课（未被大六壬串味）', CO_BAZI.curriculum.length);
// ⚠️ 八字也有第 13 课，故不能断言「八字侧没有 13」——要比的是**内容不同源**
const kpB13 = (CO_BAZI.kp['13'] || []).map((x) => x.t || x.sec || '').join('');
const kpL13 = (CO.kp['13'] || []).map((x) => x.t || x.sec || '').join('');
A(!!kpB13 && !!kpL13 && kpB13 !== kpL13,
  '两套知识点按课程分区，同 id 不互串（八字 13 课 ≠ 大六壬 13 课）');
A((CO.kp['13'] || []).some((x) => (x.s || '').indexOf('六壬大全') >= 0),
  '大六壬 13 课知识点挂的是六壬古籍（不是八字那套）');
A(CO.curriculum.filter((c) => c.id <= 12).length === 12, '小六壬仍 12 课');

console.log('\n' + '─'.repeat(52));
console.log(bad === 0
  ? '大六壬课程验收全绿：' + n + ' 条断言'
  : '大六壬课程验收未过：' + bad + ' / ' + n + ' 条');
console.log('─'.repeat(52));
process.exit(bad === 0 ? 0 : 1);
