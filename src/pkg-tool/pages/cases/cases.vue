<template>
  <!-- 案卷阁 ·《六壬断案》206 案可翻阅（2026-10-02）
       只翻课式：日干支、月将、占时、四课、三传、课体，以及「照案起课」把案面灌进起课页自排一遍。
       邵公原断语涉人事，此处一律不录 —— 学的是怎么排课，不是替古人断事。
       分端口径：与起课同一规矩，小程序端整块不渲染（课式展示属放开内容）。
       ⚠️ 2026-10-04 阿达：整块用 template 条件编译切掉，不只是 v-if="show"。 -->
  <!-- #ifdef H5 -->
  <view v-if="show" class="wrap">

    <!-- ============ ① 案卷列表 ============ -->
    <block v-if="mode === 'list'">
      <view class="khead">
        <view class="kh-l">
          <text class="kh-gz">案 卷 阁</text>
          <text class="kh-s">{{ src }} · 收 {{ totalAll }} 案</text>
        </view>
        <view class="kh-r">
          <text class="kh-yj">四课三传俱全</text>
          <text class="kh-s">照案自排，排得出原课</text>
        </view>
      </view>
      <text class="kh-note">{{ intro }}</text>

      <!-- 搜索 -->
      <view class="card">
        <input
          class="sin"
          :value="q"
          placeholder="案号 / 日干支 / 三传，如 01、己卯、巳戌卯"
          placeholder-class="sin-p"
          @input="onInput"
        />
        <text class="csub">案号照原书；日干支连写（己卯）；三传连写（巳戌卯）。</text>
      </view>

      <!-- 筛：宗门 -->
      <view class="card">
        <text class="ct">按 宗 门</text>
        <view class="chips">
          <view class="chip" :class="{ on: !fZong }" @tap="setZong('')">全部</view>
          <view
            v-for="z in zongs" :key="z.name"
            class="chip" :class="{ on: fZong === z.name }"
            @tap="setZong(z.name)"
          >{{ z.name }} {{ z.n }}</view>
        </view>
      </view>

      <!-- 筛：日干 -->
      <view class="card">
        <text class="ct">按 日 干</text>
        <view class="chips">
          <view class="chip" :class="{ on: !fGan }" @tap="setGan('')">全部</view>
          <view
            v-for="g in gans" :key="g.name"
            class="chip" :class="{ on: fGan === g.name }"
            @tap="setGan(g.name)"
          >{{ g.name }} {{ g.n }}</view>
        </view>
      </view>

      <!-- 筛：课体 -->
      <view class="card">
        <text class="ct">按 课 体</text>
        <view class="chips">
          <view class="chip" :class="{ on: !fKt }" @tap="setKt('')">全部</view>
          <view
            v-for="k in ktsShown" :key="k.name"
            class="chip" :class="{ on: fKt === k.name }"
            @tap="setKt(k.name)"
          >{{ k.name }} {{ k.n }}</view>
          <view v-if="kts.length > KT_SHOW" class="chip more" @tap="toggleKt">
            {{ showAllKt ? '收起' : '课体全表 ' + kts.length }}
          </view>
        </view>
        <text class="csub">课体名照原书用字；异体（渉害／反吟／昂星）已归到一处。</text>
      </view>

      <!-- 结果 -->
      <text class="rh">共 {{ total }} 案{{ total > list.length ? '，已列 ' + list.length : '' }}</text>
      <view v-if="!total" class="card empty">
        <text class="ct">这一路没有案</text>
        <text class="bai">松开几个筛子再找，或换个日干支。</text>
      </view>
      <view
        v-for="c in list" :key="c.key"
        class="acase" @tap="open(c.key)"
      >
        <view class="ac-h">
          <text class="ac-no">第 {{ c.no }} 案{{ c.label }}</text>
          <text class="ac-gz">{{ c.gan }}{{ c.zhi }}日 · {{ c.yj }}将{{ c.zs }}时</text>
        </view>
        <view class="ac-c">
          <text class="ac-z">{{ c.chu }}</text>
          <text class="ac-a">→</text>
          <text class="ac-z">{{ c.zhong }}</text>
          <text class="ac-a">→</text>
          <text class="ac-z">{{ c.mo }}</text>
        </view>
        <view class="ac-f">
          <text class="ac-zong">{{ zongBase(c.zong) }}</text>
          <text class="ac-kt">{{ keTiText(c) }}</text>
        </view>
      </view>
      <view v-if="total > list.length" class="btn ghost" @tap="more">再 看 三 十 案</view>
      <view class="btn ghost" @tap="back">回 府 邸</view>
    </block>

    <!-- ============ ② 单案详情 ============ -->
    <block v-if="mode === 'detail' && v">
      <view class="khead">
        <view class="kh-l">
          <text class="kh-gz">第 {{ v.no }} 案{{ v.label }}</text>
          <text class="kh-s">{{ v.dayGZ }}日 · {{ v.yj }}将 · {{ v.zs }}时</text>
        </view>
        <view class="kh-r">
          <text class="kh-yj">{{ v.zongBase }}</text>
          <text class="kh-s">贵人{{ v.guiRen }}</text>
        </view>
      </view>

      <!-- 三传 -->
      <view class="card">
        <text class="ct">三 传</text>
        <view class="crow">
          <view v-for="(c, i) in v.chuan" :key="i" class="ccell">
            <text class="cc-pos">{{ chuanName[i] }}</text>
            <text class="cc-zhi">{{ c }}</text>
            <text class="cc-j">乘{{ v.chuanJiang[i] }}</text>
          </view>
        </view>
        <view class="kt">
          <text class="kt-n">宗门「{{ v.zong }}」</text>
          <text v-if="v.zongYi" class="kt-yi">{{ v.zongYi }}</text>
          <text v-if="v.zongJue" class="jue">{{ v.zongJue }}</text>
          <text v-if="v.zongSrc" class="src">{{ v.zongSrc }}</text>
        </view>
      </view>

      <!-- 四课 -->
      <view class="card">
        <text class="ct">四 课</text>
        <view v-for="k in v.siKe" :key="k.i" class="sk">
          <text class="sk-n">{{ siKeName[k.i - 1] }}</text>
          <text class="sk-s">{{ k.shang }}</text>
          <text class="sk-b">加{{ k.ben }}</text>
          <text class="sk-j">乘{{ k.jiang }}</text>
        </view>
      </view>

      <!-- 天地盘 -->
      <view class="card">
        <text class="ct">天 地 盘</text>
        <text class="csub">上为天盘所乘之将，中为天盘，下为地盘。</text>
        <view class="pgrid">
          <view v-for="p in pan" :key="p.di" class="pc">
            <text class="pc-j">{{ p.jiang }}</text>
            <text class="pc-t">{{ p.tian }}</text>
            <text class="pc-d">{{ p.di }}</text>
          </view>
        </view>
      </view>

      <!-- 课体 -->
      <view v-if="v.keTi.length" class="card">
        <text class="ct">课 体</text>
        <view class="chips">
          <view
            v-for="t in v.keTi" :key="t"
            class="chip" @tap="goKt(t)"
          >{{ t }}</view>
        </view>
        <text class="csub">点一个课体，回案卷翻同类。</text>
      </view>

      <!-- 照案起课 -->
      <view class="btn solid" @tap="goKe">{{ keCaseBtn }}</view>
      <text class="csub">{{ keCaseNote }}</text>

      <text v-if="v.noteN" class="disc">原书另附校勘批注 {{ v.noteN }} 条，涉他人姓名生辰，此处不录。</text>
      <text class="disc">{{ disclaimer }}</text>
      <text class="src">{{ src }}</text>
      <view class="btn ghost" @tap="backList">回 案 卷</view>
    </block>

    <!-- 详情拿不到数据：绝不白屏 -->
    <view v-if="mode === 'detail' && !v" class="card empty">
      <text class="ct">这一案翻不开</text>
      <text class="bai">换个案号再试。</text>
      <view class="btn ghost" @tap="backList">回 案 卷</view>
    </view>
  </view>

  <!-- #endif -->

  <!-- 小程序端：与起课同一口径，先收着。
       ⚠️ 写 v-if="!show" 而不是 v-else：MP 端上面的块被整块切掉，
          落单的 v-else 没有 v-if 配对，小程序编译器会报错。 -->
  <view v-if="!show" class="wrap">
    <view class="card">
      <text class="ct">案 卷 阁</text>
      <text class="bai">《六壬断案》案卷这一块，掌上版先收着。要翻案，请用网页版历象。</text>
    </view>
    <view class="btn ghost" @tap="back">回 府 邸</view>
  </view>
</template>

<script>
import {
  caseTotal, caseSrc, keTiIndex, zongIndex, ganIndex,
  filterCases, caseView, panView, keQueryOf, zongBase,
} from '../../../logic/duanan.js';
import { DA_DISCLAIMER, CHUAN_NAME, SIKE_NAME } from '../../../data/liuren-da-copy.js';
import { ZHI_IDX } from '../../../data/liuren-da-base.js';
// 2026-10-04 阿达：照案排课的按钮与说明取分端常量（template 整块按端切了，JS 里也别留字面量）
import { KE_CASE_BTN, KE_CASE_NOTE } from '../../../data/copy-mode.js';

// 案卷属课式展示，小程序端不上（H5 才渲染），与起课页同一口径
let show = false;
// #ifdef H5
show = true;
// #endif

const KT_SHOW = 20;   // 课体默认露出前 20 个（按案数降序），其余折叠

export default {
  data() {
    return {
      show,
      KT_SHOW,
      mode: 'list',          // list | detail
      src: caseSrc(),
      totalAll: caseTotal(),
      intro: '每一案都拿原书的日干支、月将、占时起过课，三传与原书对得上才收。挑一案点开，照着题面自己排一遍。',
      disclaimer: DA_DISCLAIMER,
      chuanName: CHUAN_NAME,
      siKeName: SIKE_NAME,
      keCaseBtn: KE_CASE_BTN,
      keCaseNote: KE_CASE_NOTE,
      q: '',
      fZong: '',
      fGan: '',
      fKt: '',
      page: 0,
      list: [],
      total: 0,
      zongs: [],
      gans: [],
      kts: [],
      showAllKt: false,
      v: null,
      pan: [],
    };
  },
  computed: {
    ktsShown() {
      return this.showAllKt ? this.kts : this.kts.slice(0, KT_SHOW);
    },
  },
  onLoad(o) {
    if (!this.show) return;
    this.zongs = zongIndex();
    this.gans = ganIndex();
    this.kts = keTiIndex();
    // 深链：?no=01 直接开一案；?kt=铸印 / ?zong=伏吟 直接筛
    const q = o || {};
    if (q.kt) this.fKt = q.kt;
    if (q.zong) this.fZong = q.zong;
    if (q.gan) this.fGan = q.gan;
    if (q.q) this.q = q.q;
    this.refresh();
    if (q.no) this.open(q.no);
  },
  methods: {
    zongBase,
    refresh() {
      if (!this.show) return;
      const r = filterCases({
        q: this.q, kt: this.fKt, zong: this.fZong, gan: this.fGan,
        page: this.page,
      });
      this.list = r.list;
      this.total = r.total;
    },
    onInput(e) {
      this.q = (e && e.detail && e.detail.value) || '';
      this.page = 0;
      this.refresh();
    },
    setZong(z) {
      this.fZong = this.fZong === z ? '' : z;
      this.page = 0;
      this.refresh();
    },
    setGan(g) {
      this.fGan = this.fGan === g ? '' : g;
      this.page = 0;
      this.refresh();
    },
    setKt(k) {
      this.fKt = this.fKt === k ? '' : k;
      this.page = 0;
      this.refresh();
    },
    toggleKt() {
      this.showAllKt = !this.showAllKt;
    },
    more() {
      this.page += 1;
      this.refresh();
    },
    keTiText(c) {
      // 列表只露前三个课体名，且只取二字到四字的纯中文（原书批注不在此列）
      const t = (c.keti || []).filter((x) => x && x.length >= 2 && x.length <= 4 && /^[一-龥]+$/.test(x));
      return t.slice(0, 3).join(' · ');
    },
    open(no) {
      try {
        const v = caseView(no);
        if (!v) { this.v = null; this.mode = 'detail'; return; }
        this.v = v;
        this.pan = panView(v);
        this.mode = 'detail';
        uni.pageScrollTo({ scrollTop: 0, duration: 0 });
      } catch (e) {
        this.v = null;
        this.mode = 'detail';
      }
    },
    backList() {
      this.mode = 'list';
      this.v = null;
      uni.pageScrollTo({ scrollTop: 0, duration: 0 });
    },
    goKt(t) {
      this.fKt = t;
      this.fZong = '';
      this.fGan = '';
      this.q = '';
      this.page = 0;
      this.mode = 'list';
      this.v = null;
      this.refresh();
      uni.pageScrollTo({ scrollTop: 0, duration: 0 });
    },
    goKe() {
      if (!this.v) return;
      const qs = keQueryOf(this.v.key || this.v.no);
      if (!qs) return;
      uni.navigateTo({ url: '/pkg-tool/pages/ke/ke?' + qs });
    },
    back() {
      const p = getCurrentPages();
      const prev = p[p.length - 2];
      if (prev && prev.route === 'pages/home/home') uni.navigateBack();
      else uni.reLaunch({ url: '/pages/home/home' });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.card { background: #fffdf6; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 20rpx 22rpx; margin-bottom: 16rpx; }
.ct { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; }
.csub { display: block; font-size: 20rpx; color: #a08a5c; line-height: 1.6; margin: 10rpx 0 0; }
.bai { display: block; font-size: 24rpx; color: #4a3a1c; line-height: 1.9; }
.empty { text-align: center; }

.khead { display: flex; align-items: center; justify-content: space-between;
  background: #fff8e8; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx; padding: 18rpx 22rpx; }
.kh-l { flex: 1; }
.kh-r { text-align: right; }
.kh-gz { display: block; font-size: 40rpx; font-weight: 600; color: #a4561c; }
.kh-yj { display: block; font-size: 28rpx; font-weight: 600; color: #8a4a26; }
.kh-s { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 4rpx; }
.kh-note { display: block; font-size: 21rpx; color: #8a7a5e; line-height: 1.8; margin: 14rpx 4rpx 18rpx; }

.sin { width: 100%; height: 68rpx; padding: 0 18rpx; font-size: 24rpx; color: #4a3a1c;
  background: #fff; border: 1rpx solid #e0d0ac; border-radius: 10rpx; box-sizing: border-box; }
.sin-p { color: #b6a683; }

.chips { display: flex; flex-wrap: wrap; }
.chip { padding: 8rpx 16rpx; margin: 0 10rpx 10rpx 0; font-size: 21rpx; color: #6b5630;
  background: #fff; border: 1rpx solid #e0d0ac; border-radius: 8rpx; }
.chip.on { background: #8a4a26; border-color: #8a4a26; color: #fff8ea; }
.chip.more { color: #a4561c; border-style: dashed; }

.rh { display: block; font-size: 21rpx; color: #8a7a5e; margin: 6rpx 4rpx 14rpx; }

.acase { background: #fffdf6; border: 1rpx solid rgba(120, 100, 60, 0.18); border-radius: 14rpx;
  padding: 18rpx 22rpx; margin-bottom: 14rpx; }
.ac-h { display: flex; align-items: baseline; justify-content: space-between; }
.ac-no { font-size: 25rpx; font-weight: 600; color: #8a4a26; }
.ac-gz { font-size: 20rpx; color: #a08a5c; }
.ac-c { display: flex; align-items: center; margin: 12rpx 0 10rpx; }
.ac-z { font-size: 34rpx; font-weight: 600; color: #a4561c; }
.ac-a { font-size: 22rpx; color: #c0ac86; margin: 0 14rpx; }
.ac-f { display: flex; align-items: center; }
.ac-zong { font-size: 20rpx; color: #b4552d; border: 1rpx solid #d9b98a; border-radius: 6rpx; padding: 2rpx 10rpx; }
.ac-kt { flex: 1; font-size: 19rpx; color: #a08a5c; margin-left: 12rpx; }

.crow { display: flex; }
.ccell { flex: 1; text-align: center; padding: 14rpx 4rpx; border: 1rpx solid #e6d9bd; border-radius: 10rpx;
  margin-right: 10rpx; background: #fff; }
.ccell:last-child { margin-right: 0; }
.cc-pos { display: block; font-size: 19rpx; color: #a08a5c; }
.cc-zhi { display: block; font-size: 46rpx; font-weight: 600; color: #a4561c; line-height: 1.3; }
.cc-j { display: block; font-size: 21rpx; color: #6b5630; margin-top: 4rpx; }
.kt { margin-top: 14rpx; border-top: 1rpx dashed #e2d3b4; padding-top: 12rpx; }
.kt-n { display: block; font-size: 25rpx; font-weight: 600; color: #8a4a26; }
.kt-yi { display: block; font-size: 22rpx; color: #5c4a26; line-height: 1.8; margin-top: 6rpx; }
.jue { display: block; font-size: 23rpx; color: #4a3a1c; line-height: 2; letter-spacing: 1rpx; margin-top: 8rpx; }
.src { display: block; font-size: 19rpx; color: #a08a5c; line-height: 1.8; margin-top: 10rpx; }
.disc { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.8; margin: 10rpx 4rpx 0; }

.sk { display: flex; align-items: center; padding: 10rpx 0; border-top: 1rpx dashed #e6d6b4; }
.sk:first-child { border-top: none; }
.sk-n { flex: 0 0 70rpx; font-size: 21rpx; color: #a08a5c; }
.sk-s { flex: 0 0 60rpx; font-size: 34rpx; font-weight: 600; color: #a4561c; }
.sk-b { flex: 0 0 90rpx; font-size: 22rpx; color: #6b5630; }
.sk-j { flex: 1; font-size: 21rpx; color: #8a6f3c; }

.pgrid { display: flex; flex-wrap: wrap; }
.pc { width: calc(16.66% - 8rpx); margin: 0 4rpx 8rpx; text-align: center; padding: 8rpx 0;
  border: 1rpx solid #e6d9bd; border-radius: 8rpx; background: #fff; box-sizing: border-box; }
.pc-j { display: block; font-size: 17rpx; color: #a08a5c; }
.pc-t { display: block; font-size: 30rpx; font-weight: 600; color: #8a4a26; line-height: 1.4; }
.pc-d { display: block; font-size: 18rpx; color: #b0a184; }

.btn { text-align: center; padding: 22rpx 0; border-radius: 14rpx; font-size: 30rpx; letter-spacing: 6rpx; margin-top: 8rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }
.btn.solid { background: #8a4a26; color: #fff8ea; }
</style>
