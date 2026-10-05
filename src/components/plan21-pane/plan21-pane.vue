<template>
  <view class="cwrap" :class="{ plain: !showTabbar }">
    <!-- 灵泉浇灌本命神 · 做成一件事后的反馈 -->
    <view v-if="springFx" class="springfx">
      <view class="sfx-main">灵泉 +{{ springFx.add }}</view>
      <view v-if="springFx.stageUp" class="sfx-sub up">本命神 · 进阶「{{ springFx.stageName }}」</view>
      <view v-else class="sfx-sub">{{ springFx.react }}</view>
    </view>

    <!-- 今日卡 -->
    <view class="ccard today">
      <view class="td-top">
        <text class="td-day">第 {{ cur }} 天</text>
        <text class="td-stage">{{ card ? card.stage.name : '' }} · 二十一日</text>
      </view>
      <text v-if="dayWord" class="td-word">{{ dayWord }}</text>
      <view class="td-prog">
        <text class="pbt">已达成 {{ prog.doneN }}/{{ totalN }} 天</text>
        <view class="bar"><view class="fill" :style="{ width: prog.pct + '%' }"></view></view>
      </view>
      <text class="td-meta">相续 {{ streak.n }} 日 · 灵泉 {{ spring }} · 已读知时帖 {{ readN }}/96</text>
      <view class="td-note" @tap="readTodayNote">
        <text class="tn-l">今日一帖</text>
        <text class="tn-r">已读 {{ readN }}/96 · 读一帖 →</text>
      </view>
    </view>

    <!-- 通关 -->
    <view v-if="prog.finished" class="ccard finish">
      <text class="fin-n">{{ badge.name }}</text>
      <text class="fin-q">「{{ badge.quote }}」</text>
      <text class="fin-s">—— {{ badge.src }}</text>
      <text class="fin-w">{{ badge.word }}</text>
      <text v-if="gangWord" class="fin-g">{{ gangWord }}</text>
      <view class="fin-btn" @tap="doRestart">再走一轮</view>
      <text class="fin-tip">重开不再发官声 —— 这一轮是给自己走的。</text>
    </view>

    <!-- 中止（连断三天） -->
    <view v-else-if="prog.broken" class="ccard finish">
      <text class="fin-n">这一轮断了</text>
      <text class="fin-w">连着三天没记上，这一轮就先到这儿。不是没做到，是这一段日子本来就不由人。</text>
      <view class="fin-btn" @tap="doRestart">重开一轮</view>
      <text class="fin-tip">重开从头走，官声不再发（发过的也不收回）。</text>
    </view>

    <!-- 今日三件 -->
    <view v-else-if="card" class="ccard">
      <view class="jt">今 日 三 件</view>
      <view
        v-for="(it, i) in card.items"
        :key="'t' + it.k"
        class="task"
        :class="{ done: isDone(it), main: i === 0 }"
      >
        <view class="tk-l">
          <text class="tk-n">{{ it.gang }}</text>
          <text v-if="it.tag" class="tk-tag">{{ it.tag }}</text>
        </view>
        <view class="tk-b">
          <view class="tk-t">{{ it.t }}</view>
          <text class="tk-h">{{ it.hint }}</text>
          <view v-if="it.quote" class="tk-q">「{{ it.quote }}」—— {{ it.src }}</view>
        </view>
        <view class="tk-r">
          <view v-if="isDone(it)" class="tk-ok">已做</view>
          <!-- 学习格：真学完 / 真问过（学习足迹有账）才显示「记上」，点了才落账；
               没学完就还是「去…」—— 真实记录是否过关，不靠白点（2026-10-04 主人令） -->
          <view v-else-if="it.kind === 'link' && canCheck(it)" class="tk-go ok" @tap="doneLink(it)">记上这一件</view>
          <view v-else class="tk-go" @tap="goOrStart(it)">{{ kindWord(it) }}</view>
        </view>
      </view>
      <view class="tk-sum">
        <text class="tk-sn">今日 {{ prog0.n }}/3 件</text>
        <text class="tk-ss">{{ prog0.n >= 2 ? '今天这一格记上了' : '再做成一件，今天就算来过' }}</text>
      </view>
    </view>

    <!-- 复盘：素材三张周表下面那行「第 N 天复盘：____」 -->
    <view v-if="card && card.review" class="ccard">
      <view class="jt">第 {{ cur }} 天 复 盘</view>
      <text class="rv-q">{{ reviewAsk }}</text>
      <textarea
        class="rv-in"
        v-model="reviewText"
        :maxlength="500"
        placeholder="想写几句就写几句，写一句也算。"
        placeholder-class="rv-ph"
      />
      <view class="rv-btn" @tap="saveReview">{{ reviewSaved ? '改一改再记下' : '记下' }}</view>
      <text class="rv-src">「{{ reviewQuote }}」—— {{ reviewSrc }}</text>
    </view>

    <!-- 补卡 -->
    <view v-if="missed.length && !prog.finished && !prog.broken" class="ccard">
      <view class="jt">补 上 落 下 的</view>
      <view v-for="d in missed" :key="'m' + d" class="mend">
        <view class="md-l">
          <text class="md-n">第 {{ d }} 天</text>
          <text class="md-t">{{ taskOf(d) ? taskOf(d).t : '' }}</text>
        </view>
        <view class="md-btn" :class="{ off: !mend.free && mend.paidLeft <= 0 }" @tap="doMend(d)">
          {{ mendBtnWord }}
        </view>
      </view>
      <text class="md-tip">落下的一天不必补做动作，记上这一格就好 —— 补上的格子不发官声。</text>
    </view>

    <!-- 三阶段 -->
    <view class="ccard">
      <view class="jt">三 阶 段</view>
      <view v-for="s in prog.stageDone" :key="'s' + s.i" class="stg">
        <view class="sg-h">
          <text class="sg-n">{{ s.name }}</text>
          <text class="sg-c">{{ s.done }}/{{ s.total }}</text>
        </view>
        <view class="bar"><view class="fill" :style="{ width: (s.done / s.total * 100) + '%' }"></view></view>
        <text class="sg-w">{{ stageWord(s.i) }}</text>
      </view>
    </view>

    <view class="ccard tipcard">
      <text class="tip-t">怎么算完成</text>
      <text class="tip-s">计时的事要陪着走完那段时间，起身的事要离开屏幕真去做 —— 点一下不算。</text>
      <text class="tip-s">一天三件，做成两件就算今天来过；只做一件不算。</text>
      <text class="tip-s">{{ fallback }}</text>
    </view>

    <view class="jlink" @tap="goNotes">
      <text class="jl-l">知时帖 · 帖柜</text>
      <text class="jl-r">已读 {{ readN }}/96 · 翻一翻 →</text>
    </view>
    <view class="jlink" @tap="goJournal">
      <text class="jl-l">起居注</text>
      <text class="jl-r">看看这些天走过的 →</text>
    </view>

    <!-- 测试用跳日条：只在 H5 出现。主人测完由阿辰把 data/plan21.js 的开关改 false，整条撤掉。
         ⚠️ 用 #ifdef H5 而不是只靠 v-if：否则模板文本照样进小程序包，提审版里留「调试」二字不好看。 -->
    <!-- #ifdef H5 -->
    <view v-if="testOpen" class="tbar">
      <view class="tbar-h">
        <text class="tbar-t">调试 · 跳日</text>
        <text class="tbar-d">当前第 {{ cur }} 天</text>
      </view>
      <view class="tbar-bs">
        <text class="tbar-b" @tap="testNext">下一日 ›</text>
        <text class="tbar-b" @tap="testJump(8)">第 8 天</text>
        <text class="tbar-b" @tap="testJump(15)">第 15 天</text>
        <text class="tbar-b" @tap="testJump(21)">第 21 天</text>
        <text class="tbar-b warn" @tap="testReset">重置</text>
      </view>
      <text class="tbar-n">跳过的日子按补卡记账，不发官声。测完这条会撤掉。</text>
    </view>
    <!-- #endif -->

    <text class="disc">{{ disclaimer }}</text>

    <!-- 底部五宫格导航：仅独立页模式显示 -->
    <view class="tabbar" v-if="showTabbar">
      <view v-for="t in tabs" :key="t.key" class="tab" :class="{ on: t.key === 'course' }" @tap="goTab(t.key)">
        <text class="ti">{{ t.icon }}</text>
        <text class="tn">{{ t.name }}</text>
        <view v-if="t.key === 'course' && todoBadge > 0" class="tbadge">{{ todoBadge }}</view>
      </view>
    </view>

    <!-- 进行中：计时陪伴 / 起身等待 -->
    <view v-if="task" class="full">
      <view class="f-top">
        <text class="f-t">{{ task.title }}</text>
        <text class="f-h">{{ task.hint }}</text>
      </view>
      <view class="f-circle" :class="{ pause: !task.since }">
        <text class="f-left">{{ leftStr }}</text>
        <text class="f-sub">{{ task.since ? (task.kind === 'timer' ? '陪你走完' : '先去做') : '已暂停' }}</text>
      </view>
      <view class="f-line">{{ waitLine }}</view>
      <view class="f-btns">
        <view class="fbtn ghost" @tap="quitTask">{{ task.since ? '先走' : '关闭' }}</view>
        <view v-if="!task.since" class="fbtn" @tap="resumeTask">继续</view>
        <view v-else class="fbtn" :class="{ off: !canFinish }" @tap="finishTask">
          {{ canFinish ? '做完了' : '还差 ' + left + ' 秒' }}
        </view>
      </view>
      <view v-if="taskMini" class="f-mini" @tap="finishMini">
        <text class="fm-t">{{ taskMini }}</text>
        <text class="fm-s">做不动就做最小的这一件，也算 →</text>
      </view>
      <text v-if="leaveWord" class="f-word">{{ leaveWord }}</text>
    </view>

    <!-- 知时帖 -->
    <view v-if="note" class="mask" @tap="closeNote">
      <view class="notecard" @tap.stop>
        <view class="nt-top">
          <text class="nt-zhi">{{ note.tag }}</text>
          <view class="nt-r">
            <text class="nt-name">{{ note.t }}</text>
            <text class="nt-span">{{ note.sub }}</text>
          </view>
        </view>
        <view class="nt-body">
          <text class="nt-q">「{{ note.q }}」</text>
          <text class="nt-src">—— {{ note.s }}</text>
          <text class="nt-bai">{{ note.b }}</text>
        </view>
        <view class="nt-ok" @tap="closeNote">收下这一帖</view>
        <text v-if="noteMend" class="nt-mend">读满五帖，得续脉符一张</text>
      </view>
    </view>
  </view>
</template>

<script>
import {
  PLAN_TOTAL, PLAN_PER_DAY, PLAN_PASS,
  PLAN_STAGES, PLAN_BADGE, PLAN_MINI_FALLBACK, PLAN_DISCLAIMER, PLAN_TEST_OPEN,
  PLAN_REVIEW_ASK, PLAN_REVIEW_QUOTE, PLAN_REVIEW_SRC,
} from '../../data/plan21.js';
import { taskOf, gangWordOf, stageIndexOf, dayWordOf } from '../../logic/plan21.js';
import { pickNote, noteById, noteDecorate, allNotes } from '../../logic/course-notes.js';
import { shichenAt, solarTst, todayKey } from '../../logic/course-clock.js';
import {
  taskCreate, taskElapsed, taskLeft, taskCanFinish, taskPause,
  taskResume, taskQuit, taskLeaveWord, waitingLines,
} from '../../logic/course-timer.js';
import {
  planProgress, planDone, planMend, planRestart, planMendState, planReadNote,
  planReviewSave, planTestJump, planTestNext, planTestReset,
} from '../../store/plan21.js';
import { courseLng, noteState, noteReadN, streakState } from '../../store/course.js';
import { studyOf } from '../../store/studylog.js';
import { godStageOf, godReact } from '../../logic/chart-view.js';
import { setGodFx } from '../../store/godfx.js';
import { setPendingTab } from '../../store/navtab.js';

const WAIT_LINES = allNotes().map((n) => n.q + ' —— ' + n.s);

export default {
  name: 'plan21-pane',
  props: {
    /** 是否处于显示状态（府邸里 = cur === 'course'） */
    active: { type: Boolean, default: true },
    /** 独立页模式才渲染自己的底部 Tab */
    showTabbar: { type: Boolean, default: false },
  },
  data() {
    return {
      totalN: PLAN_TOTAL,
      passN: PLAN_PASS,
      perDay: PLAN_PER_DAY,
      disclaimer: PLAN_DISCLAIMER,
      fallback: PLAN_MINI_FALLBACK,
      badge: PLAN_BADGE,
      /** 测试跳日条是否渲染（data/plan21.js 的开关；测完改 false 即撤） */
      testOpen: !!PLAN_TEST_OPEN,
      stages: PLAN_STAGES,
      prog: { doneN: 0, pct: 0, finished: false, broken: false, stageDone: [] },
      prog0: { n: 0 },
      card: null,
      cur: 1,
      /** 今日那句话（主人拟的 21 句，一天一句，见 data/plan21.js 的 PLAN_DAY_WORDS） */
      dayWord: '',
      missed: [],
      mend: { free: 3, paidLeft: 3, cost: 10 },
      todayItems: [],
      /** 复盘日写下的话（素材周表下面那行） */
      reviewText: '',
      reviewSaved: false,
      reviewAsk: PLAN_REVIEW_ASK[0],
      reviewQuote: PLAN_REVIEW_QUOTE,
      reviewSrc: PLAN_REVIEW_SRC,
      gangWord: '',
      streak: { n: 0 },
      spring: 0,
      readN: 0,
      tabs: [
        { key: 'ming', icon: '📜', name: '命籍' },
        { key: 'guan', icon: '🔮', name: '观象' },
        { key: 'course', icon: '📖', name: '二十一日' },
        { key: 'yuan', icon: '📚', name: '书院' },
        { key: 'she', icon: '⚙️', name: '设置' },
      ],
      /**
       * 学习格：跳出去的是哪一件（0 = 没出去过）。只为回来后对一次账，不参与判定 ——
       * 判定只认学习足迹（真学完 / 真问过才给「记上这一件」）。
       */
      pendingK: 0,
      task: null,
      taskId: 0,
      taskMini: '',
      leftStr: '00:00',
      left: 0,
      canFinish: false,
      waitLine: '',
      leaveWord: '',
      note: null,
      noteMend: 0,
      springFx: null,
      timer: null,
    };
  },
  computed: {
    /**
     * 角标：**今天还差几件**（不是还剩几天 —— 21 天那个数太大，挂角标上没意义）。
     * 今天这一格记上了 / 通关 / 中止 → 不显示。
     */
    todoBadge() {
      if (this.prog.finished || this.prog.broken) return 0;
      return Math.max(0, Math.min(PLAN_PASS, PLAN_PASS - (Number(this.prog0.n) || 0)));
    },
    mendBtnWord() {
      if (this.mend.free > 0) return '免费补上';
      if (this.mend.paidLeft > 0) return '以 ' + this.mend.cost + ' 官声补上';
      return '补不了了';
    },
  },
  watch: {
    active(v) {
      if (v) this.refresh();
      else this.pauseForHide();
    },
  },
  mounted() {
    this.refresh();
  },
  beforeUnmount() {
    this.stopTick();
  },
  methods: {
    taskOf: taskOf,
    pauseForHide() {
      if (this.task && this.task.since) this.task = taskQuit(this.task, Date.now());
      this.stopTick();
    },
    refresh() {
      const p = planProgress();
      this.prog = p.prog;
      this.card = p.card;
      this.cur = p.cur;
      this.dayWord = dayWordOf(p.cur);
      this.missed = p.missed;
      this.mend = p.mend;
      this.todayItems = p.todayItems || [];
      this.prog0 = { n: Number(p.todayN) || 0 };
      this.streak = streakState();
      this.spring = noteState().spring;
      this.readN = noteReadN();
      this.gangWord = gangWordOf(p.state);
      // 复盘：只在第 7 / 14 / 21 天出现，三周各一句提问
      if (p.card && p.card.review) {
        this.reviewText = p.review || '';
        this.reviewSaved = !!String(p.review || '').length;
        this.reviewAsk = PLAN_REVIEW_ASK[stageIndexOf(Number(p.cur))] || PLAN_REVIEW_ASK[0];
      } else {
        this.reviewText = '';
        this.reviewSaved = false;
      }
      // 学习格自动对账：从学本事 / 问师父回来（onShow 会走这里），今天真学完过 / 真问过
      // → 自动记上，toast 一声。不满足就不记 —— 真实记录是否过关（2026-10-04 主人令）。
      this.autoCheckStudy();
    },
    /** 学习格对账：今天的足迹够哪一件，就替玩家记上哪一件（走同一条结算口子） */
    autoCheckStudy() {
      if (!this.card || !Array.isArray(this.card.items)) return;
      const self = this;
      this.card.items.forEach((it) => {
        if (this.isDone(it) || !this.canCheck(it)) return;
        const st = studyOf();
        const word = it.check === 'ask' ? '问过师父了' : '学完一课了';
        uni.showToast({ title: word + '，这一件给你记上', icon: 'none', duration: 2200 });
        self.taskId = Number(it.k);
        self.commitDone();
      });
    },
    /** ⚠️ 按唯一键 k 判定（= d*10+col）：一天三格同一天序号，旧写法会把三件一起点亮 */
    isDone(it) {
      return this.todayItems.indexOf(Number(it.k)) >= 0;
    },
    saveReview() {
      const t = String(this.reviewText || '').trim();
      if (!t) { uni.showToast({ title: '写一句再记下', icon: 'none' }); return; }
      const r = planReviewSave(this.cur, t);
      if (r && r.ok) {
        this.reviewSaved = true;
        uni.showToast({ title: '记下了', icon: 'none' });
      }
    },
    kindWord(it) {
      if (it.kind === 'link') return it.gobtn || '去做';
      return it.kind === 'timer' ? it.min + ' 分钟' : '去做';
    },
    /**
     * 学习格能不能记上：只认今天的学习足迹 —— 真学完过一课（check='lesson'）
     * 或真问出去过一句（check='ask'）。跳没跳过页不作数，白点记不上。
     */
    canCheck(it) {
      if (it.kind !== 'link' || !it.check) return false;
      const st = studyOf();
      return (Number(st[it.check]) || 0) > 0;
    },
    /** 学习格跳去做；其余照原路子（计时 / 起身） */
    goOrStart(it) {
      if (it.kind === 'link') this.goLink(it);
      else this.startAct(it);
    },
    goLink(it) {
      const url = it.go;
      if (!url) { this.startAct(it); return; }
      const self = this;
      this.pendingK = Number(it.k);
      uni.navigateTo({
        url: url,
        fail() {
          self.pendingK = 0;
          uni.showToast({ title: '这门课还没开，先去府邸看看', icon: 'none' });
        },
      });
    },
    /** 学习格记上：走与计时/起身同一条结算口子 */
    doneLink(it) {
      this.taskId = Number(it.k);
      this.pendingK = 0;
      this.commitDone();
    },
    stageWord(i) {
      const s = PLAN_STAGES[i];
      return s ? s.goal : '';
    },
    startAct(it) {
      if (this.isDone(it)) return;
      this.taskId = Number(it.k);
      this.taskMini = it.mini || '';
      this.task = taskCreate(it, Date.now());
      this.leaveWord = '';
      this.stopTick();
      this.tick();
      const self = this;
      this.timer = setInterval(function () { self.tick(); }, 1000);
    },
    tick() {
      if (!this.task) return;
      const now = Date.now();
      const el = taskElapsed(this.task, now);
      this.left = taskLeft(this.task, now);
      this.leftStr = this.pad(Math.floor(this.left / 60)) + ':' + this.pad(this.left % 60);
      this.canFinish = taskCanFinish(this.task, now);
      this.waitLine = waitingLines(WAIT_LINES, el, 120) || '';
    },
    pad(n) { return String(n).padStart(2, '0'); },
    stopTick() {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
    },
    quitTask() {
      if (!this.task) return;
      const now = Date.now();
      if (this.task.since) {
        this.leaveWord = taskLeaveWord(this.task, now);
        this.task = taskQuit(this.task, now);
      } else {
        const w = this.leaveWord;
        this.task = null;
        this.stopTick();
        if (w) uni.showToast({ title: w, icon: 'none' });
        return;
      }
      this.stopTick();
      this.tick();
    },
    /**
     * 顶部返回键的兜（页面 onBackPress 调）：有浮层先关浮层、回列表；都不开则放行。
     * 2026-10-04 主人定：H5 返回键一律「返回上一页」—— 计时浮层 / 知时帖不算一页，
     * 返回键不该把人直接退到输入生辰页。返回 true 表示已拦下处理，页面别退。
     */
    backClose() {
      if (this.note) { this.closeNote(); return true; }
      if (!this.task) return false;
      if (this.task.since) {
        // 计时在走：问一句再走，不默默丢掉这段时间
        const self = this;
        uni.showModal({
          title: '计时还没走完',
          content: '「' + this.task.title + '」正在计时，先走的话这一段就先不记了。',
          confirmText: '先走',
          cancelText: '继续计时',
          success(res) {
            if (res && res.confirm) {
              const w = self.leaveWord || taskLeaveWord(self.task, Date.now());
              self.task = null;
              self.taskMini = '';
              self.stopTick();
              if (w) uni.showToast({ title: w, icon: 'none' });
            }
          },
        });
      } else {
        this.quitTask(); // 已暂停：跟「关闭」一个走法（回列表 + 温柔提醒）
      }
      return true;
    },
    resumeTask() {
      this.task = taskResume(this.task, Date.now());
      this.leaveWord = '';
      this.tick();
      this.stopTick();
      const self = this;
      this.timer = setInterval(function () { self.tick(); }, 1000);
    },
    /** 中途认最小版：直接算这一件做成（文案里已说明「做一件也算」） */
    finishMini() {
      const self = this;
      uni.showModal({
        title: '就做最小的这一件',
        content: self.taskMini + ' —— 这也算这一件做成了。',
        confirmText: '算我做成了',
        cancelText: '再试试',
        success(res) {
          if (res && res.confirm) self.commitDone();
        },
      });
    },
    finishTask() {
      if (!this.task) return;
      if (!taskCanFinish(this.task, Date.now())) {
        uni.showToast({ title: '还差一点点，再等一会儿', icon: 'none' });
        return;
      }
      this.commitDone();
    },
    /** 记一件并结算（做成两件时发官声、灵泉、相续；达成一日弹一帖） */
    commitDone() {
      const id = this.taskId;
      this.task = null;
      this.taskMini = '';
      this.stopTick();
      const items = this.todayItems.slice();
      if (items.indexOf(id) < 0) items.push(id);
      const wasPass = this.prog0.n >= PLAN_PASS;
      const r = planDone(this.cur, items.length, null, items);
      this.todayItems = items;
      this.prog0 = { n: items.length };

      // ⚠️ 达成与否都走同一条 refresh：标题、三件、进度、复盘一次刷齐。
      //    旧写法在达成那条路上只刷 cur / prog，**不刷 card** —— 标题换成新的一格、
      //    卡里还是旧的那一格，主人看到的就是「今日三件整块变了」（2026-10-05 反馈）。
      //    现在 logic 层的 curDayOf 有「当天锁定」，同一格里做成几件都不会换格。
      this.refresh();

      // 达成一日 → 弹一帖（只在这一天刚跨过达成线那一次）
      if (!wasPass && this.prog0.n >= PLAN_PASS && !this.note) {
        this.drawNote();
      }

      // 灵泉浇灌本命神
      const add = Number(r && r.springAdd) || 0;
      if (add > 0) {
        const sp = noteState().spring;
        const up = godStageOf(sp - add).i < godStageOf(sp).i;
        const gs = godStageOf(sp);
        const fx = { add: add, stageUp: up, stageName: gs.name, react: godReact(godStageOf(sp).i) };
        this.springFx = fx;
        setGodFx(fx);
        clearTimeout(this._fxT);
        this._fxT = setTimeout(() => { this.springFx = null; }, 2200);
      }
    },
    doMend(d) {
      const self = this;
      const st = planMendState();
      if (st.none) {
        uni.showToast({ title: '补卡用完了，只能重开这一轮', icon: 'none' });
        return;
      }
      const pay = st.free <= 0;
      if (!pay) {
        const r = planMend(d, false);
        if (r && r.ok) {
          uni.showToast({ title: r.word, icon: 'none' });
          self.refresh();
        }
        return;
      }
      uni.showModal({
        title: '以 ' + st.cost + ' 官声补上第 ' + d + ' 天',
        content: '落下的这一天不用补做动作，记上这一格就好。补上的格子不发官声。',
        confirmText: '以 ' + st.cost + ' 官声换',
        cancelText: '先不补',
        success(res) {
          if (!res || !res.confirm) return;
          const r = planMend(d, true);
          if (r && r.ok) {
            uni.showToast({ title: r.word, icon: 'none' });
            self.refresh();
          } else {
            uni.showToast({ title: (r && r.hint) || '补不上', icon: 'none' });
          }
        },
      });
    },
    doRestart() {
      const self = this;
      uni.showModal({
        title: '重开一轮',
        content: '从第一天重新走。重开不再发官声（发过的也不收回）。',
        confirmText: '重开',
        cancelText: '再想想',
        success(res) {
          if (!res || !res.confirm) return;
          planRestart();
          self.refresh();
        },
      });
    },
    /** 抽一帖并记已读（达成一日 / 点「今日一帖」都走这里） */
    drawNote() {
      const now = new Date();
      const tst = solarTst(now, courseLng());
      const sc = shichenAt(tst.hour);
      let note = pickNote({
        jieqi: '', month: now.getMonth() + 1, zhi: sc.zhi,
        key: todayKey(now), seq: this.prog.doneN + 1,
      }, noteState().read);
      if (!note) note = noteById('sc-' + sc.zhi);
      const r = planReadNote(note.id);
      this.noteMend = r && r.got ? 1 : 0;
      this.note = noteDecorate(note);
      this.refresh();
    },
    closeNote() { this.note = null; this.noteMend = 0; },
    readTodayNote() { if (!this.note) this.drawNote(); },
    goNotes() { uni.navigateTo({ url: '/pkg-school/pages/notes/notes' }); },
    goJournal() { uni.navigateTo({ url: '/pkg-school/pages/journal/journal' }); },

    /* ---- 测试跳日（PLAN_TEST_OPEN 开着才有按钮；函数内部另有守卫） ---- */
    testJump(n) {
      const r = planTestJump(n);
      if (!r || !r.ok) { uni.showToast({ title: (r && r.hint) || '跳不了', icon: 'none' }); return; }
      this.refresh();
      uni.showToast({ title: '跳到第 ' + r.day + ' 天', icon: 'none' });
    },
    testNext() {
      const r = planTestNext();
      if (!r || !r.ok) { uni.showToast({ title: (r && r.hint) || '跳不了', icon: 'none' }); return; }
      this.refresh();
    },
    testReset() {
      const self = this;
      uni.showModal({
        title: '重置二十一日',
        content: '进度与跳日痕迹会清空，回到第 1 天。官声已发的不会收回。',
        confirmText: '重置',
        success(res) {
          if (!res.confirm) return;
          planTestReset();
          self.refresh();
          uni.showToast({ title: '已回到第 1 天', icon: 'none' });
        },
      });
    },
    goTab(key) {
      if (key === 'course') return;
      if (!this.showTabbar) { this.$emit('switch', key); return; }
      setPendingTab(key);
      const pages = getCurrentPages();
      if (pages && pages.length > 1) uni.navigateBack();
      else uni.reLaunch({ url: '/pages/home/home' });
    },
  },
};
</script>

<style>
.cwrap { padding: 12px 14px 96px; background: #f3ead6; min-height: 100vh; }
.cwrap.plain { min-height: auto; }

.tabbar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; background: #fffcf3; border-top: 1rpx solid #ead9b8; padding-bottom: env(safe-area-inset-bottom); z-index: 20; }
.tab { flex: 1; text-align: center; padding: 14rpx 0 12rpx; position: relative; }
.tab.on { background: #f3e3c8; }
.ti { display: block; font-size: 36rpx; line-height: 40rpx; }
.tn { display: block; font-size: 22rpx; color: #7c7059; margin-top: 4rpx; }
.tab.on .tn { color: #8a4a26; font-weight: 600; }
.tbadge { position: absolute; top: 8rpx; left: 50%; margin-left: 8rpx; min-width: 28rpx; height: 28rpx;
  padding: 0 6rpx; box-sizing: border-box; border-radius: 14rpx; background: #b3452f; color: #fff;
  font-size: 18rpx; line-height: 28rpx; text-align: center; }

.springfx { position: fixed; left: 50%; top: 38%; transform: translate(-50%, -50%);
  background: rgba(74, 58, 28, 0.92); color: #fff7e6; border-radius: 16px; padding: 18px 26px;
  text-align: center; z-index: 50; box-shadow: 0 8px 30px rgba(74, 58, 28, 0.35); }
.sfx-main { font-size: 22px; font-weight: 600; letter-spacing: 1px; }
.sfx-sub { font-size: 13px; margin-top: 8px; color: #f0d9a8; }
.sfx-sub.up { color: #ffd479; font-weight: 600; }

.ccard { background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; }
.today { background: #fff8e8; }
.td-top { display: flex; align-items: baseline; justify-content: space-between; }
.td-day { font-size: 20px; font-weight: 600; color: #4a3a1c; }
.td-stage { font-size: 13px; color: #8a6f3c; }
.td-word { display: block; font-size: 13px; color: #a4561c; line-height: 1.7; margin-top: 6px; }
.td-prog { margin-top: 12px; }
.pbt { font-size: 12px; color: #6b5630; }
.bar { height: 6px; background: rgba(120, 100, 60, 0.14); border-radius: 3px; margin-top: 6px; overflow: hidden; }
.fill { height: 100%; background: #c8863a; border-radius: 3px; }
.td-meta { display: block; font-size: 12px; color: #8a6f3c; margin-top: 10px; }
.td-note { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; padding-top: 10px; border-top: 1px dashed #e2d3b4; }
.tn-l { font-size: 12px; color: #8a4a26; letter-spacing: 2px; }
.tn-r { font-size: 12px; color: #a4561c; }

.jt { font-size: 13px; font-weight: 500; color: #4a3a1c; letter-spacing: 2px; margin-bottom: 10px; }
.task { display: flex; align-items: flex-start; padding: 12px 0; border-bottom: 0.5px solid rgba(120, 100, 60, 0.14); }
.task.done { opacity: 0.55; }
/* ⚠️ 三纲标签是三个字（养生/养心/养行），比原来的「主/轮」宽，字号要收一点 */
.tk-l { width: 42px; text-align: center; margin-right: 8px; }
.tk-n { display: block; font-size: 12px; color: #a4561c; }
.tk-tag { display: inline-block; margin-top: 4px; font-size: 10px; color: #8a6a3a; border: 1px solid #ddcdaa; border-radius: 3px; padding: 0 4px; }
.task.main .tk-n { font-weight: 600; }
.tk-g { display: block; font-size: 10px; color: #a08a5c; margin-top: 2px; }
.tk-b { flex: 1; }
.tk-t { font-size: 15px; color: #3d2f14; }
.tk-h { display: block; font-size: 11px; color: #8a6f3c; margin-top: 4px; line-height: 1.7; }
.tk-q { display: block; font-size: 11px; color: #a08a5c; margin-top: 4px; line-height: 1.6; }
.tk-r { width: 64px; text-align: right; }
.tk-go { display: inline-block; font-size: 12px; color: #fff; background: #c8863a; border-radius: 6px; padding: 6px 10px; }
.tk-go.ok { background: #6f8f5a; }
.tk-ok { display: inline-block; font-size: 12px; color: #8a6f3c; padding: 6px 10px; }
.tk-sum { display: flex; align-items: baseline; justify-content: space-between; padding-top: 12px; }
.rv-q { display: block; font-size: 13px; color: #3d2f14; margin-bottom: 10px; line-height: 1.7; }
.rv-in { width: 100%; box-sizing: border-box; min-height: 80px; font-size: 13px; color: #3d2f14; background: #faf4e6; border: 1px solid #e2d3ae; border-radius: 8px; padding: 10px; line-height: 1.7; }
.rv-ph { color: #b9a685; font-size: 12px; }
.rv-btn { display: inline-block; margin-top: 10px; font-size: 12px; color: #fff; background: #c8863a; border-radius: 6px; padding: 7px 14px; }
.rv-src { display: block; margin-top: 10px; font-size: 11px; color: #a08a5c; }
.tk-sn { font-size: 13px; color: #a4561c; font-weight: 600; }
.tk-ss { font-size: 11px; color: #8a6f3c; }

.mend { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 0.5px solid rgba(120, 100, 60, 0.14); }
.md-l { flex: 1; }
.md-n { font-size: 13px; color: #4a3a1c; }
.md-t { display: block; font-size: 11px; color: #8a6f3c; margin-top: 2px; }
.md-btn { font-size: 12px; color: #a4561c; border: 0.5px solid rgba(200, 134, 58, 0.5); border-radius: 6px; padding: 6px 10px; }
.md-btn.off { color: #aaa; border-color: #ddd; }
.md-tip { display: block; font-size: 11px; color: #8a6f3c; margin-top: 10px; line-height: 1.7; }

.stg { padding: 10px 0; border-bottom: 0.5px solid rgba(120, 100, 60, 0.14); }
.stg:last-child { border-bottom: 0; }
.sg-h { display: flex; align-items: baseline; justify-content: space-between; }
.sg-n { font-size: 14px; color: #3d2f14; }
.sg-c { font-size: 12px; color: #8a6f3c; }
.sg-w { display: block; font-size: 11px; color: #a08a5c; margin-top: 6px; line-height: 1.6; }

.finish { text-align: center; background: #fff8e8; }
.fin-n { font-size: 20px; font-weight: 600; color: #a4561c; letter-spacing: 2px; }
.fin-q { display: block; font-size: 14px; color: #4a3a1c; margin-top: 12px; line-height: 1.8; }
.fin-s { display: block; font-size: 11px; color: #a08a5c; text-align: right; }
.fin-w { display: block; font-size: 13px; color: #6b5630; margin-top: 12px; line-height: 1.8; }
.fin-g { display: block; font-size: 12px; color: #a4561c; margin-top: 8px; }
.fin-btn { display: inline-block; margin-top: 16px; font-size: 14px; color: #fff; background: #c8863a; border-radius: 8px; padding: 10px 26px; }
.fin-tip { display: block; font-size: 11px; color: #a08a5c; margin-top: 10px; }

.tipcard { background: #f6f1e2; }
.tip-t { font-size: 13px; font-weight: 500; color: #4a3a1c; }
.tip-s { display: block; font-size: 12px; color: #6b5630; margin-top: 6px; line-height: 1.7; }
.disc { display: block; font-size: 11px; color: #9a8a68; line-height: 1.7; padding: 4px 6px 10px; }
.jlink { display: flex; align-items: center; justify-content: space-between; background: #fffdf6;
  border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 13px 16px; margin-bottom: 12px; }
.jl-l { font-size: 14px; color: #4a3a1c; }
.jl-r { font-size: 12px; color: #a4561c; }

/* 测试跳日条：测完整块撤掉，样式一并删 */
/* #ifdef H5 */
.tbar { background: #f4efe2; border: 0.5px dashed rgba(140, 110, 50, 0.45); border-radius: 12px;
  padding: 12px 14px; margin-bottom: 12px; }
.tbar-h { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.tbar-t { font-size: 13px; color: #6d5a2f; }
.tbar-d { font-size: 12px; color: #a4561c; }
.tbar-bs { display: flex; flex-wrap: wrap; }
.tbar-b { font-size: 12px; color: #4a3a1c; background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.28);
  border-radius: 8px; padding: 6px 11px; margin-right: 8px; margin-bottom: 6px; }
.tbar-b.warn { color: #8a4b2a; }
.tbar-n { display: block; font-size: 11px; color: #9a8558; margin-top: 2px; }
/* #endif */

.full { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: #f7efdd; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; }
.f-top { text-align: center; }
.f-t { font-size: 19px; font-weight: 500; color: #3d2f14; }
.f-h { display: block; font-size: 12px; color: #8a6f3c; margin-top: 6px; }
.f-circle { width: 200px; height: 200px; border-radius: 50%; margin-top: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff8e8; border: 1px solid #e0cba0; }
.f-circle.pause { background: #f1ece0; }
.f-left { font-size: 40px; color: #a4561c; }
.f-sub { font-size: 12px; color: #8a6f3c; margin-top: 4px; }
.f-line { font-size: 13px; color: #6b5630; text-align: center; margin-top: 20px; line-height: 1.8; padding: 0 12px; }
.f-btns { display: flex; gap: 12px; margin-top: 24px; }
.fbtn { padding: 10px 22px; border-radius: 8px; background: #c8863a; color: #fff; font-size: 14px; }
.fbtn.ghost { background: transparent; color: #8a6f3c; border: 0.5px solid rgba(120, 100, 60, 0.3); }
.fbtn.off { background: #ddd3bf; color: #fff; }
.f-mini { margin-top: 20px; text-align: center; }
.fm-t { font-size: 13px; color: #a4561c; }
.fm-s { display: block; font-size: 11px; color: #8a6f3c; margin-top: 4px; }
.f-word { font-size: 12px; color: #8a6f3c; margin-top: 18px; }

.mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(40, 30, 10, 0.42); display: flex; align-items: center; justify-content: center; z-index: 40; }
.notecard { width: 84%; background: #fffdf6; border-radius: 14px; padding: 18px; }
.nt-top { display: flex; align-items: center; }
.nt-zhi { font-size: 32px; color: #a4561c; margin-right: 14px; }
.nt-name { font-size: 16px; font-weight: 500; color: #3d2f14; display: block; }
.nt-span { font-size: 11px; color: #8a6f3c; display: block; margin-top: 2px; }
.nt-body { margin-top: 14px; }
.nt-q { font-size: 15px; color: #3d2f14; line-height: 1.8; display: block; }
.nt-src { font-size: 11px; color: #a08a5c; display: block; text-align: right; margin-top: 4px; }
.nt-bai { font-size: 13px; color: #6b5630; line-height: 1.8; display: block; margin-top: 12px; }
.nt-ok { text-align: center; font-size: 14px; color: #a4561c; padding-top: 16px; }
.nt-mend { display: block; text-align: center; font-size: 12px; color: #8a6f3c; padding-top: 8px; }
</style>
