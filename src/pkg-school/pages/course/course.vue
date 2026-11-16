<template>
  <view>
    <!-- 2026-09-29 起日课主入口在府邸第五分区（Tab 瞬时切换，不再跳页）。
         2026-10-04 主人拍板：日课格换成「二十一日」—— 四课 / 随时课撤下入口、代码一行不删
         （components/course-pane 仍在仓库里，git 随时可回）。
         本页路径不变（老书签、府邸入口都不用改），只是渲染的东西换了。
         2026-11-16 主人拍板：二十一日入口先收 —— 面板整块不渲染，换中性兜底卡；
         原面板与 import / 生命周期一字不删，SW 与开关翻回 false 即恢复。 -->
    <plan21-pane v-if="!plan21Hidden" :active="true" :show-tabbar="true" ref="cp" />
    <view v-else class="hold">
      <view class="hold-ic">📖</view>
      <view class="hold-t">这一块先收着</view>
      <view class="hold-b">日课暂时收起，回府邸看看别的吧。</view>
      <view class="hold-btn" @tap="backHome">回 府 邸</view>
    </view>
  </view>
</template>

<script>
import plan21Pane from '../../../components/plan21-pane/plan21-pane.vue';
import { PLAN21_HIDDEN } from '../../../data/copy-mode.js';

export default {
  components: { plan21Pane },
  data() {
    return { plan21Hidden: PLAN21_HIDDEN };
  },
  methods: {
    backHome() { uni.switchTab({ url: '/pages/home/home' }); },
  },
  onShow() {
    // 从起居注等子页回来要重刷时钟与课表（组件 mounted 已做过首轮，这里兜后续）
    if (this.$refs.cp) this.$refs.cp.refresh();
  },
  onBackPress() {
    // 2026-10-04 主人定：H5 返回键一律「返回上一页」。本页的计时浮层 / 知时帖
    // 不算一页 —— 返回键先关浮层回到列表，不把人退走丢掉计了一半的时间。
    const p = this.$refs.cp;
    if (p && p.backClose && p.backClose()) return true;
  },
};
</script>

<style>
.hold { padding: 120rpx 48rpx; text-align: center; }
.hold-ic { font-size: 96rpx; line-height: 1.4; }
.hold-t { font-size: 36rpx; font-weight: 600; color: #1f1a14; margin-top: 24rpx; }
.hold-b { font-size: 26rpx; color: #7c7059; margin-top: 18rpx; line-height: 1.7; }
.hold-btn { display: inline-block; margin-top: 48rpx; padding: 18rpx 56rpx; font-size: 28rpx;
  color: #fff; background: #8a4a26; border-radius: 40rpx; }
</style>
