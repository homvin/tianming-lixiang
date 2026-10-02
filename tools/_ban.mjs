/* 合规扫描器 · 为 verify-course / verify-notes 共用
 *
 * ⚠️ 2026-09-29 重建：清理 tools 临时文件时把它误当探针删了（本文件是正式依赖，不是临时脚本）。
 *    口径与 verify-compliance.mjs 保持完全一致，改动其一请同步其二。
 *
 * 两组规则：
 *   ① 硬禁用词——出现即视为自曝「算命工具」，必须为零；
 *   ② 「吉凶」——允许出现，但只许落在否定/批评/古籍引用语境里
 *      （例：「不谈吉凶」「夫何谬也」「那等于剜人肉」），那恰恰把产品定性为学术解读。
 */
const BANNED = ['算命', '占卜', '改运', '转运', '化煞', '趋吉避凶', '测一测', '算一算', '开光', '做法事'];

const SOFT = [
  '不', '并非', '不是', '无关', '非', '无', '未', '拒绝', '避', '莫', '勿', '别', '休', '忌',
  '谬', '荒', '剜', '那等于', '只是', '夫何', '岂', '慎用', '批评', '毛病', '误区', '陋', '偏见', '执迷',
  '问题', '证据', '失了', '断语', '误会', '不妥', '误人',
];

/** 传入断言函数 A(cond, msg, extra)，返回 scan(tag, text) */
export function makeScan(A) {
  return function scan(tag, text) {
    const s = String(text || '');
    const hit = BANNED.filter((w) => s.indexOf(w) >= 0);
    A(hit.length === 0, tag + ' · 零命中禁用词', hit.length ? '命中：' + hit.join('、') : '');

    let i = s.indexOf('吉凶'), bad = 0;
    while (i >= 0) {
      const ctx = s.slice(Math.max(0, i - 14), i + 14);
      if (!SOFT.some((w) => ctx.indexOf(w) >= 0)) bad++;
      i = s.indexOf('吉凶', i + 1);
    }
    A(bad === 0, tag + ' · 「吉凶」仅在否定/批评语境', bad ? bad + ' 处存疑' : '');
  };
}
