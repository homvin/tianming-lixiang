<template>
  <view class="wrap">
    <!-- 课程切换（2026-10-01：六壬随入口一并上线；八字为默认，老入口行为不变） -->
    <view v-if="courses.length > 1" class="ctabs">
      <view
        v-for="c in courses" :key="c.id"
        class="ctab" :class="{ on: c.id === cid }"
        @tap="switchC(c.id)"
      >
        <text class="ct-n">{{ c.name }}</text>
        <text class="ct-s">{{ c.sub }}</text>
        <text class="ct-d">{{ c.done }}/{{ c.total }}</text>
      </view>
    </view>

    <text class="mini note">{{ cur.note }}</text>

    <view v-for="(h, hi) in halls" :key="h.n" class="hall">
      <view class="hhead">
        <text class="hno">{{ '一二三'[hi] }}</text>
        <view class="hmeta">
          <text class="hname">{{ h.n }}</text>
          <text class="hsub">{{ h.sub }}</text>
        </view>
        <text class="hcnt">{{ h.done }}/{{ h.total }}</text>
      </view>
      <view class="bar"><view class="fill" :style="{ width: h.pct + '%' }"></view></view>
      <view class="grid">
        <view
          v-for="c in h.list" :key="c.id"
          class="cell" :class="{ done: !!c.done, lock: !c.open }"
          @tap="enter(c)"
        >
          <text class="cid">{{ c.done ? '✓' : c.id }}</text>
          <text class="cname">{{ c.name }}</text>
          <text class="caim">{{ c.aim }}</text>
          <text v-if="!c.open" class="clock">未启</text>
        </view>
      </view>
    </view>

    <!-- 大六壬「起一课」入口：只在六壬课下出现；小程序端不挂（H5 放开、小程序克制）
         ⚠️ 副标不能省：小六壬第 12 课就叫「综合 · 完整起一课」，只写「起一课」会和课程格子撞脸，
            主人点进去发现是课不是工具，第一反应就是「入口做错了」。 -->
    <view v-if="showKe && cid === C_LIUREN" class="btn solid" @tap="goKe">
      <text class="bs-t">大六壬 · 起课</text>
      <text class="bs-s">天地盘 · 四课 · 三传</text>
    </view>

    <!-- 案卷阁：只在六壬课下出现（案是六壬的案），小程序端同口径不挂 -->
    <view v-if="showKe && cid === C_LIUREN" class="btn ghost" @tap="goCases">
      <text class="bs-t">案卷阁 · 六壬断案</text>
      <text class="bs-s">邵彦和 206 案 · 照案自排</text>
    </view>

    <!-- 考选 / 值房当班：跟着当前课程走（2026-10-02 六壬闭环）
         ⚠️ 必须带 course：两页都按课程分账，不带就回落到八字，六壬学生点进去考的是八字卷。
         ⚠️ 与旧规矩的关系：单课程时期「值房归府邸书院目录、学本事页不重复挂」（v2 方案 §五）。
            多课程后这条要让位——课程上下文只在本页，府邸那两个入口默认是八字，
            六壬学生从那里进去还得自己切一次课。故此处按当前课程挂快捷入口，
            防回归见 tools/verify-duty.mjs（「挂了就必须带 course」）。 -->
    <view class="btn solid" @tap="go('/pkg-school/pages/exam/exam?course=' + cid)">
      <text class="bs-t">考 选</text>
      <text class="bs-s">{{ cur.name }} · 整章混合二十题，答对十六题即过</text>
    </view>
    <view class="btn solid" @tap="go('/pkg-school/pages/duty/duty?course=' + cid)">
      <text class="bs-t">值 房 当 班</text>
      <text class="bs-s">{{ cur.name }} · 每日数次，每次十题，全对记功</text>
    </view>

    <view class="btn ghost" @tap="back">回 府 邸</view>
  </view>
</template>

<script>
import { courseOf, openCourses, DEFAULT_COURSE } from '../../../data/courses.js';
import { C_LIUREN } from '../../../data/course-ids.js';
import { hallStat, unlocked, progOf } from '../../../logic/lesson.js';
import { prog } from '../../../store/progress.js';

// 「起一课」属课式展示，小程序端不挂入口（与今日一课同一口径）
let showKe = false;
// #ifdef H5
showKe = true;
// #endif

export default {
  data() {
    return {
      cid: DEFAULT_COURSE,
      showKe: showKe,
      C_LIUREN: C_LIUREN,
      cur: { id: DEFAULT_COURSE, name: '', note: '' },
      courses: [],
      halls: [],
      busy: false,
    };
  },
  onLoad(q) {
    const want = (q && q.course) || DEFAULT_COURSE;
    // 只认已上线的课程，拿不到就回落默认课（老链接 / 手输 URL 都安全）
    const ok = openCourses().some((c) => c.id === want);
    this.cid = ok ? want : DEFAULT_COURSE;
    this.refresh();
  },
  onShow() {
    this.refresh();
  },
  methods: {
    switchC(id) {
      if (id === this.cid) return;
      this.cid = id;
      this.refresh();
    },
    refresh() {
      const p = prog();
      const cid = this.cid;
      const co = courseOf(cid);
      const pl = progOf(p, cid);
      this.cur = { id: co.id, name: co.name, note: co.note, sub: co.sub };
      this.courses = openCourses().map((c) => {
        const lp = progOf(p, c.id);
        return {
          id: c.id, name: c.name, sub: c.sub,
          done: Object.keys(lp).length,
          total: c.curriculum.length,
        };
      });
      this.halls = co.halls.map((h, hi) => {
        const st = hallStat(hi, pl, cid);
        const list = co.curriculum.filter((c) => c.hall === hi).map((c) => {
          const open = unlocked(c, pl, cid);
          return { id: c.id, name: c.name, aim: c.aim, open, done: !!pl[c.id] };
        });
        return {
          n: h.n, sub: h.sub, list,
          done: st.done, total: st.total,
          pct: Math.min(100, Math.round((st.done / Math.max(1, st.total)) * 100)),
        };
      });
    },
    enter(c) {
      if (!c.open) {
        uni.showToast({ title: '先生说：前面的没学会，后面的先看不懂。', icon: 'none', duration: 2000 });
        return;
      }
      uni.navigateTo({ url: '/pkg-school/pages/lesson/lesson?id=' + c.id + '&course=' + this.cid });
    },
    goKe() {
      uni.navigateTo({ url: '/pkg-tool/pages/ke/ke' });
    },
    goCases() {
      uni.navigateTo({ url: '/pkg-tool/pages/cases/cases' });
    },
    go(url) {
      uni.navigateTo({ url: url });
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
/* 课程切换：八字 / 六壬（日后加课自动多一格） */
.ctabs { display: flex; margin-bottom: 16rpx; }
.ctab { flex: 1; text-align: center; padding: 14rpx 6rpx; border: 1rpx solid #e6d9bd;
  background: #fff; border-radius: 12rpx; margin-right: 12rpx; }
.ctab:last-child { margin-right: 0; }
.ctab.on { background: #8a4a26; border-color: #8a4a26; }
.ct-n { display: block; font-size: 28rpx; font-weight: 600; color: #4a3c28; }
.ctab.on .ct-n { color: #fff8ea; }
.ct-s { display: block; font-size: 18rpx; color: #8a7a5e; margin-top: 3rpx;
  overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ctab.on .ct-s { color: #e8d5b5; }
.ct-d { display: block; font-size: 18rpx; color: #b4552d; margin-top: 4rpx; }
.ctab.on .ct-d { color: #f0d9a8; }
.mini { display: block; font-size: 21rpx; color: #a5947a; }
.note { text-align: center; margin-bottom: 20rpx; }
.hall { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 14rpx; padding: 16rpx 18rpx; margin-bottom: 16rpx; }
.hhead { display: flex; align-items: center; }
.hno { width: 44rpx; height: 44rpx; line-height: 44rpx; text-align: center; border-radius: 50%; background: #8a4a26; color: #fff; font-size: 24rpx; flex-shrink: 0; }
.hmeta { flex: 1; margin-left: 14rpx; }
.hname { display: block; font-size: 28rpx; font-weight: 600; color: #4a3c28; }
.hsub { display: block; font-size: 20rpx; color: #8a7a5e; margin-top: 2rpx; }
.hcnt { font-size: 24rpx; color: #b4552d; font-weight: 600; }
.hcnt.lockt { color: #b0a184; font-size: 20rpx; }
.bar { height: 8rpx; background: #eee3cb; border-radius: 5rpx; margin: 10rpx 0 14rpx; overflow: hidden; }
.fill { height: 8rpx; background: #b4552d; border-radius: 5rpx; }
.grid { display: flex; flex-wrap: wrap; justify-content: space-between; }
.cell { width: calc(33.33% - 8rpx); margin: 0 0 10rpx; background: #fff; border: 1rpx solid #e6d9bd; border-radius: 10rpx; padding: 12rpx 4rpx; text-align: center; box-sizing: border-box; }
.cell.done { background: #f4ece0; border-color: #cbb48a; }
.cell.lock { opacity: 0.5; }
.cid { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; line-height: 1.3; }
.cname { display: block; font-size: 22rpx; color: #4a3c28; margin-top: 3rpx; line-height: 1.4; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.caim { display: none; }
.clock { display: block; font-size: 17rpx; color: #b4552d; margin-top: 2rpx; }

.ladd { margin-top: 12rpx; }
.lrow { display: flex; align-items: center; padding: 8rpx 0; border-top: 1rpx dashed #e6d6b4; }
.lrow.from { background: #f7efdd; }
.lno { flex: 0 0 34rpx; font-size: 20rpx; color: #a5947a; }
.lname { flex: 0 0 76rpx; font-size: 24rpx; color: #8a4a26; font-weight: 600; }
.ldesc { flex: 1; font-size: 20rpx; color: #8a7a5e; line-height: 1.5; }
.lfrom { flex: 0 0 76rpx; text-align: right; font-size: 19rpx; color: #b4552d; }
.licon { display: block; font-size: 22rpx; color: #8a7a5e; line-height: 1.8; }
.lnote { display: block; font-size: 19rpx; color: #b0a184; line-height: 1.7; margin-top: 10rpx; }

.btn { text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 6rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }
.btn.solid { background: #8a4a26; color: #fff8ea; border: 1rpx solid #8a4a26; margin-bottom: 16rpx; padding: 18rpx 0; }
.bs-t { display: block; font-size: 30rpx; letter-spacing: 4rpx; }
.bs-s { display: block; font-size: 20rpx; color: #e8d5b5; letter-spacing: 1rpx; margin-top: 6rpx; }
</style>
