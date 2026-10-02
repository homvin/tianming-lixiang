<template>
  <view class="lwrap">
    <view class="lh">云 同 步 · 账 号</view>
    <view class="lsub">登录后，命盘、学习进度、日课与灵泉可跨设备接续</view>

    <view class="seg">
      <view v-for="m in modes" :key="m.k" class="sg" :class="{ on: mode === m.k }" @tap="mode = m.k">{{ m.t }}</view>
    </view>

    <view class="card">
      <input class="ipt" v-model="email" placeholder="邮箱" placeholder-class="ph" type="text" :disabled="locked" />

      <block v-if="mode === 'pwd'">
        <input class="ipt" v-model="password" placeholder="密码" placeholder-class="ph" password="true" :disabled="locked" />
      </block>

      <block v-if="mode === 'otp' || mode === 'reg'">
        <view class="coderow">
          <input class="ipt code" v-model="code" placeholder="邮箱验证码" placeholder-class="ph" :disabled="locked" />
          <view class="cbtn" :class="{ off: cd > 0 || sending || locked }" @tap="sendCode">
            {{ cd > 0 ? cd + ' 秒' : (sending ? '发送中' : '获取验证码') }}
          </view>
        </view>
      </block>

      <block v-if="mode === 'reg'">
        <input class="ipt" v-model="password" placeholder="设置密码（登录时用）" placeholder-class="ph" password="true" :disabled="locked" />
      </block>

      <block v-if="mode === 'reset'">
        <view class="coderow">
          <input class="ipt code" v-model="code" placeholder="邮箱验证码" placeholder-class="ph" :disabled="locked" />
          <view class="cbtn" :class="{ off: cd > 0 || sending || locked }" @tap="sendCode">
            {{ cd > 0 ? cd + ' 秒' : (sending ? '发送中' : '获取验证码') }}
          </view>
        </view>
        <input class="ipt" v-model="password" placeholder="新密码" placeholder-class="ph" password="true" :disabled="locked" />
      </block>

      <view class="btn" :class="{ off: locked }" @tap="submit">{{ busy ? '处理中…' : submitText }}</view>
      <view v-if="msg" class="msg" :class="{ bad: bad }">{{ msg }}</view>
    </view>

    <view class="tip">{{ locked ? '云同步账号为网页端功能，小程序端暂不开放。小程序里的数据存在本机，不会因未登录而丢失。' : '账号只在已发布的网页端生效（本地预览与小程序端暂不支持）。本机数据不会因登录而丢失。' }}</view>
  </view>
</template>

<script>
import { getCloud, cloudOK, cloudSession } from '../../store/cloud.js';

// 云 SDK 是 H5 专用，小程序端 cloudOK() 恒 false。
// 与其让用户填完邮箱密码、点登录才弹「网络不通」，不如进页面就锁住并说明去哪儿登录——
// 提审时审核员看到的是一条清楚的交代，而不是一个「点了没反应」的页面。
// #ifdef MP-WEIXIN
const MP_LOCKED = true;
const MP_LOCK_MSG = '「云同步 · 账号」是网页端功能，小程序端暂不开放。小程序里的数据存在本机，不会因未登录而丢失。';
// #endif
// #ifndef MP-WEIXIN
const MP_LOCKED = false;
const MP_LOCK_MSG = '';
// #endif

export default {
  data() {
    return {
      modes: [
        { k: 'pwd', t: '密码登录' },
        { k: 'otp', t: '验证码登录' },
        { k: 'reg', t: '注册' },
        { k: 'reset', t: '找回密码' },
      ],
      mode: 'pwd',
      locked: MP_LOCKED,
      email: '',
      password: '',
      code: '',
      cd: 0,
      sending: false,
      busy: false,
      msg: '',
      bad: false,
      // 验证码挑战：发码与验码是两次独立动作，中间状态存在这里
      pending: null,
      _t: null,
    };
  },
  computed: {
    submitText() {
      const m = { pwd: '登 录', otp: '登 录', reg: '注 册 并 登 录', reset: '重 设 密 码' };
      return m[this.mode] || '确 定';
    },
  },
  onLoad() {
    if (this.locked) {
      this.bad = true;
      this.msg = MP_LOCK_MSG;
      return;
    }
    if (!cloudOK()) {
      this.bad = true;
      this.msg = '当前端不支持云同步（请到已发布的网页端登录）';
    }
  },
  onUnload() {
    if (this._t) clearInterval(this._t);
  },
  methods: {
    ok(t) { this.msg = t; this.bad = false; },
    no(t) { this.msg = t; this.bad = true; },

    startCd() {
      this.cd = 60;
      if (this._t) clearInterval(this._t);
      this._t = setInterval(() => {
        this.cd -= 1;
        if (this.cd <= 0) { clearInterval(this._t); this._t = null; }
      }, 1000);
    },

    /** 获取验证码：只发码，不验码 */
    async sendCode() {
      if (this.locked || this.cd > 0 || this.sending) return;
      const email = (this.email || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { this.no('先填一个有效的邮箱'); return; }
      const c = getCloud();
      if (!c) { this.no('云服务未就绪'); return; }
      this.sending = true;
      try {
        const sent = await c.auth.sendOtp({ email });
        if (sent && sent.error) { this.no('验证码发不出去：' + (sent.error.message || '稍后再试')); return; }
        this.pending = { email, verificationId: sent.data.verificationId, isExistingUser: !!sent.data.isExistingUser };
        this.ok('验证码已发出，请查收邮件');
        this.startCd();
      } catch (e) {
        this.no('网络不通，验证码没发出去');
      } finally {
        this.sending = false;
      }
    },

    async submit() {
      if (this.locked) { this.no(MP_LOCK_MSG); return; }
      if (this.busy) return;
      if (!cloudOK()) { this.no('当前端不支持云同步'); return; }
      const c = getCloud();
      if (!c) { this.no('云服务未就绪'); return; }
      const email = (this.email || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { this.no('先填一个有效的邮箱'); return; }

      if (this.mode === 'pwd') return this.doPwd(email);
      if (this.mode === 'otp') return this.doOtp(email);
      if (this.mode === 'reg') return this.doReg(email);
      return this.doReset(email);
    },

    /** 邮箱 + 密码登录 */
    async doPwd(email) {
      if (!this.password) { this.no('请填密码'); return; }
      this.busy = true;
      try {
        const r = await getCloud().auth.signInWithPassword({ email, password: this.password });
        if (r && r.error) { this.no('邮箱或密码不对'); return; }
        await this.afterLogin();
      } catch (e) {
        this.no('网络不通，登录没成功');
      } finally { this.busy = false; }
    },

    /** 验证码登录（老用户） */
    async doOtp(email) {
      const p = this.pending;
      if (!p || p.email !== email) { this.no('请先为这个邮箱获取验证码'); return; }
      if (!this.code) { this.no('请填验证码'); return; }
      this.busy = true;
      try {
        const r = await getCloud().auth.verifyOtp({
          email: p.email,
          verificationId: p.verificationId,
          isExistingUser: p.isExistingUser,
          token: this.code,
        });
        if (r && r.error) { this.no('验证码不对或已过期，重试时无需重新发码'); return; }
        this.pending = null;
        await this.afterLogin();
      } catch (e) {
        this.no('网络不通，登录没成功');
      } finally { this.busy = false; }
    },

    /** 注册：验证码 + 密码（SDK 要求邮箱注册必须带密码） */
    async doReg(email) {
      const p = this.pending;
      if (!p || p.email !== email) { this.no('请先为这个邮箱获取验证码'); return; }
      if (!this.code) { this.no('请填验证码'); return; }
      if (!this.password || this.password.length < 6) { this.no('密码至少 6 位'); return; }
      this.busy = true;
      try {
        const r = await getCloud().auth.verifyOtp({
          email: p.email,
          verificationId: p.verificationId,
          isExistingUser: p.isExistingUser,
          token: this.code,
          password: p.isExistingUser ? undefined : this.password,
        });
        if (r && r.error) { this.no('注册没成功：' + (r.error.message || '换个邮箱或稍后再试')); return; }
        this.pending = null;
        await this.afterLogin();
      } catch (e) {
        this.no('网络不通，注册没成功');
      } finally { this.busy = false; }
    },

    /** 找回密码 */
    async doReset(email) {
      if (!this.code) { this.no('请填验证码'); return; }
      if (!this.password || this.password.length < 6) { this.no('新密码至少 6 位'); return; }
      this.busy = true;
      try {
        const started = await getCloud().auth.resetPasswordForEmail(email);
        if (started && started.error) { this.no('发起失败：' + (started.error.message || '稍后再试')); return; }
        const done = await started.data.updateUser({ nonce: this.code, password: this.password });
        if (done && done.error) { this.no('重设失败：' + (done.error.message || '验证码可能不对')); return; }
        this.ok('密码已重设');
        await this.afterLogin();
      } catch (e) {
        this.no('网络不通，没能重设密码');
      } finally { this.busy = false; }
    },

    async afterLogin() {
      const s = await cloudSession();
      if (!s) { this.no('登录状态没拿到，请重试'); return; }
      uni.showToast({ title: '已登录', icon: 'success' });
      setTimeout(() => {
        uni.navigateBack({
          fail: () => uni.switchTab({ url: '/pages/home/home' }),
        });
      }, 500);
    },
  },
};
</script>

<style>
.lwrap { padding: 40rpx 32rpx; background: #f3ead6; min-height: 100vh; }
.lh { text-align: center; font-size: 40rpx; color: #8a4a26; letter-spacing: 4rpx; }
.lsub { text-align: center; font-size: 24rpx; color: #a5947a; margin: 12rpx 0 28rpx; }
.seg { display: flex; background: #efe2c4; border-radius: 12rpx; padding: 6rpx; margin-bottom: 22rpx; }
.sg { flex: 1; text-align: center; padding: 14rpx 0; font-size: 24rpx; color: #8a7a5e; border-radius: 10rpx; }
.sg.on { background: #8a4a26; color: #f6ecd4; }
.card { background: #fffaf0; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 4rpx 16rpx rgba(120, 90, 40, .08); }
.ipt { width: 100%; box-sizing: border-box; height: 76rpx; border: 1rpx solid #e3d4b3; border-radius: 10rpx; padding: 0 20rpx; font-size: 28rpx; color: #3d3428; background: #fff; margin-bottom: 16rpx; }
.ph { color: #c0b294; }
.coderow { display: flex; gap: 14rpx; }
.coderow .code { flex: 1; }
.cbtn { width: 220rpx; height: 76rpx; line-height: 76rpx; text-align: center; font-size: 24rpx; background: #8a4a26; color: #f6ecd4; border-radius: 10rpx; }
.cbtn.off { background: #d9c9a8; color: #fff; }
.btn { margin-top: 10rpx; height: 84rpx; line-height: 84rpx; text-align: center; background: #8a4a26; color: #f6ecd4; border-radius: 12rpx; font-size: 30rpx; letter-spacing: 4rpx; }
.btn.off { background: #d9c9a8; color: #fff; }
.ipt[disabled] { background: #f5efe1; color: #a5947a; }
.msg { margin-top: 18rpx; font-size: 24rpx; color: #4a7c3f; line-height: 1.6; }
.msg.bad { color: #b3432b; }
.tip { margin-top: 26rpx; font-size: 22rpx; color: #a5947a; line-height: 1.7; }
</style>
