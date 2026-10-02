<template>
  <!-- 小六壬 · 起课（2026-10-01 建页；2026-10-02 加厚分科；同日二改：四段式重排）
       【2026-10-02 主人定的版面，从上到下四段】
         ① 当下时辰卡（原样不动）；
         ② 六宫科普卷轴——与学本事的知识卡同一路数，随机一宫、各角度解释、分屏翻看；
         ③ 测算卡——随手报三个数 + 挑问的方向（寻物/出行/…），点「起一课」；
         ④ 结果区——三卦逐宫解释 + 落宫详解 + 分科读法 + 掌诀 + 三步演算。
       【次数】一天免费测 2 次（ke-quota.js），多了以官声换；进页不起课也不计次。
       【口径】只讲节奏与分寸，不判结果、不承诺成败；报数起课如实标注民间通行用法。
       分端口径：小程序端整块不渲染（H5 放开、小程序克制），与今日一课一致。 -->
  <view v-if="show" class="wrap">
    <!-- ① 当下时辰卡（原有，不要变） -->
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

    <!-- 今日次数（文案随 ke-quota：今日还可测 N 次） -->
    <view class="qbar">
      <text class="qb-t">{{ quotaWord }}</text>
      <text class="qb-s">官声 {{ credit }}</text>
    </view>

    <!-- ② 六宫科普卷轴：随机一宫，各角度解释，分屏翻看 -->
    <view class="card pediacard">
      <view class="pdhead">
        <view class="pdht">
          <text class="ct">六 宫 科 普</text>
          <text class="pdname">{{ pediaName }}</text>
        </view>
        <text class="pdswap" @tap="pediaSwap">换 一 宫 ⇄</text>
      </view>
      <view class="scrollbox">
        <view class="rods top"></view>
        <view class="paper">
          <view v-for="(it, i) in pediaItems" :key="i" class="kpitem">
            <text v-if="it.sec" class="kpsec">{{ it.sec }}</text>
            <rich-text class="kpt" :nodes="it.t"></rich-text>
            <rich-text v-if="it.s" class="kps" :nodes="it.s"></rich-text>
          </view>
          <view class="paper-end"></view>
        </view>
        <view class="rods bottom"></view>
      </view>
      <view class="pdfoot">
        <text class="pdpage">第 {{ pediaPage + 1 }} / {{ pediaPages.length }} 屏</text>
        <text v-if="pediaPage < pediaPages.length - 1" class="pdnext" @tap="pediaNext">下一屏 →</text>
        <text v-else class="pdnext" @tap="pediaSwap">换 一 宫 →</text>
      </view>
    </view>

    <!-- ③ 测算卡：报三数 + 挑方向 + 起一课（免费次数用完且官声不够时，换成说明卡） -->
    <view v-if="!blocked" class="card">
      <text class="ct">测 一 桩</text>
      <text class="csub">心里想着要问的那件事，随手上报三个数，再挑一个方向——同一宫，问的事不同，读法也不同。</text>
      <view class="inputs">
        <input class="in" type="number" v-model="n1" placeholder="一" />
        <input class="in" type="number" v-model="n2" placeholder="二" />
        <input class="in" type="number" v-model="n3" placeholder="三" />
      </view>
      <text class="ct ct2">问 的 方 向</text>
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
      <view class="go" @tap="qiByNum">起 一 课</view>
      <text class="btnote">报数起课是民间通行的用法；古法以农历月、日、时起数，两者取象同源。</text>
    </view>
    <view v-else class="card stop">
      <text class="st-t">今日测满了</text>
      <text class="st-s">{{ stopWord }}</text>
      <view v-if="canPay" class="btn pay" @tap="payOnce">{{ payBtn }}</view>
    </view>

    <!-- ④ 结果区：起了课才出现 -->
    <block v-if="cur">
      <!-- ④-1 三卦速览：三个数一路落来，末宫为断 -->
      <view class="card">
        <text class="ct">三 卦 · 一 路 落 来</text>
        <text class="csub">自大安起，你报的三个数各落一宫，末一宫为断。</text>
        <view v-for="(t, i) in tri" :key="i" class="tri" :class="{ trilast: i === 2 }">
          <view class="trihd">
            <text class="tri-n">第{{ t.cn }}数 · {{ t.n }}</text>
            <text class="tri-x">{{ t.xiang }}</text>
          </view>
          <text class="tri-d">{{ t.duan }}</text>
        </view>
      </view>

      <!-- ④-2 落宫详解 -->
      <view class="card godcard">
        <text class="ct">落 宫 · 这 一 课</text>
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

      <!-- ④-3 分科读法（挑了方向才出现） -->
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

      <!-- ④-4 掌诀：这一课在掌上走过的路 -->
      <view class="card">
        <text class="ct">掌 诀 · 三 步 落 处</text>
        <text class="csub">自大安起，按你报的数顺时针数三遍。格上的字是这一课走过的地方。</text>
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
        <text class="reg" @tap="again">再 测 一 桩</text>
      </view>

      <text class="src">{{ cur.src }}</text>
      <text class="disc">{{ cur.disclaimer }}</text>
    </block>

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
import { qiKeByNums, askKinds, keAnswer } from '../../../logic/liuren.js';
import { LIU_GODS } from '../../../data/liuren-xiao.js';
import { pediaOf } from '../../../data/liuren-xiao-pedia.js';
import { kpPages } from '../../../logic/lesson.js';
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
import { keTake, keStat, creditTotal } from '../../../store/progress.js';

// 起课属课式展示，小程序端不上（H5 才渲染）。条件编译注释对 JS 生效。
let show = false;
// #ifdef H5
show = true;
// #endif

export default {
  data() {
    return {
      show,
      cur: null,  // 当前这一课（报三数起出的）
      kinds: askKinds(),  // 六科清单（模板只能读 data，import 的裸函数模板够不着）
      kind: '',   // 当前选的方向；空 = 不挑，只看本课断辞
      lunarStr: '',
      zhiStr: '子',
      tstStr: '--:--',
      clockStr: '--:--',
      dateStr: '',
      n1: '', n2: '', n3: '',
      guide: '起课之前，先把心里那件事想清楚。数由心生——你想着什么，读这一课时就往哪一处去对照。',
      // 六宫科普：随机一宫 + 当前屏
      pediaIdx: 0,
      pediaPage: 0,
      // 今日额度：进页只展示、不计次（2026-10-02 二改：起课从「进页自动起」改成「点起一课才算」）
      credit: 0,
      blocked: false,
      canPay: false,
      quotaWord: '',
      stopWord: '',
      payBtn: KE_COPY.payBtn(KE_COST),
    };
  },
  computed: {
    /** 分科读法：选了方向且这一格有料才出；否则结果区只显示本课断辞 */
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
    /** 三卦速览：route 的后三节 = 三个数各落的宫 */
    tri() {
      const r = (this.cur && this.cur.route) || [];
      const CN = ['一', '二', '三'];
      return r.slice(1).map((gi, i) => {
        const g = LIU_GODS[gi] || {};
        return { cn: CN[i] || '三', n: g.n || '', xiang: g.xiang ? '「' + g.xiang + '」' : '', duan: g.duan || '' };
      });
    },
    /** 科普卷轴：当前宫的全部条目按屏切好（与学本事同一把 kpPages 尺子） */
    pediaPages() { return kpPages(pediaOf(this.pediaIdx), 4); },
    pediaItems() { return this.pediaPages[this.pediaPage] || []; },
    pediaName() { return (LIU_GODS[this.pediaIdx] || {}).n || ''; },
  },
  onLoad() {
    // 起课属课式展示，小程序端不开放。若被路径直达/分享深链带进来，温和退回府邸，
    // 绝不留白屏——空白页是提审驳回的常见理由。
    if (!this.show) {
      uni.showToast({ title: '起课请在网页端使用', icon: 'none', duration: 2000 });
      setTimeout(() => { uni.reLaunch({ url: '/pages/home/home' }); }, 900);
      return;
    }
    // 2026-10-02 二改：进页不再自动起课（也就不占当日次数），只刷时辰与科普
    this.initQuota();
    this.initPedia();
    this.clock();
  },
  methods: {
    godImg,
    /* 进页展示额度：只读 keStat，绝不 keTake（那会真计次） */
    initQuota() {
      this.credit = creditTotal();
      const st = keStat('xiao');
      this.quotaWord = st.left > 0 ? KE_COPY.left(st.left) : '今日免费次数已用完';
      this.blocked = st.left <= 0;
      /* ⚠️ 「换一次」按钮按**官声余额**判定，不能只看 lack：
       * 官声不够时摆一个点了必失败的按钮，等于请人白点（2026-10-02 实测抓过）。 */
      const lack = Math.max(0, KE_COST - this.credit);
      this.canPay = this.blocked && lack === 0;
      this.stopWord = lack > 0 ? KE_COPY.lack(lack) : KE_COPY.used;
    },
    /* 起一课，计一次额度。返回 false = 这次起不成（已提示过）。
     * ⚠️ 只在「起一课」这个动作上计次：换方向、翻科普、看掌诀都不算。 */
    take(pay) {
      const r = keTake('xiao', pay);
      this.credit = creditTotal();
      this.quotaWord = r.q.left > 0 ? KE_COPY.left(r.q.left) : '今日免费次数已用完';
      this.blocked = !r.ok;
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
    /** 免费次数用完后，以官声换一次并直接起课 */
    payOnce() {
      if (!this.take(true)) return;
      this.doQi();
    },
    /* 只刷时辰抬头，不起课 */
    clock() {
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
    },
    /* 科普卷轴：随机一宫起头，换一宫继续随机（不与当前重复） */
    initPedia() {
      this.pediaIdx = Math.floor(Math.random() * 6) % 6;
      this.pediaPage = 0;
    },
    pediaSwap() {
      let k = this.pediaIdx;
      while (k === this.pediaIdx) k = Math.floor(Math.random() * 6) % 6;
      this.pediaIdx = k;
      this.pediaPage = 0;
    },
    pediaNext() {
      if (this.pediaPage < this.pediaPages.length - 1) this.pediaPage++;
    },
    /** 挑一个方向：换读法不重起课（同一课能连着问几件事） */
    pickKind(k) {
      this.kind = k || '';
      const hit = (this.kinds || []).filter((x) => x.k === this.kind)[0];
      this.guide = hit
        ? hit.guide
        : '起课之前，先把心里那件事想清楚。数由心生——你想着什么，读这一课时就往哪一处去对照。';
    },
    /** 起一课（报三数）。免费次数用完时入口已换成说明卡，这里只管免费额度内的起课 */
    qiByNum() {
      if (!this.take()) return;
      this.doQi();
    },
    doQi() {
      const a = Number(this.n1) || 1, b = Number(this.n2) || 1, c = Number(this.n3) || 1;
      this.cur = qiKeByNums(a, b, c);
    },
    /** 再测一桩：清掉输入与方向，滚回测算卡；不自动起课、不占次数 */
    again() {
      this.n1 = ''; this.n2 = ''; this.n3 = '';
      this.kind = '';
      this.guide = '起课之前，先把心里那件事想清楚。数由心生——你想着什么，读这一课时就往哪一处去对照。';
      try { uni.pageScrollTo({ scrollTop: 0, duration: 200 }); } catch (e) { /* 降级：停原地 */ }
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
.ct2 { margin-top: 18rpx; }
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

/* ② 六宫科普卷轴（样式与学本事的知识卷轴同一套） */
.pediacard { background: #fffcf3; }
.pdhead { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14rpx; }
.pdht { display: flex; align-items: baseline; }
.pdht .ct { margin-bottom: 0; }
.pdname { font-size: 26rpx; font-weight: 600; color: #a4561c; margin-left: 14rpx; }
.pdswap { font-size: 22rpx; color: #a4561c; border-bottom: 1rpx dashed #a4561c; padding-bottom: 2rpx; }
.scrollbox { }
.rods { height: 14rpx; background: #c9a86c; border-radius: 7rpx; }
.rods.top { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.rods.bottom { border-top-left-radius: 0; border-top-right-radius: 0; }
.paper { background: #fffdf6; border-left: 1rpx solid #ead9b8; border-right: 1rpx solid #ead9b8; padding: 10rpx 22rpx 16rpx; box-sizing: border-box; }
.paper-end { height: 8rpx; }
.kpitem { padding: 10rpx 0; border-bottom: 1rpx dashed #e6d9bd; }
.kpitem:last-child { border-bottom: none; }
.kpsec { display: block; font-size: 24rpx; font-weight: 600; color: #8a4a26; margin-bottom: 6rpx; }
.kpt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.8; }
.kps { display: block; font-size: 20rpx; color: #a5947a; margin-top: 6rpx; line-height: 1.6; }
.pdfoot { display: flex; align-items: center; justify-content: space-between; margin-top: 12rpx; }
.pdpage { font-size: 20rpx; color: #a5947a; }
.pdnext { font-size: 22rpx; color: #a4561c; }

/* ① 问的方向选择器（2026-10-02 主人：方块太大，收小一档） */
.kinds { display: flex; flex-wrap: wrap; margin-top: 12rpx; }
.kd { width: 31%; margin: 0 3.5% 10rpx 0; padding: 10rpx 6rpx; text-align: center;
  border: 1rpx solid rgba(120, 100, 60, 0.24); border-radius: 10rpx; background: #fff; }
.kd:nth-child(3n) { margin-right: 0; }
.kd.on { background: #f6e6c8; border-color: #c8863a; }
.kdn { display: block; font-size: 23rpx; font-weight: 600; color: #8a4a26; }
.kd.on .kdn { color: #a4561c; }
.kds { display: block; font-size: 17rpx; color: #a08a5c; margin-top: 2rpx; line-height: 1.4; }
.kback { display: block; font-size: 21rpx; color: #a4561c; text-align: right; margin-top: 4rpx; }

/* 起课按钮与输入 */
.inputs { display: flex; align-items: center; margin-top: 14rpx; }
.in { width: 96rpx; height: 62rpx; border: 1rpx solid rgba(120, 100, 60, 0.3); border-radius: 10rpx;
  background: #fff; text-align: center; font-size: 26rpx; color: #3d2f14; margin-right: 12rpx; }
.go { margin-top: 16rpx; padding: 18rpx 0; border-radius: 12rpx; background: #c8863a; color: #fff;
  font-size: 28rpx; letter-spacing: 8rpx; text-align: center; }
.btnote { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 12rpx; }

/* ④-1 三卦速览 */
.tri { padding: 12rpx 0; border-top: 1rpx dashed #e6d6b4; }
.tri:first-of-type { border-top: none; }
.trilast .tri-n { color: #a4561c; }
.trihd { display: flex; align-items: baseline; }
.tri-n { font-size: 26rpx; font-weight: 600; color: #6b5630; }
.tri-x { font-size: 21rpx; color: #a08a5c; margin-left: 12rpx; }
.tri-d { display: block; font-size: 23rpx; color: #5c4a26; line-height: 1.8; margin-top: 4rpx; }

/* ④-2 落宫 */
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

/* ④-3 分科读法 */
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

/* ④-4 掌诀 */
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
.reg { display: block; font-size: 22rpx; color: #a4561c; text-align: right; margin-top: 12rpx; }

.src { display: block; font-size: 19rpx; color: #a08a5c; line-height: 1.8; margin: 6rpx 4rpx; }
.disc { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.8; margin: 4rpx 4rpx 10rpx; }

.btn { text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 6rpx; margin-top: 8rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }

/* 今日次数条 + 用完之后的说明卡 */
.qbar { display: flex; align-items: baseline; justify-content: space-between; padding: 10rpx 14rpx;
  background: #f7efdd; border: 1rpx solid #ead9b8; border-radius: 12rpx; margin-bottom: 16rpx; }
.qb-t { font-size: 21rpx; color: #8a4a26; }
.qb-s { font-size: 21rpx; color: #a5947a; }
.card.stop { text-align: center; }
.st-t { display: block; font-size: 30rpx; font-weight: 600; color: #4a3c28; letter-spacing: 4rpx; margin-bottom: 10rpx; }
.st-s { display: block; font-size: 22rpx; color: #7c7059; line-height: 1.7; }
.btn.pay { background: #8a4a26; color: #fff8ea; border: 1rpx solid #8a4a26; margin-top: 16rpx; letter-spacing: 2rpx; }
</style>
