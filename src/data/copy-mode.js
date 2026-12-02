/* 对外文案口径（2026-09-30 立）
 *
 * 背景：为搏小程序过审，曾把「双人合盘 / 本命真解 / 缘分」改成中性词。
 * 但那次只改了对外三处，页面内部 57 处原词一个没动 —— 半吊子既挡不住审核员
 * （点进去第一屏就是「看 缘 分」），又让文案别扭、前后打架。
 * 主人拍板：H5 不进商店、无审核，用回原名；小程序端保留中性词。
 *
 * 用法：凡是对外的名词，一律从这里取，不要在各页里写死。改口径只改这一处。
 *
 * ⚠️ 校验口径：Node 直跑 verify 时条件编译注释不生效 → 本文件恒为「放开」态。
 *    所以 verify 脚本请按放开写断言，不要假设中性词还在。
 */
let open = false;
// #ifdef H5
open = true;
// #endif
export const OPEN_COPY = open;

/** 首页入口标签 · 合盘 */
export const HEPAN_LABEL = OPEN_COPY ? '双人合盘' : '两人盘面对照';
/** 首页入口标签 · 本命真解 */
export const ZHENJIE_LABEL = OPEN_COPY ? '本命真解' : '盘中真意';
/** 合盘页分享标题 */
export const HEPAN_SHARE_TITLE = OPEN_COPY ? '历象 · 双人合盘' : '历象 · 两人盘面对照';
/** 合盘页复制文案抬头 */
export const HEPAN_COPY_HEAD = OPEN_COPY ? '【历象 · 缘分参考】' : '【历象 · 两人对照参考】';
/** 帮助文案里那一句（含动宾，故整句给两版） */
export const HELP_GUANXIANG_LINE = OPEN_COPY
  ? '⑤ 历象做合盘、看本命真解，看两人的相处与课题。'
  : '⑤ 历象看两人盘面、读盘中真意，看两人的相处与课题。';

/* ---------- 六壬课式一组（2026-10-04 阿达加） ----------
 *
 * 「起课」是动宾，与「起卦」同族，落在小程序包里等于给机扫递把柄。
 * 但它是六壬的正式术语，题库与讲义里删不得（删了题意就坏）——
 * 故这里的分界线是：**界面层一律换中性词，知识层（data/liuren-*.js 题库）保留**。
 * 提审说明里备一句：课中讲的是古法课式的排法，属文献研读，不承诺结果。
 *
 * ⚠️ 一律写成三元的一个分支——两端各写一个 const 切不掉字面量（2026-10-04 实测）。
 */

/** 页面抬头 · 江氏小六壬 / 马前课 / 大六壬（小程序端只留堂号，去掉动宾）
 *  2026-11-16 分家：原「小六壬」起课页专指江氏一脉，改名「江氏小六壬」；
 *  传统马前课另起独立入口「马前课」。只改显示字，路由 / 文件名 / 标识不动。 */
export const KE_LABEL_XIAO = OPEN_COPY ? '江氏小六壬 · 起课' : '江 氏 小 六 壬';
export const KE_LABEL_MAQIAN = OPEN_COPY ? '马前课 · 起课' : '马 前 课';
export const KE_LABEL_DA = OPEN_COPY ? '大六壬 · 起课' : '大 六 壬';

/** 掌上版兜底卡正文（小程序端真会渲染，务必中性） */
export const KE_HOLD_XIAO = OPEN_COPY
  ? '起课这一块，掌上版先收着。要起课，请用网页版历象。'
  : '这一块掌上版先收着。要看课式，请用网页版历象。';
export const KE_HOLD_MAQIAN = OPEN_COPY
  ? '马前课这一块，掌上版先收着。要用，请用网页版历象。'
  : '这一块掌上版先收着。要看课式，请用网页版历象。';
export const KE_HOLD_DA = OPEN_COPY
  ? '天地盘全图这一块，掌上版先收着。要看完整课式，请用网页版历象。'
  : '天地盘全图这一块，掌上版先收着。要看完整课式，请用网页版历象。';

/** 路径直达时的弹窗（小程序端真会弹，务必中性） */
export const KE_TOAST = OPEN_COPY ? '起课请在网页端使用' : '这一块请在网页端历象查看';

/** 二十一日入口开关（2026-11-16 主人拍板：先隐藏，代码一行不删，翻回 false 即恢复）
 *  两道门都读它：府邸底部那一格 + 内嵌面板；独立页 pkg-school/pages/course 也读它。
 *  与 OPEN_COPY 无关（不是合规分端，是功能暂收），两端一致。 */
export const PLAN21_HIDDEN = true;

/** 课式页抬头引导语（小程序端不渲染，但字面量会被拆包看见 → 置空） */
export const KE_GUIDE_XIAO = OPEN_COPY
  ? '起课之前，先把心里那件事想清楚。数由心生——你想着什么，读这一课时就往哪一处去对照。'
  : '';
export const KE_GUIDE_DA = OPEN_COPY
  ? '起课之前，先把心里那件事想清楚。课由时起，不由事起——但你想着什么，读这一课时就往哪一处去对照。'
  : '';

/** 报数用法脚注（小程序端不渲染 → 置空）
 *  2026-11-15 改江氏一脉：占事只两转，末宫是原点不是答案，故不再写「月日时三转／同源」。 */
export const KE_NUM_NOTE = OPEN_COPY
  ? '占事以日与时两转落定；报一个数先除以六取余。末宫只是这一课站的位置，读法还要看该盯的那张名牌。'
  : '';

/** 换方向时的提示（MP 端不触发，但字面量进包 → 中性说法） */
export const KE_REKIND_TOAST = OPEN_COPY ? '换方向是下一桩，重新起一课' : '换方向是下一桩，请另排一次';

/** 照案排课说明（小程序端不渲染 → 置空；H5 端插值在页面内拼） */
export const KE_CASE_LOCK = OPEN_COPY
  ? '照第 NO 案起课：日干支 GZ、月将 YJ、占时 ZS 依案锁定。改时辰月将可随手试试。'
  : '';
export const KE_CASE_BTN = OPEN_COPY ? '照 案 起 课' : '照 案 排 课';
export const KE_CASE_NOTE = OPEN_COPY
  ? '把这一案的日干支、月将、占时灌进起课页，自己排一遍 —— 排得出邵公这一课。'
  : '把这一案的日干支、月将、占时灌进课式页，自己排一遍 —— 排得出邵公这一课。';

/** 紫微斗数（2026-12-02 接入，占底栏中间格）：底栏名两端一致，掌上版整块兜底
 *  免费开放不进付费墙；引擎只出排盘结构，不出断语。 */
export const ZIWEI_TAB = '紫微';
export const ZIWEI_HOLD = OPEN_COPY
  ? '这一块请在网页端历象查看。'
  : '这一块请在网页端历象查看。';

export default {
  OPEN_COPY, HEPAN_LABEL, ZHENJIE_LABEL, HEPAN_SHARE_TITLE, HEPAN_COPY_HEAD, HELP_GUANXIANG_LINE,
  KE_LABEL_XIAO, KE_LABEL_MAQIAN, KE_LABEL_DA, KE_HOLD_XIAO, KE_HOLD_MAQIAN, KE_HOLD_DA, KE_TOAST,
  KE_GUIDE_XIAO, KE_GUIDE_DA, KE_NUM_NOTE, KE_REKIND_TOAST,
  KE_CASE_LOCK, KE_CASE_BTN, KE_CASE_NOTE,
  PLAN21_HIDDEN,
  ZIWEI_TAB, ZIWEI_HOLD,
};
