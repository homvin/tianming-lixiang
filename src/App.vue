<script>
// 历象 · 应用入口
// Step 0 阶段：先跑通「内核 + 数据」，页面从 Step 1 起逐页接入

/** 版本戳：真机白屏排查第一眼 —— 控制台这行没变，就是手机在跑旧代码。
 *  2026-10-03 起由 tools/stamp-ver.mjs 编译前自动生成（src/data/app-ver.js），
 *  每次编译自动刷新到「年.月.日-时分」，不用再人肉 +1——
 *  之前写死的 '2026.09.30-19.7' 三天没动，害主人把新包当成旧包。 */
import { APP_VER } from './data/app-ver.js';

/** 错误落盘：只存最近一条（带时间），府邸页顶部可视，主人截图即得现场 */
function trapErr(err, kind) {
  try {
    uni.setStorageSync('tdca_booterr', {
      t: Date.now(),
      kind: kind || 'error',
      msg: String((err && (err.message || err.errMsg)) || err).slice(0, 400),
      stack: String((err && err.stack) || '').split('\n').slice(0, 3).join(' | ').slice(0, 400),
    });
  } catch (e) { /* 落盘失败就当没看见 */ }
}

export default {
  onLaunch() {
    console.log('[历象] 启动 ver ' + APP_VER + '，内核层就绪');
    // App.onError 挂不住的两类（promise 拒绝 / 部分基础库的脚本错误），这里补网
    try { wx.onError && wx.onError((e) => trapErr(e, 'wx.onError')); } catch (e) { /* 基础库太老就没有 */ }
    try { wx.onUnhandledRejection && wx.onUnhandledRejection((r) => trapErr(r && r.reason, 'unhandledrejection')); } catch (e2) { /* 同上 */ }
    // 隐私授权（提审硬要求）：平台来要授权时，记一笔，录入页会补弹窗让用户确认
    try {
      if (wx.onNeedPrivacyAuthorization) {
        wx.onNeedPrivacyAuthorization(() => {
          try { uni.setStorageSync('tdca_privacy_need', 1); } catch (e4) { /* 存不上不影响 */ }
        });
      }
    } catch (e5) { /* 基础库不支持就跳过 */ }
    try { uni.setStorageSync('tdca_ver', APP_VER); } catch (e3) { /* 存不上不影响 */ }
  },
  onShow() {},
  onHide() {},
  /* 真机白屏之鉴：全局错误落盘，府邸页顶部可视。 */
  onError(err) {
    trapErr(err, 'App.onError');
  },
};
</script>

<style>
/* 全局：沿用原型的宣纸国风底色，rn 单位由 uni-app 自动换算到各端 */
page {
  background: #f3ead6;
  color: #3d3428;
  font-size: 30rpx;
  line-height: 1.7;
}
</style>
