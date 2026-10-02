// 双人合盘验证脚本：四层结构 + 未确认隔离 + 干支关系行为对表 + 纳音对表 + 禁用词扫描 + 出处非空
// 纯 Node 跑：node tools/verify-hepan.mjs
import { chartFromLunar } from '../src/logic/chart-from-lunar.js';
import { yuanFenLayer, hepanReport, relationName, chartFromLunar as cflInline, pillarsStr as pillarsInline, chartLite, fromLite, inviteState } from '../src/logic/chart-view.js';
import HY from '../src/data/hepan-copy.js';
import { nayinOf } from '../src/engine/esm/bazi.js';

let asserts = 0, bad = 0;
const A = (c, m) => { asserts++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const has = (o, k) => o && o[k] !== undefined && o[k] !== null;
const FO = HY.FORBIDDEN || [];

// 禁用词扫描：命中直接记 bad
function scan(label, str) {
  if (typeof str !== 'string') return;
  FO.forEach((w) => { if (str.indexOf(w) >= 0) { bad++; console.log('  ✗ [' + label + '] 命中禁用词「' + w + '」: ' + str.slice(0, 24)); } });
}

// 排两个固定盘
const a = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: 0, gender: 0 }).chart;
const b = chartFromLunar({ y: 1990, mAbs: 5, leap: false, d: 15, time: '12:00', cityIdx: 0, gender: 1 }).chart;
A(!!a && !!b, '两套盘排盘成功（主盘坤造 / 对方乾造）');

// 找一个「日干为己」的盘（甲己合土，验证五合命中）
function findByDay(cond) {
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= 28; d++) {
      const res = chartFromLunar({ y: 1992, mAbs: m, leap: false, d, time: '12:00', cityIdx: 0, gender: 1 });
      if (res.ok && cond(res.chart)) return res.chart;
    }
  }
  return null;
}
const bf = findByDay((c) => c.dayGan === '己');   // 五合（甲己）
const bm = findByDay((c) => c.dayZhi === '午');   // 日支六冲（子午）

// —— 1. 四层结构 ——
const r = hepanReport(a, b, true);
A(r.confirmed === true, 'confirmed=true 进入完整层');
A(has(r.yuan, 'nayin') && has(r.yuan, 'zodiac'), '① 缘分层存在');
A(has(r.getAlong, 'ganHe') || has(r.getAlong, 'dayZhi'), '② 相处层存在');
A(has(r.yongFit, 'aYong') && has(r.yongFit, 'bYong'), '③ 互补层存在');
A(Array.isArray(r.wuxing) && r.wuxing.length >= 1, '④ 五行层存在');
A(typeof r.name === 'string' && r.name.length > 0, '关系名生成');
A(r.score >= 30 && r.score <= 96, '投缘指数在 30-96 之间');
A(typeof r.scoreText === 'string' && r.scoreText.length > 0, '投缘描述存在');
A(r.footer && r.footer.indexOf('出厂设置') >= 0, '结尾留白固定句');
A(r.disclaimer && r.disclaimer.length > 0, '免责声明存在');

// —— 2. 未确认隔离（合规第1条）——
const ru = hepanReport(a, b, false);
A(ru.confirmed === false, '未确认 confirmed=false');
A(!has(ru, 'getAlong'), '未确认不触碰相处层');
A(!has(ru, 'yongFit'), '未确认不触碰互补层');
A(!has(ru, 'wuxing'), '未确认不触碰五行层');
A(has(ru, 'yuan'), '未确认只给缘分层');

// —— 3. 行为对表：五合 / 六冲 ——
if (bf) {
  const rf = hepanReport(a, bf, true);
  A(rf.getAlong.ganHe !== null, '日干五合命中（甲己）');
  A(rf.getAlong.ganHe && rf.getAlong.ganHe.tag === '日干相合', '五合文案 tag 正确');
} else { A(false, '未能构造日干为己的对方盘（五合测试跳过）'); }
if (bm) {
  const rm = hepanReport(a, bm, true);
  A(rm.getAlong.dayZhi.rel === 'ke', '日支六冲命中（子午）→ ke 分支');
  A(rm.getAlong.dayZhi.tag === '夫妻宫有张力', '日支张力文案 tag 正确');
} else { A(false, '未能构造日支为午的对方盘（六冲测试跳过）'); }

// —— 4. 纳音五行与引擎对表 ——
const aNayinWx = nayinOf(a.yearGZ).slice(-1);
A(aNayinWx === r.yuan.nayin.aWx, '缘分层纳音五行与引擎 nayinOf 一致（' + a.yearGZ + '→' + aNayinWx + '）');

// —— 5. 禁用词扫描（话术库 + 生成报告）——
['YUAN_NAYIN', 'YUAN_ZODIAC', 'DAY_GAN_HE', 'DAY_ZHI_REL', 'YONG_FIT', 'WUXING_FILL'].forEach((k) => {
  const grp = HY[k] || {};
  Object.keys(grp).forEach((kk) => {
    const it = grp[kk];
    if (kk === 'none') return; // none 分支允许 src 为空
    ['tag', 'bai', 'kou', 'src'].forEach((f) => scan(k + '.' + kk + '.' + f, it[f]));
  });
});
scan('FOOTER', HY.FOOTER);
scan('DISCLAIMER', HY.DISCLAIMER);
scan('YUAN_NOTE', HY.YUAN_NOTE);
// 生成报告里的所有展示文本
[ r.name, r.summary, r.scoreText, r.yuan.nayin.text, r.yuan.zodiac.text, r.yuan.note,
  r.getAlong.ganHe && r.getAlong.ganHe.text, r.getAlong.dayZhi.text,
  r.yongFit.aFit, r.yongFit.bFit, r.wuxing.map((x) => x.text).join('') ].forEach((s, i) => scan('report#' + i, s));

// —— 6. 出处非空（有关系的分支）——
const needSrc = [
  ['YUAN_NAYIN', 'sheng'], ['YUAN_NAYIN', 'tong'], ['YUAN_NAYIN', 'ke'],
  ['YUAN_ZODIAC', 'sanhe'], ['YUAN_ZODIAC', 'liuhe'], ['YUAN_ZODIAC', 'chong'],
  ['DAY_GAN_HE', '合土'], ['DAY_GAN_HE', '合金'], ['DAY_GAN_HE', '合水'], ['DAY_GAN_HE', '合木'], ['DAY_GAN_HE', '合火'],
  ['DAY_ZHI_REL', 'he'], ['DAY_ZHI_REL', 'ke'], ['DAY_ZHI_REL', 'xing'], ['DAY_ZHI_REL', 'hai'],
  ['YONG_FIT', 'strong'], ['YONG_FIT', 'hit'], ['YONG_FIT', 'miss'],
  ['WUXING_FILL', 'fill'], ['WUXING_FILL', 'bothMissing'], ['WUXING_FILL', 'none'],
];
needSrc.forEach(([g, k]) => {
  const it = (HY[g] || {})[k];
  A(it && typeof it.src === 'string' && it.src.length > 0, g + '.' + k + ' 出处非空');
});

/* ---------- chart-view 内联排盘与 chart-from-lunar 同果（mp 端新页面只信 chart-view） ---------- */
{
  const cases = [
    { y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: 0, gender: 0 },
    { y: 1990, mAbs: 6, leap: false, d: 15, time: '23:00', cityIdx: 0, gender: 1 },
    { y: 2004, mAbs: 2, leap: true, d: 5, time: '7:00', cityIdx: 1, gender: 0 },
  ];
  cases.forEach((c, i) => {
    const r1 = chartFromLunar(c);
    const r2 = cflInline(c);
    A(r1.ok === r2.ok, '同果' + i + '：ok 标志一致（' + (r1.ok ? '排得出' : '排不出') + '）');
    if (r1.ok && r2.ok) {
      A(pillarsInline(r1.chart) === pillarsInline(r2.chart), '同果' + i + '：四柱一致（' + pillarsInline(r2.chart) + '）');
      A(r1.chart.v === r2.chart.v, '同果' + i + '：版本戳一致 v=' + r2.chart.v);
    } else {
      A((r1.error || '') === (r2.error || ''), '同果' + i + '：错误提示一致');
    }
  });
}

/* ---------- chartLite / fromLite：分享轻量数据往返同果 + view 解码链路 ---------- */
{
  const A2 = cflInline({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: 0, gender: 0 }).chart;
  const B2 = cflInline({ y: 1990, mAbs: 5, leap: false, d: 15, time: '12:00', cityIdx: 0, gender: 1 }).chart;
  A(!!A2 && !!B2, 'lite 测试：两套盘排盘成功');

  const la = chartLite(A2);
  const ra = fromLite(la);
  const yA = yuanFenLayer(A2, B2);
  const yB = yuanFenLayer(ra, B2);
  A(yA.nayin.rel === yB.nayin.rel && yA.zodiac.rel === yB.zodiac.rel, 'chartLite/fromLite：缘分层同果（纳音/生肖关系一致）');
  const fA = hepanReport(A2, B2, true);
  const fB = hepanReport(ra, B2, true);
  A(fA.name === fB.name && fA.score === fB.score, 'chartLite/fromLite：完整合盘 name/score 同果');

  // 隐私：lite 不应携带原始排盘坐标 / 精确时间字段（时辰已降级为干支）
  const liteStr = JSON.stringify(la);
  A(!/longitude|solarYmd|birthYmd|getName|getSolar/i.test(liteStr), 'chartLite 不泄露原始排盘坐标/时间字段');

  // view 解码链路：encodeURIComponent(JSON) -> 对方设备 decode -> fromLite -> 可用
  const d = encodeURIComponent(JSON.stringify(la));
  const back = fromLite(JSON.parse(decodeURIComponent(d)));
  A(back && back.yong && back.yong.yongWx === A2.yong.yongWx, 'view 模式分享编码可在对方设备解码还原');

  // 分享文案禁用词扫描（title / 复制文案均为运行时拼自 hepan-copy，再扫一遍保险）
  scan('share.title', '想和你一起看看我们的缘分');
  const y = fA.yuan;
  const copy = '【天命长安 · 缘分参考】\n' +
    (y.nayin.tag ? y.nayin.tag + '：' + y.nayin.text + '\n' : '') +
    (y.zodiac.tag ? y.zodiac.tag + '：' + y.zodiac.text + '\n' : '') + (y.note || '');
  scan('share.copy', copy);
}

/* ---------- 邀请制（乙案）：确认开关只在「已发出邀请」后可用 ---------- */
{
  const P = '甲子 乙丑 丙寅 丁卯';
  const Q = '庚午 癸未 壬寅 壬子';

  // 普通模式：还没邀请 -> 不可勾
  let s = inviteState(false, P, '');
  A(s.canConfirm === false && s.invited === false && s.reason === 'not-invited', '未发出邀请时，完整合盘开关不可用');

  // 普通模式：邀请记的就是这一位 -> 可勾
  s = inviteState(false, P, P);
  A(s.canConfirm === true && s.invited === true && s.reason === 'invited', '已向这一位发出邀请后，开关可用');

  // 换了一位合盘对象 -> 旧邀请立即失效
  s = inviteState(false, Q, P);
  A(s.canConfirm === false && s.reason === 'changed', '换了合盘对象，旧邀请记录立即失效');

  // 还没录入对方 -> 不可勾
  s = inviteState(false, '', P);
  A(s.canConfirm === false && s.reason === 'no-other', '未录入对方生辰时，开关不可用');

  // view 模式（被邀请方录自己的盘）-> 天然强确认，不受邀请制约束
  s = inviteState(true, Q, '');
  A(s.canConfirm === true && s.reason === 'self', 'view 模式下本人录本人，无需邀请即可确认');

  // 入参脏数据不炸（undefined / null / 空白）
  A(inviteState(false, undefined, undefined).canConfirm === false, 'inviteState 对 undefined 入参不抛错');
  A(inviteState(false, null, null).canConfirm === false, 'inviteState 对 null 入参不抛错');
  A(inviteState(true, null, null).canConfirm === true, 'inviteState view 模式下空值仍放行（本人确认）');
}

console.log((bad ? '❌' : '✅') + ' 双人合盘断言 ' + asserts + ' 条' + (bad ? '，失败 ' + bad + ' 处' : '，全部通过'));
process.exit(bad > 0 ? 1 : 0);
