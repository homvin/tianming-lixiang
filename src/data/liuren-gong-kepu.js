// 六宫科普：考选-六壬门口的科普引导卡（小六壬六宫本义，民俗展示）。
// ⚠️ 2026-11-15 过渡期：本卡仍讲通行掌诀一系的六宫本义，与起课页江氏一脉不同源；
// 显式标注见考选页 JS_COURSE_NOTE。本期不改科普内容，勿与江氏配表交叉引用。
// 数据驱动，且**不新造断语**——直接复用 liuren-xiao-pedia.js 的 pediaOf(idx)，
// 它从已过审的 liuren-xiao.js / liuren-ask-legacy.js 拼装六宫全量科普。本文件只做**重组**：
// 把 pediaOf 的「卷轴条目」改写成 gongcard 能吃的「四科卡片」结构（k=科名 m=主句 s=说明）。
// 六宫一次铺满，不再出现「正在整理」占位。
// ⚠️ 注释不抄禁用词（见 tools/_ban.mjs），整库扫描器连注释一起读。

import { pediaOf } from './liuren-xiao-pedia.js';

// 六宫顺序（小六壬掌诀固定顺序）
export const GONG_ORDER = ['大安', '留连', '速喜', '赤口', '小吉', '空亡'];

// 把 pediaOf 的 items（sec / body 交替）拼成 {k,m,s} 段
function segsOf(idx) {
  const items = pediaOf(idx) || [];
  const segs = [];
  for (let i = 0; i + 1 < items.length; i += 2) {
    const sec = items[i] && items[i].sec;
    const body = items[i + 1] || {};
    if (sec) segs.push({ k: sec.replace(/^问/, ''), m: body.t || '', s: body.s || '' });
  }
  return segs;
}

// 一宫拆成多屏（屏数按非空内容定）：
//   屏1 本宫概览（这宫是什么 + 应数）
//   屏2 五行与方位 + 宜与不宜
//   屏3 问科前半（六科）
//   屏4 问科后半（六科）+ 版本分歧（若他家之说在）
function buildScreens(idx) {
  const segs = segsOf(idx);
  const ask = segs.slice(4); // 第 0-3 段是宫本义，其后都是「问X科」
  const verIdx = ask.findIndex((x) => x.k.indexOf('版本分歧') >= 0);
  let verSeg = null;
  let asks = ask;
  if (verIdx >= 0) {
    verSeg = ask[verIdx];
    asks = ask.filter((_, i) => i !== verIdx);
  }
  const s1 = [segs[0], segs[3]];
  const s2 = [segs[1], segs[2]];
  const s3 = asks.slice(0, 6);
  const s4 = asks.slice(6).concat(verSeg ? [verSeg] : []);
  const nonEmpty = [s1, s2, s3, s4].filter((g) => g && g.length > 0);
  return nonEmpty.map((g, i) => ({ no: i + 1, total: nonEmpty.length, groups: g }));
}

// 六宫全量，运行时生成，单一事实源在 pediaOf
export const GONG_KEPUS = {};
GONG_ORDER.forEach((name, i) => {
  GONG_KEPUS[name] = { screens: buildScreens(i) };
});
