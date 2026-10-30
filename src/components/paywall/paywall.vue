<template>
  <view v-if="show" class="mask" @tap="close">
    <view class="sheet" @tap.stop>
      <view class="hd">
        <text class="ht">历象 · 会员</text>
        <text class="hs">国学研习通行证</text>
      </view>

      <view class="reason" v-if="reason">{{ reason }}</view>

      <view class="benes">
        <view class="bene" v-for="(b, i) in benes" :key="i">
          <text class="ck">✓</text><text class="bt">{{ b }}</text>
        </view>
      </view>

      <view class="plans">
        <view class="plan" :class="{ on: pick === 'month' }" @tap="pick = 'month'">
          <text class="pt">连续包月</text>
          <text class="pp">¥30<text class="pu">/月</text></text>
        </view>
        <view class="plan" :class="{ on: pick === 'year' }" @tap="pick = 'year'">
          <text class="tag">省 ¥62</text>
          <text class="pt">全年</text>
          <text class="pp">¥298<text class="pu">/年</text></text>
        </view>
      </view>

      <view class="open" @tap="openPick">立即开通（沙盒）</view>
      <view class="note">示例定价 · 沙盒未接真实支付，点击即开通，仅用于体验</view>
      <view class="later" @tap="close">稍后再说</view>
    </view>
  </view>
</template>

<script>
import { openMember } from '../../store/membership.js';

export default {
  data() {
    return {
      show: false,
      reason: '',
      pick: 'year',
      benes: [
        '八字三十六课 · 六壬十二课 全部解锁',
        '进阶题库与课考关底、轮值当差',
        '案卷阁二百零六案 · 盘中真意十章报告',
        '两人对照 · 职业天赋 · 颐养药石',
        '随时问业求教，研习节奏自己掌握',
      ],
    };
  },
  methods: {
    open(reason) {
      this.reason = reason || '';
      this.show = true;
    },
    close() {
      this.show = false;
    },
    openPick() {
      const r = openMember(this.pick);
      this.show = false;
      if (r && r.ok) {
        uni.showToast({ title: '沙盒开通成功 · 已解锁', icon: 'success', duration: 2000 });
        this.$emit('opened', this.pick);
      }
    },
  },
};
</script>

<style scoped>
.mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; background: rgba(40, 30, 18, 0.55);
  display: flex; align-items: flex-end; z-index: 90; }
.sheet { width: 100%; background: #fffcf3; border-radius: 28rpx 28rpx 0 0; padding: 36rpx 32rpx calc(36rpx + env(safe-area-inset-bottom));
  box-sizing: border-box; }
.hd { text-align: center; }
.ht { display: block; font-size: 38rpx; font-weight: 700; color: #8a4a26; letter-spacing: 4rpx; }
.hs { display: block; font-size: 22rpx; color: #a5947a; margin-top: 8rpx; letter-spacing: 2rpx; }
.reason { margin: 22rpx 8rpx 4rpx; font-size: 23rpx; color: #6b5f4a; text-align: center;
  background: #f7efdd; border-radius: 12rpx; padding: 16rpx 18rpx; line-height: 1.6; }
.benes { margin: 22rpx 4rpx; }
.bene { display: flex; align-items: flex-start; margin-bottom: 16rpx; }
.ck { color: #b4552d; font-size: 24rpx; margin-right: 14rpx; flex-shrink: 0; line-height: 1.5; }
.bt { font-size: 25rpx; color: #5c503e; line-height: 1.6; }
.plans { display: flex; gap: 18rpx; margin: 10rpx 0 8rpx; }
.plan { flex: 1; position: relative; border: 2rpx solid #e0c8a8; border-radius: 16rpx; padding: 22rpx 18rpx;
  background: #fdf8ec; }
.plan.on { border-color: #b4552d; background: #fdf1e2; }
.tag { position: absolute; right: 12rpx; top: 12rpx; font-size: 18rpx; color: #fff; background: #b4552d;
  border-radius: 16rpx; padding: 3rpx 12rpx; }
.pt { display: block; font-size: 23rpx; color: #7c7059; }
.pp { display: block; font-size: 40rpx; font-weight: 700; color: #8a4a26; margin-top: 10rpx; }
.pu { font-size: 22rpx; font-weight: 400; color: #a5947a; }
.open { margin-top: 22rpx; background: #b4552d; color: #fff8ec; text-align: center; font-size: 30rpx;
  padding: 24rpx 0; border-radius: 16rpx; letter-spacing: 2rpx; }
.open:active { opacity: 0.9; }
.note { text-align: center; font-size: 19rpx; color: #b0a184; margin-top: 14rpx; }
.later { text-align: center; font-size: 24rpx; color: #8a7a5e; margin-top: 18rpx; padding: 8rpx 0; }
</style>
