<template>
  <!-- 小六壬 · 起课（2026-10-01 建页，与「观象」下的入口配套）
       两条起法：① 正统 —— 农历月、日、真太阳时时辰，自大安顺数三遍落宫；
                 ② 变通 —— 心里想着事，随手报三个数，同样顺数三遍（非正统，须标注）。
       只说落宫与取象，不判结果 —— 与大六壬起一课、今日一课同一条规矩。
       分端口径：小程序端整块不渲染（H5 放开、小程序克制），与今日一课一致。 -->
  <view v-if="show" class="wrap">
    <!-- 抬头 -->
    <view class="khead">
      <view class="kh-l">
        <text class="kh-z">{{ zhiStr }}时</text>
        <text class="kh-s">{{ lunarStr }} · 真太阳时 {{ tstStr }}</text>
      </view>
      <view class="kh-r">
        <text class="kh-y">{{ dateStr }}</text>
        <text class="kh-s">钟表 {{ clockStr }}</text>
      </view>
    </view>
    <text class="kh-note">{{ guide }}</text>

    <block v-if="cur">
      <!-- 落宫 -->
      <view class="card godcard">
        <text class="ct">{{ cur.biantong ? '变通取数 · 落宫' : '正统课 · 落宫' }}</text>
        <view class="grow">
          <image v-if="godImg(cur.name)" class="gimg" :src="godImg(cur.name)" mode="aspectFit" />
          <text class="gname">{{ cur.name }}</text>
        </view>
        <text class="gmeta">{{ cur.god.wx }}行 · {{ cur.god.pos }} · {{ cur.god.jiang }} · 意象「{{ cur.god.xiang }}」</text>
        <text class="gduan">{{ cur.god.duan }}</text>
        <text class="gbai">{{ cur.god.bai }}</text>
        <text class="gyi">{{ cur.god.yi }}</text>
        <text class="gnum">应数 {{ cur.god.nums.join(' / ') }}</text>
      </view>

      <!-- 三步演算 -->
      <view class="card">
        <text class="ct">三 步 演 算</text>
        <view v-for="s in cur.steps" :key="s.i" class="st">
          <text class="stn">{{ s.i }}</text>
          <text class="stt">{{ s.from }} → {{ s.to }}（{{ s.note }}）</text>
        </view>
      </view>

      <!-- 变通取数 -->
      <view class="card">
        <text class="ct">随 手 报 三 个 数</text>
        <text class="csub">起课之前，心里先想着想问的那件事——想清楚了，再随手上头写下三个数字。数由心生，想到哪写到哪，不必斟酌大小。</text>
        <view class="inputs">
          <input class="in" type="number" v-model="n1" placeholder="一" />
          <input class="in" type="number" v-model="n2" placeholder="二" />
          <input class="in" type="number" v-model="n3" placeholder="三" />
          <view class="go" @tap="qiByNum">起一课</view>
        </view>
        <text v-if="bt" class="btnote">这是变通取数法，非正统起法。</text>
        <text v-if="bt" class="backz" @tap="backToZheng">回到正统课</text>
      </view>

      <text class="src">{{ cur.src }}</text>
      <text class="disc">{{ cur.disclaimer }}</text>
    </block>

    <view v-else class="card">
      <text class="ct">这一课起不出来</text>
      <text class="bai">拿不到此刻的农历或时辰，换个时间再来。</text>
    </view>

    <view class="btn ghost" @tap="goCourse">去 学 小 六 壬</view>
  </view>

  <!-- 小程序端：与今日一课同一口径，这一块先在掌上版收着 -->
  <view v-else class="wrap">
    <view class="card">
      <text class="ct">小六壬 · 起课</text>
      <text class="bai">起课这一块，掌上版先收着。要起课，请用网页版历象。</text>
    </view>
    <view class="btn ghost" @tap="back">回 府 邸</view>
  </view>
</template>

<script>
import { qiKeBySolar, qiKeByNums } from '../../../logic/liuren.js';
import { solarTst, shichenAt, lunarToday, pad2 } from '../../../logic/course-clock.js';
import { courseLng } from '../../../store/course.js';
// 六神图 165 KB 为 base64 内嵌，小程序端整块不渲染起课，静态 import 照样会被打进主包。
// 这里用条件编译掐断：H5 才引入，小程序端换成空实现，主包直接省下 165 KB。
// #ifdef H5
import { godImg } from '../../../data/liuren-gods-img.js';
// #endif
// #ifndef H5
const godImg = () => '';
// #endif
import { C_LIUREN } from '../../../data/course-ids.js';

// 起课属课式展示，小程序端不上（H5 才渲染）。条件编译注释对 JS 生效。
let show = false;
// #ifdef H5
show = true;
// #endif

export default {
  data() {
    return {
      show,
      ke: null,   // 正统课
      bt: null,   // 变通取数课
      cur: null,  // 当前看着的那一课
      lunarStr: '',
      zhiStr: '子',
      tstStr: '--:--',
      clockStr: '--:--',
      dateStr: '',
      n1: '', n2: '', n3: '',
      guide: '起课之前，先把心里那件事想清楚。数由心生——你想着什么，读这一课时就往哪一处去对照。',
    };
  },
  onLoad() {
    // 起课属课式展示，小程序端不开放。若被路径直达/分享深链带进来，温和退回府邸，
    // 绝不留白屏——空白页是提审驳回的常见理由。
    if (!this.show) {
      uni.showToast({ title: '起课请在网页端使用', icon: 'none', duration: 2000 });
      setTimeout(() => { uni.reLaunch({ url: '/pages/home/home' }); }, 900);
      return;
    }
    this.refresh();
  },
  methods: {
    godImg,
    refresh() {
      if (!this.show) return;
      const now = new Date();
      const lng = courseLng();
      const tst = solarTst(now, lng);
      const sc = shichenAt(tst.hour);
      const lt = lunarToday(now);
      this.lunarStr = lt ? lt.mCn + '月' + lt.dCn : '';
      this.zhiStr = sc.zhi;
      this.tstStr = tst.str;
      this.clockStr = tst.clockStr;
      this.dateStr = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
      try {
        this.ke = qiKeBySolar(
          now.getFullYear(), now.getMonth() + 1, now.getDate(),
          now.getHours() + ':' + pad2(now.getMinutes()), lng,
        );
      } catch (e) {
        this.ke = null; // 拿不到就降级，绝不抛
      }
      this.bt = null;
      this.cur = this.ke;
    },
    qiByNum() {
      const r = qiKeByNums(this.n1 || 1, this.n2 || 1, this.n3 || 1);
      this.bt = r;
      this.cur = r;
    },
    backToZheng() {
      this.bt = null;
      this.cur = this.ke;
      this.n1 = ''; this.n2 = ''; this.n3 = '';
    },
    goCourse() {
      uni.navigateTo({ url: '/pkg-school/pages/school/school?course=' + C_LIUREN });
    },
    back() {
      // 「回府邸」语义优先：上一页是府邸才 smooth 返回，否则（深链直达/从别的页绕进来）一律 reLaunch 回府邸
      const pages = getCurrentPages();
      const prev = pages.length > 1 ? pages[pages.length - 2] : null;
      if (prev && prev.route && prev.route.indexOf('pages/home/home') >= 0) uni.navigateBack();
      else uni.reLaunch({ url: '/pages/home/home' });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.card { background: #fffdf6; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 20rpx 22rpx; margin-bottom: 16rpx; }
.ct { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; }
.csub { display: block; font-size: 20rpx; color: #a08a5c; line-height: 1.7; }
.bai { display: block; font-size: 24rpx; color: #4a3a1c; line-height: 1.9; }

.khead { display: flex; align-items: center; justify-content: space-between;
  background: #fff8e8; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 18rpx 22rpx; }
.kh-l { flex: 1; }
.kh-r { text-align: right; }
.kh-z { display: block; font-size: 40rpx; font-weight: 600; color: #a4561c; }
.kh-y { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; }
.kh-s { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 4rpx; }
.kh-note { display: block; font-size: 21rpx; color: #8a7a5e; line-height: 1.8; margin: 14rpx 4rpx 18rpx; }

.godcard { text-align: center; }
.grow { display: flex; align-items: center; justify-content: center; margin-top: 6rpx; }
.gimg { width: 108rpx; height: 108rpx; margin-right: 20rpx; flex-shrink: 0; }
.gname { font-size: 56rpx; font-weight: 600; color: #a4561c; }
.gmeta { display: block; font-size: 21rpx; color: #8a6f3c; margin-top: 8rpx; }
.gduan { display: block; font-size: 26rpx; color: #3d2f14; margin-top: 12rpx; }
.gbai { display: block; font-size: 24rpx; color: #6b5630; line-height: 1.8; margin-top: 8rpx; }
.gyi { display: block; font-size: 22rpx; color: #8a744a; line-height: 1.8; margin-top: 10rpx;
  background: #f6f1e2; border-radius: 10rpx; padding: 12rpx 14rpx; text-align: left; }
.gnum { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 10rpx; }

.st { display: flex; align-items: center; padding: 8rpx 0; border-top: 1rpx dashed #e6d6b4; }
.st:first-child { border-top: none; }
.stn { flex: 0 0 34rpx; height: 34rpx; line-height: 34rpx; text-align: center; border-radius: 50%;
  background: #8a4a26; color: #fff; font-size: 19rpx; }
.stt { flex: 1; font-size: 22rpx; color: #5c4a26; line-height: 1.8; margin-left: 10rpx; }

.inputs { display: flex; align-items: center; margin-top: 14rpx; }
.in { width: 96rpx; height: 62rpx; border: 1rpx solid rgba(120, 100, 60, 0.3); border-radius: 10rpx;
  background: #fff; text-align: center; font-size: 26rpx; color: #3d2f14; margin-right: 12rpx; }
.go { padding: 14rpx 22rpx; border-radius: 10rpx; background: #c8863a; color: #fff; font-size: 26rpx; }
.btnote { display: block; font-size: 20rpx; color: #a4561c; margin-top: 12rpx; }
.backz { display: block; font-size: 22rpx; color: #a4561c; margin-top: 10rpx; text-align: right; }

.src { display: block; font-size: 19rpx; color: #a08a5c; line-height: 1.8; margin: 6rpx 4rpx; }
.disc { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.8; margin: 4rpx 4rpx 10rpx; }

.btn { text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 6rpx; margin-top: 8rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }
</style>
