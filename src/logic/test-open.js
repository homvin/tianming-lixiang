// 测试期「官声要求」全开开关（2026-10-02 主人指示：先放开官声要求，测完统一关闭）
// ---------------------------------------------------------------------------
// ⚠️ 关闭动作只有一处：把下面的 `TEST_OPEN_MANUAL` 改成 `false`，其他文件一行都不用动。
//    测完务必记得关——开着的话官声这个数值会失去意义（只进不出）。
//
// 【放开了哪几处】官声作为**支出或门槛**的地方，一共七处：
//   ① 六壬起课每日次数（ke-quota.js）：小六壬 2 次 / 大六壬 3 次 → 不限次数
//   ② 盘中真意十章解锁（progress.js）：200 官声换全本 → 直接全开、不扣
//   ③ 出师试资格里的官声门槛（chart-view.js hillState）：官声 150（太史）→ 不看官声
//   ④ 本命神香火续炷（progress.js incenseTake）：5 官声一炷 → 免官声放行
//   ⑤ 问师父续问（progress.js askBuyTake）：5 官声一句 → 免官声放行
//   ⑥ 存档阁加格（archives.js buySlot）：60/120/240 → 免官声放行
//   ⑦ 药石堂脉案加练（yaoshi.js maExtraTake）：4 官声一道 → 免官声放行
//   （④⑤⑥⑦ 是 2026-10-31 主人要测「花官声」功能时补上的——原 10-02 只接了前三处，
//     漏掉了 10-03 新开的消耗点，导致那些功能在测试期仍被官声卡住。）
//
// 【运行时按环境生效，不是无脑全开】
//   TEST_OPEN = TEST_OPEN_MANUAL && (在浏览器里)
//   · 浏览器 H5（主人真机测）→ 放开，免官声畅测；
//   · Node 跑校验（verify）→ 永远严格 false，严格断言照常全绿，不必改一堆测试脚本；
//   · 小程序端（无 window）→ 永远严格 false，符合「小程序克制、H5 放开」双端红线。
//   所以测完只需把 TEST_OPEN_MANUAL 翻回 false，三端同时回到严格口径。
//
// 【verify 断言】下面这些脚本按 TEST_OPEN 分支写，关掉开关后自动回到严格口径：
//   verify-ke-quota.mjs（次数与扣费）、verify-true-unlock.mjs（换开与扣费）、verify-rep-spend.mjs（四处消耗点）。
//   ⚠️ 别为了「让放开期间全绿」去把严格断言删掉——分支写，关掉就自动回来。

// 2026-10-31 主人要测「花官声」的功能（香火/续问/存档阁/脉案），临时打开。
// ⚠️ 测完务必翻回 false（见上方说明）。
const TEST_OPEN_MANUAL = true;

/** 运行时是否放开：手动开 + 且处于浏览器 H5 环境（Node 校验、小程序端一律严格） */
export const TEST_OPEN = TEST_OPEN_MANUAL && typeof window !== 'undefined';

/** 测试期每日次数放到这个数（不是真不限，是不至于测到一半被拦） */
export const TEST_DAILY = 999;

/** 页面上露给人的说明（次数条文案里带一句，免得测完忘关） */
export const TEST_NOTE = '测试期 · 官声要求已放开';

export default { TEST_OPEN, TEST_DAILY, TEST_NOTE };
