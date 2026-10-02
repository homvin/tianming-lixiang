/**
 * 六壬起课 · 每日次数与官声解锁校验（2026-10-02 主人定：起课也限次，超出的用官声换）
 *
 * 守四件事：
 *   ① 免费次数：小六壬 2 次（2026-10-02 主人改：一天测 2 次）/ 大六壬 3 次，两本账互不串。
 *   ② 超出之后：官声够就扣 10 换一次，不够就老老实实拦住（并报出差多少）。
 *   ③ **只计「起一课」的动作**——小六壬页进页不再自动起课（2026-10-02 二改），
 *      点「起一课」才算；大六壬页进页起一课计一次，
 *      翻日子、换时辰、换月将调的还是同一课，一翻就扣次数会把人赶走。
 *      这条最容易被后人改坏，断言盯死了大六壬 refresh 里不许出现计数、
 *      小六壬 onLoad 里不许出现计数。
 *   ④ 合规：只写「以官声换」，绝不出现钱 / 付费 / 购买 / 会员。
 */

import { KE_DAILY, KE_COST, KE_COPY } from '../src/logic/ke-quota.js';
import { prog, addCredit, creditTotal, keStat, keTake, resetCache } from '../src/store/progress.js';
import { TEST_OPEN, TEST_DAILY } from '../src/logic/test-open.js';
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
function head(t) { console.log('\n===== ' + t + ' ====='); }
const scan = makeScan(A);

/* ---------------- 一、常量与文案 ---------------- */
head('一、次数与定价');
/* 测试期（logic/test-open.js）次数被放开，断言按分支：关掉开关自动回到 2 / 3 的严格口径。 */
if (TEST_OPEN) console.log('  ⚠️ 测试期开关开着（logic/test-open.js）：本段按「全开」口径断言');
A(TEST_OPEN ? (KE_DAILY.xiao === TEST_DAILY && KE_DAILY.da === TEST_DAILY)
  : (KE_DAILY.xiao === 2 && KE_DAILY.da === 3),
  TEST_OPEN ? '测试期：次数放开到 ' + TEST_DAILY : '每日免费：小六壬 2 次 / 大六壬 3 次',
  KE_DAILY.xiao + ' / ' + KE_DAILY.da);
A(KE_COST === 10, '超出一次 10 官声（≈ 一课的量）', String(KE_COST));
const ALL_COPY = [KE_COPY.left(3), KE_COPY.used, KE_COPY.payBtn(KE_COST),
  KE_COPY.lack(5), KE_COPY.paid(KE_COST), KE_COPY.hint].join(' ');
const MONEY = ['付费', '购买', '充值', '会员', '人民币', 'VIP', 'vip'];
const hitMoney = MONEY.filter((w) => ALL_COPY.indexOf(w) >= 0);
A(hitMoney.length === 0, '零「付费/购买/充值/会员」字样', hitMoney.join('、'));
scan('起课次数全部对外文案', ALL_COPY);

/* ---------------- 二、逻辑层 ---------------- */
head('二、次数与官声');
resetCache();
/* 测试期整段走「全开」口径：放行、不扣官声、不记账。
 * ⚠️ 严格口径一条没删，关掉开关自动回来。 */
if (TEST_OPEN) {
  A(keStat('xiao').left === TEST_DAILY, '测试期：小六壬额度放开', String(keStat('xiao').left));
  A(keStat('da').left === TEST_DAILY, '测试期：大六壬额度也放开', String(keStat('da').left));
  addCredit(30);
  for (let i = 0; i < 12; i++) {
    const r = keTake('xiao');
    if (!r.ok) { A(false, '测试期第 ' + (i + 1) + ' 次应当放行', JSON.stringify(r)); break; }
  }
  A(creditTotal() === 30, '测试期：连测 12 次官声一分没动', String(creditTotal()));
  const rt = keTake('da', true);
  A(rt.ok && rt.paid === 0, '测试期：换一次也不扣官声', 'paid=' + rt.paid);
  A(!prog().keQ || !prog().keQ.xiao, '测试期：不往账上写次数（关掉开关数据依旧干净）');
} else {
  A(keStat('xiao').left === KE_DAILY.xiao, '初始：小六壬今日 ' + KE_DAILY.xiao + ' 次', String(keStat('xiao').left));
  for (let i = 0; i < KE_DAILY.xiao; i++) {
    const r = keTake('xiao');
    if (!r.ok || r.paid !== 0) { A(false, '第 ' + (i + 1) + ' 次应当免费测成', JSON.stringify(r)); }
  }
  A(keStat('xiao').left === 0 && keStat('xiao').used === KE_DAILY.xiao, KE_DAILY.xiao + ' 次用完', 'used=' + keStat('xiao').used);
  const over1 = keTake('xiao');
  A(!over1.ok && over1.lack === 0, '免费额度用完之后：拦住（可以拿官声换）');
  A(keStat('da').left === KE_DAILY.da, '大六壬的次数不受小六壬影响（两本账）', String(keStat('da').left));

  A(creditTotal() === 0, '还没挣官声', String(creditTotal()));
  const poorBuy = keTake('xiao', true);
  A(!poorBuy.ok && poorBuy.lack === KE_COST, '官声不够换不成，并报出差多少', 'lack=' + poorBuy.lack);
  A(creditTotal() === 0, '换不成时官声一分没动');
  addCredit(30);
  const buy = keTake('xiao', true);
  A(buy.ok && buy.paid === KE_COST, '官声够了：扣 ' + KE_COST + ' 换一次', 'paid=' + buy.paid);
  A(creditTotal() === 30 - KE_COST, '账面对得上', String(creditTotal()));
  A(keStat('xiao').used === KE_DAILY.xiao + 1, '换过之后次数照记（不是白送）', String(keStat('xiao').used));

  // 大六壬独立走一遍
  for (let i = 0; i < KE_DAILY.da; i++) keTake('da');
  A(keStat('da').left === 0, '大六壬三次用完');
  A(!keTake('da').ok, '大六壬第四次同样拦住');

  // 跨日清零
  prog().keQ.date = '2020-01-01';
  A(keStat('xiao').used === 0 && keStat('da').used === 0, '跨日自动清零（换个日期就算新的一天）');
  A(keStat('xiao').left === KE_DAILY.xiao, '新的一日额度回满', String(keStat('xiao').left));
}

/* ---------------- 三、页面接线 ---------------- */
head('三、页面接线');
const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const KEV = R('src/pkg-tool/pages/ke/ke.vue');
A(KEX.indexOf("keTake('xiao'") >= 0, '小六壬页走小六壬的额度');
A(KEV.indexOf("keTake('da'") >= 0, '大六壬页走大六壬的额度');
A(KEX.indexOf('qiByNum()') >= 0 && /qiByNum\(\)\s*\{[\s\S]{0,120}?this\.take\(\)/.test(KEX),
  '「起一课」计次（那也是起一课）');
A(KEX.indexOf('@tap="payOnce"') >= 0 && KEV.indexOf('@tap="payOnce"') >= 0, '两页都有「以官声换一次」');
A(KEX.indexOf('qbar') >= 0 && KEV.indexOf('qbar') >= 0, '两页都显示今日余次');
/* 「换一次」按钮必须按**官声余额**决定显不显：
 * keTake 不带 pay 时返回 lack=0（意思是免费次数用完、可以换），并不表示真换得起。
 * 只信 r.lack 会给身无分文的人摆一个点了必失败的按钮（2026-10-02 实测抓到过）。 */
A(KEX.indexOf('KE_COST - this.credit') >= 0 && KEV.indexOf('KE_COST - this.credit') >= 0,
  '两页都用官声余额判定「换一次」按钮（不只看 lack）');
/* 2026-10-02 二改：小六壬进页不再自动起课 → onLoad 方法体里不得出现计次（keTake / this.take） */
const onLoadBody = (() => {
  const i = KEX.indexOf('onLoad() {');
  if (i < 0) return '';
  const j = KEX.indexOf('\n  },', i);
  return KEX.slice(i, j > 0 ? j : i + 800);
})();
A(onLoadBody.length > 0 && onLoadBody.indexOf('keTake') < 0 && onLoadBody.indexOf('this.take(') < 0,
  '小六壬 onLoad 不计次（进页不起课就不占当日次数，只展示额度）');
A(KEX.indexOf('initQuota') >= 0 && KEX.indexOf("keStat('xiao')") >= 0,
  '进页只读 keStat 展示余次（只读不扣）');

/* 最关键的一条：大六壬调把手不许计次 */
const methodsSrc = KEV.slice(KEV.indexOf('  methods: {'));
const bodyOf = (name) => {
  const i = methodsSrc.indexOf('    ' + name + '(');
  if (i < 0) return '';
  const j = methodsSrc.indexOf('\n    }', i);
  return methodsSrc.slice(i, j > 0 ? j : i + 1200);
};
['refresh', 'shiftDay', 'reset', 'setHour', 'setYueJiang'].forEach((m) => {
  const b = bodyOf(m);
  A(b.length > 0 && b.indexOf('keTake') < 0,
    '大六壬「' + m + '」不计次（翻日子换时辰还是同一课，一翻就扣会把人赶走）');
});
A(KEV.indexOf('进页计一次') >= 0, '代码里写明了「只进页计一次」的口径，别只靠断言记着');

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
if (bad > 0) process.exit(1);
