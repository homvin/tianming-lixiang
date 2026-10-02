// 云同步客户端（单例）
// 主人注意：本应用以 H5（已发布域名）形态开通云服务，账号登录只在那个 HTTPS 域名下生效；
//          小程序端/App 端没有对应的 Origin 与请求白名单，这里直接返回不支持，UI 会给出明确提示，
//          绝不静默降级成"假装同步成功"。本地数据照常可用。
// #ifdef H5
import { createWorkBuddyCloud } from '@tencent-ai/workbuddy-cloud-sdk';
import { CLOUD_ENDPOINT, CLOUD_PUBLISHABLE_KEY } from './cloud-config.js';
// #endif

let client = null;

/** 当前端是否支持云同步 */
export function cloudOK() {
  // #ifdef H5
  return true;
  // #endif
  // #ifndef H5
  return false;
  // #endif
}

/** 取云客户端；不支持的端返回 null */
export function getCloud() {
  // #ifndef H5
  return null;
  // #endif
  // #ifdef H5
  if (client) return client;
  try {
    client = createWorkBuddyCloud({
      endpoint: CLOUD_ENDPOINT,
      publishableKey: CLOUD_PUBLISHABLE_KEY,
    });
  } catch (e) {
    client = null;
  }
  return client;
  // #endif
}

/** 当前登录态；未登录返回 null（网络错也按未登录处理，由调用方提示） */
export async function cloudSession() {
  const c = getCloud();
  if (!c) return null;
  try {
    const { data, error } = await c.auth.getSession();
    if (error || !data) return null;
    return data;
  } catch (e) {
    return null;
  }
}

/** 监听登录态变化（返回取消函数） */
export function onCloudAuth(fn) {
  const c = getCloud();
  if (!c || typeof c.auth.onAuthStateChange !== 'function') return () => {};
  try {
    const r = c.auth.onAuthStateChange((evt, s) => fn(evt, s));
    return typeof r === 'function' ? r : () => {};
  } catch (e) {
    return () => {};
  }
}

/** 邮箱脱敏显示：a***@b.com —— 不在日志与界面上暴露完整邮箱 */
export function maskEmail(email) {
  const s = String(email || '');
  const at = s.indexOf('@');
  if (at < 1) return s ? '已登录' : '';
  const head = s.slice(0, 1);
  const tail = s.slice(at);
  return head + '***' + tail;
}
