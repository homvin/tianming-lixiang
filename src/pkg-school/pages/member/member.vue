<template>
  <view class="wrap">
    <!-- 状态卡 -->
    <view class="card state" :class="{ on: mem }">
      <block v-if="mem">
        <text class="st-t">会员已开通</text>
        <text class="st-s">{{ plan === 'year' ? '全年通行证' : '连续包月' }} · 有效期至 {{ untilText }}</text>
      </block>
      <block v-else>
        <text class="st-t">尚未开通会员</text>
        <text class="st-s">开通后解锁全部课程与进阶研习内容</text>
      </block>
    </view>

    <!-- 权益清单 -->
    <view class="card">
      <view class="sec">会员权益</view>
      <view class="bene" v-for="(b, i) in benes" :key="i">
        <text class="ck">✓</text><text class="bt">{{ b }}</text>
      </view>
    </view>

    <!-- 价格与开通（沙盒） -->
    <view class="card">
      <view class="sec">选择套餐</view>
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
      <view class="open" @tap="openPick">{{ mem ? '续期（沙盒）' : '立即开通（沙盒）' }}</view>
      <view class="note">示例定价 · 沙盒未接真实支付，点击即开通，仅用于体验</view>
    </view>

    <!-- 沙盒测试：关闭会员（方便切换状态看效果） -->
    <view v-if="mem" class="card closecard" @tap="closeMem">
      <text class="ct">关闭会员（沙盒测试用）</text>
      <text class="cs">点此清空本地会员标记，回到未开通状态</text>
    </view>

    <text class="mini">真实收款需主人先办 ICP 备案 + 支付商户号；届时本页与付费墙改为真实下单，调用结构不变。</text>
  </view>
</template>

<script>
import { isMember, memberPlan, memberUntil, openMember, closeMember } from '../../../store/membership.js';

export default {
  data() {
    return {
      mem: false,
      plan: null,
      untilText: '',
      pick: 'year',
      benes: [
        '八字三十六课 · 六壬十二课 全部解锁',
        '小六壬十二科全线：基础六科之外，姻缘 / 求谋 / 文书 / 移徙 / 词讼 / 访人 一并可读',
        '十二科全局对照：一课落宫，各方向逐条看',
        '进阶题库与课考关底、轮值当差',
        '案卷阁二百零六案 · 盘中真意十章报告',
        '两人对照 · 职业天赋 · 颐养药石',
        '随时问业求教，研习节奏自己掌握',
      ],
    };
  },
  onShow() {
    this.refresh();
  },
  methods: {
    refresh() {
      this.mem = isMember();
      this.plan = memberPlan();
      const u = memberUntil();
      if (u) {
        const d = new Date(u);
        const p = (x) => (x < 10 ? '0' + x : '' + x);
        this.untilText = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes());
      } else {
        this.untilText = '—';
      }
    },
    openPick() {
      const r = openMember(this.pick);
      if (r && r.ok) {
        uni.showToast({ title: '沙盒开通成功 · 已解锁', icon: 'success', duration: 2000 });
        this.refresh();
      }
    },
    closeMem() {
      uni.showModal({
        title: '关闭会员？',
        content: '仅清空本地沙盒标记，回到未开通状态（不影响真实账号，当前本就是沙盒）。',
        confirmText: '关闭',
        cancelText: '取消',
        success: (res) => {
          if (!res.confirm) return;
          closeMember();
          this.refresh();
          uni.showToast({ title: '已关闭（沙盒）', icon: 'none' });
        },
      });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 24rpx 24rpx 60rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 26rpx; margin-bottom: 22rpx; }
.state { text-align: center; }
.state.on { background: #fdf1e2; border-color: #d3ab7a; }
.st-t { display: block; font-size: 32rpx; font-weight: 700; color: #8a4a26; letter-spacing: 2rpx; }
.st-s { display: block; font-size: 22rpx; color: #a5947a; margin-top: 10rpx; }
.sec { font-size: 27rpx; font-weight: 600; color: #8a4a26; letter-spacing: 3rpx; margin-bottom: 16rpx; }
.bene { display: flex; align-items: flex-start; margin-bottom: 16rpx; }
.ck { color: #b4552d; font-size: 24rpx; margin-right: 14rpx; flex-shrink: 0; line-height: 1.5; }
.bt { font-size: 25rpx; color: #5c503e; line-height: 1.6; }
.plans { display: flex; gap: 18rpx; }
.plan { flex: 1; position: relative; border: 2rpx solid #e0c8a8; border-radius: 16rpx; padding: 22rpx 18rpx; background: #fdf8ec; }
.plan.on { border-color: #b4552d; background: #fdf1e2; }
.tag { position: absolute; right: 12rpx; top: 12rpx; font-size: 18rpx; color: #fff; background: #b4552d; border-radius: 16rpx; padding: 3rpx 12rpx; }
.pt { display: block; font-size: 23rpx; color: #7c7059; }
.pp { display: block; font-size: 40rpx; font-weight: 700; color: #8a4a26; margin-top: 10rpx; }
.pu { font-size: 22rpx; font-weight: 400; color: #a5947a; }
.open { margin-top: 22rpx; background: #b4552d; color: #fff8ec; text-align: center; font-size: 30rpx; padding: 24rpx 0; border-radius: 16rpx; letter-spacing: 2rpx; }
.open:active { opacity: 0.9; }
.note { text-align: center; font-size: 19rpx; color: #b0a184; margin-top: 14rpx; }
.closecard { display: flex; flex-direction: column; align-items: center; border-style: dashed; }
.ct { font-size: 26rpx; color: #8a7a5e; }
.cs { font-size: 20rpx; color: #b0a184; margin-top: 8rpx; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 16rpx; line-height: 1.7; }
</style>
