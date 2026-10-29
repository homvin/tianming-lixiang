// 历象会员（沙盒版）：仅 H5 端生效，小程序端恒视为已开通（保持无付费形态）。
//
// ⚠️ 双端红线：小程序端按过审要求全链砍付费/VIP，故 isMember() 在非 H5 平台直接 return true，
//    付费墙逻辑永远走不到。H5 端才读本地沙盒状态。
//
// 沙盒：不接真实支付。openMember 仅把本地标记写成"已开通"，closeMember 清掉，
//       方便主人切换状态看效果。等主人办齐 ICP 备案 + 支付商户号后，再把 openMember
//       换成真实下单（本文件导出结构保持不变，调用方不动）。

// 付费墙总开关
//   MEMBER_OPEN_ALL = true  → 全部放开：任何入口都不拦、所有会员内容（含小六壬 vip 科与十二科全局）都可见，等同全员已开通。
//   MEMBER_OPEN_ALL = false → 按 MEMBER_ONLY 正常拦截（沙盒会员逻辑生效）。
// ⚠️ 主人 2026-10-29 指令：先全部放开，等主人交代再设回 false。
const MEMBER_OPEN_ALL = true;

const KEY = 'tdca_member_v1';

// 会员专属路径（H5 端拦截；MP 端 isMember 恒 true 故永不触发）
//
// ⚠️ 2026-10-29 改：小六壬起课页（/pkg-tool/pages/kex/kex）**从本清单移出**。
//    原因：十二科里前六科是基础内容，整页拦掉等于把新用户挡在门外、连课都看不到。
//    改为「页内分科分级」——kex.vue 里对 vip 科（姻缘/求谋/文书/移徙/词讼/访人）
//    与十二科全局速览做会员校验，基础六科、掌诀图、三卦速览、起课本身全部免费。
//    页面级拦截只留给真正整体属于进阶的入口（大六壬、案卷阁等）。
export const MEMBER_ONLY = [
  '/pkg-school/pages/exam/exam',          // 考选
  '/pkg-school/pages/duty/duty',          // 值房当班
  '/pkg-tool/pages/ke/ke',                // 大六壬
  '/pkg-tool/pages/hepan/hepan',          // 两人对照
  '/pkg-tool/pages/truesight/truesight',  // 盘中真意
  '/pkg-tool/pages/career/career',        // 职业天赋
  '/pkg-tool/pages/yaoshi/yaoshi',        // 药石堂
  '/pkg-tool/pages/cases/cases',          // 案卷阁
  '/pkg-tool/pages/ask/ask',              // 问师父
];

let cache = null;

function load() {
  if (cache) return cache;
  try {
    const raw = uni.getStorageSync(KEY);
    cache = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null;
  } catch (e) {
    cache = null;
  }
  if (!cache || typeof cache !== 'object') cache = { member: false, plan: null, since: 0, until: 0 };
  return cache;
}

function save(s) {
  cache = s;
  try {
    uni.setStorageSync(KEY, s);
  } catch (e) {
    /* 存储异常不杀脚本 */
  }
}

/** 是否会员。小程序端恒 true（不拦付费）；H5 端读本地状态，过期自动降级。 */
export function isMember() {
  // #ifndef H5
  return true;
  // #endif
  if (MEMBER_OPEN_ALL) return true; // 放开模式：H5 也视作已开通
  const s = load();
  if (!s.member) return false;
  if (s.until && s.until < Date.now()) {
    save({ member: false, plan: null, since: 0, until: 0 }); // 过期自动收回
    return false;
  }
  return true;
}

/** 当前套餐：'month' | 'year' | null */
export function memberPlan() {
  return load().plan;
}

/** 到期时间戳（沙盒也带，便于会员中心显示） */
export function memberUntil() {
  return load().until || 0;
}

/**
 * 开通会员（沙盒）：不接真钱，直接标记本地状态。
 * @param {'month'|'year'} plan
 */
export function openMember(plan) {
  const now = Date.now();
  const ms = 30 * 24 * 3600 * 1000;
  const ys = 365 * 24 * 3600 * 1000;
  const until = plan === 'year' ? now + ys : now + ms;
  save({ member: true, plan, since: now, until });
  return { ok: true, plan, until };
}

/** 关闭会员（仅沙盒测试用，方便主人切换状态看效果） */
export function closeMember() {
  save({ member: false, plan: null, since: 0, until: 0 });
}

/** 该路径是否会员专属 */
export function needMember(url) {
  if (MEMBER_OPEN_ALL) return false; // 放开模式：不拦截任何入口
  return MEMBER_ONLY.indexOf(url) >= 0;
}
