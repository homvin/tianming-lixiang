<template>
  <view class="wrap">
    <!-- 步骤 -->
    <view class="pills">
      <view v-for="(s, i) in steps" :key="i" class="pill" :class="{ done: i < si, on: i === si }">
        <text>{{ i + 1 }}</text>
      </view>
    </view>

    <view class="card">
      <text class="qno">第 {{ si + 1 }} / {{ steps.length }} 问 · {{ c.name }}</text>
      <text v-if="cur._case" class="casetip">另举一造 · 盘面写在题里，与卷首客人无关</text>
      <text class="q">{{ cur.q }}</text>
      <view class="opts">
        <view
          v-for="(o, i) in cur.opts" :key="i"
          class="opt" :class="optCls(i)"
          @tap="pick(i)"
        >
          <text>{{ o }}</text>
        </view>
      </view>
      <view v-if="showExplain" class="expbox">
        <text class="expver" :style="{ color: rightNow ? '#4a7c3f' : '#b03a22' }">
          {{ rightNow ? '答 对 了' : '答 错 了 · 正解「' + cur.ans + '」' }}
        </text>
        <text class="exptxt">{{ cur.exp }}</text>
        <text class="btn next" @tap="next">{{ lastOne ? '交 卷' : '下 一 问 ›' }}</text>
      </view>
      <view v-else class="tiprow">
        <text class="tip" @tap="showHint">{{ hinted ? cur.hint : '先生，给个提示' }}</text>
      </view>
    </view>

    <text class="mini">{{ tipText }}</text>
  </view>
</template>

<script>
import { getExam, startExam, finishExam } from '../../../store/exam.js';
import { grade, grantTre, progOf, setLesson } from '../../../logic/lesson.js';
import { courseOf } from '../../../data/courses.js';
import { DEFAULT_COURSE } from '../../../data/course-ids.js';
import { prog, saveProg, addRep, repTotal } from '../../../store/progress.js';
import { studyLog } from '../../../store/studylog.js';
import { TRE_TOTAL } from '../../../data/treasury.js';

export default {
  data() {
    return {
      exam: null,
      c: { name: '' },
      steps: [],
      si: 0,
      picks: [],
      chosen: -1,
      showExplain: false,
      rightNow: false,
      hinted: false,
      tipText: '课业题目随真题库随机，重修会换一张盘、新题。',
    };
  },
  computed: {
    cur() {
      return this.steps[this.si] || { q: '', opts: [], ans: '', hint: '', exp: '' };
    },
    lastOne() {
      return this.si >= this.steps.length - 1;
    },
  },
  onLoad() {
    const e = getExam();
    if (!e || !e.steps || !e.steps.length) {
      uni.showToast({ title: '这一场已散，回课表重开', icon: 'none' });
      setTimeout(() => uni.navigateBack(), 900);
      return;
    }
    this.exam = e;
    this.c = e.c;
    // 六壬课不摆盘，提示语跟着换（八字侧一字不动）
    if (((e.c && e.c.course) || DEFAULT_COURSE) !== DEFAULT_COURSE) {
      this.tipText = '课业题目随题库随机，重修会换一批新题。';
    }
    this.steps = e.steps;
    this.si = e.si || 0;
    this.picks = e.picks || [];
  },
  methods: {
    optCls(i) {
      if (!this.showExplain) return this.chosen === i ? 'sel' : '';
      if (i === this.correctIdx) return 'yes';
      if (i === this.chosen) return 'no';
      return 'dim';
    },
    pick(i) {
      if (this.showExplain) return;
      this.chosen = i;
      const ok = this.cur.opts[i] === this.cur.ans;
      this.rightNow = ok;
      this.correctIdx = this.cur.opts.indexOf(this.cur.ans);
      this.picks[this.si] = ok;
      this.showExplain = true;
    },
    showHint() {
      this.hinted = true;
    },
    next() {
      if (!this.lastOne) {
        this.si++;
        this.chosen = -1;
        this.correctIdx = -1;
        this.showExplain = false;
        this.hinted = false;
        startExam({
          c: this.c, guest: this.exam.guest, steps: this.steps, si: this.si, picks: this.picks,
        });
        return;
      }
      // 交卷 —— 按课程写进度：八字仍落 p.lesson（老字段），六壬等新课落 p.lessonX[课程id]
      const p = prog();
      const cid = (this.c && this.c.course) || DEFAULT_COURSE;
      const pl = progOf(p, cid);
      const v = grade(this.c, this.picks, pl);
      let promo = { up: false };
      let got = [];
      if (v.allRight) {
        if (v.gain > 0) promo = addRep(v.gain);
        setLesson(p, cid, this.c.id, 1);
        // 学习足迹：真学完一课（答问全对）才记。二十一日的学习格拿它对账自动记上，
        // 温课（已完成再考一遍全对）也走这里，所以「把上一课再看一遍」那格同样对得上。
        try { studyLog('lesson'); } catch (e) { /* 账坏了不拦结课 */ }
        if (v.firstTime) {
          got = grantTre(this.c, p.tre, cid);
          got.forEach((it) => p.tre.push(it.k));
        }
        saveProg();
      }
      finishExam({
        c: this.c,
        guest: this.exam.guest,
        steps: this.steps,
        res: this.picks,
        verdict: v,
        promo,
        got,
        rep: repTotal(),
        // 已通数按本次考试的课程统计（六壬不等于八字的三十六课）
        doneN: Object.keys(progOf(p, cid)).length,
        doneTotal: courseOf(cid).curriculum.length,
        courseId: cid,
        treN: p.tre.length,
        treTotal: TRE_TOTAL,
      });
      uni.redirectTo({ url: '/pkg-school/pages/result/result' });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.pills { display: flex; flex-wrap: wrap; margin-bottom: 18rpx; }
.pill { width: 56rpx; height: 56rpx; line-height: 56rpx; text-align: center; border-radius: 50%; background: #eee3cb; color: #a5947a; font-size: 24rpx; margin: 0 10rpx 10rpx 0; }
.pill.done { background: #c9b48a; color: #fff; }
.pill.on { background: #8a4a26; color: #fff; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; }
.qno { display: block; font-size: 21rpx; color: #a5947a; }
.casetip { display: block; font-size: 19rpx; color: #8a6a3a; background: #fdf6e6; border-left: 4rpx solid #c9a86c; padding: 6rpx 12rpx; border-radius: 4rpx; margin-top: 8rpx; }
.q { display: block; font-size: 30rpx; color: #4a3c28; line-height: 1.8; margin: 12rpx 0 20rpx; }
.opts { display: flex; flex-wrap: wrap; justify-content: space-between; }
.opt { width: 48.5%; margin: 0 0 14rpx; padding: 16rpx 8rpx; text-align: center; font-size: 26rpx; border: 1rpx solid #e0d0ac; border-radius: 12rpx; background: #fff; color: #5c503e; box-sizing: border-box; }
.opt.sel { border-color: #8a4a26; background: #f7efdd; }
.opt.yes { border-color: #4a7c3f; background: #eaf3e6; color: #3d6b33; }
.opt.no { border-color: #b03a22; background: #fbeae5; color: #b03a22; }
.opt.dim { opacity: 0.45; }
.expbox { margin-top: 6rpx; background: #f7efdd; border-radius: 14rpx; padding: 20rpx; }
.expver { display: block; font-size: 26rpx; font-weight: 600; }
.exptxt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.85; margin-top: 8rpx; }
.btn { display: block; width: 100%; box-sizing: border-box; background: #8a4a26; color: #fff; text-align: center; padding: 20rpx 0; border-radius: 14rpx; font-size: 29rpx; letter-spacing: 3rpx; margin-top: 16rpx; }
.tiprow { text-align: left; margin-top: 8rpx; }
.tip { font-size: 22rpx; color: #8a4a26; border-bottom: 1rpx dashed #b4552d; padding-bottom: 3rpx; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 20rpx; }
</style>
