// 轻趣专区 · 纯函数视图层（Node 里可直接跑断言，零 UI）
// ---------------------------------------------------------------------------
// 定位：在命籍细盘「深度内核」之外，叠加一层「年轻化日常参考」。
// 本文件只做「取数 + 包装成卡片友好的结构」，不重算、不另编断语。
// 口径与全站一致：只讲盘上结构与倾向，不承诺结果。
// v2 重写：移除原 liteToday/liteCast（每日一签形态），改为命盘底色卡。

import { chartMeta, yunStrip } from './chart-view.js';

/**
 * 我的命盘底色：把命盘浓缩成「你的能量底色」卡。
 * 复用 chartMeta（日主/五行/强弱/用神）+ yunStrip/chart 上的大运流年气象。
 * @param {object} chart 完整命盘（缺日主则返回 null，交由页面降级不渲染）
 * @returns {object|null}
 */
export function liteChartBase(chart) {
  if (!chart || !chart.dayGan) return null; // 空盘/脏数据降级
  const meta = chartMeta(chart);
  if (!meta || !meta.dayGan) return null;

  const curYear = new Date().getFullYear();

  // 当前大运（同序取气象）
  const dyList = Array.isArray(chart.dayun) ? chart.dayun : [];
  const dyIdx = typeof chart.currentIdx === 'number' ? chart.currentIdx : -1;
  const dy = dyIdx >= 0 ? dyList[dyIdx] : (dyList.find((d) => d && !d.pre) || null);
  const dyQx = (Array.isArray(chart.dayunQixiang) && dyIdx >= 0) ? chart.dayunQixiang[dyIdx] : null;

  // 今年流年（同序取气象）
  const lnList = Array.isArray(chart.liunian) ? chart.liunian : [];
  const lnIdx = lnList.findIndex((x) => x && x.year === curYear);
  const ln = lnIdx >= 0 ? lnList[lnIdx] : null;
  const lnQx = (Array.isArray(chart.liunianNotes) && lnIdx >= 0) ? chart.liunianNotes[lnIdx] : null;

  const gz = (x) => (x && Array.isArray(x.gz) ? x.gz.join('') : (x && x.gz) || '');

  return {
    dayMaster: meta.dayGan,
    dayWx: meta.dayWx || '',
    level: meta.level || '',                // 身强 / 身弱 / 中和
    yongWx: meta.yongWx || '',              // 用神五行
    xi: Array.isArray(meta.xi) ? meta.xi : [],
    ji: Array.isArray(meta.ji) ? meta.ji : [],
    gong: meta.gong || '',
    shengxiao: meta.shengxiao || '',
    dayun: dy ? {
      gz: gz(dy),
      tone: dyQx && dyQx.tone ? dyQx.tone : '',
      text: dyQx && dyQx.text ? dyQx.text : '',
    } : null,
    liunian: ln ? {
      year: ln.year,
      gz: gz(ln),
      tone: lnQx && lnQx.tone ? lnQx.tone : '',
      text: lnQx && lnQx.text ? lnQx.text : '',
    } : null,
  };
}

export default { liteChartBase };
