<template>
  <view class="gk">
    <view class="gk-bar" />
    <view class="gk-head">
      <text class="gk-title">六宫科普 {{ curName }}</text>
      <text class="gk-swap" @tap="swap">换一宫 ↻</text>
    </view>

    <block v-if="hasData">
      <view class="gk-body">
        <view v-for="(g, i) in screen.groups" :key="i" class="gk-grp" :class="{ first: i === 0 }">
          <text class="gk-gk">{{ g.k }}</text>
          <text class="gk-gm">{{ g.m }}</text>
          <text class="gk-gs">{{ g.s }}</text>
        </view>
      </view>
      <view class="gk-foot">
        <text class="gk-page">第 {{ screen.no }} / {{ screen.total }} 屏</text>
        <text class="gk-next" @tap="nextScreen">下一屏 →</text>
      </view>
    </block>
    <view v-else class="gk-empty">
      <text>{{ curName }}宫的科普正在整理中</text>
    </view>
    <view class="gk-bar" />
  </view>
</template>

<script>
import { GONG_ORDER, GONG_KEPUS } from '../../data/liuren-gong-kepu.js';

export default {
  data() {
    return {
      gi: 0, // 当前宫在 GONG_ORDER 的下标
      si: 0, // 当前屏在 screens 的下标
    };
  },
  computed: {
    curName() {
      return GONG_ORDER[this.gi];
    },
    gong() {
      return GONG_KEPUS[this.curName] || null;
    },
    screens() {
      return (this.gong && this.gong.screens) || [];
    },
    hasData() {
      return this.screens.length > 0;
    },
    screen() {
      return this.screens[this.si] || this.screens[0] || null;
    },
  },
  methods: {
    swap() {
      this.gi = (this.gi + 1) % GONG_ORDER.length;
      this.si = 0;
      if (!GONG_KEPUS[this.curName]) {
        uni.showToast({ title: this.curName + '宫的科普正在整理', icon: 'none', duration: 1600 });
      }
    },
    nextScreen() {
      if (!this.hasData) return;
      const next = this.si + 1;
      if (next < this.screens.length) {
        this.si = next;
        return;
      }
      // 同宫还有 no/total 标注的屏未整理
      const cur = this.screens[this.si];
      if (cur && cur.no < cur.total) {
        uni.showToast({ title: '本宫第 ' + (cur.no + 1) + ' 屏正在整理', icon: 'none', duration: 1600 });
      } else {
        uni.showToast({ title: '已是最后一屏', icon: 'none', duration: 1400 });
      }
    },
  },
};
</script>

<style scoped>
.gk { background: #fffdf6; border-radius: 16rpx; overflow: hidden; margin: 4rpx 0 16rpx;
  border: 0.5px solid rgba(120, 100, 60, 0.18); }
.gk-bar { height: 8rpx; background: #8a4a26; }
.gk-head { display: flex; align-items: center; justify-content: space-between; padding: 18rpx 20rpx 10rpx; }
.gk-title { font-size: 30rpx; font-weight: 700; color: #5a3a1c; letter-spacing: 4rpx; }
.gk-swap { font-size: 22rpx; color: #b4552d; border-bottom: 1rpx dashed #c8863a; padding-bottom: 2rpx; }
.gk-body { padding: 6rpx 20rpx 4rpx; }
.gk-grp { padding: 14rpx 0; border-top: 1rpx dashed rgba(120, 100, 60, 0.22); }
.gk-grp.first { border-top: none; }
.gk-gk { display: block; font-size: 24rpx; font-weight: 700; color: #a4561c; margin-bottom: 4rpx; }
.gk-gm { display: block; font-size: 27rpx; font-weight: 700; color: #2d2414; line-height: 1.5; margin-bottom: 4rpx; }
.gk-gs { display: block; font-size: 21rpx; color: #8a7a5e; line-height: 1.7; }
.gk-foot { display: flex; align-items: center; justify-content: space-between; padding: 10rpx 20rpx 18rpx; }
.gk-page { font-size: 20rpx; color: #a5947a; }
.gk-next { font-size: 22rpx; color: #b4552d; }
.gk-empty { padding: 44rpx 20rpx; text-align: center; font-size: 22rpx; color: #a5947a; }
</style>
