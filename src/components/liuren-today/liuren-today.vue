<template>
  <!-- 今日一课 · 小六壬（2026-10-01 挂进日课）
       只作「此刻这一课」的课式陈列：按此刻的农历月日与真太阳时时辰顺数三步落宫，
       展示该宫的意象与节奏。不问事、不断事、不承诺结果 —— 与课程侧同一口径。
       小程序端整块不渲染（条件编译），仅 H5 展示。 -->
  <view v-if="show && ke" class="ccard lrt" @tap="openCard">
    <view class="lrt-top">
      <text class="lrt-l">今日一课 · 小六壬</text>
      <text class="lrt-r">{{ zhiStr }}时 ›</text>
    </view>
    <view class="lrt-mid">
      <image v-if="godImg(ke.name)" class="lrt-img" :src="godImg(ke.name)" mode="aspectFit" />
      <text class="lrt-god">{{ ke.name }}</text>
      <view class="lrt-meta">
        <text class="lrt-w">{{ ke.god.wx }}行 · {{ ke.god.pos }} · {{ ke.god.jiang }}</text>
        <text class="lrt-x">「{{ ke.god.xiang }}」</text>
      </view>
    </view>
    <text class="lrt-bai">{{ ke.god.bai }}</text>
  </view>

  <!-- 详情：三步落宫 / 宜忌 / 变通取数 / 溯源与声明 -->
  <view v-if="show && open && cur" class="mask" @tap="closeCard">
    <view class="lrcard" @tap.stop>
      <text class="lc-t">今日一课 · 小六壬</text>
      <text class="lc-sub">{{ lunarStr }} · {{ zhiStr }}时 · 真太阳时 {{ tstStr }}</text>

      <view class="lc-god">
        <image v-if="godImg(cur.name)" class="lc-img" :src="godImg(cur.name)" mode="aspectFit" />
        <text class="lc-n">{{ cur.name }}</text>
        <text class="lc-w">{{ cur.god.wx }}行 · {{ cur.god.pos }} · {{ cur.god.jiang }}</text>
      </view>
      <text class="lc-duan">{{ cur.god.duan }}</text>
      <text class="lc-bai">{{ cur.god.bai }}</text>
      <text class="lc-yi">{{ cur.god.yi }}</text>

      <view class="lc-steps">
        <view v-for="s in cur.steps" :key="s.i" class="lc-s">
          <text class="lc-sn">{{ s.i }}</text>
          <text class="lc-st">{{ s.from }} → {{ s.to }}（{{ s.note }}）</text>
        </view>
      </view>
      <text class="lc-num">应数 {{ cur.god.nums.join(' / ') }} · 意象「{{ cur.god.xiang }}」</text>
      <text v-if="cur.biantong" class="lc-bt">这是变通取数法，非正统起法。</text>

      <view class="lc-form">
        <text class="lc-ft">随手报三个数（变通法）</text>
        <text class="lc-hint">起课之前，心里先想着想问的那件事——想清楚了，再随手上头写下三个数字。数由心生，想到哪写到哪，不必斟酌大小。</text>
        <view class="lc-inputs">
          <input class="lc-in" type="number" v-model="n1" placeholder="一" />
          <input class="lc-in" type="number" v-model="n2" placeholder="二" />
          <input class="lc-in" type="number" v-model="n3" placeholder="三" />
          <view class="lc-go" @tap="qiKeByNum">起一课</view>
        </view>
        <view v-if="bt" class="lc-btcard">
          <view class="lc-btrow">
            <image v-if="godImg(bt.name)" class="lc-btimg" :src="godImg(bt.name)" mode="aspectFit" />
            <text class="lc-btt">落「{{ bt.name }}」 · {{ bt.god.jiang }}（{{ bt.god.wx }}行 · {{ bt.god.pos }}）</text>
          </view>
          <text class="lc-btbai">{{ bt.god.bai }}</text>
          <text class="lc-btyi">{{ bt.god.yi }}</text>
          <view class="lc-steps lc-steps-bt">
            <view v-for="s in bt.steps" :key="s.i" class="lc-s">
              <text class="lc-sn">{{ s.i }}</text>
              <text class="lc-st">{{ s.from }} → {{ s.to }}（{{ s.note }}）</text>
            </view>
          </view>
          <text class="lc-btnum">应数 {{ bt.god.nums.join(' / ') }} · 意象「{{ bt.god.xiang }}」</text>
          <text class="lc-btrm">这是随手起的参考一课；念头变了可以另起一回。要细看当下这件事，还是以按此刻时辰起的正统课为准。</text>
        </view>
        <text v-if="bt" class="lc-btx" @tap="backToZheng">回到正统课</text>
      </view>

      <view class="lc-btns">
        <view class="lc-btn ghost" @tap="goCourse">去学这一课</view>
        <view class="lc-btn" @tap="closeCard">收下</view>
      </view>
      <text class="lc-da" @tap="goDaKe">看大六壬的课（天地盘 · 四课 · 三传）›</text>
      <text class="lc-src">{{ cur.src }}</text>
      <text class="lc-disc">{{ cur.disclaimer }}</text>
    </view>
  </view>
</template>

<script>
import { qiKeBySolar, qiKeByNums } from '../../logic/liuren.js';
import { lunarToday, solarTst, shichenAt, pad2 } from '../../logic/course-clock.js';
import { courseLng } from '../../store/course.js';
import { C_LIUREN } from '../../data/course-ids.js';
// 与 kex.vue 同口径：六神图 165 KB 只 H5 端要，小程序端换空实现，免得白占主包。
// #ifdef H5
import { godImg } from '../../data/liuren-gods-img.js';
// #endif
// #ifndef H5
const godImg = () => '';
// #endif

// 起课结果属课式展示，小程序端不上（H5 才渲染）。条件编译注释对 JS 生效。
let show = false;
// #ifdef H5
show = true;
// #endif

export default {
  name: 'liuren-today',
  data() {
    return {
      show: show,
      open: false,
      ke: null,   // 正统课（此刻农历月日 + 真太阳时时辰）
      bt: null,   // 变通取数法的结果
      cur: null,  // 弹层里正在看的那一课
      lunarStr: '',
      zhiStr: '子',
      tstStr: '--:--',
      n1: '', n2: '', n3: '',
    };
  },
  mounted() {
    this.refresh();
  },
  methods: {
    godImg,
    /** 由父组件（日课面板）在刷新时一并调用 */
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
      try {
        this.ke = qiKeBySolar(
          now.getFullYear(), now.getMonth() + 1, now.getDate(),
          now.getHours() + ':' + pad2(now.getMinutes()), lng,
        );
      } catch (e) {
        this.ke = null; // 拿不到农历就整块不显示，绝不抛
      }
      this.bt = null;
      this.cur = this.ke;
    },
    openCard() {
      this.cur = this.bt || this.ke;
      this.open = true;
    },
    closeCard() {
      this.open = false;
    },
    qiKeByNum() {
      const r = qiKeByNums(this.n1 || 1, this.n2 || 1, this.n3 || 1);
      this.bt = r;
      this.cur = r;
    },
    backToZheng() {
      this.bt = null;
      this.cur = this.ke;
      this.n1 = ''; this.n2 = ''; this.n3 = '';
    },
    goDaKe() {
      this.open = false;
      uni.navigateTo({ url: '/pkg-tool/pages/ke/ke' });
    },
    goCourse() {
      this.open = false;
      uni.navigateTo({ url: '/pkg-school/pages/school/school?course=' + C_LIUREN });
    },
  },
};
</script>

<style>
.ccard { background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; }
.lrt { background: #fff8e8; }
.lrt-top { display: flex; align-items: baseline; justify-content: space-between; }
.lrt-l { font-size: 13px; color: #8a4a26; letter-spacing: 2px; }
.lrt-r { font-size: 12px; color: #a08a5c; }
.lrt-mid { display: flex; align-items: center; margin-top: 10px; }
.lrt-img { width: 44px; height: 44px; margin-right: 12px; flex-shrink: 0; }
.lrt-god { font-size: 32px; font-weight: 600; color: #a4561c; margin-right: 14px; }
.lrt-meta { flex: 1; }
.lrt-w { display: block; font-size: 12px; color: #8a6f3c; }
.lrt-x { display: block; font-size: 12px; color: #6b5630; margin-top: 2px; }
.lrt-bai { display: block; font-size: 13px; color: #4a3a1c; line-height: 1.7; margin-top: 10px; }

.mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(40, 30, 10, 0.42);
  display: flex; align-items: center; justify-content: center; z-index: 45; }
.lrcard { width: 86%; max-height: 84vh; overflow-y: auto; background: #fffdf6; border-radius: 14px; padding: 18px; }
.lc-t { font-size: 16px; font-weight: 500; color: #3d2f14; }
.lc-sub { display: block; font-size: 11px; color: #a08a5c; margin-top: 6px; }
.lc-god { margin-top: 14px; text-align: center; }
.lc-img { display: block; width: 72px; height: 72px; margin: 0 auto 6px; }
.lc-n { font-size: 30px; font-weight: 600; color: #a4561c; }
.lc-w { display: block; font-size: 12px; color: #8a6f3c; margin-top: 4px; }
.lc-duan { display: block; font-size: 14px; color: #3d2f14; text-align: center; margin-top: 10px; }
.lc-bai { display: block; font-size: 13px; color: #6b5630; line-height: 1.8; margin-top: 8px; }
.lc-yi { display: block; font-size: 12px; color: #8a6f3c; line-height: 1.8; margin-top: 8px;
  padding: 8px 10px; background: #f6f1e2; border-radius: 8px; }
.lc-steps { margin-top: 12px; border-top: 1px dashed #e2d3b4; padding-top: 10px; }
.lc-s { display: flex; align-items: center; padding: 5px 0; }
.lc-sn { width: 20px; height: 20px; line-height: 20px; text-align: center; border-radius: 50%;
  background: #8a4a26; color: #fff; font-size: 11px; margin-right: 8px; }
.lc-st { font-size: 12px; color: #5c4a26; }
.lc-num { display: block; font-size: 11px; color: #a08a5c; margin-top: 8px; }
.lc-bt { display: block; font-size: 11px; color: #a4561c; margin-top: 6px; }
.lc-form { margin-top: 14px; border-top: 1px dashed #e2d3b4; padding-top: 12px; }
.lc-ft { font-size: 12px; color: #8a6f3c; }
.lc-hint { display: block; font-size: 11px; color: #a08a5c; line-height: 1.8; margin-top: 6px; }
.lc-inputs { display: flex; align-items: center; margin-top: 8px; }
.lc-in { width: 52px; height: 34px; border: 0.5px solid rgba(120, 100, 60, 0.3); border-radius: 8px;
  background: #fff; text-align: center; font-size: 14px; color: #3d2f14; margin-right: 8px; }
.lc-go { padding: 8px 12px; border-radius: 8px; background: #c8863a; color: #fff; font-size: 13px; }
.lc-btcard { margin-top: 12px; border: 0.5px solid rgba(120, 100, 60, 0.25); border-radius: 10px;
  background: rgba(255, 251, 243, 0.7); padding: 10px 12px; }
.lc-btrow { display: flex; align-items: center; }
.lc-btimg { width: 32px; height: 32px; margin-right: 8px; flex-shrink: 0; }
.lc-btt { display: block; font-size: 13px; color: #7a4a1e; font-weight: 600; }
.lc-btbai { display: block; font-size: 12px; color: #6b5630; line-height: 1.7; margin-top: 6px; }
.lc-btyi { display: block; font-size: 11px; color: #8a744a; line-height: 1.7; margin-top: 4px; }
.lc-steps-bt { margin-top: 8px; }
.lc-btnum { display: block; font-size: 11px; color: #a08a5c; margin-top: 8px; }
.lc-btrm { display: block; font-size: 11px; color: #a4561c; line-height: 1.7; margin-top: 8px; }
.lc-btx { display: block; font-size: 12px; color: #a4561c; margin-top: 6px; text-align: right; }
.lc-btns { display: flex; gap: 12px; margin-top: 16px; }
.lc-btn { flex: 1; text-align: center; padding: 10px 0; border-radius: 8px; background: #c8863a; color: #fff; font-size: 14px; }
.lc-btn.ghost { background: transparent; color: #8a6f3c; border: 0.5px solid rgba(120, 100, 60, 0.3); }
.lc-da { display: block; font-size: 12px; color: #a4561c; margin-top: 14px; text-align: right; }
.lc-src { display: block; font-size: 11px; color: #a08a5c; line-height: 1.7; margin-top: 14px; }
.lc-disc { display: block; font-size: 11px; color: #9a8a68; line-height: 1.7; margin-top: 4px; }
</style>
