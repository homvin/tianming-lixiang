/**
 * 官声消耗点 · 香火续炷 与 存档阁加格（2026-10-03 新开）
 *
 * 主人定的方向：**官声要有去处**（此前它只进不出，攒到 600 之后彻底失去意义）。
 * 已有出口：盘中真意 200、起课超额 10；今天新开两处：一炷香 5、加一格 60/120/240。
 *
 * 守五件事：
 *   ① **零破坏**：老档没有 b 字段（续的炷数）、没有 p.slots（加购格数）→ 一律读成 0，
 *      免费三炷与 5 格的行为跟改前一模一样（老断言 verify-incense 仍绿，本脚本再验一遍）。
 *   ② **不赊账**：官声不够时账上一分不动（rep 不变、格数不变、炷数不变），只回「还差多少」。
 *   ③ **扣得准**：付一次扣一次，不多扣；重复进页不重复扣。
 *   ④ **有上限**：每日最多 6 炷（3 免费 + 3 续）；存档阁封顶 8 格（5 + 3）。
 *   ⑤ **合规**：只写「以 N 官声换」，绝不出现钱 / 付费 / 购买 / 会员；
 *      香火续炷**只在 H5 生效**——小程序端「神像 + 香火 + 花官声」＝付费供奉形态，
 *      微信宗教类目极严，故 home.vue 用条件编译把续炷锁在 H5。
 */

import { INCENSE_COST, INCENSE_BUY_MAX, SLOT_PRICE, SLOT_BASE_N, SLOT_MAX_N, ASK_COST, ASK_BUY_MAX, MA_COST, MA_BUY_MAX } from '../src/data/rep-price.js';
import { maExtraStat, maExtraCase, maExtraTake, maExtraAnswer, maExtraReset } from '../src/logic/yaoshi.js';
import { maToday } from '../src/logic/yaoshi.js';
import { INCENSE_MAX, INCENSE_TOTAL, INCENSE_BUY_FULL, incenseBought, incenseAll, canBuyIncense, buyIncenseState } from '../src/logic/incense-pay.js';
import { incenseStat, incenseTake, askBuyStat, askBuyTake, addCredit, repTotal, prog, resetCache, load, save } from '../src/store/progress.js';
import { slotCount, slotExtra, nextSlotPrice, nextSlotNo, buySlot } from '../src/store/archives.js';
import { makeScan } from './_ban.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let N = 0;
let BAD = 0;
function A(cond, msg, extra) {
  N++;
  if (!cond) { BAD++; console.log('  ✗ ' + msg + (extra ? ' — ' + extra : '')); }
}
const scan = makeScan(A);
const today = () => {
  const d = new Date();
  const pad = (x) => (x < 10 ? '0' + x : '' + x);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};

console.log('官声消耗点 · 香火续炷 / 存档阁加格');

/* ---------- 一、物价与上限 ---------- */
A(INCENSE_COST === 5, '一炷香 5 官声（日常小额）');
A(INCENSE_BUY_MAX === 3, '每天最多续三炷');
A(INCENSE_MAX === 3, '免费三炷没被动过（verify-incense 的契约）');
A(INCENSE_TOTAL === 6, '一日上限六炷 = 免费 3 + 续 3');
A(SLOT_BASE_N === 5, '基础五格人人都有');
A(SLOT_MAX_N === 8, '存档阁封顶八格');
A(SLOT_PRICE.length === 3 && SLOT_PRICE[0] === 60 && SLOT_PRICE[2] === 240, '格位价钱递增 60/120/240');

/* ---------- 二、纯函数：零破坏 ---------- */
const D = today();
A(incenseBought(null, D) === 0, '旧档没有香火记录 → 续 0 炷（零破坏）');
A(incenseBought({ date: D, n: 3 }, D) === 0, '旧档只有 {date,n} 三炷 → 续 0 炷（零破坏）');
A(incenseBought({ date: '2020-01-01', n: 3, b: 3 }, D) === 0, '隔天的记录不算今日（按自然日归零）');
A(incenseBought({ date: D, n: 3, b: 99 }, D) === INCENSE_BUY_MAX, '脏数据 b 爆表 → 夹回上限');
A(incenseAll({ date: D, n: 3, b: 2 }, D) === 5, '今日共上了五炷');
A(canBuyIncense({ date: D, n: 1 }, D) === false, '免费额度还在 → 不该谈续');
A(canBuyIncense({ date: D, n: 3, b: 0 }, D) === true, '三炷已满且没续过 → 可以续');
A(canBuyIncense({ date: D, n: 3, b: 3 }, D) === false, '续满了 → 不再续');
A(buyIncenseState({ date: D, n: 1 }, D).why === 'free-left', '免费还有 → 续炷通道主动让路（不抢免费额度）');
A(buyIncenseState({ date: D, n: 3, b: 3 }, D).why === 'full'
  && buyIncenseState({ date: D, n: 3, b: 3 }, D).word === INCENSE_BUY_FULL, '续满给满炷祝语');

/* ---------- 三、香火账本：扣得准、不赊账、有上限 ---------- */
resetCache();
addCredit(-repTotal());            // 清零，从头记
A(repTotal() === 0, '官声清零，从头记');
for (let i = 1; i <= 3; i++) {
  const r = incenseTake(false);
  A(r.ok && r.paid === 0, '免费第 ' + i + ' 炷：点上且不收官声');
}
A(repTotal() === 0, '免费三炷后官声仍是 0');
A(incenseStat(D).total === 3, '今日已上三炷');

const probe = incenseTake(false);
A(probe.need === true && probe.cost === INCENSE_COST, '第四炷：探路回「要 ' + INCENSE_COST + ' 官声」');
const poor = incenseTake(true);
A(poor.ok === false && poor.lack === INCENSE_COST && repTotal() === 0, '官声 0 硬付：拦下、差 5、账上一分未动');
A(incenseStat(D).total === 3, '没付成的这一炷不落账');

addCredit(INCENSE_COST * 3);
for (let i = 4; i <= 6; i++) {
  const r = incenseTake(true);
  A(r.ok && r.paid === INCENSE_COST, '第 ' + i + ' 炷：付 ' + INCENSE_COST + ' 点上');
}
A(repTotal() === 0, '三炷续完，官声正好扣光（不多扣）');
A(incenseStat(D).total === INCENSE_TOTAL, '今日六炷全满');
const over = incenseTake(true);
A(over.ok === false && over.full === true, '第七炷：六炷封顶，温和拦下');
A(repTotal() === 0, '封顶那一炷也没扣钱');

addCredit(500);
const over2 = incenseTake(true);
A(over2.ok === false && repTotal() === 500, '官声再多也买不到第七炷（上限是上限）');
addCredit(-500);

/* ---------- 四、存档阁加格 ---------- */
resetCache();
A(slotCount() === SLOT_BASE_N, '老档：仍是五格（零破坏）');
A(slotExtra() === 0, '老档没买过格 → 加购 0');
A(nextSlotNo() === 6, '下一格是第 6 格');
A(nextSlotPrice() === SLOT_PRICE[0], '第 6 格要 ' + SLOT_PRICE[0] + ' 官声');

const noPay = buySlot(true);
A(noPay.ok === false && noPay.lack === SLOT_PRICE[0] && repTotal() === 0, '官声 0 强买：拦下、差 60、账上一分未动');
A(slotCount() === SLOT_BASE_N, '没买成就还是五格');

addCredit(SLOT_PRICE.reduce((a, b) => a + b, 0));
let left = repTotal();
for (let i = 0; i < SLOT_PRICE.length; i++) {
  const r = buySlot(true);
  A(r.ok && r.paid === SLOT_PRICE[i], '买第 ' + r.no + ' 格：付 ' + SLOT_PRICE[i]);
  left -= SLOT_PRICE[i];
  A(repTotal() === left, '第 ' + (i + 1) + ' 次扣费准确（余 ' + repTotal() + '）');
}
A(slotCount() === SLOT_MAX_N, '三格买齐 → 八格');
const full = buySlot(true);
A(full.ok === false && full.done === true, '第九格：封顶拦下并说明已开满');
addCredit(-repTotal());

/* ---------- 四之二、问师父续问（2026-10-03 第二批） ----------
 * ⚠️ 零破坏：免费十问仍由 chart-view 的 askQuota / askConsume 管，本层只记 tdca_ask 的 b。 */
console.log('[续问] 问师父：免费十问之外，以 ' + ASK_COST + ' 官声续问（每日 ' + ASK_BUY_MAX + ' 句）');
A(ASK_COST > 0 && ASK_BUY_MAX > 0, '续问物价与上限都定下了');
addCredit(-repTotal());
{
  const s0 = askBuyStat('2026-10-03');
  A(s0.bought === 0 && s0.canBuy === true, '老档/当日未续 → 已续 0 句（零破坏，b 字段缺失读 0）');
  const poor = askBuyTake(true);
  A(poor.ok === false && poor.lack === ASK_COST, '官声 0 续问：拦下并报还差 ' + ASK_COST);
  A(repTotal() === 0, '官声不够 → 账上一分未动');
  const probe = askBuyTake(false);
  A(probe.ok === false && probe.need === true && probe.cost === ASK_COST, '探路：只回「要不要以 N 官声换」，不写盘');
  addCredit(ASK_COST * ASK_BUY_MAX);
  let left = repTotal();
  for (let i = 1; i <= ASK_BUY_MAX; i++) {
    const r = askBuyTake(true);
    A(r.ok && r.paid === ASK_COST, '续第 ' + i + ' 句：付 ' + ASK_COST);
    left -= ASK_COST;
    A(repTotal() === left, '第 ' + i + ' 次扣费准确（余 ' + repTotal() + '）');
  }
  const full = askBuyTake(true);
  A(full.ok === false && full.done === true, '续满 ' + ASK_BUY_MAX + ' 句后封顶拦下');
  addCredit(-repTotal());
}
// 免费计数 n 不能被续问写盘抹掉
save('ask', { date: '2026-10-03', n: 10 });
addCredit(ASK_COST);
askBuyTake(true);
{
  const st = load('ask', null) || {};
  A(Number(st.n) === 10 && Number(st.b) === 1, '续问写盘保住免费计数 n=10（不能把十问白送回去）');
}
save('ask', { date: '2026-10-03', n: 0, b: 0 });
addCredit(-repTotal());

/* ---------- 四之三、药石堂脉案加练 ---------- */
console.log('[加练] 药石堂：每日脉案之外，以 ' + MA_COST + ' 官声多看一道（每日 ' + MA_BUY_MAX + ' 道，不计官声）');
A(MA_COST > 0 && MA_BUY_MAX > 0, '加练物价与上限都定下了');
A(maExtraCase() === null, '没买过 → 没有加练题（零破坏）');
{
  const s0 = maExtraStat();
  A(s0.n === 0 && s0.canBuy === true, '老档/当日未加练 → 已买 0 道');
  const poor = maExtraTake(true);
  A(poor.ok === false && poor.lack === MA_COST, '官声 0 加练：拦下并报还差 ' + MA_COST);
  A(repTotal() === 0, '官声不够 → 账上一分未动');
  addCredit(MA_COST * MA_BUY_MAX);
  let left = repTotal();
  const ids = [];
  for (let i = 1; i <= MA_BUY_MAX; i++) {
    const r = maExtraTake(true);
    A(r.ok && r.paid === MA_COST, '加练第 ' + i + ' 道：付 ' + MA_COST);
    left -= MA_COST;
    A(repTotal() === left, '第 ' + i + ' 次扣费准确（余 ' + repTotal() + '）');
    const c = maExtraCase();
    A(!!c, '加练第 ' + i + ' 道：开出新题');
    if (c) { ids.push(c.id); A(maExtraAnswer(c.id, c.opts[0]).credit === 0, '加练不计官声（答对也不发）'); }
  }
  A(ids.length === MA_BUY_MAX && ids[0] !== ids[1], '加练两道互不重复');
  const today = maToday();
  A(ids.indexOf(today.id) < 0, '加练题不与今日脉案撞题');
  const full = maExtraTake(true);
  A(full.ok === false && full.done === true, '加练满 ' + MA_BUY_MAX + ' 道后封顶拦下');
  maExtraReset();
  addCredit(-repTotal());
}

/* ---------- 五、合规 ---------- */
const PRICE_SRC = readFileSync(join(ROOT, 'src/data/rep-price.js'), 'utf8');
const HOME_SRC = readFileSync(join(ROOT, 'src/pages/home/home.vue'), 'utf8');
const ASK_SRC = readFileSync(join(ROOT, 'src/pkg-tool/pages/ask/ask.vue'), 'utf8');
const YAO_SRC = readFileSync(join(ROOT, 'src/pkg-tool/pages/yaoshi/yaoshi.vue'), 'utf8');
scan('物价表', PRICE_SRC);
scan('府邸页', HOME_SRC);
scan('问师父页', ASK_SRC);
scan('药石堂页', YAO_SRC);
['钱', '付费', '购买', '会员', '充值'].forEach((w) => {
  A(PRICE_SRC.indexOf(w) < 0, '物价表不出现「' + w + '」');
  A(ASK_SRC.indexOf(w) < 0, '问师父页不出现「' + w + '」');
  A(YAO_SRC.indexOf(w) < 0, '药石堂页不出现「' + w + '」');
});
// 问师父：先问后付、官声不够只引导去挣
A(ASK_SRC.indexOf('askBuyTake(false)') >= 0 && ASK_SRC.indexOf('showModal') >= 0, '续问先问后付（不点确认不动账）');
A(ASK_SRC.indexOf('官声 还差') >= 0 || ASK_SRC.indexOf('REP_COPY.lack') >= 0 || PRICE_SRC.indexOf('lack:') >= 0,
  '官声不够只引导去挣（走 REP_COPY.lack）');
A(ASK_SRC.indexOf('paidOnce') >= 0, '换到的一句挂在本次发问上（paidOnce，不占免费额度）');
A(ASK_SRC.indexOf("b: Number(this.buy.bought)") >= 0, '免费计数写盘时带上续问 b（防把十问白送回去）');
// 药石堂：加练入口、不计官声说明
A(YAO_SRC.indexOf('maExtraTake(false)') >= 0 && YAO_SRC.indexOf('showModal') >= 0, '加练先问后付');
A(YAO_SRC.indexOf('maXNote') >= 0 && PRICE_SRC.indexOf('noCredit') >= 0, '加练卡注明「不计官声，只为多看一道」');
A(HOME_SRC.indexOf('canPayIncense') >= 0 && HOME_SRC.indexOf('// #ifdef H5') >= 0
  && HOME_SRC.indexOf('canPayIncense = true') >= 0, '香火续炷用条件编译锁在 H5（小程序端不开）');
A(HOME_SRC.indexOf('以 \' + probe.cost + \' 官声再敬一炷') >= 0
  || HOME_SRC.indexOf('官声再敬一炷') >= 0, '续炷文案写「以 N 官声再敬一炷」');
A(HOME_SRC.indexOf('以 \' + probe.price + \' 官声开启第') >= 0, '加格文案写「以 N 官声开启第 N 格」');
A(HOME_SRC.indexOf('官声还差') >= 0, '官声不够只引导去挣，不提钱');
A(HOME_SRC.indexOf('v-for="i in incShow"') >= 0 && HOME_SRC.indexOf('gold: i > 3') >= 0,
  '香条扩到六炷，续的三炷描金与免费三炷分开');
A(HOME_SRC.indexOf('buySlot(false)') >= 0 && HOME_SRC.indexOf('showModal') >= 0,
  '加格先问后付（不点确认不动账）');

console.log(BAD === 0 ? '官声消耗点验收全绿：' + N + ' 条断言' : '❌ ' + BAD + ' 条未过（共 ' + N + ' 条）');
if (BAD) process.exit(1);
