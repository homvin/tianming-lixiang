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
/* 2026-11-18 桌面横滑容器露出细横向滚动条（主人实测报障：电脑版流月拉不动）。
   电脑鼠标滚轮只会上下滚，横滑（scroll-view）靠拖滚动条，而滚动条被上面的全局
   隐藏吃掉了，就成了「看得见够不着」。仅在精指针（鼠标）环境放开横向条：
   纵向条仍隐藏（width 不放开）维持去网页感，触屏环境整段不生效、照旧直接滑。
   height 带 !important 盖过上面的全局 0；display 带 !important 盖过 uni
   scroll-view 自带的 scrollbar-hidden（产物内 .uni-scroll-view-scrollbar-hidden）。 */
@media (hover: hover) and (pointer: fine) {
  *::-webkit-scrollbar { display: block !important; height: 6px !important; }
  ::-webkit-scrollbar-thumb { background: #d8c5a0; border-radius: 3px; }
  ::-webkit-scrollbar-track { background: transparent; }
  * { scrollbar-width: thin; scrollbar-color: #d8c5a0 transparent; }
}

/* 顶部导航栏标题：2026-11-13 起移到根 index.html 的内联 style（H5 专属）。
   原因见根文件注释：iOS 主屏 standalone 是独立缓存分区，样式挂在带 hash 的
   CSS chunk 上会被旧分区留住；内联则随入口 HTML 一起更新。
   这里刻意不留同名规则，避免两份定义互相覆盖；小程序端也彻底不吃这段。 */
</style>
