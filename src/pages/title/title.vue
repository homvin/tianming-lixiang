<template>
  <view class="wrap">
    <!-- 隐私保护提示（提审硬要求）：仅小程序端有这套机制，H5/App 不显示。
         档案只存本机，我们不索取通讯录、相册、位置，所以不同意也不影响使用。 -->
    <!-- #ifdef MP-WEIXIN -->
    <view v-if="showPrivacy" class="pvmask">
      <view class="pvbox">
        <view class="pvt">用户隐私保护提示</view>
        <view class="pvtxt">
          感谢使用《历象》。使用前请先阅读并同意
          <button class="pvlink" open-type="openPrivacyContract">《用户隐私保护指引》</button>
        </view>
        <view class="pvtxt2">你的命籍档案只保存在本机，我们不上传、不共享，也不索取通讯录、相册、位置。</view>
        <view class="pvbtns">
          <view class="pvbtn no" @tap="denyPrivacy">暂不同意</view>
          <button class="pvbtn yes" open-type="agreePrivacyAuthorization" @agreeprivacyauthorization="agreePrivacy" @tap="agreePrivacy">同意并继续</button>
        </view>
      </view>
    </view>
    <!-- #endif -->

    <!-- 启动错误可视条：府邸等任何页面白屏时，全局错误在这里现身（入口页永远先渲染） -->
    <view v-if="bootErr" class="booterr" @tap="clearBootErr">
      <text class="booterr-t">启动报错：{{ bootErr }}</text>
      <text class="booterr-x">点我清除</text>
    </view>

    <view class="big">你穿越回了长安</view>

    <view class="card">
      <text class="story">一觉醒来，你站在<b>司天监</b>的值房门口。
案上命籍堆成小山，檐外槐花落了一地。
你连<b>天干地支</b>都还没认全——
没关系，监里的先生从认字教起。</text>
    </view>

    <view class="card">
      <view class="formrow">
        <text class="lab">姓名</text>
        <input class="ipt" v-model="pname" maxlength="12" placeholder="选填 · 不填就叫监生" />
      </view>

      <view class="formrow">
        <text class="lab">农历年份</text>
        <input class="ipt" type="number" v-model="ly" @blur="refresh" placeholder="1901–2099" />
      </view>

      <view class="formrow">
        <text class="lab">农历月日</text>
        <picker mode="selector" :range="monthList" :value="mIdx" @change="onMonth">
          <view class="sel">{{ monthList[mIdx] }}</view>
        </picker>
        <picker mode="selector" :range="dayList" :value="dIdx" @change="onDay">
          <view class="sel">{{ dayList[dIdx] }}</view>
        </picker>
        <view class="leapbox" @tap="toggleLeap">
          <text class="box">{{ leap ? '✓' : '' }}</text>
          <text class="leaptxt">闰月</text>
        </view>
      </view>

      <view class="formrow">
        <text class="lab">出生时间</text>
        <picker mode="time" :value="time" @change="onTime">
          <view class="sel wide">{{ time }}</view>
        </picker>
      </view>

      <view class="formrow">
        <text class="lab">出生城市</text>
        <picker mode="selector" :range="cityList" :value="cityIdx" @change="onCity">
          <view class="sel wide">{{ cityList[cityIdx] }}</view>
        </picker>
      </view>

      <view class="row2">
        <view class="opt" :class="{ on: gender === 0 }" @tap="pickG(0)">女</view>
        <view class="opt" :class="{ on: gender === 1 }" @tap="pickG(1)">男</view>
      </view>

      <text class="hint" :class="calOk ? 'ok' : 'no'">{{ calHint }}</text>
      <text class="hint city">{{ cityHint }}</text>
      <text class="mini">生辰选填——出师那天，凭它唤醒你的本命神</text>
    </view>

    <view class="btn" @tap="goShifu">入 监 学 习</view>
    <text class="mini foot">传统文化学习工具 · 原型演示，判分使用真实排盘内核<block v-if="appVer"> · v{{ appVer }}</block></text>
  </view>
</template>

<script>
import { LUNAR_MONTHS, LUNAR_DAYS, CITY_LIST } from '../../data/constants.js';
import { lunarCheck, cityInfo, chartFromLunar } from '../../logic/chart-from-lunar.js';
import { textRisk } from '../../logic/chart-view.js';
import { setProfile, getProfile } from '../../store/session.js';
import { syncNameToSlots, autoArchiveOnFirst, findSameSlot } from '../../store/archives.js';

export default {
  data() {
    return {
      pname: '',
      ly: '2000',
      mIdx: 4,
      dIdx: 2,
      leap: false,
      time: '12:00',
      cityIdx: 0,
      gender: 0,
      calHint: '',
      calOk: false,
      cityHint: '',
      monthList: LUNAR_MONTHS.map((n) => n + '月'),
      dayList: LUNAR_DAYS,
      cityList: ['不选择 · 按北京时间'].concat(CITY_LIST.map((c) => c[0])),
      bootErr: null,
      appVer: '',
      showPrivacy: false,
    };
  },
  onShow() {
    // 每次回到录入页都查一次：万一别的页面触发了隐私授权请求，这里补弹
    this.checkPrivacy();
  },
  onLoad() {
    // #ifdef H5
    // H5 的页面标题会显示在浏览器标签页和书架上。这一页在 pages.json 里叫「入 监」（＝录入生辰，
    // 小程序导航栏用着没问题），但挂到浏览器标签上对外表述不清，H5 端统一显示品牌名。
    // 注：试过 pages.json 的 "h5": { "navigationBarTitleText": "历象" } 平台节点，实测不生效，
    // 只能在这里直接设（uni-app 改 title 在路由切换时，早于 onLoad，所以这里的赋值能盖住）。
    if (typeof document !== 'undefined') document.title = '历象';
    // #endif
    // 版本戳 + 全局错误先捞出来：真机白屏排查，入口页就能看见现场
    try { this.appVer = uni.getStorageSync('tdca_ver') || ''; } catch (e0) { /* 存储坏了不拦 */ }
    try {
      const be = uni.getStorageSync('tdca_booterr') || null;
      this.bootErr = be && be.msg ? '[' + (be.kind || '错误') + '] ' + be.msg + (be.stack ? ' @ ' + be.stack : '') : null;
    } catch (e) {
      this.bootErr = null;
    }
    // 已录过的话回填，方便改
    const p = getProfile();
    if (p && p.lunar) {
      // 姓名回填：档案顶层的名字优先，旧档退回盘内名字（默认「监生」不留）
      const pn = (p.name || (p.chart && p.chart.name) || '').trim();
      this.pname = pn === '监生' ? '' : pn;
      this.ly = String(p.lunar.y);
      this.mIdx = Math.max(0, (p.lunar.mAbs || 1) - 1);
      this.dIdx = Math.max(0, (p.lunar.d || 1) - 1);
      this.leap = !!p.lunar.leap;
      this.time = p.time || '12:00';
      this.cityIdx = typeof p.cityIdx === 'number' ? p.cityIdx + 1 : 0;
      this.gender = p.gender || 0;
    }
    this.refresh();
  },
  methods: {
    /** 隐私授权：同意过的记住，不再打扰；没同意过（或平台来要授权）就弹一次 */
    checkPrivacy() {
      // #ifdef MP-WEIXIN
      try {
        if (uni.getStorageSync('tdca_privacy_ok')) { this.showPrivacy = false; return; }
        const seen = uni.getStorageSync('tdca_privacy_seen');
        const need = uni.getStorageSync('tdca_privacy_need');
        if (typeof wx !== 'undefined' && wx.getPrivacySetting) {
          wx.getPrivacySetting({
            success: (res) => {
              // 平台说要授权，或首次进入，都弹一次（提审时审核员能看见）
              this.showPrivacy = !!(res && res.needAuthorization) || !!need || !seen;
            },
            fail: () => { this.showPrivacy = !seen; },
          });
        } else {
          // 基础库太老没有隐私接口：老规矩，首次弹一次
          this.showPrivacy = !seen;
        }
      } catch (e) {
        this.showPrivacy = false;
      }
      // #endif
    },
    agreePrivacy() {
      this.showPrivacy = false;
      try { uni.setStorageSync('tdca_privacy_ok', 1); } catch (e) { /* 存不上不影响使用 */ }
      try { uni.setStorageSync('tdca_privacy_seen', 1); } catch (e3) { /* 同上 */ }
      try { uni.removeStorageSync('tdca_privacy_need'); } catch (e2) { /* 同上 */ }
    },
    denyPrivacy() {
      // 不同意也能用（我们本来就不索取任何隐私信息）；只记「看过」，不再反复弹
      this.showPrivacy = false;
      try { uni.setStorageSync('tdca_privacy_seen', 1); } catch (e) { /* 同上 */ }
    },
    /** 清掉全局错误条（看完了/已处理） */
    clearBootErr() {
      try { uni.removeStorageSync('tdca_booterr'); } catch (e) { /* 存储坏了也不拦 */ }
      this.bootErr = null;
    },
    pickG(v) {
      this.gender = v;
    },
    onMonth(e) {
      this.mIdx = Number(e.detail.value);
      this.refresh();
    },
    onDay(e) {
      this.dIdx = Number(e.detail.value);
      this.refresh();
    },
    onTime(e) {
      this.time = e.detail.value;
    },
    onCity(e) {
      this.cityIdx = Number(e.detail.value);
      this.refresh();
    },
    toggleLeap() {
      this.leap = !this.leap;
      this.refresh();
    },
    /** 农历是否成立 + 城市真太阳时提示，两行实时更新 */
    refresh() {
      const chk = lunarCheck({ y: parseInt(this.ly, 10), mAbs: this.mIdx + 1, leap: this.leap, d: this.dIdx + 1 });
      this.calOk = chk.ok;
      this.calHint = (chk.ok ? '✓ ' : '✗ ') + chk.hint;
      this.cityHint = cityInfo(this.cityIdx - 1).hint;
    },
    goShifu() {
      // 名字：填了用真名，没填仍是监生；存进档案顶层，存档阁据此显示
      const nmRaw = (this.pname || '').trim();
      // 名字也是玩家自由输入，同样过一遍内容安全（提审硬要求）
      let nRisk = null;
      try { nRisk = textRisk(nmRaw); } catch (e) { nRisk = null; }
      if (nRisk && !nRisk.ok) {
        uni.showToast({ title: '这个名字用不得，换一个', icon: 'none', duration: 2000 });
        return;
      }
      const nm = nmRaw || '监生';
      const input = {
        y: parseInt(this.ly, 10),
        mAbs: this.mIdx + 1,
        leap: this.leap,
        d: this.dIdx + 1,
        time: this.time,
        cityIdx: this.cityIdx - 1,
        gender: this.gender,
        name: nm,
      };
      const res = chartFromLunar(input);
      if (!res.ok) {
        uni.showToast({ title: res.error, icon: 'none', duration: 2200 });
        return;
      }
      const { chart, ...rest } = res;
      setProfile({
        name: nm,
        gender: this.gender,
        lunar: { y: input.y, mAbs: input.mAbs, leap: input.leap, d: input.d },
        time: this.time,
        cityIdx: input.cityIdx,
        solarYmd: res.solarYmd,
        hint: res.hint,
        chart,
      });
      // 改名同步：同一生辰的存档格立即跟新名（失败只影响跟名，不拦入监）
      try {
        syncNameToSlots(getProfile());
      } catch (e) { /* 降级：命籍页渲染层会实时取名兜底 */ }
      // 落档规则（2026-09-28 主人两次拍板后的最终版）：
      //   第一次录入（存档阁为空）→ 自动立格；
      //   第二次及以后 → 不自动落，由玩家在命籍页点「存盘」收进阁。
      //   【落点铁律】不管有没有自动落档，一律进府邸存档页 ——
      //   未落档的人在府邸有「当前命籍 · 未存盘」哨兵卡指路，
      //   点卡直达命籍页存盘。绝不直接跳命籍页（2026-09-28 三次复发教训）。
      let landed = -1;
      try {
        landed = autoArchiveOnFirst(getProfile());
      } catch (e) { /* 自动落档失败不拦入监，命籍页还有「存盘」按钮兜底 */ }
      if (landed >= 0) {
        uni.showToast({ title: '已立命籍 · 第 ' + (landed + 1) + ' 格', icon: 'none', duration: 1800 });
      } else {
        // 分辨「真新盘」与「重复录入」（2026-10-03 主人实测撞上）：
        // 同生辰的人已在阁中时，府邸的「新盘未存盘」哨兵条不会亮（他本来就存着），
        // 这里若还喊「未存盘可去存盘」，玩家照着找就扑空 —— 必须说实话、指到格位上。
        let same = -1;
        try {
          same = findSameSlot(getProfile());
        } catch (e2) { same = -1; }
        if (same >= 0) {
          const zh = ['一', '二', '三', '四', '五', '六', '七', '八'][same] || (same + 1);
          uni.showToast({ title: '这位已在存档阁 · 第 ' + zh + ' 格，点格位即可看盘', icon: 'none', duration: 2400 });
        } else {
          uni.showToast({ title: '命籍已排 · 未存盘，府邸红卡可去存盘', icon: 'none', duration: 2200 });
        }
      }
      uni.navigateTo({ url: '/pages/home/home' });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 24rpx 24rpx 60rpx; }
.big { font-size: 42rpx; letter-spacing: 4rpx; text-align: center; margin: 30rpx 0 24rpx; color: #4a3c28; font-weight: 600; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 24rpx; }
.story { font-size: 27rpx; line-height: 1.9; color: #5c503e; }
.formrow { display: flex; align-items: center; margin-bottom: 18rpx; }
.lab { width: 150rpx; font-size: 27rpx; color: #7c7059; flex-shrink: 0; }
.ipt { flex: 1; border: 1rpx solid #e0d0ac; border-radius: 10rpx; padding: 10rpx 16rpx; font-size: 28rpx; background: #fff; }
.sel { border: 1rpx solid #e0d0ac; border-radius: 10rpx; padding: 10rpx 18rpx; font-size: 27rpx; background: #fff; min-width: 110rpx; text-align: center; margin-right: 12rpx; }
.sel.wide { flex: 1; margin-right: 0; }
.leapbox { display: flex; align-items: center; flex-shrink: 0; }
.box { width: 34rpx; height: 34rpx; line-height: 30rpx; text-align: center; border: 1rpx solid #c3ae86; border-radius: 6rpx; background: #fff; font-size: 22rpx; color: #8a4a26; margin-right: 6rpx; }
.leaptxt { font-size: 22rpx; color: #7c7059; }
.row2 { display: flex; margin-bottom: 12rpx; }
.opt { flex: 1; text-align: center; padding: 14rpx 0; border: 1rpx solid #e0d0ac; border-radius: 10rpx; font-size: 27rpx; background: #fff; margin-right: 14rpx; color: #5c503e; }
.opt:last-child { margin-right: 0; }
.opt.on { background: #8a4a26; color: #fff; border-color: #8a4a26; }
.hint { display: block; font-size: 22rpx; line-height: 1.7; margin-top: 6rpx; }
.hint.ok { color: #4a7c3f; }
.hint.no { color: #b4552d; }
.mini { display: block; font-size: 21rpx; color: #a5947a; margin-top: 10rpx; line-height: 1.7; }
.mini.foot { text-align: center; margin-top: 24rpx; }
/* 启动错误可视条（与府邸页同款） */
.booterr { background: #fbecec; border: 1rpx solid #d8a0a0; border-radius: 12rpx; padding: 14rpx 18rpx; margin-bottom: 20rpx; display: flex; align-items: flex-start; }
.booterr-t { flex: 1; font-size: 20rpx; color: #8a3a3a; line-height: 1.6; word-break: break-all; }
.booterr-x { flex-shrink: 0; font-size: 19rpx; color: #b4552d; margin-left: 12rpx; padding-top: 2rpx; }
.btn { background: #8a4a26; color: #fff; text-align: center; padding: 24rpx 0; border-radius: 14rpx; font-size: 32rpx; letter-spacing: 8rpx; }
/* 隐私保护弹窗 */
.pvmask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.45); z-index: 999; display: flex; align-items: center; justify-content: center; padding: 60rpx; }
.pvbox { background: #fdf6e6; border-radius: 18rpx; padding: 36rpx 32rpx 28rpx; box-shadow: 0 8rpx 30rpx rgba(0,0,0,0.18); }
.pvt { font-size: 32rpx; color: #3d3428; text-align: center; margin-bottom: 20rpx; }
.pvtxt { font-size: 25rpx; line-height: 1.8; color: #5a4d3c; }
.pvlink { display: inline; font-size: 25rpx; color: #8a4a26; background: none; padding: 0; margin: 0 2rpx; line-height: 1.8; }
.pvlink::after { border: none; }
.pvtxt2 { font-size: 23rpx; line-height: 1.7; color: #8a7a63; margin-top: 14rpx; }
.pvbtns { display: flex; margin-top: 30rpx; }
.pvbtn { flex: 1; text-align: center; padding: 20rpx 0; border-radius: 12rpx; font-size: 28rpx; line-height: 1.4; }
.pvbtn::after { border: none; }
.pvbtn.no { background: #efe4cd; color: #7a6a52; margin-right: 18rpx; }
.pvbtn.yes { background: #8a4a26; color: #fff; }
</style>
