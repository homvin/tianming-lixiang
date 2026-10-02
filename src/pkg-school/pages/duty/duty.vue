<template>
  <view class="wrap">
    <!-- 课程切换（2026-10-02：值房当班随课程分流，八字默认、六壬自成一账） -->
    <view v-if="courses.length > 1" class="ctabs">
      <view
        v-for="c in courses" :key="c.id"
        class="ctab" :class="{ on: c.id === cid }"
        @tap="switchC(c.id)"
      >
        <text class="ct-n">{{ c.name }}</text>
        <text class="ct-s">{{ c.done }}/{{ c.total }} 课</text>
      </view>
    </view>

    <!-- ============ 结算 ============ -->
    <view v-if="mode === 'done'" class="card settle">
      <view class="setitle">{{ res.allCorrect ? '及 第' : '未 第' }}</view>
      <text class="seword">{{ res.allCorrect
        ? ('十题全对，当值圆满——记功一次，官声 +' + gain)
        : ('差 ' + (res.total - res.right) + ' 题，此番当值未圆满。歇口气再来。') }}</text>
      <view class="segrid">
        <view class="secell"><text class="sen">{{ res.right }}/{{ res.total }}</text><text class="sel">答对</text></view>
        <view class="secell"><text class="sen">{{ newFloor }}</text><text class="sel">已记功</text></view>
        <view class="secell"><text class="sen">{{ credit }}</text><text class="sel">累计官声</text></view>
        <view class="secell"><text class="sen">{{ left }}</text><text class="sel">今日余次</text></view>
      </view>
      <view v-if="floorUp" class="sebest">记功一次：现共 {{ newFloor }} 功，赏官声如上</view>
      <view v-else-if="res.allCorrect" class="sebest">今日当值已满，明日再来</view>
      <text class="btn" @tap="retake">{{ left > 0 ? '再 当 一 值' : '今日次数已尽' }}</text>
      <text class="btn ghost" @tap="back">回 书 院</text>
      <text class="mini">当值为「{{ scopeTxt }}」之练，不作吉凶推断。</text>
    </view>

    <!-- ============ 答题中 ============ -->
    <view v-else-if="mode === 'quiz'" class="card">
      <view class="bartop">
        <text class="bart">{{ curName }} · 值房当值 · 已记功 {{ run.floor }}<text class="tiermark">第 {{ si + 1 }} / {{ total }} 题</text></text>
        <text class="barn">官声 {{ credit }}（{{ rank.n }}）</text>
      </view>
      <view v-if="cur" class="qcard">
        <text class="qno" v-if="cur._lname">{{ cur._lname }}</text>
        <text class="q">{{ cur.q }}</text>
        <view class="opts">
          <view
            v-for="(o, i) in cur.opts" :key="i"
            class="opt" :class="optCls(i)"
            @tap="pick(i)"
          ><text>{{ o }}</text></view>
        </view>
        <view v-if="showExplain" class="expbox">
          <text class="expver" :style="{ color: rightNow ? '#4a7c3f' : '#b03a22' }">{{ rightNow ? '答 对 了' : '答 错 了 · 正解「' + cur.ans + '」' }}</text>
          <text class="exptxt">{{ cur.exp }}</text>
          <text class="btn next" @tap="next">{{ lastOne ? '交 卷' : '下 一 题' }}</text>
        </view>
        <view v-else class="tiprow">
          <text v-if="!run.hints" class="tip off">此番不需点拨，凭自己读盘</text>
          <text v-else class="tip" @tap="doHint">请{{ teacher }}点拨</text>
          <text v-if="hinted" class="hinttxt">{{ hintText }}</text>
        </view>
      </view>
    </view>

    <!-- ============ 门厅 ============ -->
    <view v-else class="card lobby">
      <view class="setitle">值 房 当 班</view>
      <text class="seword">{{ curName }}门下入值：每天可当值数次，每次十题，全部答对即记功一次、得官声。</text>
      <view class="segrid">
        <view class="secell"><text class="sen">{{ floor }}</text><text class="sel">已记功</text></view>
        <view class="secell"><text class="sen">{{ runs }}</text><text class="sel">累计当值</text></view>
        <view class="secell"><text class="sen">{{ left }}/{{ cap }}</text><text class="sel">今日余次</text></view>
        <view class="secell"><text class="sen">{{ gained }}</text><text class="sel">累计官声</text></view>
      </view>
      <text class="seword sub">官声 {{ credit }}（{{ rank.n }}）· 记功一次赏 {{ nextReward }} 官声，功多赏厚</text>
      <text v-if="canRun" class="btn" @tap="startRun">开 始 当 值</text>
      <text v-else class="btn ghost" @tap="back">今日次数已尽 · 回书院</text>
      <text class="mini">当值越久题面越广、越深，记功三次后师父不再点拨。累计官声越多，每日可当值次数越宽。</text>
    </view>
  </view>
</template>

<script>
import { prog, saveProg, creditTotal, rankOf, repTotal, dutyStat, dutyDailyCap, dutyDailyLeft, addDuty, lastCourse, setLastCourse } from '../../../store/progress.js';
import { attachProgress } from '../../../logic/quiz.js';
import { mkRun, gradeRun, creditForFloor, unlocked } from '../../../logic/duty.js';
import { progOf } from '../../../logic/lesson.js';
import { courseOf, openCourses, DEFAULT_COURSE } from '../../../data/courses.js';

export default {
  data() {
    return {
      cid: DEFAULT_COURSE,
      curName: '',
      teacher: '李淳风',
      scopeTxt: '日主、旺衰、十神、五行生克',
      courses: [],
      mode: 'lobby',          // lobby | quiz | done
      qs: [],
      si: 0,
      picks: [],
      chosen: -1,
      correctIdx: -1,
      showExplain: false,
      rightNow: false,
      run: { floor: 0, hints: true },
      res: null,
      gain: 0,
      floorUp: false,
      newFloor: 0,
      runs: 0,
      left: 0,
      cap: 3,
      floor: 0,
      credit: 0,
      rank: { n: '蒙士' },
      gained: 0,
      nextReward: 10,
      hintText: '',
      hinted: false,
    };
  },
  computed: {
    cur() { return this.qs[this.si] || null; },
    total() { return this.qs.length; },
    lastOne() { return this.si >= this.qs.length - 1; },
    canRun() { return this.left > 0; },
  },
  onLoad(q) {
    // 课程可由链接带入（带 course 的入口照旧）；不带就认「最近学的课」——
    // 府邸书院一级目录没有课程上下文，六壬学生点进来不能派八字的差事。
    const want = (q && q.course) || lastCourse();
    this.cid = openCourses().some((c) => c.id === want) ? want : DEFAULT_COURSE;
    setLastCourse(this.cid);
    // 出师之前不许当班：书院入口已挡一道，这里再兜一次（防直接跳页）
    let ok = false;
    try { ok = unlocked(progOf(prog(), this.cid), this.cid); } catch (e) { ok = false; }
    if (!ok) {
      uni.showToast({ title: '出师之后，才轮到你当班', icon: 'none', duration: 2000 });
      setTimeout(() => uni.navigateBack(), 1200);
      return;
    }
    attachProgress(prog(), saveProg);
    this.refresh();
  },
  methods: {
    switchC(id) {
      if (id === this.cid) return;
      this.cid = id;
      setLastCourse(id);
      this.refresh();
    },
    refresh() {
      const cid = this.cid;
      const co = courseOf(cid);
      this.curName = co.name;
      this.teacher = co.teacher || '李淳风';
      this.scopeTxt = co.dutyScope || '日主、旺衰、十神、五行生克';
      this.courses = openCourses().map((c) => ({
        id: c.id, name: c.name,
        done: Object.keys(progOf(prog(), c.id)).length,
        total: c.curriculum.length,
      }));
      const d = dutyStat(cid) || {};
      this.floor = d.floor || 0;
      this.runs = d.runs || 0;
      this.gained = d.gained || 0;
      this.cap = dutyDailyCap();
      this.left = dutyDailyLeft(cid);
      this.credit = creditTotal();
      this.rank = rankOf(repTotal());
      this.nextReward = creditForFloor(this.floor);
    },
    startRun() {
      if (!this.canRun) {
        uni.showToast({ title: '今日次数已尽，明日再来', icon: 'none' });
        return;
      }
      const run = mkRun(dutyStat(this.cid).floor || 0, progOf(prog(), this.cid), this.cid);
      if (!run || !run.qs || !run.qs.length) {
        uni.showToast({ title: '题库临时不足，稍后再试', icon: 'none' });
        return;
      }
      this.run = run;
      this.qs = run.qs;
      this.si = 0;
      this.picks = [];
      this.chosen = -1;
      this.correctIdx = -1;
      this.showExplain = false;
      this.rightNow = false;
      this.hintText = '';
      this.hinted = false;
      this.mode = 'quiz';
    },
    optCls(i) {
      if (!this.showExplain) return this.chosen === i ? 'sel' : '';
      if (i === this.correctIdx) return 'yes';
      if (i === this.chosen) return 'no';
      return 'dim';
    },
    pick(i) {
      if (this.showExplain || !this.cur) return;
      this.chosen = i;
      this.rightNow = this.cur.opts[i] === this.cur.ans;
      this.picks[this.si] = this.rightNow;
      this.correctIdx = this.cur.opts.indexOf(this.cur.ans);
      this.showExplain = true;
    },
    doHint() {
      if (this.showExplain || !this.cur) return;
      this.hinted = true;
      this.hintText = this.cur.hint || '这一题的理路，盘面里都写着。';
    },
    next() {
      if (!this.lastOne) {
        this.si += 1;
        this.chosen = -1;
        this.correctIdx = -1;
        this.showExplain = false;
        this.rightNow = false;
        this.hintText = '';
        this.hinted = false;
        return;
      }
      this.submit();
    },
    submit() {
      const res = gradeRun(this.qs, this.picks);
      const rr = addDuty(res, this.cid) || {};
      this.res = res;
      this.gain = rr.gain || 0;
      this.floorUp = !!rr.floorUp;
      this.newFloor = rr.newFloor || 0;
      this.left = rr.left || 0;
      this.refresh();
      this.mode = 'done';
      uni.showToast({
        title: res.allCorrect ? '及第 · 官声 +' + (rr.gain || 0) : '未第 · 再战无妨',
        icon: 'none', duration: 2000,
      });
    },
    retake() {
      this.refresh();
      this.res = null;
      this.gain = 0;
      this.floorUp = false;
      if (this.canRun) this.startRun();
      else this.mode = 'lobby';
    },
    back() {
      uni.navigateBack();
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; background: #f3ead6; min-height: 100vh; }
/* 课程切换（与书院 / 考选同一套视觉） */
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
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 18rpx; }

/* 门厅 / 结算 共用 */
.lobby, .settle { text-align: center; }
.setitle { font-size: 44rpx; color: #8a4a26; font-weight: 600; letter-spacing: 6rpx; }
.seword { display: block; font-size: 25rpx; color: #5c503e; line-height: 1.85; margin-top: 12rpx; }
.seword.sub { font-size: 22rpx; color: #b4552d; margin-top: 10rpx; }
.segrid { display: flex; justify-content: space-between; margin: 26rpx 0 10rpx; }
.secell { flex: 1; }
.sen { display: block; font-size: 38rpx; color: #4a3c28; font-weight: 600; }
.sel { display: block; font-size: 20rpx; color: #a5947a; margin-top: 4rpx; }
.sebest { display: block; font-size: 23rpx; color: #4a7c3f; margin-top: 12rpx; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; line-height: 1.7; margin-top: 16rpx; }

/* 答题条 */
.bartop { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 14rpx; }
.bart { font-size: 21rpx; color: #a5947a; }
.tiermark { font-size: 19rpx; color: #fff; background: #8a4a26; border-radius: 6rpx; padding: 2rpx 10rpx; margin-left: 10rpx; }
.barn { font-size: 25rpx; color: #8a4a26; font-weight: 600; }

/* 问答 */
.qno { display: block; font-size: 21rpx; color: #b4552d; }
.q { display: block; font-size: 30rpx; color: #4a3c28; line-height: 1.8; margin: 12rpx 0 20rpx; }
.opts { display: flex; flex-wrap: wrap; justify-content: space-between; }
.opt { width: 48.5%; margin: 0 0 14rpx; padding: 18rpx 8rpx; text-align: center; font-size: 26rpx; border: 1rpx solid #e0d0ac; border-radius: 12rpx; background: #fff; color: #5c503e; box-sizing: border-box; }
.opt.sel { border-color: #8a4a26; background: #f7efdd; }
.opt.yes { border-color: #4a7c3f; background: #eaf3e6; color: #3d6b33; }
.opt.no { border-color: #b03a22; background: #fbeae5; color: #b03a22; }
.opt.dim { opacity: 0.45; }
.expbox { margin-top: 6rpx; background: #f7efdd; border-radius: 14rpx; padding: 20rpx; }
.expver { display: block; font-size: 26rpx; font-weight: 600; }
.exptxt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.85; margin-top: 8rpx; }
.btn { display: block; width: 100%; box-sizing: border-box; background: #8a4a26; color: #fff; text-align: center; padding: 20rpx 0; border-radius: 14rpx; font-size: 29rpx; letter-spacing: 3rpx; margin-top: 16rpx; }
.btn.ghost { background: #efe2c4; color: #8a4a26; }
.btn.next { margin-top: 16rpx; }
.tiprow { margin-top: 10rpx; }
.tip { font-size: 22rpx; color: #8a4a26; border-bottom: 1rpx dashed #b4552d; padding-bottom: 3rpx; }
.tip.off { color: #b0a184; border-bottom: 1rpx dashed #d8cbb0; }
.hinttxt { display: block; font-size: 23rpx; color: #5c503e; line-height: 1.8; margin-top: 12rpx; background: #f7efdd; border-radius: 12rpx; padding: 16rpx; }
</style>
