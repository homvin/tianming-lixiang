<template>
  <view class="wrap">
    <view class="head">
      <text class="htitle">本 命 真 解</text>
      <text class="hsub">十章读懂你自己的盘——古人看命的思路，不含吉凶断言</text>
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

      <!-- 十章 -->
      <block v-for="ch in order" :key="ch.key">
        <view v-if="ch.free || canView" class="card">
          <view class="sec">{{ ch.idx }} · {{ ch.title }}</view>
          <text class="chsub">{{ ch.sub }}</text>

          <!-- 壹 命盘总览 -->
          <block v-if="ch.key === 'overview' && report.overview">
            <view class="bigz">{{ report.overview.gz }}</view>
            <view class="metarow">
              <text class="mtag">{{ report.overview.shengxiao }}</text>
              <text v-if="report.overview.nayin" class="mtag tag2">{{ report.overview.nayin }}</text>
              <text v-if="report.overview.ling" class="mtag tag2">{{ report.overview.ling }}</text>
            </view>
            <view class="row">
              <text class="rtag">日主</text>
              <text class="rtxt">{{ report.overview.dayGan }}{{ report.overview.dayWx }} —— {{ report.overview.dayMasterText }}</text>
            </view>
            <view class="row">
              <text class="rtag">强弱</text>
              <text class="rtxt">{{ report.overview.level }}</text>
            </view>
            <view class="row">
              <text class="rtag">用神</text>
              <view class="tags">
                <text class="tag" :style="{ background: wxColor(report.overview.yongWx) }">{{ report.overview.yongWx }}</text>
                <text v-for="(x, i) in report.overview.xi" :key="'xi' + i" class="tag tag2">喜{{ x }}</text>
                <text v-for="(j, i) in report.overview.ji" :key="'ji' + i" class="tag tag3">忌{{ j }}</text>
              </view>
            </view>
            <view v-for="(k, i) in report.overview.xunkong" :key="'xk' + i" class="row">
              <text class="rtag">空亡</text>
              <text class="rtxt">{{ k.where }}：{{ k.note }}</text>
            </view>
          </block>

          <!-- 贰 五行气象 -->
          <block v-if="ch.key === 'element' && report.element">
            <view class="fiverow">
              <view v-for="f in fiveList" :key="'f' + f.wx" class="fcell">
                <text class="fwx" :style="{ background: wxColor(f.wx) }">{{ f.wx }}</text>
                <text class="fnum">{{ f.n }}</text>
              </view>
            </view>
            <view v-if="report.element.manyText" class="row">
              <text class="rtag">偏盛</text>
              <text class="rtxt">{{ report.element.manyText }}</text>
            </view>
            <view v-for="(l, i) in report.element.lack" :key="'lk' + i" class="row">
              <text class="rtag">缺{{ l.wx }}</text>
              <text class="rtxt">{{ l.text }}</text>
            </view>
            <view v-if="!report.element.lack.length" class="row">
              <text class="rtag">五行</text>
              <text class="rtxt">五行俱全，气场没有明显的缺口。</text>
            </view>
            <view v-for="(s, i) in report.element.state" :key="'st' + i" class="row">
              <text class="rtag" :style="{ background: wxColor(s.wx) }">{{ s.wx }}</text>
              <text class="rtxt">{{ s.state }} —— {{ s.bai }}</text>
            </view>
            <view v-if="report.element.tiaohou && report.element.tiaohou.txt" class="row">
              <text class="rtag">调候</text>
              <text class="rtxt">{{ report.element.tiaohou.txt }}</text>
            </view>
            <view v-if="report.element.wen" class="quote">
              <text class="qw">『{{ report.element.wen }}』</text>
              <text class="qs">{{ report.element.src }}</text>
            </view>
          </block>

          <!-- 叁 性格底色 -->
          <block v-if="ch.key === 'persona' && report.persona">
            <block v-if="report.persona.base">
              <view class="pertop">
                <text class="pertag">{{ report.persona.base.gan }} · {{ report.persona.base.tag }}</text>
                <text class="qs">{{ report.persona.base.src }}</text>
              </view>
              <text class="percore">{{ report.persona.base.core }}</text>
              <view class="tags">
                <text v-for="(t, i) in report.persona.base.traits" :key="'tr' + i" class="tag tag2">{{ t }}</text>
              </view>
              <view v-if="report.persona.base.wen" class="quote">
                <text class="qw">『{{ report.persona.base.wen }}』</text>
                <text class="qs">{{ report.persona.base.src }}</text>
              </view>
            </block>
            <view v-if="report.persona.front" class="row">
              <text class="rtag">人前</text>
              <text class="rtxt">{{ report.persona.front.tag }} —— {{ report.persona.front.desc }}</text>
            </view>
            <view v-if="report.persona.inner" class="row">
              <text class="rtag">私下</text>
              <text class="rtxt">{{ report.persona.inner.tag }} —— {{ report.persona.inner.desc }}</text>
            </view>
            <view v-if="report.persona.level" class="row">
              <text class="rtag">气场</text>
              <text class="rtxt">{{ report.persona.level.tag }} —— {{ report.persona.level.desc }}</text>
            </view>
            <view v-if="report.persona.season" class="row">
              <text class="rtag">四时</text>
              <text class="rtxt">{{ report.persona.season.zhi }}月（{{ report.persona.season.key }}）· {{ report.persona.season.tag }} —— {{ report.persona.season.desc }}</text>
            </view>
            <text v-if="report.persona.summary" class="summary">{{ report.persona.summary }}</text>
          </block>

          <!-- 肆 十神天赋 -->
          <block v-if="ch.key === 'talent' && report.talent">
            <view v-for="(f, i) in report.talent.families" :key="'tf' + i" class="fam">
              <view class="famtop">
                <text class="rtag">{{ f.tag }}</text>
                <text class="wgt">权重 {{ f.weight }}</text>
              </view>
              <text class="rtxt">{{ f.desc }}</text>
            </view>
            <view v-if="report.talent.wen" class="quote">
              <text class="qw">『{{ report.talent.wen }}』</text>
              <text class="qs">{{ report.talent.src }}</text>
            </view>
          </block>

          <!-- 伍 事业方向 -->
          <block v-if="ch.key === 'career' && report.career">
            <view class="row">
              <text class="rtag">用神方向</text>
              <view class="tags">
                <text v-for="(t, i) in careerTrades" :key="'ct' + i" class="tag" :style="{ background: wxColor(report.career.yongWx) }">{{ t }}</text>
              </view>
            </view>
            <view v-if="report.career.xiTrades && report.career.xiTrades.length" class="row">
              <text class="rtag">喜神加成</text>
              <view class="tags">
                <text v-for="(t, i) in report.career.xiTrades" :key="'cx' + i" class="tag tag2">{{ t }}</text>
              </view>
            </view>
            <view v-if="report.career.levelStyle" class="row">
              <text class="rtag">行事风格</text>
              <text class="rtxt">{{ report.career.levelStyle.tag }} —— {{ report.career.levelStyle.desc }}</text>
            </view>
            <view v-if="report.career.env" class="row">
              <text class="rtag">适合环境</text>
              <text class="rtxt">{{ report.career.env.tag }} —— {{ report.career.env.text }}</text>
            </view>
            <view v-if="report.career.rhythm" class="row">
              <text class="rtag">工作节奏</text>
              <text class="rtxt">{{ report.career.rhythm.tag }} —— {{ report.career.rhythm.text }}</text>
            </view>
            <view v-for="(a, i) in report.career.avoids" :key="'ca' + i" class="row">
              <text class="rtag">忌{{ a.wx }}</text>
              <text class="rtxt">{{ a.text }}</text>
            </view>
            <text v-if="report.career.summary" class="summary">{{ report.career.summary }}</text>
          </block>

          <!-- 陆 财与情 -->
          <block v-if="ch.key === 'wealth'">
            <block v-if="report.wealth">
              <view class="row">
                <text class="rtag">财星</text>
                <text class="rtxt">{{ report.wealth.stars.length ? report.wealth.stars.join('、') : '不显' }}</text>
              </view>
              <text class="rtxt block">{{ report.wealth.style }}</text>
              <view v-if="report.wealth.wen" class="quote">
                <text class="qw">『{{ report.wealth.wen }}』</text>
                <text class="qs">{{ report.wealth.src }}</text>
              </view>
            </block>
            <block v-if="report.love">
              <view class="row">
                <text class="rtag">夫妻宫</text>
                <text class="rtxt">{{ report.love.stars.length ? report.love.stars.join('、') : '不显' }}</text>
              </view>
              <text class="rtxt block">{{ report.love.text }}</text>
              <text v-if="report.love.tip" class="rtxt block">{{ report.love.tip }}</text>
            </block>
            <text class="note">财与情只讲"路数与相处"，不判吉凶。</text>
          </block>

          <!-- 柒 大运旅程 -->
          <block v-if="ch.key === 'luck' && report.luck">
            <text class="dyn">当前：{{ report.luck.curGz }} 运 · {{ report.luck.curYears }}（{{ report.luck.curAge }}）· 天干「{{ report.luck.curSs }}」</text>
            <view v-for="(s, i) in report.luck.steps" :key="'ls' + i" class="step" :class="{ on: s.cur }">
              <view class="steptop">
                <text class="stepgz">{{ s.gz || '未起运' }}</text>
                <text class="stepage">{{ s.age }}</text>
                <text class="steptone">{{ s.toneTag }}</text>
              </view>
              <text class="rtxt">{{ s.text }}</text>
            </view>
          </block>

          <!-- 捌 流年提点 -->
          <block v-if="ch.key === 'year' && report.year">
            <text class="dyn">{{ report.year.year }} 年 · {{ report.year.gz }}</text>
            <text class="rtxt block">{{ report.year.toneText }}</text>
            <view v-for="(g, i) in report.year.good" :key="'yg' + i" class="row">
              <text class="rtag ok">顺势</text>
              <text class="rtxt">{{ g }}</text>
            </view>
            <view v-for="(b, i) in report.year.bad" :key="'yb' + i" class="row">
              <text class="rtag warn">留意</text>
              <text class="rtxt">{{ b }}</text>
            </view>
          </block>

          <!-- 玖 神煞点睛 -->
          <block v-if="ch.key === 'sha' && report.sha">
            <view v-for="(s, i) in report.sha.items" :key="'sh' + i" class="shaitem">
              <view class="shaitemtop">
                <text class="rtag">{{ s.n }}</text>
                <text class="qs">{{ s.src }}</text>
              </view>
              <text class="qw">『{{ s.wen }}』</text>
              <text class="rtxt">{{ s.bai }}</text>
              <text class="rtxt block">{{ s.kou }}</text>
            </view>
            <text v-if="report.sha.total > report.sha.items.length" class="note">盘上共有 {{ report.sha.total }} 条神煞，这里先讲最要紧的 {{ report.sha.items.length }} 条。</text>
          </block>

          <!-- 拾 养命之道 -->
          <block v-if="ch.key === 'life' && report.life">
            <view v-if="report.life.charge" class="row">
              <text class="rtag">怎么充电</text>
              <text class="rtxt">{{ report.life.charge }}</text>
            </view>
            <view v-for="(d, i) in report.life.drains" :key="'ld' + i" class="row">
              <text class="rtag" :style="{ background: wxColor(d.wx) }">耗神·{{ d.wx }}</text>
              <text class="rtxt">{{ d.text }}</text>
            </view>
            <view v-if="report.life.tiaohou" class="row">
              <text class="rtag">调候</text>
              <text class="rtxt">{{ report.life.tiaohou }}</text>
            </view>
            <text class="note">作息与环境是能自己调的部分，比"命"更握得住。</text>
          </block>
        </view>
      </block>

      <!-- ① 报告压根没生成（没命籍 / 算不出来）：这不是墙，是还没东西 -->
      <view v-if="!report || !report.ready" class="card lock">
        <view class="lockic">📖</view>
        <view class="lockt">本报告还没生成</view>
        <view class="locks">{{ report && report.lockText ? report.lockText : '先去「命籍」录入生辰，出来之后这里自动有。' }}</view>
      </view>

      <!-- ② 报告有，但还没换开：七章待换（以官声换，不用钱） -->
      <view v-else-if="!unlocked" class="card lock">
        <view class="lockic">📖</view>
        <view class="lockt">{{ lockTitle }}</view>
        <view class="locks">{{ lockSub }}</view>
        <view class="btn unlock" @tap="unlock">{{ lockBtn }}</view>
        <text v-if="!enough" class="locklack">{{ lockLack }}</text>
        <text v-else class="lockhave">现有官声 {{ credit }}</text>
      </view>
      <view v-else class="card opened">
        <text class="opt">{{ openedTag }} · 官声 {{ credit }}</text>
      </view>

      <text class="mini bottom">{{ report.disclaimer }}</text>
    </block>
  </view>
</template>

<script>
import { getChart } from '../../../store/session.js';
import { truesightReport, pillarsStr, W5 } from '../../../logic/chart-view.js';
import { load, save, creditTotal, trueUnlocked, unlockTruesight } from '../../../store/progress.js';
import { TRUE_COST, TRUE_COPY } from '../../../data/true-unlock.js';

export default {
  data() {
    return {
      chart: null,
      report: null,
      err: '',
      /* 解锁态与官声都在这里存一份，不在 computed 里现算：
       * computed 依赖响应式数据，而 trueUnlocked() / creditTotal() 读的是存储层缓存，
       * 换完之后视图不会自己重算 → 由 build() 与 unlock() 手动刷新。 */
      unlocked: false,
      credit: 0,
      cost: TRUE_COST,
      lack: 0,
      lockTitle: TRUE_COPY.title,
      lockSub: TRUE_COPY.sub,
      lockBtn: TRUE_COPY.btn(TRUE_COST),
      lockLack: '',
      openedTag: TRUE_COPY.opened,
    };
  },
  onLoad() { this.build(); },
  onShow() { this.build(); },
  computed: {
    pillars() { return this.chart ? pillarsStr(this.chart) : ''; },
    gender() { return this.chart ? (this.chart.gender === 1 ? '乾造' : '坤造') : ''; },
    level() { return this.chart && this.chart.strength ? this.chart.strength.level : ''; },
    yongWx() { return this.chart && this.chart.yong ? this.chart.yong.yongWx : ''; },
    /* 2026-10-02：付费会员体系早已移除，但关卡位留了下来，改用官声换。
     * 免费速览三章（壹/叁/伍）永远开着，其余七章要以官声换开——
     * 官声是学出来的，与钱无关，这也是当初敢留关卡的原因。 */
    canView() { return !!this.report && !!this.report.ready && this.unlocked; },
    enough() { return this.credit >= this.cost; },
    order() { return this.report && this.report.order ? this.report.order : []; },
    careerTrades() {
      if (!this.report || !this.report.career) return [];
      return this.report.career.yongTrades || [];
    },
    fiveList() {
      const f = (this.report && this.report.element && this.report.element.five) || {};
      return ['木', '火', '土', '金', '水'].map((wx) => ({ wx, n: f[wx] || 0 }));
    },
  },
  methods: {
    build() {
      this.chart = getChart();
      this.unlocked = trueUnlocked();
      this.credit = creditTotal();
      this.lack = Math.max(0, this.cost - this.credit);
      this.lockLack = TRUE_COPY.lack(this.lack);
      if (!this.chart) { this.report = null; return; }
      /* 渲染期安全壳：报告若出意外只降级本页面，不拖成死页 */
      try {
        this.report = truesightReport(this.chart);
        this.err = '';
      } catch (e) {
        console.error('[truesight] report 出错:', e);
        this.report = { ready: false, order: [], disclaimer: '' };
        this.err = String((e && e.message) || e).slice(0, 40);
      }
    },
    wxColor(wx) { return (W5 && W5[wx]) || '#8a7a5e'; },
    goChart() { uni.navigateTo({ url: '/pages/chart/chart' }); },
    /* 以官声换开十章。换之前先问一句——两百官声不是小数目，手滑点掉会心疼。
     * ⚠️ 文案绝不提钱：官声是学出来的（详见 data/true-unlock.js 顶部的红线说明）。 */
    unlock() {
      if (this.unlocked) return;
      if (!this.enough) {
        uni.showToast({ title: this.lockLack, icon: 'none', duration: 2400 });
        return;
      }
      uni.showModal({
        title: '以官声换全本',
        content: TRUE_COPY.confirm(this.cost),
        confirmText: '换',
        cancelText: '再想想',
        success: (r) => {
          if (!r.confirm) return;
          const res = unlockTruesight(this.cost);
          if (!res.ok) { uni.showToast({ title: this.lockLack, icon: 'none', duration: 2400 }); return; }
          // 手动刷新：存储层的解锁态不是响应式的，不等 build()
          this.unlocked = true;
          this.credit = creditTotal();
          this.lack = 0;
          uni.showToast({ title: TRUE_COPY.done(res.paid), icon: 'none', duration: 2400 });
        },
      });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.head { margin: 10rpx 0 22rpx; }
.htitle { display: block; font-size: 40rpx; font-weight: 600; color: #4a3c28; letter-spacing: 6rpx; text-align: center; }
.hsub { display: block; font-size: 22rpx; color: #8a7a5e; text-align: center; margin-top: 8rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 22rpx; }
.sec { font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 6rpx; }
.chsub { display: block; font-size: 20rpx; color: #b0a184; margin-bottom: 14rpx; }
.who { display: flex; align-items: baseline; flex-wrap: wrap; }
.wgz { font-size: 30rpx; color: #4a3c28; letter-spacing: 2rpx; font-weight: 600; }
.wmeta { font-size: 22rpx; color: #8a7a5e; margin-left: 16rpx; }
.emptyc { display: flex; align-items: center; justify-content: space-between; font-size: 24rpx; color: #8a7a5e; }
.lk { color: #b4552d; border-bottom: 1rpx dashed #b4552d; }
.err { display: block; font-size: 22rpx; color: #b4552d; margin-top: 10rpx; }
.bigz { font-size: 34rpx; color: #4a3c28; letter-spacing: 4rpx; font-weight: 600; text-align: center; margin: 6rpx 0 12rpx; }
.metarow { display: flex; flex-wrap: wrap; gap: 10rpx; justify-content: center; margin-bottom: 14rpx; }
.mtag { font-size: 21rpx; color: #fff; background: #8a4a26; padding: 4rpx 14rpx; border-radius: 16rpx; }
.mtag.tag2 { background: #a5947a; }
.row { display: flex; align-items: flex-start; margin-bottom: 12rpx; }
.rtag { font-size: 22rpx; color: #fff; background: #8a4a26; padding: 4rpx 12rpx; border-radius: 16rpx; margin-right: 12rpx; flex-shrink: 0; }
.rtag.ok { background: #4a7c3f; }
.rtag.warn { background: #a2701f; }
.rtxt { font-size: 23rpx; color: #5c503e; line-height: 1.7; flex: 1; }
.rtxt.block { display: block; margin-bottom: 12rpx; }
.tags { display: flex; flex-wrap: wrap; gap: 10rpx; }
.tag { font-size: 22rpx; color: #fff; padding: 6rpx 14rpx; border-radius: 18rpx; }
.tag2 { background: #a5947a; }
.tag3 { background: #8c8c94; }
.note { display: block; font-size: 21rpx; color: #a5947a; margin-top: 12rpx; line-height: 1.7; }
.fiverow { display: flex; justify-content: space-between; margin-bottom: 16rpx; }
.fcell { display: flex; flex-direction: column; align-items: center; gap: 6rpx; }
.fwx { font-size: 22rpx; color: #fff; padding: 6rpx 16rpx; border-radius: 14rpx; }
.fnum { font-size: 24rpx; color: #4a3c28; }
.pertop { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8rpx; }
.pertag { font-size: 27rpx; color: #8a4a26; font-weight: 600; letter-spacing: 2rpx; }
.percore { display: block; font-size: 23rpx; color: #5c503e; line-height: 1.7; margin-bottom: 10rpx; }
.quote { margin: 10rpx 0 14rpx; padding: 12rpx 16rpx; background: #f6efe0; border-radius: 12rpx; }
.qw { display: block; font-size: 22rpx; color: #6b5a3a; line-height: 1.8; }
.qs { display: block; font-size: 19rpx; color: #a5947a; margin-top: 6rpx; }
.fam { margin-bottom: 16rpx; }
.famtop { display: flex; align-items: center; margin-bottom: 6rpx; }
.wgt { font-size: 20rpx; color: #a5947a; margin-left: 12rpx; }
.dyn { display: block; font-size: 24rpx; color: #4a3c28; margin-bottom: 12rpx; }
.step { padding: 12rpx 0; border-top: 1rpx dashed #e2d3b4; }
.step.on { background: #f6efe0; border-radius: 10rpx; padding: 12rpx; }
.steptop { display: flex; align-items: center; margin-bottom: 6rpx; }
.stepgz { font-size: 24rpx; color: #4a3c28; font-weight: 600; }
.stepage { font-size: 20rpx; color: #8a7a5e; margin-left: 14rpx; }
.steptone { font-size: 20rpx; color: #a5947a; margin-left: auto; }
.shaitem { margin-bottom: 18rpx; }
.shaitemtop { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6rpx; }
.summary { display: block; font-size: 24rpx; color: #4a3c28; line-height: 1.8; margin-top: 10rpx; }
.lock { text-align: center; }
.lockic { font-size: 44rpx; }
.lockt { font-size: 30rpx; font-weight: 600; color: #4a3c28; margin: 10rpx 0 12rpx; }
.locks { font-size: 23rpx; color: #7c7059; line-height: 1.7; margin-bottom: 18rpx; }
.btn { text-align: center; padding: 20rpx 0; border-radius: 14rpx; font-size: 28rpx; letter-spacing: 4rpx; }
.btn.unlock { background: #8a4a26; color: #fff; }
.locklack { display: block; font-size: 21rpx; color: #b4552d; margin-top: 14rpx; line-height: 1.6; }
.lockhave { display: block; font-size: 21rpx; color: #a5947a; margin-top: 14rpx; }
.opened { text-align: center; }
.opt { font-size: 22rpx; color: #4a7c3f; letter-spacing: 2rpx; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 12rpx; line-height: 1.6; }
.mini.bottom { margin-top: 20rpx; }
</style>
