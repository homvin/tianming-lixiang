<template>
  <view class="cwrap" :class="{ plain: !showTabbar }">
    <!-- 顶部标题：时辰课本体由内嵌的 HTML 承载（司天监·对话原型），官声/存档独立于 App 体系 -->
    <view class="sh-head">
      <text class="sh-t">时辰课 · 二十一日</text>
      <text class="sh-s">司天监 · 依时辰与你对答，照做则记</text>
    </view>

    <!-- 本体：时辰课原型（自包含 HTML，内联 style/script，无外链）。
         ⚠️ 不用 uni-app 的 <web-view> 组件：它在 H5 端的尺寸由框架 _resize 在「挂载瞬间」
         量取，home.vue 用 v-show 保持挂载（隐藏态 display:none 量到 0×0），显示后不再重算，
         导致 iframe 永远 0 高/150px 被压空 —— 手机端整页空白。
         改直接用原生 <iframe>（H5 端尺寸纯 CSS 控制，不依赖框架量测），
         MP 端仍走 <web-view>（需配置业务域名）。 -->
    <view class="sh-frame">
      <!-- #ifdef H5 -->
      <!-- ⚠️ 地址带 ?v= 版本号：时辰课本体不带 hash，且真机有 Service Worker 对 /static/ 做
           cacheFirst，旧版本会被永久卡在缓存里导致一直空白（2026-10-17 根因）。
           以后改了 shichen/index.html，记得把这里的 v 号 +1，强制真机重新拉取。 -->
      <iframe class="sh-iframe" src="/static/shichen/index.html?v=20261017c"></iframe>
      <!-- #endif -->
      <!-- #ifdef MP-WEIXIN -->
      <web-view :fullscreen="false" src="/static/shichen/index.html?v=20261017c"></web-view>
      <!-- #endif -->
    </view>

    <!-- 知时帖 · 起居注：独立子系统，原样保留入口（数据/逻辑/页均在，未改动） -->
    <view class="jlink" @tap="goNotes">
      <text class="jl-l">知时帖 · 帖柜</text>
      <text class="jl-r">翻一翻 →</text>
    </view>
    <view class="jlink" @tap="goJournal">
      <text class="jl-l">起居注</text>
      <text class="jl-r">看看这些天走过的 →</text>
    </view>

    <text class="disc">{{ disclaimer }}</text>

    <!-- 底部五宫格导航：仅独立页模式显示 -->
    <view class="tabbar" v-if="showTabbar">
      <view v-for="t in tabs" :key="t.key" class="tab" :class="{ on: t.key === 'course' }" @tap="goTab(t.key)">
        <text class="ti">{{ t.icon }}</text>
        <text class="tn">{{ t.name }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { setPendingTab } from '../../store/navtab.js';

export default {
  name: 'plan21-pane',
  props: {
    /** 是否处于显示状态（府邸里 = cur === 'course'） */
    active: { type: Boolean, default: true },
    /** 独立页模式才渲染自己的底部 Tab */
    showTabbar: { type: Boolean, default: false },
  },
  data() {
    return {
      disclaimer: '时辰课为体验传统起居之道的练习，非医疗建议；按日历天推进，一天一格。',
      tabs: [
        { key: 'ming', icon: '📜', name: '命籍' },
        { key: 'guan', icon: '🔮', name: '观象' },
        { key: 'course', icon: '📖', name: '二十一日' },
        { key: 'yuan', icon: '📚', name: '书院' },
        { key: 'she', icon: '⚙️', name: '设置' },
      ],
    };
  },
  methods: {
    /**
     * course.vue 的 onShow 会调 refresh()——此处本体是内嵌 HTML，自管存档，
     * 这里留空实现即可（course.vue 不依赖其返回值）。
     */
    refresh() {},
    /**
     * course.vue 的 onBackPress 会调 backClose() 并据返回值决定是否拦截返回。
     * 时辰课本体在 iframe 内自管状态，这里一律放行（返回上一页）。
     */
    backClose() { return false; },
    goNotes() { uni.navigateTo({ url: '/pkg-school/pages/notes/notes' }); },
    goJournal() { uni.navigateTo({ url: '/pkg-school/pages/journal/journal' }); },
    goTab(key) {
      if (key === 'course') return;
      setPendingTab(key);
      const pages = getCurrentPages();
      if (pages && pages.length > 1) uni.navigateBack();
      else uni.reLaunch({ url: '/pages/home/home' });
    },
  },
};
</script>

<style>
.cwrap { display: flex; flex-direction: column; height: 100vh; background: #f3ead6; }
.cwrap.plain { height: auto; min-height: 100vh; }

.sh-head { padding: 12px 14px 8px; background: #f3ead6; }
.sh-t { display: block; font-size: 18px; font-weight: 600; color: #4a3a1c; letter-spacing: 1px; }
.sh-s { display: block; font-size: 12px; color: #8a6f3c; margin-top: 4px; }

/* 原生 iframe 在 H5 端尺寸纯 CSS 控制；min-height 兜底，杜绝 flex 高度链断裂时塌成 0 */
.sh-frame { flex: 1; min-height: 60vh; margin: 0 8px; background: #fffdf6; border-radius: 10px; overflow: hidden; position: relative; }
/* ⚠️ iframe 不能只靠 height:100%：手机 WKWebView（微信内置浏览器实测，2026-10-17 主人截图）
   里父级高度若由 flex/min-height 撑出，百分比高度解析失败 → iframe 塌回浏览器默认 150px，
   只露出页头、下面整片空白（桌面 Chrome 认 flex 高度所以一直测不出来）。
   改绝对定位四边贴死撑满，不依赖任何百分比高度解析。 */
.sh-iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; display: block; }

.jlink { display: flex; align-items: center; justify-content: space-between; background: #fffdf6;
  border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 13px 16px; margin: 10px 14px 0; }
.jl-l { font-size: 14px; color: #4a3a1c; }
.jl-r { font-size: 12px; color: #a4561c; }

.disc { display: block; font-size: 11px; color: #9a8a68; line-height: 1.7; padding: 10px 16px 14px; }

.tabbar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; background: #fffcf3; border-top: 1rpx solid #ead9b8; padding-bottom: env(safe-area-inset-bottom); z-index: 20; }
.tab { flex: 1; text-align: center; padding: 14rpx 0 12rpx; }
.tab.on { background: #f3e3c8; }
.ti { display: block; font-size: 36rpx; line-height: 40rpx; }
.tn { display: block; font-size: 22rpx; color: #7c7059; margin-top: 4rpx; }
.tab.on .tn { color: #8a4a26; font-weight: 600; }
</style>
