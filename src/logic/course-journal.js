// 起居注 · 里程碑：纯逻辑层（命令行可跑断言）
//
// 里程碑的意义不在奖励，在于「回头看」—— 让人看见自己走了多远。
// 名字一律挂在典故上，顺手把出处带出来，这也是一次学习。
//
// ⚠️ 2026-10-04 主人拍板：日课格换成「二十一日」，起居注跟着换账本。
//    原「课数」（四课）口径作废，改成「做过的事」（二十一日，一天最多三件）；
//    原「圆满 = 四课全勤」改成「三件全做」。

/**
 * k   判定依据：
 *     streak 当前相续 / days 累计达成天数 / items 做过的事 / stage 完成的阶段数
 *     / full 三件全做的天数 / notes 读帖种数
 * v   达成门槛
 */
export const MILESTONES = [
  { k: 'streak', v: 3, name: '三日不辍', word: '三天连着来，节奏就立起来了。' },
  { k: 'streak', v: 7, name: '七日来复', word: '「反复其道，七日来复。」', src: '《周易·复卦》' },
  { k: 'streak', v: 21, name: '三周成习', word: '三个七来复，这件事就做熟了。' },
  { k: 'streak', v: 49, name: '七七不断', word: '七个七，古人做事情常以七为节。' },
  { k: 'streak', v: 100, name: '百日筑基', word: '道家讲「百日筑基」—— 一百天，是个像样的底子。' },
  { k: 'days', v: 30, name: '一月有恒', word: '《易》曰：「日月得天而能久照。」', src: '《周易·恒卦》' },
  { k: 'days', v: 100, name: '百日之功', word: '一天一天攒起来的一百天。' },
  { k: 'items', v: 50, name: '五十事', word: '「五十以学《易》。」', src: '《论语·述而》' },
  { k: 'items', v: 100, name: '百事', word: '一百件事，是一百次「真的去做了」。' },
  { k: 'stage', v: 1, name: '七日筑基毕', word: '第一阶段走完，作息有了底子。' },
  { k: 'stage', v: 2, name: '十四日调息毕', word: '第二阶段走完，呼吸与情绪都过了一遍。' },
  { k: 'stage', v: 3, name: '二十一日圆满', word: '「日就月将，学有缉熙于光明。」', src: '《诗·周颂·敬之》' },
  { k: 'full', v: 10, name: '十日三全', word: '三件全做做了十天 —— 这是最难的一档。' },
  { k: 'notes', v: 24, name: '节气读遍', word: '二十四节气帖，一帖不落。' },
  { k: 'notes', v: 96, name: '帖柜圆满', word: '九十六帖全读过，可以称一声「知时」了。' },
];

/** 分组名：里程碑卡片上标一下是哪一类 */
export const MS_KIND = {
  streak: '相续', days: '天数', items: '事数', stage: '阶段', full: '三全', notes: '读帖',
};

/**
 * 给页面的里程碑列表：带上当前值与是否达成。
 * stat = { days, items, full, stage }（planSummary + 阶段完成数的产出）
 * streak = 当前相续天数；noteN = 已读帖种数
 */
export function milestoneList(stat, streak, noteN) {
  const s = stat && typeof stat === 'object' ? stat : {};
  const st = Number(streak) || 0;
  const nn = Number(noteN) || 0;
  const cur = {
    streak: st,
    days: Number(s.days) || 0,
    items: Number(s.items) || 0,
    stage: Number(s.stage) || 0,
    full: Number(s.full) || 0,
    notes: nn,
  };
  return MILESTONES.map((m) => {
    const c = cur[m.k] || 0;
    const hit = c >= m.v;
    return {
      k: m.k, v: m.v, name: m.name, word: m.word, src: m.src || '',
      kind: MS_KIND[m.k] || '', cur: c, hit: hit,
      pct: Math.min(100, Math.round((c / m.v) * 100)),
    };
  });
}

/** 已达成数 / 下一个未达成的里程碑 */
export function milestoneStat(list) {
  const L = Array.isArray(list) ? list : [];
  const hit = L.filter((m) => m.hit);
  let next = null;
  for (const m of L) {
    if (!m.hit && (!next || m.pct > next.pct)) next = m;
  }
  return { hit: hit.length, total: L.length, next: next };
}

/**
 * 日历格：按周对齐，前面补空位。
 * days 为 recentDays 的产出（按时间正序）；返回 { grid: [{d,n}或null], weeks }
 */
export function calendarGrid(days) {
  const list = Array.isArray(days) ? days : [];
  if (!list.length) return { grid: [], weeks: 0 };
  const first = new Date(list[0].date + 'T00:00:00Z');
  const lead = first.getUTCDay(); // 0=周日
  const grid = [];
  for (let i = 0; i < lead; i++) grid.push(null);
  list.forEach((d) => grid.push(d));
  while (grid.length % 7 !== 0) grid.push(null);
  return { grid: grid, weeks: grid.length / 7 };
}

/**
 * 一格的颜色档：**按当天做了几件**（0–3 件）。
 * ⚠️ 2026-10-04 改口径：原来是「当天几课」（0–4，四课全勤最深），
 *    四课撤下入口后这套数没了，改成二十一日的「三件」分档。
 */
export function cellLevel(n) {
  const c = Number(n) || 0;
  if (c >= 3) return 3;
  if (c === 2) return 2;
  if (c === 1) return 1;
  return 0;
}

export default { MILESTONES, MS_KIND, milestoneList, milestoneStat, calendarGrid, cellLevel };
