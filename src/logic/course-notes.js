// 知时帖 · 抽帖：纯逻辑层（不碰 UI / 不碰 uni API，命令行可跑断言）
//
// 抽帖三原则：
//   ①贴题优先 —— 今天什么节气就先给节气帖，这个时辰属哪一行就给那一行
//   ②未读优先 —— 读过的往后排，尽量让 96 帖都能见到
//   ③同一天同一课结果稳定 —— 用「日期 + 课序」做种子，刷新不跳帖
//
// 十二时辰帖（daycourse.js 的 SHICHEN_NOTES）与新 84 帖合并成一个 96 帖池，
// 旧帖沿用 id 前缀 'sc-'，保证老用户的已读记录不丢。

import { TIME_NOTES, ZHI_WUXING, seasonOfMonth } from '../data/timenotes.js';
import { SHICHEN_NOTES } from '../data/daycourse.js';

/** 十二时辰帖的 id：'sc-子' */
export function scNoteId(zhi) { return 'sc-' + zhi; }

/** 全量帖池：十二时辰帖在前，84 帖在后，共 96 */
export function allNotes() {
  const sc = SHICHEN_NOTES.map((n) => ({
    id: scNoteId(n.zhi), g: 'shichen', zhi: n.zhi,
    t: n.name, q: n.quote, s: n.src, b: n.bai,
    span: n.span, jing: n.jing, jingFull: n.jingFull,
  }));
  return sc.concat(TIME_NOTES);
}

export function noteById(id) {
  for (const n of allNotes()) if (n.id === id) return n;
  return null;
}

/** 稳定取整：把任意字符串揉成一个非负整数 */
function hash(s) {
  const str = String(s === undefined || s === null ? '' : s);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * 抽一帖。
 * ctx  { jieqi:'霜降', month:10, zhi:'亥', key:'2026-09-28', seq:2 }
 * read { 'wx01': 3, 'gd07': 1 }  已读次数表；没有就是全没读过
 * 返回帖对象；池空则 null（调用方要自己兜底，不许崩）
 */
export function pickNote(ctx, read) {
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  const rd = read && typeof read === 'object' ? read : {};
  const pool = allNotes();
  if (!pool.length) return null;

  const wx = c.zhi ? ZHI_WUXING[c.zhi] : '';
  const sea = c.month ? seasonOfMonth(c.month) : '';

  // 候选池按「贴题度」从强到弱分层：今日节气 → 当季 → 本时辰帖 → 时辰五行 → 典故 → 全池
  const layers = [];
  if (c.jieqi) layers.push(pool.filter((n) => n.g === 'jieqi' && n.jie === c.jieqi));
  if (sea) layers.push(pool.filter((n) => n.g === 'siqi' && n.sea === sea));
  if (c.zhi) layers.push(pool.filter((n) => n.g === 'shichen' && n.zhi === c.zhi));
  if (wx) layers.push(pool.filter((n) => n.g === 'wuxing' && n.wx === wx));
  layers.push(pool.filter((n) => n.g === 'gudian'));
  layers.push(pool); // 兜底：全池

  const seed = hash(String(c.key || '') + '|' + String(c.seq || 0) + '|' + String(c.zhi || ''));

  for (let i = 0; i < layers.length; i++) {
    const L = layers[i];
    if (!L || !L.length) continue;
    const unread = L.filter((n) => !rd[n.id]);
    // 中间层全读过就往下一层退，不重复出同一张；只有最后的兜底层才允许回炉
    if (!unread.length && i < layers.length - 1) continue;
    const base = unread.length ? unread : L;
    let min = Infinity;
    base.forEach((n2) => { const t = Number(rd[n2.id]) || 0; if (t < min) min = t; });
    const top = base.filter((n2) => (Number(rd[n2.id]) || 0) === min);
    if (top.length) return top[seed % top.length];
  }
  return pool[seed % pool.length];
}

/** 读满 5 帖（不重复）换一张续脉符：返回是否该发 */
export function noteReward(read, per) {
  const r = read && typeof read === 'object' ? read : {};
  const p = Number(per) || 5;
  const kinds = Object.keys(r).length;
  return kinds > 0 && kinds % p === 0 ? 1 : 0;
}

/** 分组进度：给起居注的「帖柜」用 */
export function groupStat(read) {
  const r = read && typeof read === 'object' ? read : {};
  const out = {};
  allNotes().forEach((n) => {
    const g = n.g || 'other';
    if (!out[g]) out[g] = { total: 0, read: 0 };
    out[g].total++;
    if (r[n.id]) out[g].read++;
  });
  return out;
}

export default { scNoteId, allNotes, noteById, pickNote, noteReward, groupStat };
