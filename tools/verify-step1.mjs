// Step 1 验收：开场（农历录入）→ 府邸（进度卡、先生点拨、五项门路）这条链路的数据与逻辑
// 跑法：npm run verify
import {
  lunarCheck, cityInfo, chartFromLunar, pillarsStr, gzStr,
} from '../src/logic/chart-from-lunar.js';
import { MASTERS, pickMasterQ, masterQuotes, todayKey, avatarOf } from '../src/data/masters.js';
import { RANKS } from '../src/data/ranks.js';
import { CITY_LIST, LUNAR_MONTHS, LUNAR_DAYS, SS_AB } from '../src/data/constants.js';
import CORPUS from '../src/data/corpus.js';
import { CURRICULUM } from '../src/data/curriculum.js';
import { repTotal, rankOf, nextRank, addRep, lessonDoneN, resetCache, saveProg, prog } from '../src/store/progress.js';

let n = 0;
let bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else {
    bad++;
    console.log('  ✗ ' + msg + (extra ? ' —— ' + extra : ''));
  }
}
function head(t) {
  console.log('\n===== ' + t + ' =====');
}

/* ---------- 1. 数据层 ---------- */
head('数据层');
ok(RANKS.length === 6 && RANKS[0].n === '蒙士' && RANKS[5].n === '出师', '段位六阶：蒙士→出师');
ok(MASTERS.length === 4, '四位先生简历卡（三八字 + 邵彦和六壬）', MASTERS.map((m) => m.name).join('、'));
ok(MASTERS.every((m) => m.name && m.title && m.quote && m.bio && m.tags.length), '简历字段齐全（名号/白话/生平/标签）');
ok(Object.keys(CORPUS).indexOf('quotes') >= 0 && CORPUS.quotes.length >= 20, '师承库语录 ≥ 20 条', CORPUS.quotes.length + ' 条');
ok(CITY_LIST.length === 38, '城市经度表 38 城（含中国港澳台）', CITY_LIST.length + ' 城');
ok(CITY_LIST[CITY_LIST.length - 1][0] === '中国台北', '末城为中国台北', CITY_LIST[CITY_LIST.length - 1][0]);
ok(LUNAR_MONTHS.length === 12 && LUNAR_DAYS.length === 30, '农历月名 12、日名 30');
ok(Object.keys(SS_AB).length === 10, '十神缩写 10 条');
ok(Array.isArray(CURRICULUM) && CURRICULUM.length === 36, '三十六课结构完整', CURRICULUM.length + ' 课');
ok(['李淳风', '李虚中', '一行禅师'].every((x) => (avatarOf(x) || '').startsWith('data:image/jpeg;base64,')), '三张先生画像内嵌就位');

/* ---------- 2. 农历录入防呆 ---------- */
head('农历录入防呆');
const good = lunarCheck({ y: 1987, mAbs: 9, leap: false, d: 20 });
ok(good.ok && good.solarYmd.join('-') === '1987-11-11', '正常农历 → 折合公历正确', good.hint);
ok(good.ok && /农历 丁卯年九月二十/.test(good.hint), '提示带农历年干支与月日', good.hint);
ok(!lunarCheck({ y: 1899, mAbs: 1, d: 1 }).ok, '年份越界被拦下');
ok(!lunarCheck({ y: 2100, mAbs: 1, d: 1 }).ok, '年份上界被拦下');
const badLeap = lunarCheck({ y: 2025, mAbs: 1, leap: true, d: 5 });
ok(!badLeap.ok && /没有闰/.test(badLeap.hint), '不存在的闰月给出人话提示', badLeap.hint);
// 找一个没有三十的月份来验证天数提示
let thinOK = false;
let thinMsg = '';
for (let y = 2020; y <= 2026 && !thinOK; y++) {
  for (let m = 1; m <= 12 && !thinOK; m++) {
    const c = lunarCheck({ y, mAbs: m, d: 30 });
    if (!c.ok && /只有 .+ 天/.test(c.hint)) {
      thinOK = true;
      thinMsg = y + ' 年农历 ' + m + ' 月：' + c.hint;
    }
  }
}
ok(thinOK, '不足三十天的月份给「只有 N 天」提示', thinMsg);

/* ---------- 3. 真太阳时 ---------- */
head('出生城市 · 真太阳时');
ok(/北京时间/.test(cityInfo(-1).hint), '不选城市 → 按北京时间', cityInfo(-1).hint);
ok(cityInfo(-1).lang === null, '不选城市则经度为空');
const fz = CITY_LIST.findIndex((c) => c[0] === '福州');
ok(fz >= 0 && cityInfo(fz).lang === 119.3, '福州经度取到 119.3', String(fz));
ok(/慢约 3 分钟/.test(cityInfo(fz).hint), '福州比钟表慢约 3 分钟', cityInfo(fz).hint);

/* ---------- 4. 入监排盘（主人的盘） ---------- */
head('入监排盘 · 主人盘回归');
const mine = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: fz, gender: 0, name: '主人' });
ok(mine.ok, '排盘成功');
ok(pillarsStr(mine.chart) === '丁卯 辛亥 甲子 丙子', '四柱与「八字初见」一致（晚子时不换日）', pillarsStr(mine.chart));
ok(mine.chart.dayGan === '甲', '日主甲木', mine.chart.dayGan);
ok(mine.chart.strength.level === '身旺', '旺衰判为身旺', mine.chart.strength.level);
ok(mine.chart.yong.yongWx === '土', '用神为土', mine.chart.yong.yongWx);
ok((mine.chart.pillars[3].sha || []).length > 0, '时柱神煞非空', (mine.chart.pillars[3].sha || []).join('、'));
ok((mine.chart.dayun || []).filter((d) => !d.pre && d.gz).length >= 5, '大运至少五步');
const badInput = chartFromLunar({ y: 2025, mAbs: 1, leap: true, d: 5, time: '12:00', cityIdx: -1, gender: 0 });
ok(!badInput.ok && !!badInput.error, '非法农历不进入排盘', badInput.error);

/* ---------- 5. 存储层往返 ---------- */
head('存储层（Node 内存 → 与小程序 uni storage 同 API）');
resetCache();
const { setProfile, getProfile, hasChart, clearChart, getChart } = await import('../src/store/session.js');
clearChart();
ok(!hasChart(), '初次进入没有命籍');
let storeErr = '';
try {
  setProfile({
    gender: 0,
    lunar: { y: 1987, mAbs: 9, leap: false, d: 20 },
    time: '23:00',
    cityIdx: fz,
    solarYmd: mine.solarYmd,
    chart: mine.chart,
  });
} catch (e) {
  storeErr = String(e.message || e);
}
ok(!storeErr, '命盘可序列化落盘', storeErr);
ok(hasChart(), '落盘后读得到命籍');
const back = getProfile();
ok(back && back.chart && pillarsStr(back.chart) === '丁卯 辛亥 甲子 丙子', '往返后四柱不失真', back && back.chart ? pillarsStr(back.chart) : 'null');
ok(getChart() && getChart().dayGan === '甲', 'getChart 取得到日主');
clearChart();
ok(!hasChart(), '重录生辰后命籍清空');

/* ---------- 6. 声望与段位 ---------- */
head('声望 · 段位');
resetCache();
ok(repTotal() === 0, '初始声望 0');
ok(rankOf(0).n === '蒙士', '0 声望为蒙士');
const up = addRep(30);
ok(up.up && up.from === '蒙士' && up.to === '学士', '加 30 声望晋秩：蒙士 → 学士', JSON.stringify(up));
ok(repTotal() === 30, '声望累加正确');
ok(rankOf(80).n === '博士' && rankOf(220).n === '太令', '阈值分档正确');
ok(nextRank(0).n === '学士', '下一级取到学士');
ok(lessonDoneN() === 0, '初始已通 0 课');
prog().lesson[1] = true;
prog().lesson[2] = true;
saveProg();
ok(lessonDoneN() === 2, '通关计数正确');

/* ---------- 7. 每日先生点拨 ---------- */
head('每日先生点拨');
const all = masterQuotes();
ok(all.length >= 30, '语录池 ≥ 30 条（监里 + 原书）', all.length + ' 条');
ok(all.every((q) => q.length === 2 || q.length === 4), '语录结构一致');
const k1 = todayKey(new Date(2026, 8, 27));
const k2 = todayKey(new Date(2026, 8, 28));
const a1 = pickMasterQ(k1);
const a2 = pickMasterQ(k1);
ok(a1[0] === a2[0] && a1[1] === a2[1], '同一天进来是同一句');
const MASTERS_NAMES = MASTERS.map((m) => m.name);
ok(MASTERS_NAMES.indexOf(a1[0]) >= 0, '说话的一定是三位先生之一', a1[0]);
let diff = 0;
for (let d = 1; d <= 10; d++) {
  if (pickMasterQ(todayKey(new Date(2026, 8, d)))[1] !== pickMasterQ(k1)[1]) diff++;
}
ok(diff >= 5, '十天里多数日子换句子', diff + '/10 天不同');

console.log('\n===== 汇总：' + (n - bad) + '/' + n + ' 项通过，' + bad + ' 项失败 =====');
process.exit(bad ? 1 : 0);
