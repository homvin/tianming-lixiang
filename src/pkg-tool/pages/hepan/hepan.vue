<template>
  <view class="wrap">
    <view class="head">
      <text class="htitle">看 缘 分</text>
      <text class="hsub">{{ viewMode ? ('这是「' + aName + '」想和你一起看的缘分 · 录入你的生辰确认后解锁' + hepanLabel) : '两张盘，看你们相处的模式与长期课题' }}</text>
    </view>

    <!-- 自己 / 分享来的 TA -->
    <view class="card">
      <view class="sec">{{ viewMode ? ('TA 的命籍（来自分享）· ' + aName) : '己 · 命籍' }}</view>
      <view v-if="aChart" class="who">
        <text class="wgz">{{ aPillars }}</text>
        <text class="wmeta">{{ aGender }} · 用神 {{ aYong }}</text>
      </view>
      <view v-else class="empty">
        <text>你还没领自己的命籍</text>
        <text class="lk" @tap="goChart">去领命籍 →</text>
      </view>
    </view>

    <!-- 对方录入 / view 模式录入自己 -->
    <view class="card">
      <view class="sec">{{ viewMode ? ('录入你的生辰（确认后解锁' + hepanLabel + '）') : '对方 · 生辰（请由对方本人提供并确认）' }}</view>
      <view v-if="other" class="who">
        <text class="wgz">{{ oPillars }}</text>
        <text class="wmeta">{{ oGender }}</text>
      </view>
      <block v-else>
        <view class="form">
          <picker class="fp" mode="selector" :range="years" :value="form.yi" @change="onY">
            <view class="fpv">农历年：{{ years[form.yi] }}</view>
          </picker>
          <picker class="fp" mode="selector" :range="months" :value="form.mi" @change="onM">
            <view class="fpv">{{ months[form.mi] }}{{ form.leap ? '（闰）' : '' }}</view>
          </picker>
          <picker class="fp" mode="selector" :range="days" :value="form.di" @change="onD">
            <view class="fpv">{{ days[form.di] }} 日</view>
          </picker>
          <picker class="fp" mode="selector" :range="shichen" :value="form.si" @change="onS">
            <view class="fpv">{{ shichen[form.si] }}</view>
          </picker>
          <picker class="fp" mode="selector" :range="genders" :value="form.g" @change="onG">
            <view class="fpv">性别：{{ genders[form.g] }}</view>
          </picker>
          <view class="leapbox">
            <text>闰月</text>
            <switch :checked="form.leap" @change="onLeap" color="#b4552d" />
          </view>
        </view>
        <view class="btn ghost" @tap="computeOther">{{ viewMode ? '录入你的生辰' : ('邀请对方看' + hepanLabel) }}</view>
      </block>
      <view v-if="other" class="btn ghost del" @tap="deleteOther">{{ viewMode ? '清除已录入的生辰' : '删除对方数据' }}</view>
    </view>

    <!-- 缘分层（始终显示，未确认也只有这一层） -->
    <view v-if="report" class="card">
      <view class="sec">缘 分 层 · 民俗参考</view>
      <view class="yuan">
        <view class="yitem">
          <text class="ytag">{{ report.yuan.nayin.tag }}</text>
          <text class="ytxt">{{ report.yuan.nayin.text }}</text>
        </view>
        <view class="yitem">
          <text class="ytag">{{ report.yuan.zodiac.tag }}</text>
          <text class="ytxt">{{ report.yuan.zodiac.text }}</text>
        </view>
        <text class="ynote">{{ report.yuan.note }}</text>
      </view>
    </view>

    <!-- 第一步：先把邀请发出去（仅自己主动合盘时；view 模式下录的是自己的盘，无需此步） -->
    <view v-if="!viewMode && aChart && other" class="sharebar">
      <view class="invhint">① 先把邀请发给 TA —— 对方知情后，才能查看{{ hepanLabel }}</view>
      <button class="btn share" open-type="share">邀请对方（微信转发）</button>
      <view class="btn ghost copy" @tap="copyYuan">复制缘分文案发给 TA</view>
    </view>

    <!-- 确认开关（合规：未确认不展开完整层） -->
    <view v-if="other && !invite.canConfirm" class="confirm locked">
      <text class="ctxt">{{ hepanLabel }}要等对方知道这件事。请先点上面「邀请对方」，把邀请发给 TA，再来勾选。</text>
    </view>
    <view v-else-if="other" class="confirm">
      <switch :checked="confirmed" @change="onSwitch" color="#b4552d" />
      <text class="ctxt">{{ viewMode ? ('这是我本人的生辰，我同意查看' + hepanLabel) : ('我已把邀请发给对方，并获对方本人同意，查看' + hepanLabel) }}</text>
    </view>
    <view v-if="other && invite.invited && !viewMode" class="invok">✓ 已向这一位发出邀请（本机记录，换人需重新邀请）</view>

    <!-- 完整合盘（确认后） -->
    <view v-if="report && report.confirmed" class="card">
      <view class="relname">{{ report.name }}</view>
      <view class="scorebar">
        <text class="score">{{ report.score }}</text>
        <text class="scoretxt">{{ report.scoreText }}</text>
      </view>

      <view class="sec">相 处 层</view>
      <view v-if="report.getAlong.ganHe" class="row">
        <text class="rtag">{{ report.getAlong.ganHe.tag }}</text>
        <text class="rtxt">{{ report.getAlong.ganHe.text }}</text>
      </view>
      <view class="row">
        <text class="rtag">{{ report.getAlong.dayZhi.tag }}</text>
        <text class="rtxt">{{ report.getAlong.dayZhi.text }}</text>
      </view>

      <view class="sec">互 补 层</view>
      <view class="row">
        <text class="rtag">你的用神</text>
        <text class="rtxt">{{ report.yongFit.aFit }}</text>
      </view>
      <view class="row">
        <text class="rtag">对方用神</text>
        <text class="rtxt">{{ report.yongFit.bFit }}</text>
      </view>

      <view class="sec">五 行 层</view>
      <view v-for="(f, fi) in report.wuxing" :key="fi" class="row">
        <text class="rtag" v-if="f.wx">{{ f.wx }} 行</text>
        <text class="rtag" v-else>五行</text>
        <text class="rtxt">{{ f.text }}</text>
      </view>

      <view class="summary">{{ report.summary }}</view>
      <text class="footer">{{ report.footer }}</text>
      <text class="mini">{{ report.disclaimer }}</text>
    </view>

    <text class="mini">{{ viewMode ? ('你看到的是「' + aName + '」分享的缘分；' + hepanLabel + '需你录入并确认，且全程在本机计算。') : '本页内容仅在本机计算，对方生辰不留存、可一键删除。' }}</text>
  </view>
</template>

<script>
import { getChart } from '../../../store/session.js';
import { load, save } from '../../../store/progress.js';
import { hepanReport, chartFromLunar, pillarsStr, chartLite, fromLite, yuanFenLayer, inviteState } from '../../../logic/chart-view.js';
import { HEPAN_SHARE_TITLE, HEPAN_COPY_HEAD, HEPAN_LABEL } from '../../../data/copy-mode.js';

const SHICHEN = ['子时 23-1', '丑时 1-3', '寅时 3-5', '卯时 5-7', '辰时 7-9', '巳时 9-11', '午时 11-13', '未时 13-15', '申时 15-17', '酉时 17-19', '戌时 19-21', '亥时 21-23'];
const SHICHEN_TIME = ['23:00', '1:00', '3:00', '5:00', '7:00', '9:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'];
const YEARS = [];
for (let y = 1950; y <= 2010; y++) YEARS.push(String(y));
const MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const DAYS = [];
for (let d = 1; d <= 30; d++) DAYS.push(String(d));

export default {
  data() {
    return {
      // 对外名词走 copy-mode，别在页面上写死「合盘」
      hepanLabel: HEPAN_LABEL,
      aChart: null,
      other: null,
      confirmed: false,
      viewMode: false,
      aName: '',
      // 邀请制（乙案）：本机记录「已向哪一位发出过邀请」，换人即失效
      savedInvitePillars: '',
      years: YEARS, months: MONTHS, days: DAYS, shichen: SHICHEN, genders: ['女', '男'],
      form: { yi: 40, mi: 5, di: 14, si: 0, g: 1, leap: false },
    };
  },
  onLoad(query) {
    // 小程序默认不开启转发菜单，定义 onShareAppMessage 后需显式打开才有「转发」
    // #ifdef MP-WEIXIN
    try { uni.showShareMenu({ menus: ['shareAppMessage'] }); } catch (e) { /* 无关紧要 */ }
    // #endif
    // 来自分享：解码对方（TA）的轻量命籍，作为本次合盘的「己方」A
    if (query && query.mode === 'view' && query.d) {
      try {
        const o = JSON.parse(decodeURIComponent(query.d));
        const a = fromLite(o);
        if (a) {
          this.aChart = a;
          this.viewMode = true;
          this.aName = (query.n ? decodeURIComponent(query.n) : '') || '这位朋友';
        }
      } catch (e) {
        console.error('[hepan] 分享数据解析失败', e);
      }
    }
    // 普通进入：用自己本机命籍作为 A（分享模式下 A 已来自分享，这里不再覆盖）
    if (!this.aChart) this.aChart = getChart();
    // 读出本机「已邀请过谁」的记录（只存四柱串，不存生辰）
    try {
      const rec = load('hepan_invite', null);
      this.savedInvitePillars = rec && rec.p ? String(rec.p) : '';
    } catch (e) {
      this.savedInvitePillars = '';
    }
  },
  onShareAppMessage() {
    // 仅自己完整合盘时可分享；分享的是「己方」轻量命籍，对方打开后录入自己生辰确认解锁
    if (!this.aChart || this.viewMode) {
      return { title: HEPAN_SHARE_TITLE, path: '/pkg-tool/pages/hepan/hepan' };
    }
    const d = encodeURIComponent(JSON.stringify(chartLite(this.aChart)));
    const n = encodeURIComponent(this.aChart.name || '');
    // 走到这里说明用户确实点了转发 —— 记为「已发出邀请」
    this.markInvited();
    return {
      title: '想和你一起看看我们的缘分',
      path: '/pkg-tool/pages/hepan/hepan?mode=view&d=' + d + '&n=' + n,
    };
  },
  computed: {
    aPillars() { return this.aChart ? (this.aChart.p || pillarsStr(this.aChart)) : ''; },
    aGender() { return this.aChart ? (this.aChart.gender === 1 ? '乾造' : '坤造') : ''; },
    aYong() { return this.aChart && this.aChart.yong ? this.aChart.yong.yongWx : ''; },
    oPillars() { return this.other ? pillarsStr(this.other) : ''; },
    oGender() { return this.other ? (this.other.gender === 1 ? '乾造' : '坤造') : ''; },
    /** 邀请制状态：完整合盘的确认开关是否可用（view 模式下本人录本人，不受此限） */
    invite() { return inviteState(this.viewMode, this.oPillars, this.savedInvitePillars); },
    report() {
      if (!this.aChart || !this.other) return null;
      /* 渲染期安全壳：computed 抛错会把整页渲染数据（含按钮事件映射）一起带走，
       * 宁可降级显示错误提示，也不能让页面变「死页」。 */
      try {
        return hepanReport(this.aChart, this.other, this.confirmed);
      } catch (err) {
        console.error('[hepan] report 出错:', err);
        const msg = String(err && err.message ? err.message : err).slice(0, 40);
        return {
          confirmed: false,
          yuan: {
            nayin: { tag: '提示', text: this.hepanLabel + '这次没算出来（' + msg + '），请重新录入生辰' },
            zodiac: { tag: '—', text: '' },
            note: '',
          },
        };
      }
    },
  },
  methods: {
    onY(e) { this.form.yi = Number(e.detail.value); },
    onM(e) { this.form.mi = Number(e.detail.value); },
    onD(e) { this.form.di = Number(e.detail.value); },
    onS(e) { this.form.si = Number(e.detail.value); },
    onG(e) { this.form.g = Number(e.detail.value); },
    onLeap(e) { this.form.leap = e.detail.value; },
    onSwitch(e) {
      const v = e.detail.value;
      // 邀请制兜底：未发出邀请就不允许勾（模板已锁，这里是最后一道闸）
      if (v && !this.invite.canConfirm) {
        this.confirmed = false;
        uni.showToast({ title: '先把邀请发给对方，再勾选确认', icon: 'none' });
        return;
      }
      this.confirmed = v;
    },
    /** 记下「已向这一位发出邀请」——分享动作与复制缘分文案都算邀请 */
    markInvited() {
      try {
        if (this.viewMode) return; // 被邀请方录的是自己的盘，无需记录
        const p = this.oPillars;
        if (!p) return;
        this.savedInvitePillars = p;
        save('hepan_invite', { p, t: Date.now() });
      } catch (e) {
        console.error('[hepan] 记录邀请状态失败', e);
      }
    },
    computeOther() {
      /* 错误可见化：mp 端任何一次静默失败（绑定丢失/引擎异常）都直接写到屏幕上，
       * 不再出现「点了没反应」的无声案（report.js 空壳之鉴）。 */
      try {
        if (!this.aChart) { uni.showToast({ title: '先去领自己的命籍', icon: 'none' }); return; }
        if (typeof chartFromLunar !== 'function') {
          uni.showToast({ title: '排盘入口加载失败，请重启小程序', icon: 'none' });
          console.error('[hepan] chartFromLunar is not a function');
          return;
        }
        const y = Number(this.years[this.form.yi]);
        const m = this.form.mi + 1;
        const d = this.form.di + 1;
        const time = SHICHEN_TIME[this.form.si];
        const res = chartFromLunar({ y, mAbs: m, leap: this.form.leap, d, time, cityIdx: 0, gender: this.form.g });
        if (!res || !res.ok) {
          uni.showToast({ title: (res && res.error) || '这生日排不出，检查月日', icon: 'none' });
          return;
        }
        this.other = res.chart;
        this.other.name = '对方';
        this.confirmed = false;
      } catch (err) {
        console.error('[hepan] computeOther 出错:', err);
        uni.showToast({ title: '出错：' + String(err && err.message ? err.message : err).slice(0, 30), icon: 'none' });
      }
    },
    deleteOther() {
      this.other = null;
      this.confirmed = false;
    },
    goChart() { uni.navigateTo({ url: '/pages/chart/chart' }); },
    /** 复制缘分文案（分享卡片之外的补充传播方式） */
    copyYuan() {
      const r = this.report;
      if (!r || !r.yuan) { uni.showToast({ title: '先算好缘分再复制', icon: 'none' }); return; }
      const y = r.yuan;
      const txt = HEPAN_COPY_HEAD + '\n' +
        (y.nayin.tag ? y.nayin.tag + '：' + y.nayin.text + '\n' : '') +
        (y.zodiac.tag ? y.zodiac.tag + '：' + y.zodiac.text + '\n' : '') +
        (y.note || '');
      uni.setClipboardData({
        data: txt,
        success: () => {
          this.markInvited(); // 把缘分文案发给对方，同样算一次邀请
          uni.showToast({ title: '缘分文案已复制，发给 TA 吧', icon: 'none' });
        },
      });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.head { margin: 10rpx 0 22rpx; }
.htitle { display: block; font-size: 40rpx; font-weight: 600; color: #4a3c28; letter-spacing: 6rpx; text-align: center; }
.hsub { display: block; font-size: 22rpx; color: #8a7a5e; text-align: center; margin-top: 8rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 22rpx; }
.sec { font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 14rpx; }
.who { display: flex; align-items: baseline; flex-wrap: wrap; }
.wgz { font-size: 30rpx; color: #4a3c28; letter-spacing: 2rpx; font-weight: 600; }
.wmeta { font-size: 22rpx; color: #8a7a5e; margin-left: 16rpx; }
.empty { font-size: 24rpx; color: #8a7a5e; display: flex; align-items: center; justify-content: space-between; }
.lk { color: #b4552d; border-bottom: 1rpx dashed #b4552d; }
.form { display: flex; flex-wrap: wrap; gap: 14rpx; }
.fp { background: #f7efdd; border: 1rpx solid #e2d2b0; border-radius: 10rpx; padding: 14rpx 18rpx; }
.fpv { font-size: 24rpx; color: #5c503e; }
.leapbox { display: flex; align-items: center; font-size: 22rpx; color: #8a7a5e; margin-left: 6rpx; }
.btn { text-align: center; padding: 20rpx 0; border-radius: 14rpx; font-size: 28rpx; letter-spacing: 4rpx; margin-top: 16rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }
.del { color: #b4552d; border-color: #e2b9a8; margin-top: 12rpx; }
.sharebar { display: flex; flex-direction: column; gap: 14rpx; margin-bottom: 22rpx; }
.btn.share { background: #8a4a26; color: #fff; border: none; line-height: 2.6; }
.btn.copy { background: #fff; }
.yuan { display: flex; flex-direction: column; gap: 12rpx; }
.yitem { display: flex; align-items: flex-start; }
.ytag { font-size: 22rpx; color: #fff; background: #a5947a; padding: 4rpx 12rpx; border-radius: 16rpx; margin-right: 12rpx; flex-shrink: 0; }
.ytxt { font-size: 23rpx; color: #6b5f4a; line-height: 1.7; }
.yote { display: block; font-size: 20rpx; color: #a5947a; margin-top: 10rpx; }
.ynote { display: block; font-size: 20rpx; color: #a5947a; margin-top: 10rpx; }
.confirm { display: flex; align-items: center; background: #f7efdd; border-radius: 14rpx; padding: 18rpx 20rpx; margin-bottom: 22rpx; }
.confirm.locked { background: #f2ece0; border: 1rpx dashed #c9b48a; }
.confirm.locked .ctxt { margin-left: 0; color: #8a7a5e; }
.ctxt { font-size: 22rpx; color: #6b5f4a; margin-left: 14rpx; line-height: 1.6; }
.invhint { font-size: 21rpx; color: #8a7a5e; line-height: 1.6; }
.invok { display: block; font-size: 20rpx; color: #7d9a6a; margin: -8rpx 0 18rpx; line-height: 1.6; }
.relname { font-size: 34rpx; font-weight: 600; color: #4a3c28; letter-spacing: 3rpx; text-align: center; margin-bottom: 10rpx; }
.scorebar { display: flex; align-items: baseline; justify-content: center; margin-bottom: 18rpx; }
.score { font-size: 44rpx; font-weight: 700; color: #b4552d; margin-right: 12rpx; }
.scoretxt { font-size: 24rpx; color: #8a7a5e; }
.row { display: flex; align-items: flex-start; margin-bottom: 12rpx; }
.rtag { font-size: 22rpx; color: #fff; background: #8a4a26; padding: 4rpx 12rpx; border-radius: 16rpx; margin-right: 12rpx; flex-shrink: 0; }
.rtxt { font-size: 23rpx; color: #5c503e; line-height: 1.7; }
.summary { font-size: 24rpx; color: #4a3c28; line-height: 1.8; margin-top: 14rpx; }
.footer { display: block; font-size: 23rpx; color: #8a4a26; margin-top: 12rpx; font-style: italic; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 16rpx; line-height: 1.6; }
</style>
