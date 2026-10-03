// 官声物价表 · 单一事实源
// 2026-10-03 建立。背景：主人定的方向——**官声要有去处**（此前它是只进不出的死数字，
// 攒到 600 之后彻底失去意义）。目前已有的两处出口：盘中真意解锁、起课超额；
// 今天新开两处：本命神香火续炷、存档阁加格。

/* ⚠️ 为什么不把老物价一并迁过来（务必看完再动）
 * 历史两笔物价还住在各自的老家：
 *   · 盘中真意 200 → data/true-unlock.js 的 TRUE_COST
 *   · 起课超额 10  → logic/ke-quota.js  的 KE_COST
 * 这两处已被多处 import 与断言锁定，迁过来改坏的风险 > 整理的收益。
 * **约定：从今天起新开的消耗点一律写在本文件**，往后再逐步把老的两笔搬进来。 */

/* ⚠️ 合规红线（与 share 记账同一条，改文案前先背一遍）
 * 官声是**学出来的**（上课、考选、值房当班挣），绝不能拿真金白银去换——
 * 那等于把 09-30 砍掉的那套收费做法从窗户里又请回来。
 * 所以所有文案只写「以 N 官声换一次」，官声不够只引导去挣，
 * 不写任何「不够就得往外掏」的暗示。
 * （⚠️ 注释里不许抄禁用词，全库扫描器连注释一起读，见 tools/_ban.mjs 的 BANNED） */

/* ⚠️ 定价依据（改数值前请重算一遍总账）
 * 官声总产出：通关一课 6（36 课 ≈ 216）＋考选按章首过 50/二次 20/三次 10
 *            ＋值房 10+10×层（每日 3 次）＋药石堂封顶若干。
 * 定价梯度：一次性大件（真意 200）＞长期资产（格位 60/120/240 递增）
 *          ＞日常小额（起课 10、一炷香 5）。 */

/** 本命神 · 香火：免费三炷（见 logic/chart-view.js INCENSE_MAX）之外，每续一炷多少官声 */
export const INCENSE_COST = 5;

/** 每天最多用官声再续几炷 → 一日上限 = 免费 3 + 续 3 = 6 炷 */
export const INCENSE_BUY_MAX = 3;

/** 续出来的第 4/5/6 炷祝语（前 3 炷在 chart-view 的 INCENSE_WORDS） */
export const INCENSE_BUY_WORDS = {
  4: '第四炷香 · 以勤为敬',
  5: '第五炷香 · 心香不绝',
  6: '第六炷香 · 今日圆满',
};

export const INCENSE_BUY_FULL = '今日六炷香已上满，明日再来';

/** 存档阁 · 加购格位：下标 0 = 第 6 格 = 60，依次 60、120、240（递增，越往后越金贵） */
export const SLOT_PRICE = [60, 120, 240];

/** 人人都有的基础格数 */
export const SLOT_BASE_N = 5;

/** 加购后的上限 = 5 + 3 = 8 格 */
export const SLOT_MAX_N = SLOT_BASE_N + SLOT_PRICE.length;

/** 通用官声文案口径：不够只说「去挣」，绝不暗示往外掏 */
export const REP_COPY = {
  /** 差 n 官声 */
  lack: (n) => '官声还差 ' + n + '，去学本事、考选、值房当班挣了再来',
  /** 换新提示语：n 为要付的官声 */
  buy: (n) => '以 ' + n + ' 官声换',
  /** 换成功 */
  done: (n) => '换得痛快 · 官声 -' + n,
};

/** 问师父 · 续问：免费每日 10 问（data/ask-ai.js ASK_QUOTA.daily）之外，每多问一句多少官声 */
export const ASK_COST = 5;

/** 每天最多用官声续几问 → 一日上限 = 免费 10 + 续 3 = 13 问 */
export const ASK_BUY_MAX = 3;

export const ASK_BUY_WORDS = {
  /** 探路/确认：n 为要付的官声 */
  ask: (n) => '今日十问已满。以 ' + n + ' 官声再问一句？',
  done: (n) => '已换一句 · 官声 -' + n,
  full: '今日续问也已用完，明日再来',
};

/** 药石堂 · 脉案加练：每天一道（logic/yaoshi.js maToday）之外，用官声多开一道新题。
 *  ⚠️ 加练**不发官声**（答对也不记功）——它是「多看一道」的加餐，不是攒官声的口子；
 *  否则花 4 挣 2 成了左手倒右手，玩家一眼看穿、主人看着也荒唐。 */
export const MA_COST = 4;

/** 每天最多加练几道 */
export const MA_BUY_MAX = 2;

export const MA_BUY_WORDS = {
  ask: (n) => '以 ' + n + ' 官声再加练一道？',
  done: (n) => '已开一道新脉案 · 官声 -' + n,
  full: '今日加练已用完，明日再来',
  /** 加练题卡上的小注，说明它不记功 */
  noCredit: '加练题 · 不计官声，只为多看一道',
};

export default {
  INCENSE_COST, INCENSE_BUY_MAX, INCENSE_BUY_WORDS, INCENSE_BUY_FULL,
  SLOT_PRICE, SLOT_BASE_N, SLOT_MAX_N, REP_COPY,
  ASK_COST, ASK_BUY_MAX, ASK_BUY_WORDS,
  MA_COST, MA_BUY_MAX, MA_BUY_WORDS,
};
