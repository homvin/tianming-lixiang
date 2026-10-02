<template>
  <view class="wrap">
    <view class="sec">拜 师</view>

    <view v-for="m in MASTERS" :key="m.name" class="card">
      <view class="person">
        <view class="avatar">
          <image class="av-img" :src="avatarOf(m.name)" mode="aspectFill" />
        </view>
        <view class="pinfo">
          <view class="phead">
            <text class="pname">{{ m.name }}</text>
            <text class="ptag" :style="{ background: m.color }">{{ m.title }}</text>
          </view>
          <text class="pquote">『{{ m.quote }}』</text>
          <text class="pbio">{{ m.bio }}</text>
          <view class="tags">
            <text v-for="t in m.tags" :key="t" class="tag">{{ t }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="btn ghost" @tap="back">回 府 邸</view>
    <text class="mini">拜师只是心意，四位先生都会点拨你</text>
  </view>
</template>

<script>
import { MASTERS, avatarOf } from '../../../data/masters.js';

export default {
  data() {
    return { MASTERS };
  },
  methods: {
    avatarOf,
    back() {
      // 「回府邸」语义优先：上一页是府邸才 smooth 返回，否则一律 reLaunch 回府邸（与 school/kex 同口径）
      const pages = getCurrentPages();
      const prev = pages.length > 1 ? pages[pages.length - 2] : null;
      if (prev && prev.route && prev.route.indexOf('pages/home/home') >= 0) uni.navigateBack();
      else uni.reLaunch({ url: '/pages/home/home' });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 24rpx 24rpx 60rpx; }
.sec { text-align: center; font-size: 32rpx; letter-spacing: 6rpx; color: #8a4a26; margin: 20rpx 0 24rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 22rpx; }
.person { display: flex; }
.avatar { width: 120rpx; height: 120rpx; border-radius: 50%; flex-shrink: 0; overflow: hidden; background: #f2e4cf; }
.av-img { width: 120rpx; height: 120rpx; }
.pinfo { flex: 1; margin-left: 20rpx; }
.phead { display: flex; align-items: center; }
.pname { font-size: 32rpx; font-weight: 600; color: #4a3c28; margin-right: 12rpx; }
.ptag { font-size: 20rpx; color: #fff; padding: 4rpx 12rpx; border-radius: 20rpx; }
.pquote { display: block; font-size: 25rpx; color: #8a4a26; margin-top: 10rpx; line-height: 1.7; }
.pbio { display: block; font-size: 23rpx; color: #6b5f4a; margin-top: 8rpx; line-height: 1.8; }
.tags { margin-top: 12rpx; }
.tag { font-size: 20rpx; color: #7c7059; background: #f1e6cf; border-radius: 16rpx; padding: 4rpx 14rpx; margin-right: 10rpx; }
.btn { text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 6rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }
.mini { display: block; text-align: center; font-size: 21rpx; color: #a5947a; margin-top: 18rpx; }
</style>
