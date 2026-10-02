// 性格分析报告验收：数据映射 + 报告纯函数
// 跑法：node tools/verify-personality.mjs
import { chartFromLunar } from '../src/logic/chart-from-lunar.js';
import { personalityReport, seasonOf } from '../src/logic/chart-view.js';
import { GAN_PERSONA, SS_PERSONA, PERSONA_LEVEL, SEASON_TONE, W5_CHARGE, W5_DRAIN } from '../src/data/personality.js';
import { ZHI_HIDE, tenGodGan } from '../src/logic/chart-view.js';
import { CITY_LIST } from '../src/data/constants.js';

let n = 0, bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

const FZ = CITY_LIST.findIndex((c) => c[0] === '福州');
const WX = ['木', '火', '土', '金', '水'];
const GANS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const ZHIS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/* ---------- 1. 数据层自洽 ---------- */
head('性格数据层');
ok(GANS.every((g) => GAN_PERSONA[g]), '十天干底色齐全', GANS.filter((g) => !GAN_PERSONA[g]).join('/'));
ok(GANS.every((g) => GAN_PERSONA[g].tag && GAN_PERSONA[g].core), '每个天干都有 tag 与 core');
ok(GANS.every((g) => Array.isArray(GAN_PERSONA[g].traits) && GAN_PERSONA[g].traits.length === 3), '每个天干给三个关键词');
ok(GANS.every((g) => GAN_PERSONA[g].wen && GAN_PERSONA[g].src), '十天干都挂了古籍原句与出处');
ok(GANS.every((g) => GAN_PERSONA[g].src.indexOf('滴天髓') >= 0), '日主底色出处为《滴天髓》');
ok(GANS.every((g) => (GAN_PERSONA[g].bai || '').length > 20), '每个天干都有白话解释');

ok(Object.keys(SS_PERSONA).length === 5, '十神家族面向共五类', Object.keys(SS_PERSONA).length);
ok(Object.keys(SS_PERSONA).every((k) => SS_PERSONA[k].tag && SS_PERSONA[k].desc), '五类面向各有 tag 与 desc');
ok(Object.keys(PERSONA_LEVEL).length === 3, '气场三档（身旺/身弱/中和）');
ok(Object.keys(SEASON_TONE).length === 4, '四时气质共四季');
ok(ZHIS.every((z) => seasonOf(z)), '十二地支都能落到季节', ZHIS.filter((z) => !seasonOf(z)).join('/'));
ok(Object.keys(SEASON_TONE).every((k) => (SEASON_TONE[k].zhi || '').length === 3), '每季辖三个地支');
ok(Object.keys(SEASON_TONE).every((k) => SEASON_TONE[k].src.indexOf('素问') >= 0), '四时气质出处为《素问》');
ok(WX.every((w) => (W5_CHARGE[w] || '').length > 8), '五行→充电方式齐全');
ok(WX.every((w) => (W5_DRAIN[w] || '').length > 8), '五行→耗神提示齐全');

/* ---------- 2. 主人盘 ---------- */
head('性格报告（主人盘：1987 农历九月二十 23:00 福州）');
const mine = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: FZ, gender: 0, name: '主人' });
ok(mine.ok, '排盘成功', mine.error);
const p = personalityReport(mine.chart);
ok(p.ready === true, '报告 ready');
ok(p.dayGan === '甲' && p.dayWx === '木', '日主甲木读出', p.dayGan + p.dayWx);
ok(p.base && p.base.tag === GAN_PERSONA['甲'].tag, '底色取甲木（' + (p.base ? p.base.gan + '·' + p.base.tag : '') + '）');
ok(p.base && p.base.wen === '甲木参天，脱胎要火', '甲木原句正确', p.base && p.base.wen);

ok(p.level === '身旺' && p.personaLevel.tag === PERSONA_LEVEL['身旺'].tag, '身旺→气场偏外放', p.personaLevel && p.personaLevel.tag);

// 人前：印族（正印2 + 偏印1 = 3）最亮
ok(p.front && p.front.key === '印' && p.front.weight === 3, '人前取最亮家族「印」且权重3', JSON.stringify(p.front));
ok(p.front && p.front.tag === SS_PERSONA['印'].tag, '人前面向文案取自印族');

// 私下：日支子 → 本气癸 → 甲见癸为正印 → 印族
const dzHide = ZHI_HIDE['子'][0];
ok(dzHide === '癸', '日支子本气为癸', dzHide);
ok(tenGodGan('甲', '癸') === '正印', '甲见癸为正印', tenGodGan('甲', '癸'));
ok(p.inner && p.inner.key === '印' && p.inner.ss === '正印', '私下取日支本气十神（印）', JSON.stringify(p.inner));

// 四时：月支亥 → 冬
ok(p.season && p.season.key === '冬' && p.season.zhi === '亥', '月支亥→冬', JSON.stringify(p.season));
ok(p.season && p.season.wen.indexOf('闭藏') >= 0, '冬季原句为「闭藏」', p.season && p.season.wen);

// 充电/耗神
ok(p.yongWx === '土' && p.charge === W5_CHARGE['土'], '充电方式取用神（土）', p.charge);
ok(p.drains.length === 2 && p.drains.every((d) => ['水', '木'].indexOf(d.wx) >= 0), '耗神项全部来自忌神（水/木）', p.drains.map((d) => d.wx).join('/'));

ok(typeof p.summary === 'string' && p.summary.length > 40, '白话总结非空', (p.summary || '').slice(0, 20));
ok(p.summary.indexOf('甲木·参天之木') >= 0, '总结串起了日主底色');
// 人前与私下同族时，总结不重复讲私下那一面
ok(p.front && p.inner && p.front.key === p.inner.key && p.summary.indexOf('日支落') < 0, '人前与私下同族时总结不重复（免啰嗦）');
ok(/不构成任何心理|文化学习|自我观察/.test(p.disclaimer), '带免责防线');

/* ---------- 3. 十天干全覆盖 ---------- */
head('十天干全覆盖');
let allGanOk = true, ganMiss = '';
GANS.forEach((g) => {
  const r = personalityReport({ dayGan: g, strength: { level: '中和' }, yong: { yongWx: '土', xi: [], ji: [] }, shishen: { count: { 正官: 1 } }, pillars: [{ gz: '甲子' }, { gz: '丙寅' }, { gz: '甲子' }, { gz: '甲子' }] });
  if (!r.base || r.base.gan !== g + ({ 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' })[g]) { allGanOk = false; ganMiss += g + ' '; }
  if (!r.summary || r.summary.length < 30) { allGanOk = false; ganMiss += g + '(summary) '; }
});
ok(allGanOk, '十个日主都能出底色与总结', ganMiss);

/* ---------- 4. 季节分支 ---------- */
head('四时气质分支');
const seasonCases = [['寅', '春'], ['卯', '春'], ['辰', '春'], ['巳', '夏'], ['午', '夏'], ['未', '夏'], ['申', '秋'], ['酉', '秋'], ['戌', '秋'], ['亥', '冬'], ['子', '冬'], ['丑', '冬']];
let seasonOk = true, seasonBad = '';
seasonCases.forEach(([z, s]) => {
  const r = personalityReport({ dayGan: '甲', strength: { level: '中和' }, yong: {}, shishen: { count: {} }, pillars: [{ gz: '甲子' }, { gz: '丙' + z }, { gz: '甲子' }, { gz: '甲子' }] });
  if (!r.season || r.season.key !== s) { seasonOk = false; seasonBad += z + '→' + (r.season ? r.season.key : 'null') + ' '; }
});
ok(seasonOk, '十二地支季节归属全对', seasonBad);

/* ---------- 5. 强弱分支 ---------- */
head('气场分支');
const b3 = { dayGan: '甲', yong: { yongWx: '土', xi: [], ji: [] }, shishen: { count: { 正官: 1 } }, pillars: [{ gz: '甲子' }, { gz: '丙寅' }, { gz: '甲子' }, { gz: '甲子' }] };
ok(personalityReport({ ...b3, strength: { level: '身弱' } }).personaLevel.tag === PERSONA_LEVEL['身弱'].tag, '身弱→气场偏内收');
ok(personalityReport({ ...b3, strength: { level: '中和' } }).personaLevel.tag === PERSONA_LEVEL['中和'].tag, '中和→气场随和');

/* ---------- 6. 降级：绝不抛错 ---------- */
head('降级盘安全');
const hard = [null, undefined, {}, { dayGan: '甲' }, { dayGan: '甲', pillars: [] }, { dayGan: '甲', pillars: [{}, {}, {}, {}], strength: {}, yong: {}, shishen: {} }];
let degradeOk = true, degradeMsg = '';
hard.forEach((c, i) => {
  try {
    const r = personalityReport(c);
    if (!r || r.ready !== true) { degradeOk = false; degradeMsg += '#' + i + ' 未 ready '; }
  } catch (e) { degradeOk = false; degradeMsg += '#' + i + ' 抛错:' + e.message + ' '; }
});
ok(degradeOk, '空盘/半截盘走报告不抛错', degradeMsg);
ok(personalityReport({}).base === null, '无日主时底色为 null（页面 v-if 兜住）');
ok(personalityReport({ dayGan: '甲', pillars: [] }).season === null, '无月支时四时气质为 null');
ok(personalityReport({ dayGan: '甲', pillars: [] }).front === null, '无十神统计时人前一面为 null');

/* ---------- 7. 合规：自写文案禁用词扫描（古籍原句豁免） ---------- */
head('禁用词扫描（自写文案）');
const BANNED = ['克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百'];
const texts = [];
Object.keys(GAN_PERSONA).forEach((g) => { texts.push(GAN_PERSONA[g].core, GAN_PERSONA[g].bai, ...(GAN_PERSONA[g].traits || [])); });
Object.keys(SS_PERSONA).forEach((k) => texts.push(SS_PERSONA[k].desc));
Object.keys(PERSONA_LEVEL).forEach((k) => texts.push(PERSONA_LEVEL[k].desc));
Object.keys(SEASON_TONE).forEach((k) => texts.push(SEASON_TONE[k].desc));
WX.forEach((w) => texts.push(W5_CHARGE[w], W5_DRAIN[w]));
texts.push(p.summary, p.disclaimer);
const hits = [];
texts.forEach((t) => {
  if (typeof t !== 'string') return;
  BANNED.forEach((b) => { if (t.indexOf(b) >= 0) hits.push(b + '：「' + t.slice(0, 24) + '」'); });
});
ok(hits.length === 0, '自写文案无禁用词（克/冲/凶/散/离/注定/必定/一定/百分百）', hits.join(' ; '));

/* ---------- 汇总 ---------- */
console.log('\n============================');
console.log(bad === 0 ? '全部通过 ✅  ' + n + '/' + n : '有 ' + bad + ' 条未通过 ❌  （共 ' + n + ' 条）');
console.log('============================');
process.exit(bad === 0 ? 0 : 1);
