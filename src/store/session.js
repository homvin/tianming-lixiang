// 当前修习者：生辰输入 + 已排的命盘
// 主人注意：跨端一条 API —— H5 走 localStorage，小程序走 uni storage，业务层不用分辨

import { load, save } from './progress.js';
import { CHART_V, chartFromLunar } from '../logic/chart-from-lunar.js';

const KEY = 'chart'; // 对应 progress.js 里的 tdca_chart

let cache = null;
let loaded = false;

/**
 * 旧档自动升级：盘结构版本（chart.v）与当前引擎不一致时，
 * 用存下的生辰输入原样重排一遍，补齐引擎新增的字段（如旺衰三问）。
 * 重排失败则保留旧档照常显示——降级不拦路。
 */
function upgradeChart(p) {
  if (!p || !p.chart || p.chart.v === CHART_V) return p;
  try {
    const lu = p.lunar || {};
    const res = chartFromLunar({
      y: lu.y, mAbs: lu.mAbs, leap: lu.leap, d: lu.d,
      time: p.time, cityIdx: p.cityIdx, gender: p.gender,
    });
    if (res.ok) {
      p.chart = res.chart;
      p.solarYmd = res.solarYmd;
      save(KEY, p); // 升级结果落盘，下次进来不用再排
    }
  } catch (e) { /* 引擎失手就按旧档显示 */ }
  return p;
}

/** 取当前档案；没有则 null */
export function getProfile() {
  if (loaded) return cache;
  cache = upgradeChart(load(KEY, null));
  loaded = true;
  return cache;
}

/** 是否已有命籍 */
export function hasChart() {
  const p = getProfile();
  return !!(p && p.chart);
}

/**
 * 存一份档案（含排好的盘）。从存档阁读回的旧档案也走这里，
 * 所以入口处同样过一遍版本升级，保证任何路径进来的盘都是新结构。
 * @param {{gender:number, lunar:object, time:string, cityIdx:number, chart:object, solarYmd:number[]}} p
 */
export function setProfile(p) {
  cache = upgradeChart(p);
  loaded = true;
  save(KEY, cache);
}

export function getChart() {
  const p = getProfile();
  return p && p.chart ? p.chart : null;
}

/** 清掉命盘但保留学习进度——「重录生辰」用这个 */
export function clearChart() {
  cache = null;
  loaded = true;
  save(KEY, null);
}

export default { getProfile, setProfile, getChart, hasChart, clearChart };
