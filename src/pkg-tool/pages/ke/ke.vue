<template>
  <!-- 大六壬 · 起一课（2026-10-01 上线）
       只陈列课式：天地盘、四课、三传、课体、天将，以及「这一课怎么排出来的」。
       不判事、不承诺结果 —— 与今日一课（小六壬）同一条规矩。
       分端口径：H5 放开；小程序端整块不渲染（条件编译），与今日一课一致。
       ⚠️ 2026-10-04 阿达：整块用 template 条件编译切掉，不只是 v-if="show"。
          v-if 只挡渲染，「照案起课」等字面量照样躺在 ke.wxml 里，拆包看得见。 -->
  <!-- #ifdef H5 -->
  <view v-if="show" class="wrap">
    <view v-if="!view" class="card empty">
      <text class="ct">这一课起不出来</text>
      <text class="bai">{{ why || '换个日子或时辰再来。' }}</text>
    </view>

    <block v-if="view">
      <!-- 抬头：日柱 · 月将 · 占时 -->
      <view class="khead">
        <view class="kh-l">
          <text class="kh-gz">{{ view.head.ganZhi }}日</text>
          <text class="kh-s">{{ view.head.dateStr }} · {{ view.head.shichen }}</text>
        </view>
        <view class="kh-r">
          <text class="kh-yj">{{ view.head.yueJiang }}</text>
          <text class="kh-s">真太阳时 {{ view.head.tstStr }}</text>
        </view>
      </view>
      <!-- 照案起课时换成案面说明，别让「今日」的日期串误导人 -->
      <text v-if="lock" class="kh-note">照第 {{ lock.no }} 案起课：日干支 {{ lock.gan }}{{ lock.zhi }}、月将 {{ lock.yj }}、占时 {{ lock.zs }} 依案锁定。改时辰月将可随手试试。</text>
      <text v-else class="kh-note">{{ guide }}</text>

      <!-- 今日次数（进页计一次；页面里调把手不再计） -->
      <view class="qbar">
        <text class="qb-t">{{ quotaWord }}</text>
        <text class="qb-s">官声 {{ credit }}</text>
      </view>
      <view v-if="blocked" class="card stop">
        <text class="st-t">今日起满了</text>
        <text class="st-s">{{ stopWord }}</text>
        <view v-if="canPay" class="btn pay" @tap="payOnce">{{ payBtn }}</view>
      </view>

      <!-- 三传 -->
      <view class="card">
        <text class="ct">三 传</text>
        <view v-if="view.chuan" class="crow">
          <view v-for="c in view.chuan.items" :key="c.pos" class="ccell">
            <text class="cc-pos">{{ c.pos }}</text>
            <text class="cc-zhi">{{ c.zhi }}</text>
            <text class="cc-yj">{{ c.yueName }}</text>
            <text class="cc-j">乘{{ c.jiang }}</text>
            <text class="cc-bai">{{ c.jiangBai }}</text>
          </view>
        </view>
        <text v-else class="bai">九宗门皆不合，这一课历象不妄取 —— 换个时辰或日子再来。</text>
        <view v-if="view.chuan" class="kt">
          <text class="kt-n">课体「{{ view.keTi.name }}」</text>
          <text class="kt-yi">{{ view.keTi.yi }}</text>
          <text v-if="view.keTi.extra" class="kt-x">{{ view.keTi.extra }}</text>
        </view>
      </view>

      <!-- 四课 -->
      <view class="card">
        <text class="ct">四 课</text>
        <view v-for="k in view.siKe" :key="k.i" class="sk">
          <text class="sk-n">{{ k.name }}</text>
          <text class="sk-s">{{ k.shang }}</text>
          <text class="sk-b">加{{ k.ben }}</text>
          <text class="sk-j">{{ k.jiang }}</text>
          <text v-if="k.keTag" class="sk-k">{{ k.keTag }}</text>
          <text v-if="k.chong" class="sk-c">重复课</text>
        </view>
      </view>

      <!-- 天地盘 -->
      <view class="card">
        <text class="ct">天 地 盘</text>
        <text class="csub">上为天盘所乘之将，中为天盘，下为地盘；贵人加{{ view.tianJiang.gui }}（{{ view.tianJiang.shun ? '顺' : '逆' }}行 · {{ view.tianJiang.dayNight }}贵）</text>
        <view class="pgrid">
          <view v-for="p in view.pan" :key="p.di" class="pc">
            <text class="pc-j">{{ p.jiang }}</text>
            <text class="pc-t">{{ p.tian }}</text>
            <text class="pc-d">{{ p.di }}</text>
          </view>
        </view>
      </view>

      <!-- 白话 -->
      <view class="card">
        <text class="ct">这一课怎么来的</text>
        <text class="bai">{{ view.bai }}</text>
      </view>

      <!-- 演课六步 -->
      <view class="card">
        <text class="ct">演 课 六 步</text>
        <view v-for="(s, i) in view.steps" :key="i" class="st">
          <text class="stn">{{ i + 1 }}</text>
          <text class="stt">{{ s }}</text>
        </view>
      </view>

      <!-- 古诀与溯源 -->
      <view v-if="view.keTi.jue" class="card">
        <text class="ct">古 诀</text>
        <text class="jue">{{ view.keTi.jue }}</text>
        <text class="src">{{ view.keTi.src }}</text>
      </view>
    </block>

    <!-- 改课的把手 -->
    <view v-if="view && !lock" class="ops">
      <view class="op" @tap="shiftDay(-1)">‹ 前一日</view>
      <view class="op" @tap="shiftDay(1)">后一日 ›</view>
      <view class="op" @tap="reset">回到此刻</view>
    </view>

    <view v-if="view" class="card">
      <text class="ct">改 时 辰</text>
      <view class="zgrid">
        <view
          v-for="(z, i) in zhis" :key="z"
          class="zc" :class="{ on: hourIdx === i }"
          @tap="setHour(i)"
        >{{ z }}</view>
      </view>
      <text class="csub">不点则按真太阳时自动落时辰；点了就以这一时辰为准。</text>
    </view>

    <view v-if="view" class="card">
      <text class="ct">改 月 将</text>
      <view class="zgrid">
        <view
          v-for="(z, i) in zhis" :key="z"
          class="zc" :class="{ on: yjIdx === i }"
          @tap="setYueJiang(i)"
        >{{ z }}</view>
      </view>
      <text class="csub">默认按中气过宫自动定（{{ view.head.zhong }}后 → {{ view.head.yueJiang }}）。手动改将，是给学课的人对着古案用。</text>
    </view>

    <text v-if="view" class="disc">{{ view.disclaimer }}</text>
    <text v-if="view" class="src">{{ view.src }}</text>
    <view class="btn ghost" @tap="goNext">{{ lock ? '回 案 卷' : '去 六 壬 堂' }}</view>
  </view>

  <!-- #endif -->

  <!-- 小程序端：与今日一课同一口径，这一块先在掌上版收着。
       ⚠️ 这里写 v-if="!show" 而不是 v-else：MP 端上面的块被整块切掉，
          落单的 v-else 没有 v-if 配对，小程序编译器会报错。 -->
  <view v-if="!show" class="wrap">
    <view class="card">
      <text class="ct">{{ keDaLabel }}</text>
      <text class="bai">{{ keHoldDa }}</text>
    </view>
    <view class="btn ghost" @tap="back">回 书 院</view>
  </view>
</template>

<script>
import { daKeView } from '../../../logic/liuren-da-view.js';
import { DA_GUIDE } from '../../../data/liuren-da-copy.js';
import { courseLng } from '../../../store/course.js';
import { C_LIUREN } from '../../../data/course-ids.js';
import { ZHI, ZHI_IDX } from '../../../data/liuren-da-base.js';
import { KE_COPY, KE_COST } from '../../../logic/ke-quota.js';
import { keTake, creditTotal } from '../../../store/progress.js';
// 2026-10-04 阿达：课式页的三处对外文案一律取分端常量，不在这里写死
// （写死的话，即使 template 整块按端切掉，JS 里的字面量仍会进包）。
import { KE_LABEL_DA, KE_HOLD_DA, KE_TOAST } from '../../../data/copy-mode.js';

// 起课属课式展示，小程序端不上（H5 才渲染）。条件编译注释对 JS 生效。
let show = false;
// #ifdef H5
show = true;
// #endif

export default {
  data() {
    return {
      show,
      view: null,
      why: '',
      guide: DA_GUIDE,
      // 掌上版兜底卡（MP 端真会渲染，故走中性词）
      keDaLabel: KE_LABEL_DA,
      keHoldDa: KE_HOLD_DA,
      zhis: ZHI,
      d: new Date(),     // 起课的日子（时分沿用进入页面那一刻）
      baseH: 0,
      baseM: 0,
      hourIdx: -1,       // -1 = 按真太阳时自动
      yjIdx: -1,         // -1 = 按中气自动定月将
      lock: null,        // 照案起课：{ no, gan, zhi, yj, zs }，来自案卷阁
      // 今日次数（2026-10-02）：大六壬只在**进页**计一次——
      // 页面里翻日子、换时辰、换月将调的还是同一课，一翻就扣次数会把人赶走。
      credit: 0,
      blocked: false,
      canPay: false,
      quotaWord: '',
      stopWord: '',
      payBtn: KE_COPY.payBtn(KE_COST),
    };
  },
  onLoad(q) {
    // 起课属课式展示，小程序端不开放。若被路径直达/分享深链带进来，温和退回府邸，
    // 绝不留白屏——空白页是提审驳回的常见理由。
    if (!this.show) {
      uni.showToast({ title: KE_TOAST, icon: 'none', duration: 2000 });
      setTimeout(() => { uni.reLaunch({ url: '/pages/home/home' }); }, 900);
      return;
    }
    const now = new Date();
    this.baseH = now.getHours();
    this.baseM = now.getMinutes();
    this.d = now;
    // 照案起课（案卷阁跳来）：日干支 / 月将 / 占时按案锁定，排出来的就是邵公那一课
    const o = q || {};
    if (o.from === 'case' && o.gan && o.zhi) {
      this.lock = { no: o.no || '', gan: o.gan, zhi: o.zhi, yj: o.yj || '', zs: o.zs || '' };
      this.yjIdx = o.yj && ZHI_IDX[o.yj] !== undefined ? ZHI_IDX[o.yj] : -1;
      this.hourIdx = o.zs && ZHI_IDX[o.zs] !== undefined ? ZHI_IDX[o.zs] : -1;
    }
    this.take();
    if (!this.blocked) this.refresh();
  },
  methods: {
    /* 进页计一次。调把手（shiftDay / setHour / setYueJiang / reset）不经过这里。 */
    take(pay) {
      const r = keTake('da', pay);
      this.credit = creditTotal();
      this.quotaWord = r.q.left > 0 ? KE_COPY.left(r.q.left) : '今日免费次数已用完';
      this.blocked = !r.ok;
      /* 同小六壬页：差多少按官声余额算，不能只信 r.lack（不带 pay 时它恒为 0） */
      const lack = Math.max(0, KE_COST - this.credit);
      this.canPay = !r.ok && lack === 0;
      this.stopWord = lack > 0 ? KE_COPY.lack(lack) : KE_COPY.used;
      if (!r.ok) {
        uni.showToast({ title: this.stopWord, icon: 'none', duration: 2400 });
        return false;
      }
      if (r.paid > 0) uni.showToast({ title: KE_COPY.paid(r.paid), icon: 'none', duration: 2000 });
      return true;
    },
    payOnce() {
      if (!this.take(true)) return;
      this.refresh();
    },
    refresh() {
      if (!this.show) return;
      const y = this.d.getFullYear();
      const mo = this.d.getMonth();
      const da = this.d.getDate();
      const date = new Date(y, mo, da, this.baseH, this.baseM, 0, 0);
      const opt = { date, lng: courseLng() };
      // 照案起课：日干支压过「今天」的干支（月将与占时由下面两个把手给）
      if (this.lock) { opt.gan = this.lock.gan; opt.zhi = this.lock.zhi; }
      if (this.hourIdx >= 0) opt.zhanShi = this.hourIdx;
      if (this.yjIdx >= 0) opt.yueJiang = this.yjIdx;
      try {
        const v = daKeView(opt);
        if (!v.ok) {
          this.view = null;
          this.why = v.why;
          return;
        }
        this.view = v;
        this.why = '';
      } catch (e) {
        // 绝不许抛：拿不到就整块降级，页面不许白屏
        this.view = null;
        this.why = '这一课起不出来，换个日子或时辰再来。';
      }
    },
    shiftDay(n) {
      const t = new Date(this.d.getTime());
      t.setDate(t.getDate() + n);
      this.d = t;
      this.refresh();
    },
    reset() {
      const now = new Date();
      this.baseH = now.getHours();
      this.baseM = now.getMinutes();
      this.d = now;
      this.hourIdx = -1;
      this.yjIdx = -1;
      this.refresh();
    },
    setHour(i) {
      this.hourIdx = this.hourIdx === i ? -1 : i;
      this.refresh();
    },
    setYueJiang(i) {
      this.yjIdx = this.yjIdx === i ? -1 : i;
      this.refresh();
    },
    goCourse() {
      uni.navigateTo({ url: '/pkg-school/pages/school/school?course=' + C_LIUREN });
    },
    back() {
      uni.navigateBack();
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.card { background: #fffdf6; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 20rpx 22rpx; margin-bottom: 16rpx; }
.ct { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; }
.csub { display: block; font-size: 20rpx; color: #a08a5c; line-height: 1.6; margin-bottom: 10rpx; }
.bai { display: block; font-size: 24rpx; color: #4a3a1c; line-height: 1.9; }
.empty { text-align: center; }

.khead { display: flex; align-items: center; justify-content: space-between;
  background: #fff8e8; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 18rpx 22rpx; }
.kh-l { flex: 1; }
.kh-r { text-align: right; }
.kh-gz { display: block; font-size: 40rpx; font-weight: 600; color: #a4561c; }
.kh-yj { display: block; font-size: 28rpx; font-weight: 600; color: #8a4a26; }
.kh-s { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 4rpx; }
.kh-note { display: block; font-size: 21rpx; color: #8a7a5e; line-height: 1.8; margin: 14rpx 4rpx 18rpx; }

.crow { display: flex; }
.ccell { flex: 1; text-align: center; padding: 14rpx 4rpx; border: 1rpx solid #e6d9bd; border-radius: 10rpx;
  margin-right: 10rpx; background: #fff; }
.ccell:last-child { margin-right: 0; }
.cc-pos { display: block; font-size: 19rpx; color: #a08a5c; }
.cc-zhi { display: block; font-size: 46rpx; font-weight: 600; color: #a4561c; line-height: 1.3; }
.cc-yj { display: block; font-size: 19rpx; color: #8a6f3c; }
.cc-j { display: block; font-size: 21rpx; color: #6b5630; margin-top: 4rpx; }
.cc-bai { display: block; font-size: 18rpx; color: #a08a5c; line-height: 1.6; margin-top: 4rpx; }
.kt { margin-top: 14rpx; border-top: 1rpx dashed #e2d3b4; padding-top: 12rpx; }
.kt-n { display: block; font-size: 25rpx; font-weight: 600; color: #8a4a26; }
.kt-yi { display: block; font-size: 22rpx; color: #5c4a26; line-height: 1.8; margin-top: 6rpx; }
.kt-x { display: block; font-size: 21rpx; color: #8a6f3c; line-height: 1.8; margin-top: 6rpx; }

.sk { display: flex; align-items: center; padding: 10rpx 0; border-top: 1rpx dashed #e6d6b4; }
.sk:first-child { border-top: none; }
.sk-n { flex: 0 0 70rpx; font-size: 21rpx; color: #a08a5c; }
.sk-s { flex: 0 0 60rpx; font-size: 34rpx; font-weight: 600; color: #a4561c; }
.sk-b { flex: 0 0 90rpx; font-size: 22rpx; color: #6b5630; }
.sk-j { flex: 1; font-size: 21rpx; color: #8a6f3c; }
.sk-k { flex: 0 0 auto; font-size: 19rpx; color: #b4552d; border: 1rpx solid #d9b98a; border-radius: 6rpx; padding: 2rpx 8rpx; }
.sk-c { flex: 0 0 auto; font-size: 19rpx; color: #a08a5c; margin-left: 6rpx; }

.pgrid { display: flex; flex-wrap: wrap; }
.pc { width: calc(16.66% - 8rpx); margin: 0 4rpx 8rpx; text-align: center; padding: 8rpx 0;
  border: 1rpx solid #e6d9bd; border-radius: 8rpx; background: #fff; box-sizing: border-box; }
.pc-j { display: block; font-size: 17rpx; color: #a08a5c; }
.pc-t { display: block; font-size: 30rpx; font-weight: 600; color: #8a4a26; line-height: 1.4; }
.pc-d { display: block; font-size: 18rpx; color: #b0a184; }

.st { display: flex; align-items: flex-start; padding: 8rpx 0; border-top: 1rpx dashed #e6d6b4; }
.st:first-child { border-top: none; }
.stn { flex: 0 0 34rpx; height: 34rpx; line-height: 34rpx; text-align: center; border-radius: 50%;
  background: #8a4a26; color: #fff; font-size: 19rpx; margin-top: 4rpx; }
.stt { flex: 1; font-size: 22rpx; color: #5c4a26; line-height: 1.8; margin-left: 10rpx; }

.jue { display: block; font-size: 23rpx; color: #4a3a1c; line-height: 2; letter-spacing: 1rpx; }
.src { display: block; font-size: 19rpx; color: #a08a5c; line-height: 1.8; margin-top: 10rpx; }
.disc { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.8; margin: 6rpx 4rpx; }

.ops { display: flex; margin-bottom: 16rpx; }
.op { flex: 1; text-align: center; padding: 16rpx 0; font-size: 23rpx; color: #8a4a26;
  border: 1rpx solid #c9b48a; border-radius: 10rpx; background: #fff; margin-right: 12rpx; }
.op:last-child { margin-right: 0; }

.zgrid { display: flex; flex-wrap: wrap; }
.zc { width: calc(16.66% - 8rpx); margin: 0 4rpx 8rpx; text-align: center; padding: 12rpx 0;
  border: 1rpx solid #e6d9bd; border-radius: 8rpx; background: #fff; font-size: 24rpx; color: #6b5630; box-sizing: border-box; }
.zc.on { background: #8a4a26; border-color: #8a4a26; color: #fff8ea; }

.btn { text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 6rpx; margin-top: 8rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }

/* 今日次数条 + 用完之后的说明卡（2026-10-02） */
.qbar { display: flex; align-items: baseline; justify-content: space-between; padding: 10rpx 14rpx;
  background: #f7efdd; border: 1rpx solid #ead9b8; border-radius: 12rpx; margin-bottom: 16rpx; }
.qb-t { font-size: 21rpx; color: #8a4a26; }
.qb-s { font-size: 21rpx; color: #a5947a; }
.card.stop { text-align: center; }
.st-t { display: block; font-size: 30rpx; font-weight: 600; color: #4a3c28; letter-spacing: 4rpx; margin-bottom: 10rpx; }
.st-s { display: block; font-size: 22rpx; color: #7c7059; line-height: 1.7; }
.btn.pay { background: #8a4a26; color: #fff8ea; border: 1rpx solid #8a4a26; margin-top: 16rpx; letter-spacing: 2rpx; }
</style>
