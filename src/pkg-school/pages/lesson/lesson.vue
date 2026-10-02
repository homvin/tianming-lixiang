<template>
  <view class="wrap">
    <!-- 卷首 -->
    <view class="scrollhead">
      <text class="lno">{{ courseName }} · 第 {{ c.id }} 课</text>
      <text class="lname">{{ c.name }}</text>
      <text class="laim">{{ c.aim }} · 出处 {{ c.src }}</text>
    </view>

    <!-- 识盘堂以上：先看客人的盘 -->
    <view v-if="needGuest" class="card">
      <text class="sec">客 人 命 籍</text>
      <view class="chart">
        <view v-for="p in pillars" :key="p.label" class="col">
          <text class="cl">{{ p.label }}</text>
          <text class="cg" :style="{ color: p.c1 }">{{ p.g }}</text>
          <text class="cz" :style="{ color: p.c2 }">{{ p.z }}</text>
        </view>
      </view>
      <text class="mini">{{ guest.name }} · {{ guest.meta }}</text>
      <text class="mini">「{{ guest.say }}」</text>
    </view>

    <!-- 卷轴知识点：整卷展开，直接滚 -->
    <view v-if="hasKp" class="scrollbox">
      <view class="rods top"></view>
      <scroll-view scroll-y class="paper">
        <view v-for="(it, i) in items" :key="i" class="kpitem">
          <text v-if="it.sec" class="kpsec">{{ it.sec }}</text>
          <rich-text class="kpt" :nodes="it.t"></rich-text>
          <rich-text v-if="it.s" class="kps" :nodes="it.s"></rich-text>
        </view>
        <view class="paper-end"></view>
      </scroll-view>
      <view class="rods bottom"></view>
    </view>
    <view v-else class="card">
      <text class="sec">这 一 课 · 直 接 下 场</text>
      <text class="mini left">断局堂不讲义理，只考眼力——看清题里的盘，自己断。</text>
    </view>

    <view class="btn" @tap="begin">开 始 答 问（{{ needN }} 题）</view>
    <text class="mini">答错不许过——先生会当面纠错，重修到全对为止。</text>
  </view>
</template>

<script>
import { lessonOf, kpOf, kpPages } from '../../../logic/lesson.js';
import { courseOf, DEFAULT_COURSE } from '../../../data/courses.js';
import { attachProgress, pickQuestions, LESSON_N } from '../../../logic/quiz.js';
import { prog, saveProg } from '../../../store/progress.js';
import { startExam } from '../../../store/exam.js';
import { gzStr } from '../../../logic/chart-from-lunar.js';
import { GAN5, ZHI5 } from '../../../engine/esm/bazi.js';

const WX_COLOR = { 木: '#4a7c3f', 火: '#b4552d', 土: '#8a6a3a', 金: '#a08a2c', 水: '#5b7db1' };

export default {
  data() {
    return {
      c: { id: 0, name: '', aim: '', src: '', hall: 0 },
      items: [],
      hasKp: false,
      needGuest: false,
      pillars: [],
      guest: { name: '', meta: '', say: '' },
      needN: 5,
      cid: DEFAULT_COURSE,
      courseName: '',
    };
  },
  onLoad(q) {
    // 课程分流（2026-10-01）：六壬课带 course=liuren 进来；八字侧不传，默认 bazi，行为不变
    const cid = (q && q.course) || DEFAULT_COURSE;
    this.cid = cid === DEFAULT_COURSE ? DEFAULT_COURSE : (courseOf(cid).id === cid ? cid : DEFAULT_COURSE);
    const c = lessonOf(Number(q.id || 1), this.cid);
    if (!c) {
      uni.showToast({ title: '找不到这一课', icon: 'none' });
      return;
    }
    this.c = c;
    this.courseName = courseOf(this.cid).name;
    const pages = kpPages(kpOf(c.id, this.cid));
    this.items = pages.reduce((a, pg) => a.concat(pg), []);
    this.hasKp = !!this.items.length;
    // 要不要摆客人的盘由课程定：八字识盘/断局堂要，六壬不要
    this.needGuest = !!courseOf(this.cid).needGuest && c.hall > 0;
    this.needN = LESSON_N[c.hall] || 5;
    if (this.needGuest) this.drawGuest();
  },
  methods: {
    drawGuest(g) {
      const guest = g || null;
      if (guest && guest.r) {
        this.guest = guest;
        this.pillars = guest.r.pillars.map((p) => {
          const gz = gzStr(p.gz);
          return {
            label: p.label, g: gz[0], z: gz[1],
            c1: WX_COLOR[GAN5[gz[0]]] || '#5c503e',
            c2: WX_COLOR[ZHI5[gz[1]]] || '#5c503e',
          };
        });
      }
    },
    begin() {
      attachProgress(prog(), saveProg);
      let pick = null;
      try {
        pick = pickQuestions(this.c, this.needN);
      } catch (e) {
        uni.showToast({ title: '出题失败：' + ((e && e.message) || e), icon: 'none' });
        return;
      }
      if (!pick || !pick.qs || !pick.qs.length) {
        uni.showToast({ title: '这一课暂时出不了题', icon: 'none' });
        return;
      }
      this.drawGuest(pick.guest);
      startExam({
        c: this.c,
        guest: pick.guest || null,
        steps: pick.qs,
        si: 0,
        picks: [],
      });
      uni.navigateTo({ url: '/pkg-school/pages/quiz/quiz' });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.scrollhead { text-align: center; margin-bottom: 20rpx; }
.lno { display: block; font-size: 22rpx; color: #a5947a; }
.lname { display: block; font-size: 40rpx; font-weight: 600; color: #4a3c28; letter-spacing: 3rpx; margin-top: 6rpx; }
.laim { display: block; font-size: 22rpx; color: #8a7a5e; margin-top: 6rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 22rpx; margin-bottom: 22rpx; }
.sec { display: block; text-align: center; font-size: 27rpx; letter-spacing: 5rpx; color: #8a4a26; margin-bottom: 14rpx; }
.chart { display: flex; justify-content: space-between; padding: 6rpx 4rpx; }
.col { flex: 1; text-align: center; }
.cl { display: block; font-size: 20rpx; color: #a5947a; }
.cg, .cz { display: block; font-size: 46rpx; font-weight: 600; line-height: 1.4; }
.mini { display: block; font-size: 20rpx; color: #a5947a; text-align: center; margin-top: 6rpx; line-height: 1.6; }
.mini.left { text-align: left; }
.scrollbox { margin-bottom: 24rpx; }
.rods { height: 14rpx; background: #c9a86c; border-radius: 7rpx; }
.rods.top { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.rods.bottom { border-top-left-radius: 0; border-top-right-radius: 0; }
.paper { height: 720rpx; background: #fffdf6; border-left: 1rpx solid #ead9b8; border-right: 1rpx solid #ead9b8; padding: 16rpx 22rpx; box-sizing: border-box; }
.paper-end { height: 8rpx; }
.kpitem { padding: 10rpx 0; border-bottom: 1rpx dashed #e6d9bd; }
.kpitem:last-child { border-bottom: none; }
.kpsec { display: block; font-size: 24rpx; font-weight: 600; color: #8a4a26; margin-bottom: 6rpx; }
.kpt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.8; }
.kps { display: block; font-size: 20rpx; color: #a5947a; margin-top: 6rpx; line-height: 1.6; }
.btn { background: #8a4a26; color: #fff; text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 31rpx; letter-spacing: 5rpx; }
</style>
