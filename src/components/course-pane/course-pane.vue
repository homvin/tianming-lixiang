<template>
  <view class="cwrap" :class="{ plain: !showTabbar }">
    <!-- 灵泉浇灌本命神 · 打课后反馈闭环 -->
    <view v-if="springFx" class="springfx">
      <view class="sfx-main">灵泉 +{{ springFx.add }}</view>
      <view v-if="springFx.stageUp" class="sfx-sub up">本命神 · 进阶「{{ springFx.stageName }}」</view>
      <view v-else class="sfx-sub">{{ springFx.react }}</view>
    </view>
    <!-- 今日日课卡 -->
    <view class="ccard today">
      <view class="td-top">
        <text class="td-date">{{ lunarText }}</text>
        <text class="td-lunar" v-if="lt">{{ lt.day }}日</text>
        <text class="td-jq" v-if="jieqi">· {{ jieqi }}</text>
      </view>
      <view class="td-clock">
        <view class="ck">
          <text class="ck-l">北京时间</text>
          <text class="ck-v">{{ clockStr }}</text>
        </view>
        <view class="ck">
          <text class="ck-l">真太阳时</text>
          <text class="ck-v hi">{{ tstStr }}</text>
        </view>
        <view class="ck">
          <text class="ck-l">此刻</text>
          <text class="ck-v hi">{{ scZhi }}时 · {{ scName }}</text>
        </view>
      </view>
      <view class="td-fix" v-if="city">按 {{ city }}（东经 {{ lng }}°）校正 · {{ delta }}</view>
      <view class="td-fix" v-else>未录生辰，暂按北京时间（东经 120°）计</view>
      <view class="td-quote">「{{ fs.text }}」</view>
      <view class="td-src">—— {{ fs.src }}</view>
      <view class="td-prog">
        <text class="pbt">今日 {{ done }}/{{ totalN }} 课 · {{ done >= passN ? '已功成' : '再做 ' + (passN - done) + ' 课就功成' }}</text>
        <view class="bar"><view class="fill" :style="{ width: pct + '%' }"></view></view>
      </view>
      <view class="td-meta">相续 {{ streak.n }} 日 · 灵泉 {{ spring }} · 已读知时帖 {{ readN }}/12</view>
      <view class="td-yang" @tap="goYaoshi">
        <text class="ty-l">今日宜养</text>
        <text class="ty-r">{{ yang.wx }}行 · {{ yang.short }}</text>
        <text class="ty-s">—— {{ yang.src }}（{{ yang.why }}）›</text>
      </view>
      <!-- 知时帖常驻入口：此前只有打完一课才弹一张，96 帖基本没人见着 -->
      <view class="td-note" @tap="readTodayNote">
        <text class="tn-l">今日一帖</text>
        <text class="tn-r">已读 {{ readN }}/96 · 读一帖 →</text>
      </view>
    </view>

    <!-- 四课 -->
    <view
      v-for="c in list"
      :key="c.key"
      class="ccard les"
      :class="{ on: c.status === 'open', done: c.status === 'done', off: c.status === 'after' || c.status === 'before' }"
      @tap="openActs(c)"
    >
      <view class="les-l">
        <view class="les-zhi" :class="{ on: c.status === 'open' }">{{ c.zhi }}</view>
        <text class="les-si">{{ c.si }}·{{ c.siWord }}</text>
      </view>
      <view class="les-b">
        <view class="les-t">
          {{ c.name }}
          <text class="les-tag" v-if="c.status === 'done'">已做</text>
          <text class="les-tag on" v-else-if="c.status === 'open'">此刻</text>
          <text class="les-tag off" v-else-if="c.status === 'after'">已过</text>
          <text class="les-tag off" v-else>未到</text>
        </view>
        <view class="les-w">{{ c.winStr }}</view>
        <view class="les-q">「{{ c.quote }}」</view>
      </view>
      <text class="arrow">›</text>
    </view>

    <!-- 随时课：四课都有时辰，这一课没有 —— 什么时候打开都有事可做。
         不计四课进度、不给灵泉，只保相续 + 打完弹一帖（口径见 data/daycourse.js 的 ANYTIME） -->
    <view class="ccard anytime" :class="{ off: anyLeft <= 0 }" @tap="openAny">
      <view class="an-l"><text class="an-i">随</text></view>
      <view class="an-b">
        <view class="an-t">
          随时课
          <text class="an-tag" :class="{ off: anyLeft <= 0 }">{{ anyLeft > 0 ? '今日还可做 ' + anyLeft + ' 件' : '今日已做 ' + anyMax + ' 件' }}</text>
        </view>
        <view class="an-s">{{ anyDesc }}</view>
      </view>
      <text class="arrow">›</text>
    </view>

    <!-- 今日一课 · 小六壬卡已撤（2026-10-01 主人拍板：观象屏已有「小六壬 · 起课」卡，日课不再重复挂） -->

    <view class="ccard tipcard">
      <text class="tip-t">怎么算完成</text>
      <text class="tip-s">计时课要陪着走完那段时间，起身课要离开屏幕真去做 —— 点一下不算。</text>
      <text class="tip-s">中途退出只是暂停，已走过的时间都留着，明天接着来。</text>
      <text class="tip-s">随时课不拘时辰，一天最多 {{ anyMax }} 件；它不计入四课，也不给灵泉，只算「今天来过」。</text>
    </view>

    <view class="jlink" @tap="goNotes">
      <text class="jl-l">知时帖 · 帖柜</text>
      <text class="jl-r">已读 {{ readN }}/96 · 翻一翻 →</text>
    </view>
    <view class="jlink" @tap="goJournal">
      <text class="jl-l">起居注</text>
      <text class="jl-r">看看这些天走过的 →</text>
    </view>

    <text class="disc">{{ disclaimer }}</text>

    <!-- 底部五宫格导航：仅独立页模式显示（府邸内嵌时用府邸自己的 Tab，避免双份） -->
    <view class="tabbar" v-if="showTabbar">
      <view v-for="t in tabs" :key="t.key" class="tab" :class="{ on: t.key === 'course' }" @tap="goTab(t.key)">
        <text class="ti">{{ t.icon }}</text>
        <text class="tn">{{ t.name }}</text>
        <view v-if="t.key === 'course' && totalN - done > 0" class="tbadge">{{ totalN - done }}</view>
      </view>
    </view>

    <!-- 选一件去做 -->
    <view v-if="showActs" class="mask" @tap="closeActs">
      <view class="sheet" @tap.stop>
        <text class="sh-t">{{ cur.name }} · 选一件去做</text>
        <view v-for="(a, i) in cur.acts" :key="'a' + i" class="act" @tap="startAct(a)">
          <view class="act-l">
            <text class="act-t">{{ a.t }}</text>
            <text class="act-s">{{ a.hint }}</text>
          </view>
          <text class="act-k">{{ a.kind === 'timer' ? a.min + ' 分钟' : a.hold + ' 秒' }}</text>
        </view>
        <view class="sh-x" @tap="closeActs">先不选</view>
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
      <text v-if="leaveWord" class="f-word">{{ leaveWord }}</text>
    </view>

    <!-- 知时帖（96 帖池：时辰 / 五行 / 四气 / 节气 / 典故） -->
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
import { COURSES, COURSE_DISCLAIMER, FOUR_SEASONS, COURSE_PASS, COURSE_TOTAL, ANYTIME, ANYTIME_MAX } from '../../data/daycourse.js';
import { lunarToday, jieqiToday, solarTst, shichenAt, courseList, anytimeCard, pad2, todayKey } from '../../logic/course-clock.js';
import { allNotes, noteById, pickNote, noteDecorate } from '../../logic/course-notes.js';
import { todayYang } from '../../logic/yaoshi.js';
import { getChart } from '../../store/session.js';
import { taskCreate, taskElapsed, taskLeft, taskCanFinish, taskPause, taskResume, taskQuit, taskLeaveWord, waitingLines } from '../../logic/course-timer.js';
import { courseLng, cityName, todayRec, punchCourse, streakState, readNote, noteState, noteReadN, anytimeStat, anytimeDone } from '../../store/course.js';
import { godStageOf, godReact } from '../../logic/chart-view.js';
import { setGodFx } from '../../store/godfx.js';
import { setPendingTab } from '../../store/navtab.js';

// 计时页底部轮换的短句：取全部 96 帖，比只用十二时辰帖厚得多
const WAIT_LINES = allNotes().map((n) => n.q + ' —— ' + n.s);

// 帖子的角标与副题由 logic/course-notes.js 的 noteDecorate 统一给（帖柜页共用同一份）
const decorate = noteDecorate;

/**
 * 日课面板：2026-09-29 由独立页抽成组件。
 * - 府邸内嵌（active 受控 / showTabbar=false）：五个 Tab 全部瞬时切换，不再有页面左右转场；
 *   切走时（active=false）沿用原页 onHide 语义——挂着的计时暂停、时钟停走。
 * - 独立页薄壳（pages/course/course）传 showTabbar=true 兜底直连 URL。
 */
export default {
  name: 'course-pane',
  props: {
    /** 是否处于显示状态（府邸里 = cur === 'course'）；由显示转隐藏时暂停进行中的功课 */
    active: { type: Boolean, default: true },
    /** 独立页模式才渲染自己的底部 Tab */
    showTabbar: { type: Boolean, default: false },
  },
  data() {
    return {
      lt: null,
      passN: COURSE_PASS,
      totalN: COURSE_TOTAL,
      lunarText: '',
      jieqi: '',
      clockStr: '--:--',
      tstStr: '--:--',
      scZhi: '子',
      scName: '夜半',
      jing: '',
      city: '',
      lng: 120,
      delta: '±0 分',
      fs: FOUR_SEASONS,
      disclaimer: COURSE_DISCLAIMER,
      yang: { wx: '木', short: '', src: '', why: '' },
      list: [],
      done: 0,
      pct: 0,
      /** 随时课：不拘时辰的兜底（不计四课进度、不给灵泉，只保相续 + 弹一帖） */
      anyDesc: ANYTIME.desc,
      anyN: 0,
      anyLeft: ANYTIME_MAX,
      anyMax: ANYTIME_MAX,
      streak: { n: 0 },
      spring: 0,
      readN: 0,
      showActs: false,
      tabs: [
        { key: 'ming', icon: '📜', name: '命籍' },
        { key: 'guan', icon: '🔮', name: '观象' },
        { key: 'course', icon: '📖', name: '日课' },
        { key: 'yuan', icon: '📚', name: '书院' },
        { key: 'she', icon: '⚙️', name: '设置' },
      ],
      cur: { name: '', acts: [] },
      task: null,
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
  watch: {
    /** 显示 ⇄ 隐藏：等价于原页面的 onShow / onHide */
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
    /** 原页面 onHide 语义：离开即暂停，不让挂着的计时悄悄走完 */
    pauseForHide() {
      if (this.task && this.task.since) this.task = taskQuit(this.task, Date.now());
      this.stopTick();
    },
    refresh() {
      const now = new Date();
      const lng = courseLng();
      const tst = solarTst(now, lng);
      const sc = shichenAt(tst.hour);
      this.lt = lunarToday(now);
      this.lunarText = this.lt ? this.lt.y + '年' + this.lt.mCn + '月' + this.lt.dCn : '';
      this.jieqi = jieqiToday(now);
      this.clockStr = tst.clockStr;
      this.tstStr = tst.str;
      this.scZhi = sc.zhi;
      this.scName = sc.name;
      this.jing = sc.jingFull;
      this.city = cityName();
      this.lng = lng;
      this.delta = tst.deltaLabel;

      const rec = todayRec();
      this.list = courseList(tst.minutes, rec.rec);
      this.done = this.list.filter((c) => c.status === 'done').length;
      this.pct = Math.round((this.done / COURSES.length) * 100);
      this.streak = streakState();
      const a = anytimeStat();
      this.anyN = a.n;
      this.anyLeft = a.left;
      this.anyMax = a.max;
      this.spring = noteState().spring;
      this.readN = noteReadN();
      // 今日宜养：只按命籍决定「今天先提哪一行」，提示文字是通用稿
      try {
        this.yang = todayYang(getChart(), now.getMonth() + 1);
      } catch (e9) {
        this.yang = { wx: '木', short: '夜卧早起，广步于庭', src: '《素问·四气调神大论》', why: '按当季' };
      }
      // （今日一课卡已撤，不再有 lrt 需要刷新）
    },
    goYaoshi() {
      uni.navigateTo({ url: '/pkg-tool/pages/yaoshi/yaoshi' });
    },
    openActs(c) {
      if (c.status === 'done') {
        uni.showToast({ title: '这一课今天做过了', icon: 'none' });
        return;
      }
      // 2026-09-29 主人拍板：不到时辰不许做功课——「到什么时辰，做什么事」才是本意
      if (c.status === 'before') {
        uni.showToast({ title: '未到时辰，' + c.winStr + ' 才开这一课', icon: 'none' });
        return;
      }
      if (c.status === 'after') {
        uni.showToast({ title: '这一课的时辰已过，明日再来', icon: 'none' });
        return;
      }
      this.cur = c;
      this.showActs = true;
    },
    closeActs() {
      this.showActs = false;
    },
    startAct(a) {
      this.showActs = false;
      this.task = taskCreate(a, Date.now());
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
      this.leftStr = pad2(Math.floor(this.left / 60)) + ':' + pad2(this.left % 60);
      this.canFinish = taskCanFinish(this.task, now);
      const line = waitingLines(WAIT_LINES, el, 120);
      this.waitLine = line || '';
    },
    stopTick() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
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
     * 顶部返回键的兜（页面 onBackPress 调）—— 与 plan21-pane 同口径（2026-10-04 主人定）：
     * 浮层开着时返回键先关浮层，不把人退到输入生辰页。本面板已撤入口、代码留档，
     * 若日恢复挂载，行为自动一致。
     */
    backClose() {
      if (this.note) { this.closeNote(); return true; }
      if (!this.task) return false;
      if (this.task.since) {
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
              self.stopTick();
              if (w) uni.showToast({ title: w, icon: 'none' });
            }
          },
        });
      } else {
        this.quitTask();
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
    finishTask() {
      if (!this.task) return;
      if (!taskCanFinish(this.task, Date.now())) {
        uni.showToast({ title: '还差一点点，再等一会儿', icon: 'none' });
        return;
      }
      const key = this.cur.key;
      this.task = null;
      this.stopTick();
      // 随时课：不计四课进度、不给灵泉（防随时可刷），只保相续 + 弹一帖
      if (key === ANYTIME.key) {
        const r = anytimeDone();
        this.anyN = r.n;
        this.anyLeft = r.left;
        this.anyMax = r.max;
        this.streak = r.streak;
        if (!r.added) {
          uni.showToast({ title: '今日随时课做满 ' + r.max + ' 件了，明日再来', icon: 'none' });
        }
        this.drawNote();
        return;
      }
      const res = punchCourse(key);

      // 灵泉浇灌本命神：打完课 → 灵泉 +N，本命神给出反应；若成长阶进阶则特别提示
      if (res && res.add > 0) {
        const before = (Number(res.spring) || 0) - (Number(res.add) || 0);
        const beforeStage = godStageOf(before).i;
        const afterStage = godStageOf(res.spring).i;
        const up = afterStage > beforeStage;
        const gs = godStageOf(res.spring);
        this.springFx = {
          add: res.add,
          stageUp: up,
          stageName: gs.name,
          react: godReact(afterStage),
        };
        // 写一份给府邸本命神卡：切回观象 tab 时，卦象位 / 神像位播放同一段浇灌 / 进阶动画
        setGodFx({
          add: res.add,
          stageUp: up,
          stageName: gs.name,
          react: godReact(afterStage),
        });
        clearTimeout(this._fxT);
        this._fxT = setTimeout(() => { this.springFx = null; }, 2200);
      }

      this.drawNote();
    },
    /**
     * 抽一帖并记已读（打完课 / 点「今日一帖」都走这里）
     * 贴题优先：今日节气 → 当季 → 时辰五行 → 时辰帖 → 典故兜底；未读优先
     */
    drawNote() {
      const now = new Date();
      const seq = this.done + 1;
      let note = pickNote({
        jieqi: this.jieqi, month: now.getMonth() + 1, zhi: this.scZhi,
        key: todayKey(now), seq: seq,
      }, noteState().read);
      if (!note) note = noteById('sc-' + this.scZhi);
      const r = readNote(note.id);
      this.noteMend = r && r.got ? 1 : 0;
      this.note = decorate(note);
      this.refresh();
    },
    closeNote() {
      this.note = null;
      this.noteMend = 0;
    },
    /** 今日一帖：知时帖的常驻入口（此前只有打完一课才弹，96 帖基本没人见着） */
    readTodayNote() {
      if (this.note) return;
      this.drawNote();
    },
    /** 随时课：不拘时辰，任何时候都能挑一件去做 */
    openAny() {
      if (this.anyLeft <= 0) {
        uni.showToast({ title: '今日随时课做满 ' + this.anyMax + ' 件了，明日再来', icon: 'none' });
        return;
      }
      this.cur = anytimeCard(todayKey(new Date()));
      this.showActs = true;
    },
    goNotes() {
      uni.navigateTo({ url: '/pkg-school/pages/notes/notes' });
    },
    goJournal() {
      uni.navigateTo({ url: '/pkg-school/pages/journal/journal' });
    },
    /** 底部 Tab（仅独立页模式）：其余分区记下要落的分区，退回府邸由 onShow 落位 */
    goTab(key) {
      if (key === 'course') return;
      if (!this.showTabbar) {
        // 府邸内嵌：直接让府邸切分区
        this.$emit('switch', key);
        return;
      }
      setPendingTab(key);
      // 从府邸点进来的正常退回；H5 直接输网址进日课页时没有上一页，就重进府邸
      const pages = getCurrentPages();
      if (pages && pages.length > 1) uni.navigateBack();
      else uni.reLaunch({ url: '/pages/home/home' });
    },
  },
};
</script>

<style>
.cwrap { padding: 12px 14px 96px; background: #f3ead6; min-height: 100vh; }
/* 府邸内嵌：府邸自己的 Tab 也在页底，同样要留出底部空间 */
.cwrap.plain { min-height: auto; }

/* 底部五宫格导航（与府邸同一份样式） */
.tabbar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; background: #fffcf3; border-top: 1rpx solid #ead9b8; padding-bottom: env(safe-area-inset-bottom); z-index: 20; }
.tab { flex: 1; text-align: center; padding: 14rpx 0 12rpx; position: relative; }
.tab.on { background: #f3e3c8; }
.ti { display: block; font-size: 36rpx; line-height: 40rpx; }
.tn { display: block; font-size: 22rpx; color: #7c7059; margin-top: 4rpx; }
.tab.on .tn { color: #8a4a26; font-weight: 600; }
.tbadge { position: absolute; top: 8rpx; left: 50%; margin-left: 8rpx; min-width: 28rpx; height: 28rpx;
  padding: 0 6rpx; box-sizing: border-box; border-radius: 14rpx; background: #b3452f; color: #fff;
  font-size: 18rpx; line-height: 28rpx; text-align: center; }
/* 灵泉浇灌本命神 · 打课后浮层反馈 */
.springfx { position: fixed; left: 50%; top: 38%; transform: translate(-50%, -50%);
  background: rgba(74, 58, 28, 0.92); color: #fff7e6; border-radius: 16px; padding: 18px 26px;
  text-align: center; z-index: 50; box-shadow: 0 8px 30px rgba(74, 58, 28, 0.35); animation: sfxIn 0.25s ease; }
@keyframes sfxIn { from { opacity: 0; transform: translate(-50%, -42%) scale(0.92); } to { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
.sfx-main { font-size: 22px; font-weight: 600; letter-spacing: 1px; }
.sfx-sub { font-size: 13px; margin-top: 8px; color: #f0d9a8; }
.sfx-sub.up { color: #ffd479; font-weight: 600; }
.ccard { background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; }
.today { background: #fff8e8; }
.td-top { display: flex; align-items: baseline; justify-content: space-between; }
.td-date { font-size: 15px; font-weight: 500; color: #4a3a1c; }
.td-lunar { font-size: 13px; color: #8a6f3c; }
.td-clock { display: flex; margin-top: 12px; }
.ck { flex: 1; }
.ck-l { display: block; font-size: 11px; color: #a08a5c; }
.ck-v { display: block; font-size: 16px; color: #5c4a26; margin-top: 2px; }
.ck-v.hi { color: #a4561c; font-weight: 500; }
.td-fix { font-size: 11px; color: #a08a5c; margin-top: 8px; }
.td-quote { font-size: 14px; color: #4a3a1c; margin-top: 12px; line-height: 1.7; }
.td-src { font-size: 11px; color: #a08a5c; text-align: right; }
.td-prog { margin-top: 12px; }
.pbt { font-size: 12px; color: #6b5630; }
.bar { height: 6px; background: rgba(120, 100, 60, 0.14); border-radius: 3px; margin-top: 6px; overflow: hidden; }
.fill { height: 100%; background: #c8863a; border-radius: 3px; }
.td-meta { font-size: 12px; color: #8a6f3c; margin-top: 10px; }
.td-yang { margin-top: 12px; padding-top: 10px; border-top: 1px dashed #e2d3b4; }
.td-note { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; padding-top: 10px; border-top: 1px dashed #e2d3b4; }
.tn-l { font-size: 12px; color: #8a4a26; letter-spacing: 2px; }
.tn-r { font-size: 12px; color: #a4561c; }
.ty-l { font-size: 12px; color: #8a4a26; letter-spacing: 2px; }
.ty-r { font-size: 13px; color: #4a3c28; margin-left: 8px; }
.ty-s { font-size: 11px; color: #a5947a; margin-left: 6px; }

.les { display: flex; align-items: center; padding: 12px 14px; }
.les.on { border-color: #c8863a; background: #fffaf0; }
.les.off { opacity: 0.5; }
.les-l { width: 44px; text-align: center; margin-right: 12px; }
.les-zhi { font-size: 22px; color: #5c4a26; line-height: 1.2; }
.les-zhi.on { color: #a4561c; }
.les-si { font-size: 11px; color: #a08a5c; }
.les-b { flex: 1; }
.les-t { font-size: 15px; color: #3d2f14; }
.les-tag { font-size: 10px; margin-left: 6px; padding: 1px 6px; border-radius: 4px; background: #ece3cf; color: #8a6f3c; }
.les-tag.on { background: #f6ddb8; color: #a4561c; }
.les-tag.off { background: #eee; color: #aaa; }
.les-w { font-size: 11px; color: #a08a5c; margin-top: 2px; }
.les-q { font-size: 12px; color: #6b5630; margin-top: 4px; }
.arrow { color: #c0ae86; font-size: 18px; }

/* 随时课：与四课同一套卡片骨架，只是左边那个字换成「随」 */
.anytime { display: flex; align-items: center; padding: 12px 14px; background: #fffaf0; border-color: rgba(200, 134, 58, 0.4); }
.anytime.off { opacity: 0.62; }
.an-l { width: 44px; text-align: center; margin-right: 12px; }
.an-i { font-size: 22px; color: #a4561c; line-height: 1.2; }
.an-b { flex: 1; }
.an-t { font-size: 15px; color: #3d2f14; }
.an-tag { font-size: 10px; margin-left: 6px; padding: 1px 6px; border-radius: 4px; background: #f6ddb8; color: #a4561c; }
.an-tag.off { background: #ece3cf; color: #8a6f3c; }
.an-s { font-size: 11px; color: #8a6f3c; margin-top: 4px; line-height: 1.6; }

.tipcard { background: #f6f1e2; }
.tip-t { font-size: 13px; font-weight: 500; color: #4a3a1c; }
.tip-s { display: block; font-size: 12px; color: #6b5630; margin-top: 6px; line-height: 1.7; }
.disc { display: block; font-size: 11px; color: #9a8a68; line-height: 1.7; padding: 4px 6px 10px; }

.mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(40, 30, 10, 0.42); display: flex; align-items: center; justify-content: center; z-index: 40; }
.sheet { width: 82%; background: #fffdf6; border-radius: 14px; padding: 16px; }
.sh-t { font-size: 15px; font-weight: 500; color: #3d2f14; }
.act { display: flex; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 0.5px solid rgba(120, 100, 60, 0.14); }
.act-t { font-size: 14px; color: #3d2f14; display: block; }
.act-s { font-size: 11px; color: #8a6f3c; display: block; margin-top: 2px; }
.act-k { font-size: 12px; color: #a4561c; }
.sh-x { text-align: center; font-size: 13px; color: #8a6f3c; padding-top: 14px; }

.full { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: #f7efdd; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; }
.f-top { text-align: center; }
.f-t { font-size: 19px; font-weight: 500; color: #3d2f14; }
.f-h { display: block; font-size: 12px; color: #8a6f3c; margin-top: 6px; }
.f-circle { width: 200px; height: 200px; border-radius: 50%; margin-top: 28px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff8e8; border: 1px solid #e0cba0; }
.f-circle.pause { background: #f1ece0; }
.f-left { font-size: 40px; color: #a4561c; }
.f-sub { font-size: 12px; color: #8a6f3c; margin-top: 4px; }
.f-line { font-size: 13px; color: #6b5630; text-align: center; margin-top: 26px; line-height: 1.8; padding: 0 12px; }
.f-btns { display: flex; gap: 12px; margin-top: 30px; }
.fbtn { padding: 10px 22px; border-radius: 8px; background: #c8863a; color: #fff; font-size: 14px; }
.fbtn.ghost { background: transparent; color: #8a6f3c; border: 0.5px solid rgba(120, 100, 60, 0.3); }
.fbtn.off { background: #ddd3bf; color: #fff; }
.f-word { font-size: 12px; color: #8a6f3c; margin-top: 18px; }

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
.jlink { display: flex; align-items: center; justify-content: space-between; background: #fffdf6;
  border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 13px 16px; margin-bottom: 12px; }
.jl-l { font-size: 14px; color: #4a3a1c; }
.jl-r { font-size: 12px; color: #a4561c; }
.td-jq { font-size: 13px; color: #a4561c; margin-left: 4px; }
</style>
