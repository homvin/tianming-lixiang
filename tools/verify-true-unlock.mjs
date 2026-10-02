/**
 * 盘中真意 · 官声解锁校验（2026-10-02 主人定：官声当解盘的钱，代替付费）
 *
 * 守四件事：
 *   ① 换得动：官声够就扣 200 换开、不够一分不动、已开过不重复扣。
 *   ② 免费速览三章永远开着（小白先看得见东西）——免费章数变了要有人知道。
 *   ③ 合规：对外文案只写「以官声换」，**绝不出现钱 / 付费 / 购买 / 会员 / 充值**——
 *      一提钱就绕回 09-30 被砍掉的付费占卜，小程序过审直接卡死。
 *      断言只扫 TRUE_COPY 的实际文案，不扫文件全文（注释里的历史说明会误伤）。
 *   ④ 页面接线：锁卡分「报告没生成」与「待换开」两种情形，别混成一张卡。
 */

import { TRUE_COST, TRUE_FREE_N, TRUE_COPY } from '../src/data/true-unlock.js';
import { TRUE_ORDER } from '../src/data/truesight.js';
import { prog, addCredit, creditTotal, trueUnlocked, unlockTruesight, resetCache } from '../src/store/progress.js';
import { TEST_OPEN } from '../src/logic/test-open.js';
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

/* ---------------- 一、数据层 ---------------- */
head('一、定价与文案');
A(TRUE_COST === 200, '十章全解 200 官声（≈ 学满三十六课的量，闭环合得上）', String(TRUE_COST));
A(TRUE_FREE_N === 3, '免费速览三章');
const freeN = TRUE_ORDER.filter((c) => c.free).length;
A(freeN === TRUE_FREE_N, 'TRUE_ORDER 里标 free 的章数与声明一致', freeN + ' / ' + TRUE_FREE_N);
A(!!TRUE_COPY.title && !!TRUE_COPY.sub && !!TRUE_COPY.btn(TRUE_COST) && !!TRUE_COPY.lack(1)
  && !!TRUE_COPY.done(1) && !!TRUE_COPY.opened && !!TRUE_COPY.confirm(1), '六段文案齐全');
A(TRUE_COPY.btn(TRUE_COST).indexOf(String(TRUE_COST)) >= 0, '按钮上写明要花多少官声', TRUE_COPY.btn(TRUE_COST));

/* ---------------- 二、合规：不提钱 ---------------- */
head('二、合规 · 只谈官声，不谈钱');
const ALL_COPY = [TRUE_COPY.title, TRUE_COPY.sub, TRUE_COPY.btn(TRUE_COST),
  TRUE_COPY.lack(30), TRUE_COPY.done(TRUE_COST), TRUE_COPY.opened, TRUE_COPY.confirm(TRUE_COST)].join(' ');
const MONEY = ['付费', '购买', '充值', '会员', '人民币', '元起', '解锁码', 'VIP', 'vip', 'Pay', 'pay'];
const hitMoney = MONEY.filter((w) => ALL_COPY.indexOf(w) >= 0);
A(hitMoney.length === 0, '零「付费/购买/充值/会员」字样', hitMoney.join('、'));
A(ALL_COPY.indexOf('官声') >= 0, '文案讲的是官声');
scan('真意解锁全部对外文案', ALL_COPY);

/* ---------------- 三、逻辑层：换得动 ----------------
 * ⚠️ 测试期（TEST_OPEN）存储层直接放行，下面这段严格口径整段跳过，
 *    换成「放行且不扣官声」两条断言。**别删严格断言**——关掉开关它们会自己回来。 */
head('三、以官声换开');
resetCache();
if (TEST_OPEN) {
  console.log('  ⚠️ 测试期开关开着（logic/test-open.js）：本段按「全开」口径断言');
  A(trueUnlocked() === true, '测试期：直接算作已换开');
  addCredit(150);
  const rt = unlockTruesight();
  A(rt.ok && rt.paid === 0 && creditTotal() === 150, '测试期：换开不扣官声', 'paid=' + rt.paid);
} else {
  A(trueUnlocked() === false, '初始未解锁');
  addCredit(150);
  const r1 = unlockTruesight();
  A(!r1.ok && r1.lack === TRUE_COST - 150, '官声不够换不开，并报出差多少', 'lack=' + r1.lack);
  A(creditTotal() === 150, '换不开时官声一分没动', String(creditTotal()));
  A(trueUnlocked() === false, '没换成就没落下解锁标记');
  addCredit(100);
  const r2 = unlockTruesight();
  A(r2.ok && r2.paid === TRUE_COST, '官声够了：扣 ' + TRUE_COST, 'paid=' + r2.paid);
  A(creditTotal() === 50, '账面对得上（250 - 200 = 50）', String(creditTotal()));
  A(trueUnlocked() === true, '解锁标记落下');
  const r3 = unlockTruesight();
  A(r3.ok && r3.already === true && r3.paid === 0, '已开过再换：不重复扣', 'paid=' + r3.paid);
  A(creditTotal() === 50, '重复换不啃官声', String(creditTotal()));
  A(!!prog().trueUnlock.at && prog().trueUnlock.cost === TRUE_COST, '解锁记录带日期与花费');
  A(unlockTruesight(77).paid === 0, '传个奇怪的价格也不重复扣（已解锁优先）');
}

/* ---------------- 四、页面接线 ---------------- */
head('四、页面接线');
const TV = R('src/pkg-tool/pages/truesight/truesight.vue');
A(TV.indexOf('ch.free || canView') >= 0, '免费三章照旧渲染（不跟着解锁一起关）');
A(/canView\(\)\s*\{[^}]*unlocked/.test(TV), 'canView 把解锁态算进去了');
A(TV.indexOf('报告还没生成') >= 0 && TV.indexOf('lockTitle') >= 0, '锁卡分两种情形：没生成 / 待换开');
A(TV.indexOf('@tap="unlock"') >= 0 && TV.indexOf('unlockTruesight(') >= 0, '换开按钮接到了存储层');
A(TV.indexOf('showModal') >= 0, '换之前先问一句（两百官声不是小数）');
A(TV.indexOf('this.unlocked = true') >= 0, '换完手动刷解锁态（存储层不是响应式的，不刷视图不动）');

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
if (bad > 0) process.exit(1);
