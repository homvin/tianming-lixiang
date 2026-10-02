// 农历生辰 → 真排盘：纯逻辑层，不碰任何 UI / uni API
// 主人注意：这层刻意做成零依赖 UI，这样命令行里就能拿 Node 跑断言，不必开模拟器

import { Lunar } from '../engine/esm/lunar.js';
import { computeChart } from '../engine/esm/bazi.js';
import { CITY_LIST, LUNAR_MONTHS } from '../data/constants.js';

/** 农历输入是否成立；成立则顺带折算出公历日期，供 UI 显示防呆提示 */
export function lunarCheck(input) {
  const y = input.y;
  const mAbs = input.mAbs;   // 1–12，农历月（不含闰月标记）
  const leap = !!input.leap; // 是否闰月
  const d = input.d;
  if (!y || y < 1901 || y > 2099) {
    return { ok: false, hint: '请填 1901–2099 之间的农历年份' };
  }
  // 闰月用负数传，与 lunar 库口径一致
  const m = leap ? -mAbs : mAbs;
  try {
    const lu = Lunar.fromYmdHms(y, m, d, 0, 0, 0);
    const solar = lu.getSolar();
    return {
      ok: true,
      lunarM: m,
      hint: '农历 ' + lu.getYearInGanZhi() + '年' + (leap ? '闰' : '') + lu.getMonthInChinese() + '月' + lu.getDayInChinese() +
        ' · 折合公历 ' + solar.toYmd(),
      solarYmd: [solar.getYear(), solar.getMonth(), solar.getDay()],
    };
  } catch (e) {
    const msg = String((e && e.message) || e);
    const days = /only (\d+) days/.exec(msg);
    if (days) return { ok: false, hint: '这年农历' + LUNAR_MONTHS[mAbs - 1] + '月只有 ' + days[1] + ' 天，选不了三十' };
    if (/wrong lunar year/.test(msg)) return { ok: false, hint: y + ' 年没有闰' + LUNAR_MONTHS[mAbs - 1] + '月，取消勾选试试' };
    return { ok: false, hint: msg };
  }
}

/** 出生城市的真太阳时提示；不给城市则按北京时间 */
export function cityInfo(cityIdx) {
  if (cityIdx === null || cityIdx === undefined || cityIdx < 0) {
    return { lang: null, hint: '真太阳时：未选城市，按北京时间排盘' };
  }
  const c = CITY_LIST[cityIdx];
  if (!c) return { lang: null, hint: '真太阳时：按北京时间排盘' };
  const delta = Math.round((c[1] - 120) * 4);
  return {
    lang: c[1],
    city: c[0],
    hint: '真太阳时：按' + c[0] + '（东经 ' + c[1] + '°）修正，比钟表' + (delta >= 0 ? '快' : '慢') + '约 ' + Math.abs(delta) + ' 分钟 · 精确到市即可',
  };
}

/**
 * 盘结构版本号：引擎每加一批新字段（如旺衰三问 ling/di/shi），版本号 +1。
 * 老存档读到版本不一致时，session 层会用存下的生辰输入原样重排一遍，
 * 主人无需「重录生辰」也能看到新字段——这是手机端三问空白那桩案的根治处。
 */
export const CHART_V = 3;

/**
 * 由农历输入排一整盘。
 * @param {{y:number, mAbs:number, leap:boolean, d:number, time:string, cityIdx:number, gender:number, name:string}} p
 * @returns {{ok:boolean, chart?:object, solarYmd?:number[], error?:string}}
 */
export function chartFromLunar(p) {
  const chk = lunarCheck(p);
  if (!chk.ok) return { ok: false, error: chk.hint };
  const ci = cityInfo(p.cityIdx);
  try {
    const chart = computeChart({
      name: p.name || '监生',
      gender: p.gender === 1 ? 1 : 0,
      y: chk.solarYmd[0],
      m: chk.solarYmd[1],
      d: chk.solarYmd[2],
      time: p.time === undefined ? '12:00' : p.time, // 显式传 '' / null = 时辰未知，引擎会降级为三柱
      longitude: ci.lang,
      sect: 2, // 晚子时不换日
    });
    chart.v = CHART_V; // 盘结构版本戳，session 层据此判断旧档是否要重排
    return { ok: true, chart, solarYmd: chk.solarYmd, hint: chk.hint };
  } catch (e) {
    return { ok: false, error: '生辰没读通：' + String((e && e.message) || e) };
  }
}

/** 干支可能是字符串也可能是数组，统一成字符串 */
export function gzStr(gz) {
  return typeof gz === 'string' ? gz : (gz || []).join('');
}

/** 取四柱干支串，如「丁卯 辛亥 甲子 丙子」 */
export function pillarsStr(chart) {
  return (chart.pillars || []).map((x) => gzStr(x.gz)).join(' ');
}

export default { lunarCheck, cityInfo, chartFromLunar, gzStr, pillarsStr };
