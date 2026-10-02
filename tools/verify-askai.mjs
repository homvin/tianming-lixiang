// 问师父 · 自由提问 + 每日限额（纯函数，命令行断言）
// 规矩：① 只谈盘上实有的结构与倾向；② 自写文案不得出现禁用词（古籍原句与玩家输入不扫）

let n = 0;
let bad = 0;
function ok(c, msg, extra) {
  n++;
  if (c) return true;
  bad++;
  console.log('  ✗ ' + msg + (extra ? ' → ' + extra : ''));
  return false;
}

const BANNED = ['克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百'];
function clean(s, where) {
  const t = String(s || '');
  const hit = BANNED.filter((w) => t.indexOf(w) >= 0);
  ok(hit.length === 0, '禁用词扫描：' + where, hit.join(',') + ' @ ' + t.slice(0, 30));
}

const { chartFromLunar, askDimOf, askFree, askQuota, askConsume } = await import('../src/logic/chart-view.js');
const { CITY_LIST } = await import('../src/data/constants.js');
const AI = await import('../src/data/ask-ai.js');
const { MASTERS } = await import('../src/data/masters.js');
const { OPEN_COPY } = await import('../src/data/copy-mode.js');

const FZ = CITY_LIST.findIndex((c) => c[0] === '福州');
const R = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: FZ, gender: 0, name: '主人' });
const C = R.chart;

console.log('\n[壹] 关键词识别：问到具体事就答那件事');
const dimCases = [
  ['我适合做哪一行工作', 'trade'],
  ['要不要跳槽', 'trade'],
  ['我怎么老是存不住钱', 'money'],
  ['今年财运怎么样', 'money'],   // 时间词不该抢走话题
  ['我和对象老是闹别扭', 'love'],
  ['我和对象合得来吗', 'love'],        // 回归：不能被「合得来」抢到人际层
  ['我什么时候能结婚', 'love'],
  ['我这性子是不是太软了', 'mind'],
  ['我做事容易三分钟热度', 'rhythm'],
  ['跟同事合不来怎么办', 'family'],
  ['我身旺还是身弱', 'level'],
  /* 分端口径（2026-09-30）：H5 恢复「流年 / 大运」两层，小程序端这两层被条件编译剔除。
   * 断言跟着 OPEN_COPY 走，改口径不会误红。守住的底线是下面两条——两端都要守：
   * ① 问「未来会怎样」「运气好不好」一律退回摆盘引导，不接；
   * ② 落回 year / dayun 时，应答只讲课题与节奏，禁用词扫描照跑。 */
  ['今年怎么样', OPEN_COPY ? 'year' : ''],
  ['往后十年运势如何', OPEN_COPY ? 'dayun' : ''],
  ['未来会怎么样', ''],         // 两端一致：问未来 → 退回中立兜底
  ['我运气好不好', ''],         // 两端一致：问运气 → 退回中立兜底
  ['明年适合跳槽吗', 'trade'],  // 有具体事仍答那件事（事业），但不谈年份结果
  ['我容易在什么上吃亏', 'avoid'],
];
dimCases.forEach(([t, want]) => {
  const got = askDimOf(t);
  ok(got === want, '识别「' + t + '」', '得到 ' + (got || '空') + '，应为 ' + want);
});
ok(askDimOf('') === '', '空话不识别');
ok(askDimOf(null) === '', 'null 不识别');
ok(askDimOf('随便说点什么吧') === '', '没命中返回空（退回盘的根基说）');

console.log('\n[贰] 自由作答：各类输入都接得住');
ok(askFree(C, '李淳风', '').empty === true, '空输入 → empty');
ok(askFree(C, '李淳风', '   ').empty === true, '纯空格 → empty');
ok(askFree(C, '李淳风', '啊'.repeat(51)).tooLong === true, '超 50 字 → tooLong');
ok(askFree(C, '李淳风', '啊'.repeat(50)).tooLong === false, '正好 50 字可问');
ok(askFree(C, '李淳风', '你好啊先生').greet === true, '打招呼 → greet');
ok(askFree(null, '李淳风', '我适合做什么').noChart === true, '无盘 → noChart');

// 三个师父 × 各类话题，都得有盘上依据
const masters = (MASTERS || []).map((m) => m.name);
ok(masters.length >= 3, '三位先生齐备');
masters.forEach((who) => {
  dimCases.forEach(([t, dim]) => {
    const a = askFree(C, who, t);
    ok(!!a && a.noChart === false, who + ' 答「' + t + '」不是空档');
    ok((a.points || []).length > 0, who + ' 答「' + t + '」有盘上依据');
    ok(!!a.say, who + ' 答「' + t + '」有开场白');
  });
});

// 同一句话每次答得一样（稳定，不抖）
const s1 = askFree(C, '李淳风', '我适合做哪一行');
const s2 = askFree(C, '李淳风', '我适合做哪一行');
ok(s1.say === s2.say && s1.quote === s2.quote, '同一问两次结果一致（不抖）');
ok(askFree(C, '李淳风', '我适合做哪一行').say !== askFree(C, '一行禅师', '我适合做哪一行').say, '换先生口吻不同');

const DAILY = Number(AI.ASK_QUOTA.daily) || 10;
console.log('\n[叁] 每日限额：全员统一 ' + DAILY + ' 问');
const T = '2026-09-28';
const T2 = '2026-09-29';
let q0 = askQuota(null, T);
ok(q0.limit === DAILY && q0.n === 0 && q0.can === true, '额度为 ' + DAILY + '（全员统一），首日可问', DAILY);
ok(q0.left === DAILY, '首日剩 ' + DAILY + ' 次');
ok(q0.isVip === undefined, '不再返回会员标识（付费体系已移除）');
ok(AI.ASK_QUOTA.vip === undefined && AI.ASK_QUOTA.free === undefined, '配置里已无 free/vip 分档');

let st = { date: T, n: 0 };
for (let i = 1; i <= DAILY; i++) {
  const r = askConsume(st, T);
  ok(r.ok === true, '第 ' + i + ' 问放行');
  st = r.st;
  ok(st.n === i, '第 ' + i + ' 问后计数为 ' + i);
}
const rOver = askConsume(st, T);
ok(rOver.ok === false, '第 ' + (DAILY + 1) + ' 问被拦');
ok(rOver.st.n === DAILY, '被拦时计数不涨');
ok(String(rOver.q.word).length > 0, '用尽时有提示文案', rOver.q.word);

ok(askQuota({ date: T, n: DAILY }, T2).n === 0, '跨天归零');
ok(askQuota({ date: T, n: DAILY }, T2).can === true, '跨天恢复');
ok(askQuota({ date: T, n: DAILY }, T).can === false, '同日用尽不可再问');
// 第三参数是付费体系移除后的兼容残留：误传也不得改变额度
ok(askQuota({ date: T, n: 0 }, T, true).limit === DAILY, '误传旧会员参数不改变额度');

console.log('\n[肆] 坏盘不崩');
const hard = [
  {},
  { pillars: [] },
  { pillars: [{ gz: '甲子' }] },
  { pillars: [{ gz: '甲子' }, { gz: '乙丑' }, { gz: '丙寅' }, { gz: '丁卯' }], dayGan: '甲' },
  null,
];
hard.forEach((c, i) => {
  try {
    const a = askFree(c, '李淳风', '我适合做哪一行');
    ok(!!a && typeof a === 'object', '坏盘 #' + i + ' 不抛错');
  } catch (e) {
    ok(false, '坏盘 #' + i + ' 不抛错', e.message);
  }
});
try { askQuota(null, '', false); ok(true, '空日期不抛错'); } catch (e) { ok(false, '空日期不抛错', e.message); }
try { askConsume('坏档', T, false); ok(true, '坏档不抛错'); } catch (e) { ok(false, '坏档不抛错', e.message); }

console.log('\n[伍] 合规：自写文案禁用词扫描（古籍原句与玩家输入不扫）');
Object.keys(AI.ASK_DIM_LEAD || {}).forEach((k) => clean(AI.ASK_DIM_LEAD[k], 'ASK_DIM_LEAD.' + k));
clean(AI.ASK_FALLBACK_LEAD, 'ASK_FALLBACK_LEAD');
clean(((AI.ASK_GREET) || {}).say, 'ASK_GREET.say');
clean(AI.ASK_AI_TAG, 'ASK_AI_TAG');
clean(AI.ASK_AI_NOTE, 'ASK_AI_NOTE');
['empty', 'tooLong', 'noChart'].forEach((k) => clean(AI.ASK_QUOTA_COPY[k], 'ASK_QUOTA_COPY.' + k));
clean(AI.ASK_QUOTA_COPY.used, 'ASK_QUOTA_COPY.used');
// 付费会员体系已移除：相关话术字段必须彻底不存在（防止日后误加回来）
ok(AI.ASK_QUOTA_COPY.vipHint === undefined, '已无 vipHint（付费话术移除）');
ok(AI.ASK_QUOTA_COPY.vipUsed === undefined, '已无 vipUsed（付费话术移除）');
const quotaCopyKeys = Object.keys(AI.ASK_QUOTA_COPY || {});
ok(quotaCopyKeys.every((k) => k.indexOf('vip') < 0), '抬头配置里不含任何 vip 字段', quotaCopyKeys.join(','));
clean(AI.ASK_QUOTA_COPY.left(3), 'ASK_QUOTA_COPY.left');
clean(askQuota(null, T, false).word, 'quota.word');
clean(askQuota({ date: T, n: 3 }, T, false).word, 'quota.word（用尽）');
// 每位先生的开场白 × 每个话题的 say（不含古籍原句）
masters.forEach((who) => {
  dimCases.forEach(([t]) => clean(askFree(C, who, t).say, 'say:' + who + '/' + t));
});

console.log('\n' + (bad ? '❌' : '✅') + ' 自由提问断言 ' + n + ' 条' + (bad ? '，失败 ' + bad + ' 处' : '，全部通过'));
process.exit(bad ? 1 : 0);
