<template>
  <view>
    <!-- 2026-09-29 起日课主入口在府邸第五分区（course-pane 内嵌，Tab 瞬时切换）。
         本页只是薄壳：兜底 H5 直连 URL / 老书签，独立页模式带自己的底部 Tab。 -->
    <course-pane :active="true" :show-tabbar="true" ref="cp" />
  </view>
</template>

<script>
import coursePane from '../../../components/course-pane/course-pane.vue';

export default {
  components: { coursePane },
  onShow() {
    // 从起居注等子页回来要重刷时钟与课表（组件 mounted 已做过首轮，这里兜后续）
    if (this.$refs.cp) this.$refs.cp.refresh();
  },
};
</script>
