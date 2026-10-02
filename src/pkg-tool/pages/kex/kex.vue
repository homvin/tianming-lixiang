<template>
  <!-- 小六壬 · 起课（2026-10-01 建页，2026-10-02 加厚：问事分科 + 掌诀全图）
       两条起法：① 正统 —— 农历月、日、真太阳时时辰，自大安顺数三遍落宫；
                 ② 变通 —— 心里想着事，随手报三个数，同样顺数三遍（非正统，须标注）。
       【2026-10-02 加厚】民间真正用法是「先问事、后落宫」——同一宫问找东西与问出门，
       读法不是一回事。故加六科分科（寻物/出行/等人/办事/口舌/求财），选了科才出分科读法；
       未选科则只看本课断辞，与加厚前一致。只说节奏与分寸，不判结果、不承诺成败。
       分端口径：小程序端整块不渲染（H5 放开、小程序克制），与今日一课一致。 -->
  <view v-if="show" class="wrap">
    <!-- 抬头 -->
    <view class="khead">
      <view class="kh-l">
        <text class="kh-z">{{ zhiStr }}时</text>
        <text class="kh-s">{{ lunarStr }} · 真太阳时 {{ tstStr }}</text>
      </view>
      <view class="kh-r">
        <text class="kh-y">{{ dateStr }}</text>
        <text class="kh-s">钟表 {{ clockStr }}</text>
      </view>
    </view>
    <text class="kh-note">{{ guide }}</text>

    <!-- 今日次数（2026-10-02 主人定：起课限次，超出的以官声换）
         免费次数用完且官声也不够时，整块换成一张说明卡，不留空页。 -->
    <view class="qbar">
      <text class="qb-t">{{ quotaWord }}</text>
      <text class="qb-s">官声 {{ credit }}</text>
    </view>
    <view v-if="blocked" class="card stop">
      <text class="st-t">今日起满了</text>
      <text class="st-s">{{ stopWord }}</text>
      <view v-if="canPay" class="btn pay" @tap="payOnce">{{ payBtn }}</view>
    </view>

    <block v-if="cur">
      <!-- ① 问什么事：先定科，再读课 -->
      <view class="card">
        <text class="ct">问 的 是 什 么 事</text>
        <text class="csub">同一宫，问的事不同，读法也不同。先挑一件，再往下看这一课怎么说。</text>
        <view class="kinds">
          <view
            v-for="k in kinds" :key="k.k"
            class="kd" :class="{ on: kind === k.k }"
            @tap="pickKind(k.k)"
          >
            <text class="kdn">{{ k.n }}</text>
            <text class="kds">{{ k.sub }}</text>
          </view>
        </view>
        <text v-if="kind" class="kback" @tap="pickKind('')">不挑了，只看这一课</text>
      </view>

      <!-- ② 落宫 -->
      <view class="card godcard">
        <text class="ct">{{ cur.biantong ? '变通取数 · 落宫' : '正统课 · 落宫' }}</text>
        <view class="grow">
          <image v-if="godImg(cur.name)" class="gimg" :src="godImg(cur.name)" mode="aspectFit" />
          <text class="gname">{{ cur.name }}</text>
        </view>
        <text class="gmeta">{{ cur.god.wx }}行 · {{ cur.god.pos }} · {{ cur.god.jiang }} · 意象「{{ cur.god.xiang }}」</text>
        <text class="gduan">{{ cur.god.duan }}</text>
        <text class="gbai">{{ cur.god.bai }}</text>
        <text class="gyi">{{ cur.god.yi }}</text>
        <text class="gnum">应数 {{ cur.god.nums.join(' / ') }}</text>
        <!-- 版本分歧：本门取哪一系、他家怎么说，如实摆出来，不藏 -->
        <text v-if="cur.god.alt" class="galt">{{ cur.god.alt }}</text>
      </view>

      <!-- ③ 分科读法（选了科才出现） -->
      <view v-if="ans" class="card anscard">
        <text class="ct">{{ ans.kindName }} · 这 一 课 怎 么 读</text>
        <text class="aduan">{{ ans.duan }}</text>
        <text class="abai">{{ ans.bai }}</text>
        <text class="ayi">{{ ans.yi }}</text>
        <view class="afang">
          <text class="afl">方位</text>
          <text class="afv">{{ ans.fang }}</text>
        </view>
        <text class="asrc">{{ ans.src }}</text>
        <text class="adisc">{{ ans.disclaimer }}</text>
      </view>

      <!-- ④ 掌诀：这一课在掌上走过的路 -->
      <view class="card">
        <text class="ct">掌 诀 · 三 步 落 处</text>
        <text class="csub">自大安起，顺时针数三遍。格上的数字是这一课走过的地方。</text>
        <view class="palm">
          <view
            v-for="g in palm" :key="g.k"
            class="pg" :class="{ pon: g.on, plast: g.last }"
          >
            <text class="pgn">{{ g.n }}</text>
            <text v-if="g.on" class="pgs">{{ g.tag }}</text>
          </view>
        </view>
      </view>

      <!-- 三步演算 -->
      <view class="card">
        <text class="ct">三 步 演 算</text>
        <view v-for="s in cur.steps" :key="s.i" class="st">
          <text class="stn">{{ s.i }}</text>
          <text class="stt">{{ s.from }} → {{ s.to }}（{{ s.note }}）</text>
        </view>
        <text class="reg" @tap="reKe">按此刻重新起一课</text>
      </view>

      <!-- 变通取数 -->
      <view class="card">
        <text class="ct">随 手 报 三 个 数</text>
        <text class="csub">起课之前，心里先想着想问的那件事——想清楚了，再随手上头写下三个数字。数由心生，想到哪写到哪，不必斟酌大小。</text>
        <view class="inputs">
          <input class="in" type="number" v-model="n1" placeholder="一" />
          <input class="in" type="number" v-model="n2" placeholder="二" />
          <input class="in" type="number" v-model="n3" placeholder="三" />
          <view class="go" @tap="qiByNum">起一课</view>
        </view>
        <text v-if="bt" class="btnote">这是变通取数法，非正统起法。</text>
        <text v-if="bt" class="backz" @tap="backToZheng">回到正统课</text>
      </view>

      <text class="src">{{ cur.src }}</text>
      <text class="disc">{{ cur.disclaimer }}</text>
    </block>

    <view v-else class="card">
      <text class="ct">这一课起不出来</text>
      <text class="bai">拿不到此刻的农历或时辰，换个时间再来。</text>
    </view>

    <view class="btn ghost" @tap="goCourse">去 学 小 六 壬</view>
  </view>

  <!-- 小程序端：与今日一课同一口径，这一块先在掌上版收着 -->
  <view v-else class="wrap">
    <view class="card">
      <text class="ct">小六壬 · 起课</text>
      <text class="bai">起课这一块，掌上版先收着。要起课，请用网页版历象。</text>
    </view>
    <view class="btn ghost" @tap="back">回 府 邸</view>
  </view>
</template>

<script>
import { qiKeBySolar, qiKeByNums, askKinds, keAnswer } from '../../../logic/liuren.js';
import { LIU_GODS } from '../../../data/liuren-xiao.js';
import { solarTst, shichenAt, lunarToday, pad2 } from '../../../logic/course-clock.js';
import { courseLng } from '../../../store/course.js';
// 六神图 165 KB 为 base64 内嵌，小程序端整块不渲染起课，静态 import 照样会被打进主包。
// 这里用条件编译掐断：H5 才引入，小程序端换成空实现，主包直接省下 165 KB。
// #ifdef H5
import { godImg } from '../../../data/liuren-gods-img.js';
// #endif
// #ifndef H5
const godImg = () => '';
// #endif
import { C_LIUREN } from '../../../data/course-ids.js';
import { KE_COPY, KE_COST } from '../../../logic/ke-quota.js';
import { keTake, creditTotal } from '../../../store/progress.js';

// 起课属课式展示，小程序端不上（H5 才渲染）。条件编译注释对 JS 生效。
let show = false;
// #ifdef H5
show = true;
// #endif

export default {
  data() {
    return {
      show,
      ke: null,   // 正统课
      bt: null,   // 变通取数课
      cur: null,  // 当前看着的那一课
      kinds: askKinds(),  // 六科清单（模板只能读 data，import 的裸函数模板够不着）
      kind: '',   // 当前选的科；空 = 不挑科，只看本课断辞
      lunarStr: '',
      zhiStr: '子',
      tstStr: '--:--',
      clockStr: '--:--',
      dateStr: '',
      n1: '', n2: '', n3: '',
      guide: '起课之前，先把心里那件事想清楚。数由心生——你想着什么，读这一课时就往哪一处去对照。',
      // 今日起课额度：模板只能读 data，存储层的现算函数模板够不着
      credit: 0,
      blocked: false,
      canPay: false,
      quotaWord: '',
      stopWord: '',
      payBtn: KE_COPY.payBtn(KE_COST),
    };
  },
  computed: {
    /** 分科读法：选了科且这一格有料才出；否则页面只显示本课断辞 */
    ans() {
      return keAnswer(this.cur, this.kind);
    },
    /** 掌诀六宫：标出这一课走过哪几宫、最后落在哪一宫 */
    palm() {
      const r = (this.cur && this.cur.route) || [];
      const TAG = ['起', '一', '二', '落'];
      return (LIU_GODS || []).map((g) => {
        // 同一宫可能被走过多次，取最后一次经过时身份（倒序找）
        let at = -1;
        for (let j = r.length - 1; j >= 0; j--) { if (r[j] === g.idx) { at = j; break; } }
        return {
          k: g.k, n: g.n, idx: g.idx,
          on: at >= 0,
          last: r.length ? r[r.length - 1] === g.idx : false,
          tag: at >= 0 ? TAG[at] : '',
        };
      });
    },
  },
  onLoad() {
    // 起课属课式展示，小程序端不开放。若被路径直达/分享深链带进来，温和退回府邸，
    // 绝不留白屏——空白页是提审驳回的常见理由。
    if (!this.show) {
      uni.showToast({ title: '起课请在网页端使用', icon: 'none', duration: 2000 });
      setTimeout(() => { uni.reLaunch({ url: '/pages/home/home' }); }, 900);
      return;
    }
    this.take();
    if (!this.blocked) this.refresh();
  },
  methods: {
    godImg,
    /* 起一课，计一次额度。返回 false = 这次起不成（已提示过）。
     * ⚠️ 只在这里计次数：调把手（换科、看掌诀、切变通）不算新的课。 */
    take(pay) {
      const r = keTake('xiao', pay);
      this.credit = creditTotal();
      this.quotaWord = r.q.left > 0 ? KE_COPY.left(r.q.left) : '今日免费次数已用完';
      this.blocked = !r.ok;
      /* ⚠️ 差多少要按**官声余额**算，不能只信 r.lack：
       * 不带 pay 调 keTake 时它返回 lack=0（意思是"免费次数用完、可以换"），
       * 并不代表真换得起。照 r.lack 判定会给身无分文的人摆一个点了必失败的按钮。 */
      const lack = Math.max(0, KE_COST - this.credit);
      this.canPay = !r.ok && lack === 0;
      this.stopWord = lack > 0 ? KE_COPY.lack(lack) : KE_COPY.used;
      if (!r.ok) {
        uni.showToast({ title: this.stopWord, icon: 'none', duration: 2400 });
        return false;
      }
      if (r.paid > 0) uni.showToast({ title: KE_COPY.paid(r.paid), icon: 'none', duration: 2000 });
      return true;
    },
    /** 「按此刻重新起一课」：明确是再起一课，所以要计次 */
    reKe() {
      if (!this.take()) return;
      this.refresh();
    },
    /** 免费次数用完后，以官声换一次 */
    payOnce() {
      if (!this.take(true)) return;
      this.refresh();
    },
    refresh() {
      if (!this.show) return;
      const now = new Date();
      const lng = courseLng();
      const tst = solarTst(now, lng);
      const sc = shichenAt(tst.hour);
      const lt = lunarToday(now);
      this.lunarStr = lt ? lt.mCn + '月' + lt.dCn : '';
      this.zhiStr = sc.zhi;
      this.tstStr = tst.str;
      this.clockStr = tst.clockStr;
      this.dateStr = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
      try {
        this.ke = qiKeBySolar(
          now.getFullYear(), now.getMonth() + 1, now.getDate(),
          now.getHours() + ':' + pad2(now.getMinutes()), lng,
        );
      } catch (e) {
        this.ke = null; // 拿不到就降级，绝不抛
      }
      this.bt = null;
      this.cur = this.ke;
    },
    /** 挑一件事：换科只换读法，不重起课（同一课能连着问几件事） */
    pickKind(k) {
      this.kind = k || '';
      const hit = (this.kinds || []).filter((x) => x.k === this.kind)[0];
      this.guide = hit
        ? hit.guide
        : '起课之前，先把心里那件事想清楚。数由心生——你想着什么，读这一课时就往哪一处去对照。';
    },
    qiByNum() {
      // 变通取数也是起一课，同样计次
      if (!this.take()) return;
      const r = qiKeByNums(this.n1 || 1, this.n2 || 1, this.n3 || 1);
      this.bt = r;
      this.cur = r;
    },
    backToZheng() {
      this.bt = null;
      this.cur = this.ke;
      this.n1 = ''; this.n2 = ''; this.n3 = '';
    },
    goCourse() {
      uni.navigateTo({ url: '/pkg-school/pages/school/school?course=' + C_LIUREN });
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
.card { background: #fffdf6; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 20rpx 22rpx; margin-bottom: 16rpx; }
.ct { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; }
.csub { display: block; font-size: 20rpx; color: #a08a5c; line-height: 1.7; }
.bai { display: block; font-size: 24rpx; color: #4a3a1c; line-height: 1.9; }

.khead { display: flex; align-items: center; justify-content: space-between;
  background: #fff8e8; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 18rpx 22rpx; }
.kh-l { flex: 1; }
.kh-r { text-align: right; }
.kh-z { display: block; font-size: 40rpx; font-weight: 600; color: #a4561c; }
.kh-y { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; }
.kh-s { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 4rpx; }
.kh-note { display: block; font-size: 21rpx; color: #8a7a5e; line-height: 1.8; margin: 14rpx 4rpx 18rpx; }

/* ① 问事分科选择器 */
.kinds { display: flex; flex-wrap: wrap; margin-top: 14rpx; }
.kd { width: 31%; margin: 0 3.5% 12rpx 0; padding: 14rpx 8rpx; text-align: center;
  border: 1rpx solid rgba(120, 100, 60, 0.24); border-radius: 12rpx; background: #fff; }
.kd:nth-child(3n) { margin-right: 0; }
.kd.on { background: #f6e6c8; border-color: #c8863a; }
.kdn { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; }
.kd.on .kdn { color: #a4561c; }
.kds { display: block; font-size: 18rpx; color: #a08a5c; margin-top: 4rpx; line-height: 1.5; }
.kback { display: block; font-size: 21rpx; color: #a4561c; text-align: right; margin-top: 4rpx; }

/* ② 落宫 */
.godcard { text-align: center; }
.grow { display: flex; align-items: center; justify-content: center; margin-top: 6rpx; }
.gimg { width: 108rpx; height: 108rpx; margin-right: 20rpx; flex-shrink: 0; }
.gname { font-size: 56rpx; font-weight: 600; color: #a4561c; }
.gmeta { display: block; font-size: 21rpx; color: #8a6f3c; margin-top: 8rpx; }
.gduan { display: block; font-size: 26rpx; color: #3d2f14; margin-top: 12rpx; }
.gbai { display: block; font-size: 24rpx; color: #6b5630; line-height: 1.8; margin-top: 8rpx; }
.gyi { display: block; font-size: 22rpx; color: #8a744a; line-height: 1.8; margin-top: 10rpx;
  background: #f6f1e2; border-radius: 10rpx; padding: 12rpx 14rpx; text-align: left; }
.gnum { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 10rpx; }
.galt { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.7; margin-top: 10rpx;
  background: #faf6ea; border-left: 4rpx solid #d9c9a3; border-radius: 6rpx; padding: 10rpx 12rpx; text-align: left; }

/* ③ 分科读法 */
.anscard { background: #fdf8ec; }
.aduan { display: block; font-size: 28rpx; font-weight: 600; color: #a4561c; line-height: 1.8; }
.abai { display: block; font-size: 24rpx; color: #5c4a26; line-height: 1.9; margin-top: 10rpx; }
.ayi { display: block; font-size: 22rpx; color: #8a744a; line-height: 1.8; margin-top: 10rpx;
  background: #f6f1e2; border-radius: 10rpx; padding: 12rpx 14rpx; }
.afang { display: flex; align-items: center; margin-top: 12rpx; padding: 10rpx 14rpx;
  background: #fff; border: 1rpx dashed #c9b48a; border-radius: 10rpx; }
.afl { flex: 0 0 auto; font-size: 20rpx; color: #a08a5c; margin-right: 14rpx; }
.afv { flex: 1; font-size: 24rpx; font-weight: 600; color: #8a4a26; }
.asrc { display: block; font-size: 18rpx; color: #a08a5c; line-height: 1.7; margin-top: 12rpx; }
.adisc { display: block; font-size: 18rpx; color: #9a8a68; line-height: 1.7; margin-top: 6rpx; }

/* ④ 掌诀 */
.palm { display: flex; flex-wrap: wrap; margin-top: 16rpx; }
.pg { width: 31%; margin: 0 3.5% 12rpx 0; padding: 16rpx 0; text-align: center; position: relative;
  border: 1rpx solid rgba(120, 100, 60, 0.2); border-radius: 12rpx; background: #fff; }
.pg:nth-child(3n) { margin-right: 0; }
.pg.pon { background: #f6e6c8; border-color: #c8863a; }
.pg.plast { background: #e8cf9f; border-color: #a4561c; border-width: 2rpx; }
.pgn { display: block; font-size: 28rpx; font-weight: 600; color: #6b5630; }
.pg.plast .pgn { color: #a4561c; }
.pgs { position: absolute; top: 4rpx; right: 8rpx; font-size: 17rpx; color: #a4561c; }

/* 三步演算 */
.st { display: flex; align-items: center; padding: 8rpx 0; border-top: 1rpx dashed #e6d6b4; }
.st:first-child { border-top: none; }
.stn { flex: 0 0 34rpx; height: 34rpx; line-height: 34rpx; text-align: center; border-radius: 50%;
  background: #8a4a26; color: #fff; font-size: 19rpx; }
.stt { flex: 1; font-size: 22rpx; color: #5c4a26; line-height: 1.8; margin-left: 10rpx; }
.reg { display: block; font-size: 21rpx; color: #a4561c; text-align: right; margin-top: 12rpx; }

.inputs { display: flex; align-items: center; margin-top: 14rpx; }
.in { width: 96rpx; height: 62rpx; border: 1rpx solid rgba(120, 100, 60, 0.3); border-radius: 10rpx;
  background: #fff; text-align: center; font-size: 26rpx; color: #3d2f14; margin-right: 12rpx; }
.go { padding: 14rpx 22rpx; border-radius: 10rpx; background: #c8863a; color: #fff; font-size: 26rpx; }
.btnote { display: block; font-size: 20rpx; color: #a4561c; margin-top: 12rpx; }
.backz { display: block; font-size: 22rpx; color: #a4561c; margin-top: 10rpx; text-align: right; }

.src { display: block; font-size: 19rpx; color: #a08a5c; line-height: 1.8; margin: 6rpx 4rpx; }
.disc { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.8; margin: 4rpx 4rpx 10rpx; }

.btn { text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 6rpx; margin-top: 8rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }

/* 今日次数条 + 用完之后的说明卡（2026-10-02） */
.qbar { display: flex; align-items: baseline; justify-content: space-between; padding: 10rpx 14rpx;
  background: #f7efdd; border: 1rpx solid #ead9b8; border-radius: 12rpx; margin-bottom: 16rpx; }
.qb-t { font-size: 21rpx; color: #8a4a26; }
.qb-s { font-size: 21rpx; color: #a5947a; }
.card.stop { text-align: center; }
.st-t { display: block; font-size: 30rpx; font-weight: 600; color: #4a3c28; letter-spacing: 4rpx; margin-bottom: 10rpx; }
.st-s { display: block; font-size: 22rpx; color: #7c7059; line-height: 1.7; }
.btn.pay { background: #8a4a26; color: #fff8ea; border: 1rpx solid #8a4a26; margin-top: 16rpx; letter-spacing: 2rpx; }
</style>
