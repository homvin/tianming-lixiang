// 小六壬课历：起过的课自动留痕，可列表回看、重新展开那一课。
// 纯本地存档，跨端走 progress.js（H5 = localStorage，小程序 = uni storage）。
// 仅 H5 端的起课页会读写（小程序端整块不渲染起课），不影响小程序产物。

import { load, save } from './progress.js';

const KEY = 'tdca_kelog';
const MAX = 200;

/** 倒序课历（最新在前）；读不到或格式坏时返回空数组 */
export function listKe() {
  const l = load(KEY, []);
  return Array.isArray(l) ? l : [];
}

/** 落一条课（统一在起课成功、计次之后调用） */
export function saveKe(rec) {
  const l = listKe();
  l.unshift(rec);
  if (l.length > MAX) l.length = MAX;
  save(KEY, l);
  return rec;
}

/** 按 id 取一条（回看时未必用，重展开直接拿列表项即可） */
export function getKe(id) {
  return listKe().find((r) => r.id === id) || null;
}

/** 删一条 */
export function delKe(id) {
  const l = listKe().filter((r) => r.id !== id);
  save(KEY, l);
}

/** 人类可读的时间戳（本地时区，年-月-日 时:分） */
export function nowStamp() {
  const n = new Date();
  const p = (x) => (x < 10 ? '0' + x : '' + x);
  return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()) + ' ' + p(n.getHours()) + ':' + p(n.getMinutes());
}
