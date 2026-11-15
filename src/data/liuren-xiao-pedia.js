// 小六壬 · 六宫科普（2026-10-02 主人定：起课页加一张随机切换的科普卡，
// ⚠️ 2026-11-15 过渡期：本卷轴仍讲通行掌诀一系，与起课页江氏一脉不同源；
// 显式标注见考选页 JS_COURSE_NOTE。本期不改内容，勿与江氏配表交叉引用。
// 和学本事的知识卡同一路数——把每一宫从各个角度的解释都列出来，一屏放不下就分屏）
// ---------------------------------------------------------------------------
// 【料的来源 · 不新造断语】
// 所有句子都从两处已过审的语料拼装：data/liuren-xiao.js（六宫本表）与
// data/liuren-ask-legacy.js（归档的 72 格分科读法）。本文件只做**组织**，不写新的断语——
// 免得同一件事两处文案打架，也免得新句子撞合规扫描器。
//
// 【条目格式】⚠️ 与 logic/lesson.js 的 kpPages 同一格式：sec 是**独立的一条**，
// 后面紧跟正文条（t/s）——kpPages 会把 sec 条当小节标题吞掉、黏到下一组正文上。
// 千万别把 sec 和 t 塞进同一条，否则整卷会被切成 0 条（第一版就栽在这）。
//
// 【合规】全库扫描器读整个文件、连注释一起，注释里别抄禁用词（见 tools/_ban.mjs）。

import { LIU_GODS } from './liuren-xiao.js';
import { ASK_KINDS, ASK_TABLE } from './liuren-ask-legacy.js';

const CN = ['一', '二', '三', '四', '五', '六'];

/** 第 idx 宫（0–5）的科普条目，按「各个角度」一组组列出（lesson 卷轴同格式） */
export function pediaOf(idx) {
  const i = ((Number(idx) || 0) % 6 + 6) % 6;
  const g = LIU_GODS[i];
  if (!g) return [];
  const items = [];
  const put = (sec, t, s) => { items.push({ sec }); items.push({ t, s }); };

  // ① 这宫是什么：宫名 + 意象 + 断语 + 白话
  put('这 宫 是 什 么',
    g.n + ' · 意象「' + g.xiang + '」',
    g.duan + g.bai);

  // ② 五行与方位：排在掌上第几位
  put('五 行 与 方 位',
    g.wx + '行 · ' + g.pos + ' · 六神' + g.jiang,
    '顺时针排在掌上的第' + CN[i] + '位。');

  // ③ 宜与不宜
  put('宜 与 不 宜', g.yi);

  // ④ 应数：报数起课时数到几落此宫
  put('应 数',
    '民间以 ' + g.nums.join('、') + ' 应此宫',
    '报数起课时数到这一宫，就拿上面这套意象去对照所问的事。');

  // ⑤ 问六科各怎么读：先问事、后落宫，同一宫问的事不同读法不同
  (ASK_KINDS || []).forEach((k) => {
    const c = (ASK_TABLE[k.k] || {})[g.k];
    if (c) put('问' + k.n, c.duan, c.bai);
  });

  // ⑥ 版本分歧（有才列，如实摆出来不藏）
  if (g.alt) put('版 本 分 歧', g.alt);

  return items;
}

/** 六宫科普全量（换一宫按钮的候选清单用：宫名 + 条数） */
export function pediaList() {
  return (LIU_GODS || []).map((g, i) => ({ k: g.k, n: g.n, idx: i, count: pediaOf(i).length }));
}

export default { pediaOf, pediaList };
