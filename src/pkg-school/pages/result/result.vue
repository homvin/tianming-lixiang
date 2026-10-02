<template>
  <view class="wrap" v-if="r">
    <view class="verdict" :class="{ pass: v.allRight }">{{ v.allRight ? '课 业 通 过' : '尚 未 通 过' }}</view>
    <text class="vsay">{{ say }}</text>

    <view class="card">
      <text class="sec">第 {{ c.id }} 课 · {{ c.name }}</text>
      <text class="mini">{{ correctN }} / {{ total }} 题答对</text>
      <text class="gain">
        {{ v.allRight ? (v.firstTime ? '声望 +' + v.gain : '重刷不计声望，只练手') : '答错不许过——重修到全对为止' }}
      </text>
      <text v-if="v.allRight" class="src">思路出处 {{ c.src }}{{ got.length ? ' · 已收入藏书阁' : '' }}</text>
    </view>

    <!-- 没过：先生纠错单 -->
    <view v-if="!v.allRight" class="card">
      <text class="sec">先 生 纠 错</text>
      <view v-for="i in v.wrong" :key="i" class="wrongbox">
        <text class="wq">第 {{ i + 1 }} 题　{{ steps[i].q }}</text>
        <text class="wa">你答的不对，正解是「{{ steps[i].ans }}」</text>
        <text class="we">{{ steps[i].exp }}</text>
      </view>
      <text class="mini left">出处 {{ c.src }}</text>
    </view>

    <!-- 过了：晋秩状 -->
    <view v-if="promo.up" class="card promo">
      <text class="sec">晋 秩 状</text>
      <text class="pn">{{ promo.to }}</text>
      <text class="pl">由「{{ promo.from }}」晋为「{{ promo.to }}」</text>
      <text class="pd">{{ promoNote }}</text>
      <view class="quad">
        <view class="qd"><text class="qv">{{ rep }}</text><text class="ql">声望</text></view>
        <view class="qd"><text class="qv">{{ doneN }}/{{ doneTotal }}</text><text class="ql">已通{{ courseName }}</text></view>
        <view class="qd"><text class="qv">{{ treN }}/{{ treTotal }}</text><text class="ql">藏书阁</text></view>
        <view class="qd"><text class="qv">{{ promo.to }}</text><text class="ql">当前段位</text></view>
      </view>
    </view>

    <!-- 过了：收入藏书阁 -->
    <view v-if="got.length" class="card">
      <text class="sec">收 入 藏 书 阁</text>
      <view class="tgrid">
        <view v-for="it in got" :key="it.k" class="titem">
          <text class="tin">{{ it.n }}</text>
          <text class="tix">{{ it.x }}</text>
        </view>
      </view>
    </view>

    <view class="btn" @tap="backSchool">回 {{ courseName }} 课 表</view>
    <view v-if="!v.allRight" class="btn redo" @tap="redo">重 新 修 习</view>
    <view v-else class="btn ghost" @tap="redo">再 练 一 次</view>
    <text class="mini">传统文化学习工具 · 内容为古籍义理讲解，不构成人生建议</text>
  </view>
</template>

<script>
import { lastExam } from '../../../store/exam.js';
import { RANKS } from '../../../data/ranks.js';
import { courseOf, DEFAULT_COURSE } from '../../../data/courses.js';

export default {
  data() {
    return {
      r: null, c: { id: 0, name: '', src: '' }, v: { allRight: false, firstTime: false, gain: 0, wrong: [] },
      steps: [], got: [], promo: { up: false }, rep: 0, doneN: 0, doneTotal: 36, treN: 0, treTotal: 111,
      say: '', promoNote: '', courseId: DEFAULT_COURSE, courseName: '八字',
    };
  },
  computed: {
    total() { return this.steps.length; },
    correctN() { return (this.r.res || []).filter(Boolean).length; },
  },
  onLoad() {
    const e = lastExam();
    if (!e) {
      uni.redirectTo({ url: '/pkg-school/pages/school/school' });
      return;
    }
    this.r = e;
    this.c = e.c;
    this.v = e.verdict;
    this.steps = e.steps;
    this.got = e.got || [];
    this.promo = e.promo || { up: false };
    this.rep = e.rep || 0;
    this.doneN = e.doneN || 0;
    this.doneTotal = e.doneTotal || 36;
    this.courseId = e.courseId || DEFAULT_COURSE;
    this.courseName = courseOf(this.courseId).name;
    this.treN = e.treN || 0;
    this.treTotal = e.treTotal || 111;
    const rank = RANKS.filter((x) => x.n === this.promo.to)[0];
    this.promoNote = rank ? rank.note + '\n新开：' + rank.open : '';
    this.say = this.v.allRight
      ? (this.c.id === 36 ? '先生搁下笔，看了你半晌：「去吧，馆门自己支起来。」' : '先生点点头：「记着，这一手要用到不看盘也能想起来为止。」')
      : '先生摇头：「这一手还没到家，回去再看一遍知识点。」';
  },
  methods: {
    backSchool() {
      uni.redirectTo({ url: '/pkg-school/pages/school/school?course=' + this.courseId });
    },
    redo() {
      uni.redirectTo({ url: '/pkg-school/pages/lesson/lesson?id=' + this.c.id + '&course=' + this.courseId });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 24rpx 24rpx 60rpx; }
.verdict { text-align: center; font-size: 36rpx; letter-spacing: 6rpx; color: #b03a22; margin-bottom: 8rpx; }
.verdict.pass { color: #3d6b33; }
.vsay { display: block; text-align: center; font-size: 25rpx; color: #5c503e; line-height: 1.8; margin-bottom: 20rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 22rpx; margin-bottom: 20rpx; }
.sec { display: block; text-align: center; font-size: 27rpx; letter-spacing: 5rpx; color: #8a4a26; margin-bottom: 12rpx; }
.mini { display: block; text-align: center; font-size: 21rpx; color: #a5947a; line-height: 1.7; }
.mini.left { text-align: left; }
.gain { display: block; text-align: center; font-size: 27rpx; color: #b4552d; font-weight: 600; margin-top: 10rpx; }
.src { display: block; text-align: center; font-size: 21rpx; color: #a5947a; margin-top: 6rpx; }
.wrongbox { padding: 14rpx 0; border-bottom: 1rpx dashed #e2cda3; }
.wq { display: block; font-size: 23rpx; color: #5c503e; line-height: 1.7; }
.wa { display: block; font-size: 23rpx; color: #b03a22; margin-top: 4rpx; }
.we { display: block; font-size: 22rpx; color: #6b5f4a; line-height: 1.8; margin-top: 6rpx; }
.promo { background: #fdf5e2; border-color: #d9b871; }
.pn { display: block; text-align: center; font-size: 44rpx; font-weight: 600; color: #8a4a26; }
.pl { display: block; text-align: center; font-size: 23rpx; color: #7c7059; margin-top: 4rpx; }
.pd { display: block; font-size: 21rpx; color: #8a7a5e; margin-top: 10rpx; line-height: 1.7; }
.quad { display: flex; margin-top: 16rpx; }
.qd { flex: 1; text-align: center; }
.qv { display: block; font-size: 28rpx; font-weight: 600; color: #8a4a26; }
.ql { display: block; font-size: 19rpx; color: #a5947a; margin-top: 2rpx; }
.tgrid { display: flex; flex-wrap: wrap; }
.titem { width: calc(33.33% - 12rpx); margin: 0 6rpx 12rpx; background: #f4ece0; border: 1rpx solid #d9c9a8; border-radius: 12rpx; padding: 14rpx 8rpx; text-align: center; }
.tin { display: block; font-size: 26rpx; color: #4a3c28; }
.tix { display: block; font-size: 18rpx; color: #a5947a; margin-top: 4rpx; line-height: 1.5; }
.btn { background: #8a4a26; color: #fff; text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 5rpx; margin-bottom: 14rpx; }
.btn.redo { background: #b4552d; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }
</style>
