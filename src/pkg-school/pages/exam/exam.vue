<template>
  <view class="ewrap">
    <!-- ① 门口：各章考选列表 -->
    <block v-if="mode === 'list'">
      <!-- 课程切换（2026-10-02：考选随课程分流，八字默认、六壬自成一账） -->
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

      <!-- 2026-11-15 过渡期显式标注：课程仍讲通行掌诀一系，起课页已换江氏一脉，不悄悄两套并存 -->
      <view v-if="cid === liurenId" class="jnote">
        <text class="jn-t">关 于 两 套 起 法</text>
        <text class="jn-b">{{ courseNote }}</text>
      </view>

      <!-- 六壬考选门口：六宫科普引导卡（2026-10-29 加） -->
      <liuren-gongcard v-if="cid === liurenId" />
      <!-- 六宫口诀记忆卡（2026-10-30 加）：背一背 + 考一考 -->
      <liuren-juecard v-if="cid === liurenId" />

      <view class="ecap">
        <text class="ect">{{ rank.n }} · 官声 {{ credit }}</text>
        <text class="ecs">课考关底：整章混合二十题，答对十六题就算过。考不过可重考，不耽误下一章。</text>
      </view>

      <view
        v-for="e in list"
        :key="e.hall"
        class="hall"
        :class="{ lock: !e.open, done: e.passed }"
        @tap="enter(e)"
      >
        <view class="hhead">
          <text class="hno">{{ '一二三四五六'[e.hall] }}</text>
          <view class="hmeta">
            <text class="hname">{{ e.n }} · 课考关底</text>
            <text class="hsub">{{ e.desc }}</text>
          </view>
          <text v-if="!e.open" class="hcnt lockt">未开</text>
          <text v-else-if="e.passed" class="hcnt">✓ 及第</text>
          <text v-else class="hcnt">待考</text>
        </view>
        <view class="hbar">
          <view class="hfill" :style="{ width: Math.round((e.done / Math.max(1, e.total)) * 100) + '%' }"></view>
        </view>
        <text v-if="!e.open" class="h-lock">先生说：这一章 {{ e.total }} 课还有 {{ e.total - e.done }} 课没走完，先去「入室修习」。</text>
        <text v-else class="h-open">
          今日可考 ·{{ e.passed ? ' 最佳 ' + e.best + ' / 20 · 已考 ' + e.tries + ' 次' : ' 尚未及第' }}
        </text>
      </view>

      <view class="btn ghost" @tap="back">回 书 院</view>
    </block>

    <!-- ② 卷中：二十题 -->
    <block v-else-if="mode === 'quiz'">
      <view class="qtop">
        <text class="qt-l">{{ curName }} · {{ hallName }} · 课考关底</text>
        <text class="qt-r">第 {{ si + 1 }} / {{ total }} 题</text>
      </view>
      <view class="qbar"><view class="qfill" :style="{ width: Math.round(((si + (showExplain ? 1 : 0)) / total) * 100) + '%' }"></view></view>

      <view v-if="cur" class="qcard">
        <text v-if="cur._lname" class="qtag">出自「{{ cur._lname }}」</text>
        <text class="qtitle">{{ cur.q }}</text>
        <view
          v-for="(o, i) in cur.opts"
          :key="'o' + i"
          class="opt"
          :class="optCls(i)"
          @tap="pick(i)"
        >
          <text class="optx">{{ '甲乙丙丁戊己'[i] }}</text>
          <text class="optt">{{ o }}</text>
        </view>
        <view v-if="showExplain" class="exp">
          <text class="e-line" :class="{ ok: rightNow }">{{ rightNow ? '答对了' : '答错了' }} —— 正解「{{ cur.ans }}」</text>
          <text class="e-line dim">「{{ cur.exp }}」</text>
        </view>
        <view class="qbtns">
          <view v-if="!showExplain" class="qbtn ghost" @tap="quit">先交白卷</view>
          <view v-else class="qbtn" @tap="next">{{ lastOne ? '交 卷' : '下 一 题' }}</view>
        </view>
      </view>
    </block>

    <!-- ③ 放榜 -->
    <block v-else>
      <view class="rcard" :class="{ pass: res.passed }">
        <text class="r-title">{{ res.passed ? '及 第' : '未 第' }}</text>
        <text class="r-big">{{ res.right }} <text class="r-unit">/ {{ res.total }}</text></text>
        <text class="r-rate">答对 {{ res.rate }}% · 及第线 80%</text>
        <text v-if="res.passed && gain > 0" class="r-credit">官声 +{{ gain }}</text>
        <text v-else-if="res.passed" class="r-tip">这一章今日的官声已记过了，明日再考还能再记一次。</text>
        <text v-else class="r-tip">还差 {{ res.pass - res.right }} 题。考不过不扣什么，回炉再考便是。</text>
        <view v-if="rankUp" class="r-up">晋秩：{{ rankUp.from }} → {{ rankUp.to }}</view>
      </view>

      <view v-if="wrongList.length" class="wrongs">
        <text class="w-t">回头再看的几题</text>
        <view v-for="(q, i) in wrongList" :key="'w' + i" class="w-item">
          <text class="w-src">「{{ q._lname }}」</text>
          <text class="w-q">{{ q.q }}</text>
          <text class="w-a">正解：{{ q.ans }} —— {{ q.exp }}</text>
        </view>
      </view>

      <view class="btns">
        <view class="btn ghost" @tap="retake">再 考 一 次</view>
        <view class="btn" @tap="back">回 书 院</view>
      </view>
    </block>
  </view>
</template>

<script>
import { prog, saveProg, creditTotal, addExam, rankOf, repTotal, exams, lastCourse, setLastCourse } from '../../../store/progress.js';
import { attachProgress } from '../../../logic/quiz.js';
import { mkExam, gradeExam, examList, EXAM_N, EXAM_PASS } from '../../../logic/exam.js';
import { ALL_OPEN, progOf } from '../../../logic/lesson.js'; // 测试期：随 lesson.js 全开关，考选各章一并放行
import { courseOf, openCourses, DEFAULT_COURSE, C_LIUREN } from '../../../data/courses.js';
import liurenGongcard from '../../../components/liuren-gongcard/liuren-gongcard.vue';
import liurenJuecard from '../../../components/liuren-juecard/liuren-juecard.vue';
import { JS_COURSE_NOTE } from '../../../data/liuren-jiang.js';

export default {
  components: { liurenGongcard, liurenJuecard },
  data() {
    return {
      cid: DEFAULT_COURSE,
      liurenId: C_LIUREN, // ⚠️ Options API：模板访问不到 import 的裸常量，必须在 data 暴露
      courseNote: JS_COURSE_NOTE, // 过渡期显式标注（Options API 模板只能读 data）

      curName: '',
      courses: [],
      mode: 'list', // list | quiz | done
      list: [],
      credit: 0,
      rank: { n: '蒙士' },
      hall: 0,
      hallName: '',
      total: EXAM_N,
      pass: EXAM_PASS,
      qs: [],
      si: 0,
      picks: [],
      chosen: -1,
      correctIdx: -1,
      showExplain: false,
      rightNow: false,
      res: null,
      gain: 0,
      rankUp: null,
      wrongList: [],
    };
  },
  computed: {
    cur() {
      return this.qs[this.si] || null;
    },
    lastOne() {
      return this.si >= this.qs.length - 1;
    },
  },
  onLoad(q) {
    attachProgress(prog(), saveProg);
    // 课程可由链接带入（带 course 的入口照旧）；不带就认「最近学的课」——
    // 府邸书院一级目录没有课程上下文，六壬学生点进来不能发八字卷。
    const want = (q && q.course) || lastCourse();
    this.cid = openCourses().some((c) => c.id === want) ? want : DEFAULT_COURSE;
    setLastCourse(this.cid);
    this.refresh();
    // 从别处带着章节号进来：直接开考
    if (q && q.hall !== undefined && q.hall !== '') {
      const h = Number(q.hall);
      const e = this.list[h];
      if (e && e.open) this.start(h);
    }
  },
  onShow() {
    if (this.mode === 'list') this.refresh();
  },
  methods: {
    switchC(id) {
      if (id === this.cid) return;
      this.cid = id;
      setLastCourse(id);
      this.refresh();
    },
    refresh() {
      const p = prog();
      const cid = this.cid;
      this.curName = courseOf(cid).name;
      this.courses = openCourses().map((c) => ({
        id: c.id, name: c.name, sub: c.sub,
        done: Object.keys(progOf(p, c.id)).length,
        total: c.curriculum.length,
      }));
      this.list = examList(progOf(p, cid), exams(cid), ALL_OPEN, cid);
      this.credit = creditTotal();
      this.rank = rankOf(repTotal());
    },
    enter(e) {
      if (!e.open) {
        uni.showToast({ title: '这一章还有 ' + (e.total - e.done) + ' 课没走完', icon: 'none', duration: 2000 });
        return;
      }
      this.start(e.hall);
    },
    start(hall) {
      const p = prog();
      const ex = mkExam(hall, progOf(p, this.cid), ALL_OPEN, this.cid);
      if (!ex || !ex.qs.length) {
        uni.showToast({ title: '这一章走完才有得考', icon: 'none' });
        return;
      }
      this.hall = hall;
      this.hallName = (this.list[hall] || {}).n || '';
      this.qs = ex.qs;
      this.total = ex.qs.length;
      this.pass = ex.pass;
      this.si = 0;
      this.picks = [];
      this.chosen = -1;
      this.correctIdx = -1;
      this.showExplain = false;
      this.rightNow = false;
      this.res = null;
      this.gain = 0;
      this.rankUp = null;
      this.wrongList = [];
      this.mode = 'quiz';
    },
    pick(i) {
      if (this.showExplain) return;
      const c = this.cur;
      if (!c) return;
      this.chosen = i;
      const ok = c.opts[i] === c.ans;
      this.rightNow = ok;
      this.correctIdx = c.opts.indexOf(c.ans);
      this.picks[this.si] = ok;
      this.showExplain = true;
    },
    optCls(i) {
      if (!this.showExplain) return this.chosen === i ? 'sel' : '';
      if (i === this.correctIdx) return 'yes';
      if (i === this.chosen) return 'no';
      return 'dim';
    },
    quit() {
      uni.showModal({
        title: '交白卷',
        content: '没答的题都算错，仍可重考。这就交卷？',
        success: (r) => { if (r.confirm) this.submit(); },
      });
    },
    next() {
      if (!this.lastOne) {
        this.si++;
        this.chosen = -1;
        this.correctIdx = -1;
        this.showExplain = false;
        return;
      }
      this.submit();
    },
    submit() {
      const beforeRep = repTotal();
      const res = gradeExam(this.qs, this.picks);
      const r = addExam(this.hall, res, this.cid);
      const afterRep = creditTotal();
      const rb = rankOf(beforeRep);
      const ra = rankOf(afterRep);
      this.res = res;
      this.gain = r.gain;
      this.rankUp = ra.n !== rb.n ? { from: rb.n, to: ra.n } : null;
      this.rank = ra;
      this.credit = afterRep;
      this.wrongList = res.wrong.slice(0, 5).map((i) => this.qs[i]).filter(Boolean);
      this.mode = 'done';
      /* 当日第二次考过：官声不发（防刷），话要说明白，不然学生以为记漏了 */
      const word = !res.passed
        ? '未第 · 再考无妨'
        : (r.gain > 0 ? '及第 · 官声 +' + r.gain : '及第 · 今日官声已记过，明日再考仍有');
      uni.showToast({ title: word, icon: 'none', duration: 2000 });
    },
    retake() {
      this.start(this.hall);
    },
    back() {
      uni.navigateBack();
    },
  },
};
</script>

<style>
.ewrap { padding: 20rpx 24rpx 60rpx; background: #f3ead6; min-height: 100vh; }
/* 课程切换（与书院同一套视觉，别各画一套） */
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
.ecap { background: #fff8e8; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; }
.ect { font-size: 15px; font-weight: 500; color: #4a3a1c; }
.ecs { display: block; font-size: 12px; color: #6b5630; line-height: 1.7; margin-top: 6px; }
/* 过渡期两套起法显式标注（2026-11-15） */
.jnote { background: #fdf4e2; border-left: 3px solid #c9a86a; border-radius: 8px;
  padding: 10px 14px; margin-bottom: 12px; }
.jn-t { display: block; font-size: 12px; font-weight: 600; color: #8a6f3c; letter-spacing: 1px; }
.jn-b { display: block; font-size: 12px; color: #6b5630; line-height: 1.7; margin-top: 5px; }

.hall { background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; }
.hall.lock { opacity: 0.62; }
.hall.done { border-color: #9cbb6a; background: #fbfaf0; }
.hhead { display: flex; align-items: center; }
.hno { font-size: 20px; color: #a4561c; margin-right: 12px; }
.hmeta { flex: 1; }
.hname { display: block; font-size: 15px; color: #3d2f14; }
.hsub { display: block; font-size: 11px; color: #a08a5c; margin-top: 2px; }
.hcnt { font-size: 12px; color: #a4561c; }
.hcnt.lockt { color: #aaa; }
.hbar { height: 6px; background: rgba(120, 100, 60, 0.14); border-radius: 3px; margin-top: 10px; overflow: hidden; }
.hfill { height: 100%; background: #c8863a; border-radius: 3px; }
.h-lock { display: block; font-size: 12px; color: #8a6f3c; margin-top: 8px; line-height: 1.7; }
.h-open { display: block; font-size: 12px; color: #8a6f3c; margin-top: 8px; }

.qtop { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
.qt-l { font-size: 14px; color: #4a3a1c; }
.qt-r { font-size: 12px; color: #a08a5c; }
.qbar { height: 6px; background: rgba(120, 100, 60, 0.14); border-radius: 3px; overflow: hidden; margin-bottom: 14px; }
.qfill { height: 100%; background: #c8863a; }
.qcard { background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 16px; }
.qtag { font-size: 11px; color: #a08a5c; }
.qtitle { display: block; font-size: 16px; color: #3d2f14; line-height: 1.7; margin: 6px 0 14px; }
.opt { display: flex; align-items: flex-start; padding: 12px 12px; border: 0.5px solid rgba(120, 100, 60, 0.16); border-radius: 10px; margin-bottom: 10px; }
.optx { color: #a08a5c; margin-right: 10px; font-size: 13px; }
.optt { flex: 1; font-size: 14px; color: #3d2f14; line-height: 1.6; }
.opt.sel { border-color: #c8863a; background: #fffaf0; }
.opt.yes { border-color: #7fa653; background: #f2f7e8; }
.opt.no { border-color: #c2503c; background: #fbf0ed; }
.opt.dim { opacity: 0.55; }
.exp { margin-top: 4px; padding: 12px; background: #f6f1e2; border-radius: 10px; }
.e-line { display: block; font-size: 12px; color: #6b5630; line-height: 1.8; }
.e-line.ok { color: #55802c; }
.e-line.dim { margin-top: 6px; }
.qbtns { margin-top: 16px; display: flex; justify-content: flex-end; }
.qbtn { padding: 9px 22px; border-radius: 8px; background: #c8863a; color: #fff; font-size: 14px; }
.qbtn.ghost { background: transparent; color: #8a6f3c; border: 0.5px solid rgba(120, 100, 60, 0.3); }

.rcard { background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 22px 16px; text-align: center; }
.rcard.pass { border-color: #9cbb6a; background: #fbfaf0; }
.r-title { display: block; font-size: 18px; color: #4a3a1c; letter-spacing: 2px; }
.r-big { display: block; font-size: 46px; color: #a4561c; margin-top: 10px; line-height: 1.1; }
.r-unit { font-size: 18px; color: #a08a5c; }
.r-rate { display: block; font-size: 12px; color: #8a6f3c; margin-top: 6px; }
.r-credit { display: block; font-size: 15px; color: #55802c; margin-top: 12px; font-weight: 500; }
.r-tip { display: block; font-size: 12px; color: #8a6f3c; margin-top: 12px; }
.r-up { display: inline-block; font-size: 13px; color: #a4561c; margin-top: 10px; }

.wrongs { margin-top: 14px; background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 14px 16px; }
.w-t { font-size: 13px; color: #4a3a1c; }
.w-item { margin-top: 12px; padding-top: 12px; border-top: 0.5px solid rgba(120, 100, 60, 0.14); }
.w-src { font-size: 11px; color: #a08a5c; }
.w-q { display: block; font-size: 13px; color: #3d2f14; line-height: 1.7; margin-top: 3px; }
.w-a { display: block; font-size: 12px; color: #6b5630; line-height: 1.7; margin-top: 4px; }

.btns { display: flex; gap: 12px; margin-top: 16px; }
.btn { flex: 1; text-align: center; padding: 12px 0; border-radius: 8px; background: #c8863a; color: #fff; font-size: 14px; }
.btn.ghost { background: transparent; color: #8a6f3c; border: 0.5px solid rgba(120, 100, 60, 0.3); }
</style>
