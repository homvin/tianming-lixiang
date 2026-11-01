// 天命长安 · 云服务公开配置（供前端初始化使用，不含任何密钥）
// 这些值来自 cloud-service 的 publicConfig，属于可公开分发的客户端配置，
// 由服务端按 Origin 严格校验，不会泄露任何后端凭据。
// 改动需重新走 cloud-service activate 取得最新 publicConfig 后覆盖。
export const CLOUD_PUBLIC = {
  endpoint: 'https://tianming-changan.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_POgE8Ci6C88yb3iHKMz807_MOx9UgBtPBhEa2HqKAYuX6JJThRwPiWP',
};
