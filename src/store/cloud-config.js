// 云服务 publicConfig —— 由 workbuddy_cloud_service 开通时返回，是唯二可以放进前端的值
// 主人注意：endpoint 是本应用已发布的 HTTPS 域名，云登录要求 Origin 与它完全一致，
//          所以本地 localhost / 开发者工具预览里的账号功能不会生效，必须到线上域名测。
export const CLOUD_ENDPOINT = 'https://tianming-changan.app.workbuddy.host';
export const CLOUD_PUBLISHABLE_KEY = 'wbpk_POgE8Ci6C88yb3iHKMz807_MOx9UgBtPBhEa2HqKAYuX6JJThRwPiWP';
export const CLOUD_TABLE = 'tdca_sync';
