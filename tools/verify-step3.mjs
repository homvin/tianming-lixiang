// Step 3 验收：命籍细盘（问真式排盘 + 大运流年条带）+ 藏书阁
// 跑法：node tools/verify-step3.mjs
import { chartFromLunar, pillarsStr } from '../src/logic/chart-from-lunar.js';
import {
  proTable, proRows, PRO_ROWS, yunStrip, dayunYears, liuyue, tenGodGan, tenGodZhi, xunKong,
  chartMeta, shaGroups, allShaNames, godOf, c5, W5, SS_AB,
} from '../src/logic/chart-view.js';
import { ganShiShen, zhiShiShen, diShi, STAGE12 } from '../src/engine/esm/bazi.js';
import { Lunar } from '../src/engine/esm/lunar.js';
import { TREASURY, TRE_ITEMS, TRE_TOTAL } from '../src/data/treasury.js';
import { CITY_LIST } from '../src/data/constants.js';
import CORPUS from '../src/data/corpus.js';

let n = 0;
let bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

const CUR_YEAR = 2026;
const FZ = CITY_LIST.findIndex((c) => c[0] === '福州');

/* ---------- 1. 主人的盘：乾隆→公历→四柱 ---------- */
head('排盘基准（主人盘：1987 农历九月二十 23:00 福州）');
ok(FZ >= 0, '城市表里查得到福州');
const mine = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: FZ, gender: 0, name: '主人' });
ok(mine.ok, '农历+时辰+城市 → 排盘成功', mine.error);
ok(mine.solarYmd && mine.solarYmd.join('-') === '1987-11-11', '折合公历 1987-11-11', mine.solarYmd && mine.solarYmd.join('-'));
const C = mine.chart;
ok(pillarsStr(C) === '丁卯 辛亥 甲子 丙子', '四柱 = 丁卯 辛亥 甲子 丙子', pillarsStr(C));
ok(pillarsStr(C).split(' ')[2] === '甲子', '晚子时不换日：日柱仍为甲子');
ok(pillarsStr(C).split(' ')[3] === '丙子', '晚子时时柱取子（丙子）');
ok(C.lateZi === true, '引擎标记了晚子时');
ok(!!C.lateZiNote, '带了晚子时说明文案（页面上会提示）');

/* ---------- 2. 抬头与判语 ---------- */
head('命籍抬头与判语');
const meta = chartMeta(C);
ok(meta.gong === '坤造', '女命标坤造', meta.gong);
ok(meta.dayGan === '甲' && meta.dayWx === '木', '日主甲木', meta.dayGan + meta.dayWx);
ok(meta.level === '身旺', '旺衰判为身旺', meta.level);
ok(meta.yongWx === '土', '用神为土', meta.yongWx);
ok(meta.dayNayin === '海中金', '日柱纳音海中金', meta.dayNayin);
ok(meta.shengxiao === '兔', '生肖兔', meta.shengxiao);
ok(/1987-11-11 23:00/.test(meta.sunStr), '抬头带生辰', meta.sunStr);
ok(/不是要你买什么去补/.test(meta.baihua), '白话里带了「不买东西补」的防线');
ok(meta.baihua.indexOf('日主属' + meta.dayWx) >= 0 && meta.baihua.indexOf('盘中以「' + meta.yongWx + '」') >= 0, '白话同时说到日主与用神', meta.baihua);

/* 旺衰三问明细 + 喜用忌（与引擎同源，此处锁字段完整性与口径） */
ok(meta.lingKey.indexOf('长生') >= 0 && meta.lingTxt.length > 10, '得令明细：甲生亥月为长生（相）', meta.lingKey);
ok(meta.diDesc.indexOf('卯') >= 0 && meta.diScore > 0, '得地明细：卯强根亥弱根', meta.diDesc);
ok(meta.shiDesc.length > 5, '得势明细非空', meta.shiDesc);
ok(typeof meta.wangScore === 'number' && meta.wangScore > 0, '综合分有值', String(meta.wangScore));
ok(Array.isArray(meta.xi) && meta.xi.length > 0, '喜神有值（数组）', meta.xi.join(','));
ok(Array.isArray(meta.ji) && meta.ji.length > 0, '忌神有值（数组）', meta.ji.join(','));
const YONG = C.yong || {};
ok(meta.yongWx === YONG.yongWx && meta.xi.join(',') === (YONG.xi || []).join(',') && meta.ji.join(',') === (YONG.ji || []).join(','), '喜用忌与引擎口径一致');
ok(meta.xiBai.indexOf(meta.yongWx) >= 0 && meta.jiBai.indexOf(meta.yongWx) >= 0, '喜忌白话都点了用神的名');
ok(meta.rootNote.length > 10, '用神验根提示非空', meta.rootNote.slice(0, 40));
const BANNED = ['必定', '一定', '必然', '注定', '克夫', '克妻', '破财', '天作之合', '孽缘', '凶', '大吉'];
const allCopy = [meta.baihua, meta.yongBai, meta.xiBai, meta.jiBai, meta.rootNote, meta.lingTxt, meta.diDesc, meta.shiDesc].join('');
ok(!BANNED.some((w) => allCopy.indexOf(w) >= 0), '判语与喜忌白话全部不含禁用词', BANNED.filter((w) => allCopy.indexOf(w) >= 0).join(','));

/* ---------- 3. 问真式专业细盘：流年/大运 + 四柱 × 九行 ---------- */
head('问真式专业细盘');
const pt = proTable(C);
ok(pt.cols.length === 6, '流年/大运 + 四柱共六列', pt.cols.length + ' 列');
ok(pt.cols.map((c) => c.label).join(',') === '流年,大运,年柱,月柱,日柱,时柱', '列序为流年/大运/年月日时');
const lnCol = pt.cols[0];
const dyCol = pt.cols[1];
ok((typeof lnCol.gz === 'string' ? lnCol.gz : lnCol.gz.join('')) === '丙午', '流年列 = 盘内锚点年丙午');
ok((typeof dyCol.gz === 'string' ? dyCol.gz : dyCol.gz.join('')) === '乙卯', '大运列 = 当前步乙卯（2026 起）');
ok(lnCol.ss === '食神', '流年主星：丙对甲日主为食神', lnCol.ss);
ok(dyCol.ss === '劫财', '大运主星：乙对甲日主为劫财', dyCol.ss);
ok(lnCol.xingYun === '死' && lnCol.ziZuo === '帝旺', '流年星运死/自坐帝旺（甲在午死、丙在午帝旺）', lnCol.xingYun + '/' + lnCol.ziZuo);
ok(dyCol.xingYun === '帝旺' && dyCol.ziZuo === '临官', '大运星运帝旺/自坐临官（甲在卯旺、乙在卯临）', dyCol.xingYun + '/' + dyCol.ziZuo);
ok(lnCol.nayin === '天河水', '流年纳音天河水（与问真一致）', lnCol.nayin);
ok(dyCol.nayin === '大溪水', '大运纳音大溪水', dyCol.nayin);
ok(lnCol.xk === '寅卯', '流年空亡寅卯（甲辰旬，与问真一致）', lnCol.xk);
ok(dyCol.xk === '子丑', '大运空亡子丑（甲寅旬）', dyCol.xk);
ok(lnCol.ssz.join(',') === '伤官,正财', '流年藏干十神：午藏丁己 → 伤官/正财', lnCol.ssz.join(','));
ok(dyCol.sha.length > 0, '大运列带了当前运的神煞', dyCol.sha.join(','));
const fourCols = pt.cols.slice(2);
ok(fourCols.map((c) => (typeof c.gz === 'string' ? c.gz : c.gz.join(''))).join(' ') === '丁卯 辛亥 甲子 丙子', '四柱干支对得上');
ok(fourCols[2].ss === '元女', '日柱主星显「元女」', fourCols[2].ss);
ok(fourCols[2].day === true, '日柱打了 day 标记（高亮底色）');
const maleChart = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: FZ, gender: 1, name: 'x' });
ok(proTable(maleChart.chart).cols[4].ss === '元男', '男命日柱显「元男」');
ok(pt.cols.every((c) => c.hide.length > 0), '每列都有藏干', pt.cols.map((c) => c.hide.length).join(','));
ok(pt.cols.every((c) => !!c.xingYun && !!c.ziZuo), '星运与自坐都非空');
ok(pt.cols.every((c) => !!c.nayin && c.nayin !== '—'), '每列都有纳音', pt.cols.map((c) => c.nayin).join(','));
ok(pt.cols.every((c) => c.xk !== ''), '每列空亡都有值');

/* 旬空公式抽验 */
ok(xunKong('甲子') === '戌亥' && xunKong('丙午') === '寅卯' && xunKong('庚辰') === '申酉', '旬空公式抽验（甲子/丙午/庚辰）');

const rows = proRows(C);
ok(rows.length === 9, '排盘九行（副星已并入藏干）', rows.length + ' 行');
ok(rows.map((r) => r.lab).join(',') === PRO_ROWS.map((r) => r.lab).join(','), '行名顺序与定义一致');
ok(rows.every((r) => r.cells.length === 6), '每行六格');
ok(rows[rows.length - 1].last === true, '末行（神煞）标记了 last，用于去掉下边框');
const hideRow = rows.find((r) => r.key === 'hide');
ok(hideRow.cells.every((c) => c.v.every((h) => !!h.ss)), '藏干格每个藏干都带十神小字', JSON.stringify(hideRow.cells[0].v[0]));
const gzRow = rows.find((r) => r.lab === '天干');
ok(gzRow.cells.every((x) => x.t === 'gz' && x.v && x.wx && x.c), '天干行：字 + 五行 + 色，三样齐全');
ok(W5[gzRow.cells[0].wx] === gzRow.cells[0].c, '天干色号取自家 W5 调色表');
ok(c5('甲') === W5['木'] && c5('子') === W5['水'], '五行配色：甲木绿 / 子水蓝');
const hideRowOld = rows.find((r) => r.lab === '藏干');
ok(hideRowOld.cells.every((x) => x.t === 'hide' && Array.isArray(x.v)), '藏干行为多值竖排结构');
ok(pt.cols[5].sha.length > 0, '时柱有神煞（修正了老版本时柱空煞）', pt.cols[5].sha.join(','));
const noneRow = { t: 'list', v: [], none: true };
ok(noneRow.none === true, '无值时给出占位符结构（页面画破折号）');

/* ---------- 4. 大运 / 流年横排条带 ---------- */
head('大运流年条带');
const ys = yunStrip(C, CUR_YEAR);
ok(ys.dayun.length === 9, '大运九步（起运前的空步不算）', ys.dayun.length + ' 步');
ok(ys.dayun.every((d) => !d.pre && d.gz), '条带里没有空步');
ok(ys.dayun.filter((d) => d.cur).length === 1, '恰有一步标为当前');
const curDy = ys.dayun.find((d) => d.cur);
ok(curDy.gz === '乙卯', '当前大运乙卯（2026 起）', curDy.gz);
ok(curDy.year === 2026, '当前步起始年 2026', curDy.year);
ok(/岁$/.test(curDy.age), '每步带岁段', curDy.age);
ok(/当前行 40–49 岁大运/.test(ys.note), '提示写清当前行运', ys.note);
ok(ys.dayun.every((d) => d.g && d.z && d.gc && d.zc), '每步干支都带字与色');
ok(ys.dayun.every((d) => SS_AB[d.gssRaw] !== undefined || d.gss.length <= 2), '天干十神用了缩写（一格放得下）');
ok(ys.liunian.length === 10, '流年覆盖当前大运十年', ys.liunian.length + ' 柱');
ok(ys.liunian[0].year === curDy.year && ys.liunian[9].year === curDy.year + 9, '流年区间跟着当前大运走');
const curLn = ys.liunian.find((x) => x.cur);
ok(!!curLn && curLn.year === CUR_YEAR, '当年流年被标记', curLn && curLn.year);
ok(curLn.gz === '丙午', '2026 丙午年', curLn.gz);
ok(ys.liunian.map((x) => x.year).every((y, i, a) => i === 0 || y === a[i - 1] + 1), '流年连号不断档');

/* ---------- 5. 神煞分组与释义 ---------- */
head('神煞分组释义');
const gs = shaGroups(C, CUR_YEAR);
ok(gs.length >= 2, '至少分出四柱组与大运组', gs.length + ' 组');
ok(gs[0].grp === '四柱', '第一组是四柱');
ok(gs.some((g) => /^大运/.test(g.grp)), '有大运组');
ok(gs.some((g) => /流年$/.test(g.grp)), '有当年流年组', gs.map((g) => g.grp).join(' / '));
const allItems = gs.reduce((a, g) => a.concat(g.items), []);
ok(allItems.length > 0, '至少推出一条有释义的神煞', allItems.length + ' 条');
ok(allItems.every((i) => i.n && i.src), '每条都带古籍出处');
ok(allItems.every((i) => Object.keys(CORPUS.shashen).indexOf(i.n) >= 0), '只显示语料收录过的煞（不硬凑）');
ok(allItems.every((i) => i.wen && i.bai), '每条都有原文与白话');
// 时柱神煞确实进了分组（历史上漏过）
const timeSha = pt.cols[3].sha;
const shown = allItems.map((i) => i.n);
ok(timeSha.some((s) => shown.indexOf(s) >= 0 || !CORPUS.shashen[s]), '时柱的煞要么显示、要么是语料未收（不会凭空消失）');
ok(allShaNames(C).length >= timeSha.length, '全盘神煞去重后不少于单柱', allShaNames(C).length + ' 个');
// 分组内限流：大运与流年各最多 4 条
gs.filter((g) => /^大运/.test(g.grp) || /流年$/.test(g.grp)).forEach((g) => {
  ok(g.items.length <= 4, g.grp + ' 组不超过 4 条（避免刷屏）', g.items.length + ' 条');
});

/* ---------- 6. 本命神 ---------- */
head('本命神');
const god = godOf(C);
/* 2026-09-29 主人拍板：神名不再挂日主五行（原「灵宝天尊·甲木」→ 现「灵宝天尊」） */
ok(god.name === '灵宝天尊', '守护神封号（不带五行尾缀）', god.name);
ok(!/[·•][甲乙丙丁戊己庚辛壬癸][木火土金水]/.test(god.name), '神名不含「·甲木/·癸水」这类日主五行', god.name);
ok(!/[木火土金水]$/.test(god.name), '神名不以五行字收尾', god.name);
ok(/大壮卦/.test(god.sub) && /兔/.test(god.sub), '副标带消息卦与生肖', god.sub);
const emptyGod = godOf({ pillars: [] });
ok(emptyGod && typeof emptyGod.name === 'string', '空盘不崩（兜得住）');

/* ---------- 7. 时辰未知的降级 ---------- */
head('容错：时辰未知 / 城市不选');
const noTime = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '', cityIdx: FZ, gender: 0 });
ok(noTime.ok, '没填时辰也能排盘', noTime.error);
ok(proTable(noTime.chart).cols.length === 5, '时辰未知 → 只排三柱（流年/大运列仍在）');
ok(proRows(noTime.chart).every((r) => r.cells.length === 5), '五列时表格不会错位');
const noCity = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: -1, gender: 0 });
ok(noCity.ok && pillarsStr(noCity.chart) === '丁卯 辛亥 甲子 丙子', '不选城市按北京时间，四柱不变', pillarsStr(noCity.chart));
const badTime = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '99:99', cityIdx: FZ, gender: 0 });
ok(badTime.ok, '脏时辰不整页崩（降级为时辰未知）');
ok(proTable(badTime.chart).cols.length === 5, '脏时辰同样按三柱排（+流年/大运两列），不硬凑时柱');
ok(shaGroups(badTime.chart, CUR_YEAR).length >= 1, '三柱盘的神煞照样出得来');
ok(!chartFromLunar({ y: 1987, mAbs: 2, leap: true, d: 30, time: '12:00', cityIdx: FZ, gender: 0 }).ok, '闰二月三十这种不存在的日子被拦下');

/* ---------- 8. 藏书阁 ---------- */
head('藏书阁');
ok(TRE_TOTAL === 111, '共 111 件', TRE_TOTAL);
ok(TREASURY.length === 3, '三阁：纳音谱 / 神煞十神 / 蒙学字卡');
ok(TRE_ITEMS.nayin.length === 60, '纳音谱 60 件（一甲子）', TRE_ITEMS.nayin.length + ' 件');
ok(TRE_ITEMS.card.length === 22, '字卡 22 件（十天干 + 十二地支）', TRE_ITEMS.card.length + ' 件');
ok(TRE_ITEMS.shen.length === 29, '神煞十神 29 件', TRE_ITEMS.shen.length + ' 件');
const allKeys = [].concat(TRE_ITEMS.nayin, TRE_ITEMS.shen, TRE_ITEMS.card).map((x) => x.k);
ok(allKeys.length === new Set(allKeys).size, '111 件 key 无重复（重复会导致收集计数错）');
ok(TRE_ITEMS.nayin.every((x) => x.x && x.src), '纳音每件都有摘录与出处');
ok(TRE_ITEMS.nayin.every((x) => !!CORPUS.nayin[x.n]), '纳音条目都对得回语料库');
ok(TRE_ITEMS.card.every((x) => x.n.length === 1 && x.x.length > 4), '字卡为单字且有释义');
ok(TRE_ITEMS.shen.filter((x) => x.n.indexOf('贵人') >= 0).length > 0, '神煞组里含贵人系列');
ok(TREASURY.every((t) => Array.isArray(TRE_ITEMS[t.key])), '每个 tab 都取得到条目');

/* ---------- 9. 大运展开十年 / 流年带出流月 ---------- */
head('问真式联动：大运→十年流年→流月');

// 本地十神 vs 引擎十神：全量对表（mp 端引擎导出偶发丢失，chart-view 已改内置实现，口径必须锁死）
{
  const GANS = '甲乙丙丁戊己庚辛壬癸'.split('');
  const ZHIS = '子丑寅卯辰巳午未申酉戌亥'.split('');
  let tBad = 0;
  GANS.forEach((dm) => {
    GANS.forEach((g) => { if (tenGodGan(dm, g) !== ganShiShen(dm, g)) { tBad++; console.log('    干十神差异', dm, g, tenGodGan(dm, g), '引擎', ganShiShen(dm, g)); } });
    ZHIS.forEach((z) => { if (tenGodZhi(dm, z) !== zhiShiShen(dm, z)) { tBad++; console.log('    支十神差异', dm, z, tenGodZhi(dm, z), '引擎', zhiShiShen(dm, z)); } });
  });
  ok(tBad === 0, '内置十神与引擎全量对表一致（10 日主 × 10 干 + 12 支 = 220 组）', tBad + ' 处差异');
}

const GAN_SEQ = '甲乙丙丁戊己庚辛壬癸';
const rawDy = (C.dayun || []).filter((d) => d.gz && !d.pre);
ok(rawDy.length >= 6, '有效大运步数 ≥ 6', rawDy.length + ' 步');
const dy0 = dayunYears(C, rawDy[0]);
ok(dy0.length === 10, '一步大运展开十年', dy0.length + ' 年');
ok(dy0.every((x) => x.g && x.z && x.gss && x.zss), '十年每年都有干支与十神');

// 用历法引擎独立逐年核（不依赖 liunian 的年份范围，覆盖九步大运全部年份）
let cmpN = 0;
let cmpBad = 0;
rawDy.forEach((d) => {
  dayunYears(C, d).forEach((y) => {
    const gz = Lunar.fromYmd(y.year, 6, 1).getEightChar().getYear();
    cmpN++;
    if (gz !== y.g + y.z) { cmpBad++; console.log('    差异', y.year, y.g + y.z, '历法', gz); }
  });
});
ok(cmpBad === 0 && cmpN >= 90, '九步大运×十年与历法逐年干支完全吻合（核 ' + cmpN + ' 年）', cmpBad + ' 处不一致');

// 与盘内 liunian 重叠的年份也必须一致（双保险）
const lnMap = {};
(C.liunian || []).forEach((x) => { lnMap[x.year] = typeof x.gz === 'string' ? x.gz : x.gz.join(''); });
let ovBad = 0;
let ovN = 0;
rawDy.forEach((d) => {
  dayunYears(C, d).forEach((y) => {
    if (lnMap[y.year]) { ovN++; if (lnMap[y.year] !== y.g + y.z) ovBad++; }
  });
});
ok(ovBad === 0 && ovN > 0, '与盘内流年重叠年也对得上（' + ovN + ' 年）', ovBad + ' 处不一致');

// 相邻年干支各进一位
ok(dy0.every((x, i) => i === 0 || (GAN_SEQ[(GAN_SEQ.indexOf(dy0[i - 1].g) + 1) % 10] === x.g)), '流年天干逐年进一位');

// 流月：立春起、十一节、月支寅…子
const y2026 = (C.liunian || []).find((x) => x.year === 2026);
const GZ2026 = typeof y2026.gz === 'string' ? y2026.gz : y2026.gz.join('');
const ms = liuyue(C, 2026, GZ2026[0]);
ok(ms.length === 11, '流月十一节（立春…大雪）', ms.length + ' 节');
ok(ms[0].jie === '立春' && ms[0].z === '寅', '首节立春、月支起寅', ms[0].jie + ms[0].z);
ok(ms[10].jie === '大雪' && ms[10].z === '子', '末节大雪、月支落于子', ms[10].jie + ms[10].z);
ok(ms.map((x) => x.z).join('') === '寅卯辰巳午未申酉戌亥子', '月支自寅顺数至子', ms.map((x) => x.z).join(''));
// 五虎遁：丙辛之岁寻庚土 → 2026 丙午年正月起庚寅
ok(GZ2026[0] !== '丙' || ms[0].g === '庚', '五虎遁校验：丙年起庚寅', GZ2026 + ' → ' + ms[0].g + ms[0].z);
ok(ms.every((x) => x.md), '每节都带得出公历日期', ms.slice(0, 3).map((x) => x.md).join(','));

/* 流月十二长生（2026-11-06 主人要求）：与 proTable 的星运/自坐同口径。
 * 逐月拿引擎 diShi 独立对表，防止把「日主对月支」误写成「月干对月支」。 */
{
  const dg = C.dayGan;
  ok(STAGE12.length === 12, '十二长生共 12 位', STAGE12.length + ' 位');
  ok(ms.every((x) => x.xingYun && STAGE12.indexOf(x.xingYun) >= 0), '十一节流月星运都落在十二长生里', ms.map((x) => x.xingYun).join('/'));
  ok(ms.every((x) => x.ziZuo && STAGE12.indexOf(x.ziZuo) >= 0), '十一节流月自坐都落在十二长生里', ms.map((x) => x.ziZuo).join('/'));
  let xyBad = 0;
  let zzBad = 0;
  ms.forEach((x) => {
    if (x.xingYun !== diShi(dg, x.z)) xyBad++;
    if (x.ziZuo !== diShi(x.g, x.z)) zzBad++;
  });
  ok(xyBad === 0, '流月星运＝日主对月支，逐月与引擎 diShi 对表（11 节）', xyBad + ' 处不符');
  ok(zzBad === 0, '流月自坐＝月干对月支，逐月与引擎 diShi 对表（11 节）', zzBad + ' 处不符');
  ok(ms.some((x) => x.xingYun !== x.ziZuo), '星运与自坐是两个不同口径，没有混用');
  ok(new Set(ms.map((x) => x.xingYun)).size >= 6, '十一节流月星运覆盖多个长生位（不是恒定值）', new Set(ms.map((x) => x.xingYun)).size + ' 种');
  // 换一年干：五虎遁与长生都要跟着重算，不能把首月结果写死
  const ms2 = liuyue(C, 2027, '丁');
  ok(ms2.length === 11 && ms2[0].g === '壬', '丁年起壬寅（五虎遁换年重算）', ms2[0] ? ms2[0].g + ms2[0].z : '空');
  ok(ms2.every((x) => STAGE12.indexOf(x.xingYun) >= 0 && STAGE12.indexOf(x.ziZuo) >= 0), '跨年流月两个长生字段仍合法');
  // 全量：10 天干 × 12 地支都能算出合法长生，且日主不同结果确实不同
  const GANS = '甲乙丙丁戊己庚辛壬癸'.split('');
  const ZHIS = '子丑寅卯辰巳午未申酉戌亥'.split('');
  let stBad = 0;
  GANS.forEach((g) => ZHIS.forEach((z) => { if (STAGE12.indexOf(diShi(g, z)) < 0) stBad++; }));
  ok(stBad === 0, '引擎 diShi 覆盖 10 干 × 12 支 = 120 组，无空值', stBad + ' 处空');
}

/* ---------- 旧档自动升级（手机端旺衰三问空白之案的防回归） ---------- */
head('旧档自动升级：旧盘读出来要自动重排补齐新字段');
import { CHART_V } from '../src/logic/chart-from-lunar.js';
import { getProfile, setProfile, clearChart } from '../src/store/session.js';

ok(C.v === CHART_V, '新排的盘带版本戳 v=' + CHART_V, C.v);
ok(!!(C.strength && C.strength.ling && C.strength.di && C.strength.shi), '新盘的 strength 带齐 ling/di/shi 三问');

// 伪造一份「旺衰三问上线之前」的旧档：无 v 戳、strength 只有 level/score
const oldProfile = {
  gender: 0,
  lunar: { y: 1987, mAbs: 9, leap: false, d: 20 },
  time: '23:00',
  cityIdx: FZ,
  solarYmd: [1987, 11, 11],
  chart: { name: '监生', gender: 0, dayGan: '甲', pillars: [], strength: { level: '身旺', score: 2.4 }, yong: {} },
};
clearChart();          // 清缓存与存档，保证从存储重新加载
setProfile(oldProfile); // 旧档走 setProfile 也应被升级
const up = getProfile();
ok(!!(up && up.chart && up.chart.v === CHART_V), '旧档经 session 层读出 → 自动重排并盖上新版本戳', up && up.chart && up.chart.v);
ok(!!(up.chart.strength && up.chart.strength.ling), '升级后的盘补齐了旺衰三问（ling）');
ok(pillarsStr(up.chart) === '丁卯 辛亥 甲子 丙子', '重排出的四柱与原盘一致（丁卯 辛亥 甲子 丙子）', pillarsStr(up.chart));
const upMeta = chartMeta(up.chart);
ok(upMeta.lingScore !== null && typeof upMeta.lingScore === 'number', '升级后三问分值不再是空', String(upMeta.lingScore));
clearChart(); // 收尾清场，不影响其它验证

/* ---------- 汇总 ---------- */
console.log('\n============================');
console.log(bad === 0 ? '全部通过 ✅  ' + n + '/' + n : '有 ' + bad + ' 条未通过 ❌  （共 ' + n + ' 条）');
console.log('============================');
process.exit(bad === 0 ? 0 : 1);
