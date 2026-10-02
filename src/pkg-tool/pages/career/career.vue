<template>
  <view class="wrap">
    <view class="head">
      <text class="htitle">职 业 天 赋</text>
      <text class="hsub">用神定方向、格局看天赋——古人看盘的思路</text>
    </view>

    <!-- 无命籍 -->
    <view v-if="!chart" class="card emptyc">
      <text>你还没领自己的命籍</text>
      <text class="lk" @tap="goChart">去领命籍 →</text>
    </view>

    <block v-else>
      <!-- 己方盘摘要 -->
      <view class="card">
        <view class="sec">己 · 命籍</view>
        <view class="who">
          <text class="wgz">{{ pillars }}</text>
          <text class="wmeta">{{ gender }} · {{ level }} · 用神 {{ yongWx }}</text>
        </view>
        <text v-if="err" class="err">报告这次没算出来（{{ err }}）</text>
      </view>

      <!-- 免费速览 -->
      <view v-if="report" class="card">
        <view class="sec">速 览（免费）</view>
        <view class="row">
          <text class="rtag">行事风格</text>
          <text class="rtxt">{{ report.levelStyle.tag }}</text>
        </view>
        <text class="rtxt block">{{ report.levelStyle.desc }}</text>
        <view class="row">
          <text class="rtag">用神方向</text>
          <view class="tags">
            <text v-for="(t, i) in freeTrades" :key="'ft' + i" class="tag" :style="{ background: wxColor(report.yongWx) }">{{ t }}</text>
          </view>
        </view>
      </view>

      <!-- 全文：付费会员体系已移除，不再区分速览/完整版 -->
      <block v-if="canView">
        <view class="card">
          <view class="sec">用 神 方 向</view>
          <view class="tags">
            <text v-for="(t, i) in report.yongTrades" :key="'yt' + i" class="tag" :style="{ background: wxColor(report.yongWx) }">{{ t }}</text>
          </view>
          <text class="note">用神落在「{{ report.yongWx }}」，往这些方向靠最对味。</text>
        </view>

        <view v-if="report.xiTrades && report.xiTrades.length" class="card">
          <view class="sec">喜 神 加 成</view>
          <view class="tags">
            <text v-for="(t, i) in report.xiTrades" :key="'xt' + i" class="tag tag2">{{ t }}</text>
          </view>
          <text class="note">喜神「{{ report.xi.join('、') }}」能再加成，路会更顺。</text>
        </view>

        <view v-if="report.families && report.families.length" class="card">
          <view class="sec">格 局 天 赋</view>
          <view v-for="(f, i) in report.families" :key="'f' + i" class="fam">
            <view class="famtop">
              <text class="rtag">{{ f.tag }}</text>
              <text class="wgt">权重 {{ f.weight }}</text>
            </view>
            <text class="rtxt">{{ f.desc }}</text>
          </view>
        </view>

        <view class="card">
          <view class="sec">适 合 的 环 境 与 节 奏</view>
          <view class="row">
            <text class="rtag">环境</text>
            <text class="rtxt">{{ report.env.tag }} —— {{ report.env.text }}</text>
          </view>
          <view class="row">
            <text class="rtag">节奏</text>
            <text class="rtxt">{{ report.rhythm.tag }} —— {{ report.rhythm.text }}</text>
          </view>
        </view>

        <view v-if="report.avoids && report.avoids.length" class="card">
          <view class="sec">避 坑 提 示</view>
          <view v-for="(a, i) in report.avoids" :key="'a' + i" class="row">
            <text class="rtag">忌{{ a.wx }}</text>
            <text class="rtxt">{{ a.text }}</text>
          </view>
        </view>

        <view v-if="report.dayun" class="card">
          <view class="sec">当 前 大 运 · 事 业</view>
          <text class="dyn">{{ report.dayun.gz }} 运（{{ report.dayun.age }}）· 天干「{{ report.dayun.gan }}」为{{ report.dayun.ss }}</text>
          <text class="rtxt block">{{ report.dayun.tag }}：{{ report.dayun.text }}</text>
          <text v-if="report.dayun.career" class="rtxt block">事业上：{{ report.dayun.career }}</text>
        </view>

        <view class="card">
          <view class="sec">总 结</view>
          <text class="summary">{{ report.summary }}</text>
        </view>
      </block>

      <!-- 未生成：不是付费墙，只是报告还没算出来 -->
      <view v-else-if="report && !report.ready" class="card lock">
        <view class="lockic">📖</view>
        <view class="lockt">报告还没生成</view>
        <view class="locks">先去「命籍」录入生辰，出来之后这里自动有。</view>
      </view>
    </block>

    <text class="mini bottom">本结果基于传统命理算法模拟，仅供文化学习与自我观察，不构成任何职业、教育或人生建议。</text>
  </view>
</template>

<script>
import { getChart } from '../../../store/session.js';
import { careerReport, pillarsStr, W5 } from '../../../logic/chart-view.js';
import { load, save } from '../../../store/progress.js';

export default {
  data() {
    return {
      chart: null,
      report: null,
      err: '',
    };
  },
  onLoad() {
    this.build();
  },
  onShow() {
    this.build();
  },
  computed: {
    pillars() { return this.chart ? pillarsStr(this.chart) : ''; },
    gender() { return this.chart ? (this.chart.gender === 1 ? '乾造' : '坤造') : ''; },
    level() { return this.chart && this.chart.strength ? this.chart.strength.level : ''; },
    yongWx() { return this.chart && this.chart.yong ? this.chart.yong.yongWx : ''; },
    /** 付费会员体系已移除：全文对所有用户开放 */
    canView() { return !!this.report; },
    freeTrades() { return this.report ? this.report.yongTrades.slice(0, 2) : []; },
  },
  methods: {
    build() {
      this.chart = getChart();
      if (!this.chart) { this.report = null; return; }
      /* 渲染期安全壳：computed/渲染里抛错会让整页变死页，这里兜住并可见化 */
      try {
        this.report = careerReport(this.chart);
        this.err = '';
      } catch (e) {
        console.error('[career] report 出错:', e);
        this.report = null;
        this.err = String((e && e.message) || e).slice(0, 40);
      }
    },
    wxColor(wx) { return (W5 && W5[wx]) || '#8a7a5e'; },
    goChart() { uni.navigateTo({ url: '/pages/chart/chart' }); },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.head { margin: 10rpx 0 22rpx; }
.htitle { display: block; font-size: 40rpx; font-weight: 600; color: #4a3c28; letter-spacing: 6rpx; text-align: center; }
.hsub { display: block; font-size: 22rpx; color: #8a7a5e; text-align: center; margin-top: 8rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 22rpx; }
.sec { font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 14rpx; }
.who { display: flex; align-items: baseline; flex-wrap: wrap; }
.wgz { font-size: 30rpx; color: #4a3c28; letter-spacing: 2rpx; font-weight: 600; }
.wmeta { font-size: 22rpx; color: #8a7a5e; margin-left: 16rpx; }
.emptyc { display: flex; align-items: center; justify-content: space-between; font-size: 24rpx; color: #8a7a5e; }
.lk { color: #b4552d; border-bottom: 1rpx dashed #b4552d; }
.err { display: block; font-size: 22rpx; color: #b4552d; margin-top: 10rpx; }
.row { display: flex; align-items: flex-start; margin-bottom: 12rpx; }
.rtag { font-size: 22rpx; color: #fff; background: #8a4a26; padding: 4rpx 12rpx; border-radius: 16rpx; margin-right: 12rpx; flex-shrink: 0; }
.rtxt { font-size: 23rpx; color: #5c503e; line-height: 1.7; }
.rtxt.block { display: block; margin-bottom: 12rpx; }
.tags { display: flex; flex-wrap: wrap; gap: 10rpx; }
.tag { font-size: 22rpx; color: #fff; padding: 6rpx 14rpx; border-radius: 18rpx; }
.tag2 { background: #a5947a; }
.note { display: block; font-size: 21rpx; color: #a5947a; margin-top: 12rpx; }
.locktip { display: block; font-size: 21rpx; color: #a5947a; margin-top: 14rpx; line-height: 1.7; }
.fam { margin-bottom: 16rpx; }
.famtop { display: flex; align-items: center; margin-bottom: 6rpx; }
.wgt { font-size: 20rpx; color: #a5947a; margin-left: 12rpx; }
.dyn { display: block; font-size: 24rpx; color: #4a3c28; margin-bottom: 10rpx; }
.summary { display: block; font-size: 24rpx; color: #4a3c28; line-height: 1.8; }
.lock { text-align: center; }
.lockic { font-size: 44rpx; }
.lockt { font-size: 30rpx; font-weight: 600; color: #4a3c28; margin: 10rpx 0 12rpx; }
.locks { font-size: 23rpx; color: #7c7059; line-height: 1.7; margin-bottom: 18rpx; }
.btn { text-align: center; padding: 20rpx 0; border-radius: 14rpx; font-size: 28rpx; letter-spacing: 4rpx; }
.btn.unlock { background: #8a4a26; color: #fff; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 12rpx; line-height: 1.6; }
.mini.bottom { margin-top: 20rpx; }
</style>
