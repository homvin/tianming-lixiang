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
/* 沉浸式全屏（2026-10-17）：H5 加到主屏后无地址栏、内容贴合刘海与底部 home 条。
   前提：根 index.html 的 viewport 必须带 viewport-fit=cover，否则 env(safe-area-inset-*) 在 iOS 上恒为 0。 */
page {
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
}
html, body {
  background: #f3ead6;
  overscroll-behavior-y: none;            /* 禁下拉回弹露出网页底色 */
  -webkit-tap-highlight-color: transparent;
}
#app { min-height: 100vh; background: #f3ead6; }
/* 去网页感：隐藏滚动条（H5 端生效；小程序端无滚动条概念，无害） */
::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
* { scrollbar-width: none; -ms-overflow-style: none; }

/* 顶部导航栏标题（2026-11-12 主人截图报障）：此前全局没声明中文字体，
   浏览器拿 Times New Roman 顶着，中文靠 fallback 到宋体；uni-app 又给这个类名
   强制 font-weight:700，中文字体没有真实粗体字重就被硬描边成「合成粗体」，
   笔画粘连发虚。这里显式给中文衬线栈 + 600，字形还是原来的宣纸味，但不再糊。
   只作用于 H5 自绘导航栏；小程序端无此类名，无害。 */
.uni-page-head__title {
  font-family: "Songti SC", "STSong", "SimSun", "Noto Serif CJK SC", "Source Han Serif SC", serif !important;
  font-weight: 600 !important;
  font-size: 16px !important;
  -webkit-font-smoothing: antialiased;
}
</style>
