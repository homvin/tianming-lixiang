<template>
  <view>
    <!-- 2026-09-29 起日课主入口在府邸第五分区（Tab 瞬时切换，不再跳页）。
         2026-10-04 主人拍板：日课格换成「二十一日」—— 四课 / 随时课撤下入口、代码一行不删
         （components/course-pane 仍在仓库里，git 随时可回）。
         本页路径不变（老书签、府邸入口都不用改），只是渲染的东西换了。 -->
    <plan21-pane :active="true" :show-tabbar="true" ref="cp" />
  </view>
</template>

<script>
import plan21Pane from '../../../components/plan21-pane/plan21-pane.vue';

export default {
  components: { plan21Pane },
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
