// 学习足迹 —— 学本事那边「真做到了」的账本（2026-10-04）
//
// 用途：二十一日的学习格（养行接学本事那几格）不再靠玩家回来手点「记上这一件」，
//      而是拿这份账对账 —— 今天真学完过一课、真问出去过一句，回来自动记上。
//
// 记账纪律（防刷）：
//   · 'lesson' 只在**答问全对**（quiz 交卷 v.allRight）时记 —— 答错重来不算学完；
//     温课（把已完成的课再考一遍且全对）也走这一处，所以「再看一遍」那格同样对得上账。
//   · 'ask' 只在**问师父真的问出去**时记 —— 被内容安全拦下的不算（先生没作答）；
//     「没听明白」算一问（先生摆了盘、指了路，与问师父页的额度口径一致）。
//   · 只记笔数与日期，不记内容 —— 问题与回答不进账本（敏感面最小化）。
//
// ⚠️ 存储键 'tdca_studylog' 已登记在 progress.js 的 KEY 表 + sync.js 的 course 白名单
//    （不登记就会落物理键分家 / 换设备丢账，plan21 与 ask 都撞过这个坑）。

import { load, save, todayStr } from './progress.js';

const KEY_LOG = 'studylog';

function emptyDay() { return { lesson: 0, ask: 0 }; }

/** 读账：{ 'YYYY-MM-DD': { lesson: n, ask: n } }；老档 / 坏档一律兜成空账 */
function rawLog() {
  const s = load(KEY_LOG, null);
  if (!s || typeof s !== 'object' || !s.log || typeof s.log !== 'object') return { log: {} };
  return s;
}

/** 记一笔：今天的 kind +1。kind 只认 lesson / ask，别的直接忽略（别让脏数据进账）。 */
export function studyLog(kind, today) {
  if (kind !== 'lesson' && kind !== 'ask') return null;
  const t = today || todayStr();
  const s = rawLog();
  if (!s.log[t] || typeof s.log[t] !== 'object') s.log[t] = emptyDay();
  s.log[t][kind] = (Number(s.log[t][kind]) || 0) + 1;
  // 账本只留最近 60 天：二十一日一轮最多 21 天 + 补卡余量，60 天绰绰有余，也防键越长越大
  const keys = Object.keys(s.log).sort();
  while (keys.length > 60) { delete s.log[keys.shift()]; }
  save(KEY_LOG, s);
  return s.log[t];
}

/** 某天的足迹：{ lesson: n, ask: n }（没有记录返回全 0） */
export function studyOf(today) {
  const t = today || todayStr();
  const s = rawLog();
  const d = s.log[t];
  return { lesson: Number(d && d.lesson) || 0, ask: Number(d && d.ask) || 0 };
}

/** 今天学完过至少一课？（温课也算） */
export function studiedToday(today) { return studyOf(today).lesson > 0; }

/** 今天问出去过至少一句？ */
export function askedToday(today) { return studyOf(today).ask > 0; }

export default { studyLog, studyOf, studiedToday, askedToday };
