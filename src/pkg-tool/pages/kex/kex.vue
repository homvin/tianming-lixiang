<template>
  <!-- 小六壬 · 起课（2026-10-01 建页；2026-10-02 加厚分科；同日二改：四段式重排）
       【2026-10-02 主人定的版面，从上到下四段】
         ① 当下时辰卡（原样不动）；
         ② 六宫科普卷轴——与学本事的知识卡同一路数，随机一宫、各角度解释、分屏翻看；
         ③ 测算卡——随手报三个数 + 挑问的方向（寻物/出行/…），点「起一课」；
         ④ 结果区——三卦逐宫解释 + 落宫与分科读法融合卡（2026-10-02 主人：
            掌诀图与三步演算没用，删；落宫与分科两卡各讲一遍套话，融成一张）。
       【2026-10-29 主人：六宫科普卡挪去 书院—考选—六壬 门口，起课页不再放】
         起课页从四段收成三段：时辰卡 → 测算卡 → 结果区；
         科普卡本体见 components/liuren-gongcard（挂在 pkg-school/pages/exam 的六壬 tab）。
       【次数】一天免费测 2 次（ke-quota.js），多了以官声换；进页不起课也不计次。
            一课只答一个方向（2026-10-02 主人定）：起完课再换方向 = 下一桩，
            重新起课时才计次。
       【口径】只讲节奏与分寸，不判结果、不承诺成败；报数起课如实标注民间通行用法。
       分端口径：小程序端整块不渲染（H5 放开、小程序克制），与今日一课一致。
       ⚠️ 2026-10-04 阿达：整块用 template 条件编译切掉，不只是 v-if="show"。
          v-if 只挡渲染，「报数起课」等字面量照样躺在 kex.wxml 里，拆包看得见。 -->
  <!-- #ifdef H5 -->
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

    <!-- ② 测算卡：起法（报三数/报一数/按时辰）+ 挑方向 + 起一课（次数用完且官声不够时，换成说明卡） -->
    <view v-if="!blocked" class="card">
      <text class="ct">测 一 桩</text>
      <text class="csub">先点下面「问的方向」选好要问哪类事，再起一课——结果直接给你这一科的读法，一步到位。</text>

      <text class="ct ct2">起 法</text>
      <view class="modes">
        <view v-for="m in modes" :key="m.k" class="md" :class="{ on: mode === m.k }" @tap="pickMode(m.k)">
          <text class="mdn">{{ m.n }}</text>
        </view>
      </view>
      <text class="mnote">{{ modeNote }}</text>

      <!-- 报三数 / 报一数 -->
      <view v-if="mode !== 'shi'" class="inputs">
        <input class="in" type="number" v-model="n1" :placeholder="mode === 'one' ? '数' : '一'" />
        <block v-if="mode === 'nums'">
          <input class="in" type="number" v-model="n2" placeholder="二" />
          <input class="in" type="number" v-model="n3" placeholder="三" />
        </block>
      </view>

      <!-- 按时辰：选十二时辰（正统起法，农历月日取今日） -->
      <view v-else class="zhis">
        <view v-for="(z, i) in zhiList" :key="z" class="zh" :class="{ on: hourIdx === i }" @tap="pickZhi(i)">
          <text class="zhn">{{ z }}</text>
        </view>
      </view>

      <text class="ct ct2">先 选 · 问 的 方 向</text>
      <view class="kinds">
        <view
          v-for="k in kinds" :key="k.k"
          class="kd" :class="{ on: kind === k.k, lk: k.vip && !member }"
          @tap="pickKind(k.k)"
        >
          <text class="kdn">{{ k.n }}</text>
          <text v-if="k.vip && !member" class="kdl">会</text>
        </view>
      </view>
      <text v-if="!member" class="vipnote">带「会」的六科（姻缘 · 求谋 · 文书 · 移徙 · 词讼 · 访人）是会员研习内容，基础六科不限。</text>
      <text v-if="!kind" class="kpre">没选方向也没关系，先看这一课；想看某科读法，先点上面「问的方向」再起课。</text>
      <text v-if="kind" class="kback" @tap="pickKind('')">不挑了，只看这一课</text>
      <view class="go" @tap="qiByNum">起 一 课</view>
      <text class="btnote">{{ keNumNote }}</text>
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
        <text class="csub">自大安起，你报的三个数各落一宫，初宫起、中宫承、末宫收——三宫同参，下面逐宫读来。</text>
        <view v-for="(t, i) in tri" :key="i" class="tri" :class="{ trilast: i === 2 }">
          <view class="trihd">
            <text class="tri-n">第{{ t.cn }}数 · {{ t.n }}</text>
            <text class="tri-x">{{ t.xiang }}</text>
          </view>
          <text class="tri-d">{{ t.duan }}</text>
        </view>
      </view>

      <!-- ④-1.2 三宫同参：初/中/末三宫各读一段，不单看末宫（2026-10-31 严谨化） -->
      <view class="card">
        <text class="ct">三 宫 同 参</text>
        <text class="csub">三个数各落一宫：初宫看起因、中宫看过程、末宫看结果，三处合起来看，不单看最后一宫。</text>
        <view v-for="(t, i) in triRead.list" :key="i" class="trp">
          <view class="trp-hd">
            <text class="trp-role">{{ t.role }}</text>
            <text class="trp-god">{{ t.n }} · {{ t.xiang }}</text>
          </view>
          <text class="trp-duan">{{ t.duan }}</text>
          <block v-if="t.ans">
            <text class="trp-ak">{{ t.ans.duan }}</text>
            <text class="trp-ay">{{ t.ans.yi }}</text>
          </block>
        </view>
        <text v-if="triRead.summary" class="trp-sum">{{ triRead.summary }}</text>
      </view>

      <!-- ④-1.5 掌诀图：这一课在掌上是怎么走的（2026-10-29 重加） -->
      <view class="card">
        <text class="ct">掌 诀 · 这 一 课 走 的 路</text>
        <liuren-palm :route="cur.route" :name="cur.name" />
      </view>

      <!-- ④-1.8 先自断、再对课（训练闭环：先自己判一次，再对照六宫本义） -->
      <view class="card qzcard">
        <text class="ct">先 自 断 · 再 对 课</text>
        <text class="csub">落宫是「{{ cur.name }}」。先别往下翻——你估这一段该往「进」还是往「守」？判完再对照，比直接读记得牢。</text>
        <view class="qzbtns">
          <view class="qz" :class="{ on: qzPick === 'jin' }" @tap="qzAnswer('jin')">
            <text class="qzt">进</text>
          </view>
          <view class="qz" :class="{ on: qzPick === 'shou' }" @tap="qzAnswer('shou')">
            <text class="qzt">守</text>
          </view>
        </view>
        <view v-if="qzPick && lean" class="qzres">
          <text class="qzr" :class="{ ok: qzPick === lean.lean }">{{ qzPick === lean.lean ? '○ 对上了' : '○ 不太一样' }}</text>
          <text class="qzw">{{ lean.why }}</text>
        </view>
      </view>

      <!-- ④-2 落宫 + 分科读法，融成一张（2026-10-02 主人：两卡各讲一遍断语/白话/宜忌，
           重复——融合后挑了科只讲分科读法，头部留宫名神像与五行方位；没挑科才落回本课断辞） -->
      <view class="card godcard">
        <text class="ct">{{ ans ? (ans.kindName + ' · 这 一 课 怎 么 读') : '落 宫 · 这 一 课' }}</text>
        <view class="grow">
          <image v-if="godImg(cur.name)" class="gimg" :src="godImg(cur.name)" mode="aspectFit" />
          <text class="gname">{{ cur.name }}</text>
        </view>
        <text class="gmeta">{{ cur.god.wx }}行 · {{ cur.god.pos }} · {{ cur.god.jiang }} · 意象「{{ cur.god.xiang }}」</text>
        <view v-if="ans" class="ansbody">
          <text class="aduan">{{ ans.duan }}</text>
          <text class="abai">{{ ans.bai }}</text>
          <text class="ayi">{{ ans.yi }}</text>
          <view class="afang">
            <text class="afl">方位</text>
            <text class="afv">{{ ans.fang }}</text>
          </view>
        </view>
        <block v-else>
          <text class="gduan">{{ cur.god.duan }}</text>
          <text class="gbai">{{ cur.god.bai }}</text>
          <text class="gyi">{{ cur.god.yi }}</text>
          <text class="gnum">应数 {{ cur.god.nums.join(' / ') }}</text>
          <!-- 版本分歧：本门取哪一系、他家怎么说，如实摆出来，不藏 -->
          <text v-if="cur.god.alt" class="galt">{{ cur.god.alt }}</text>
          <text v-if="!kind" class="gtip">想看具体某科的读法？下次先点「问的方向」选好再起课，结果直接给你那科的读法。</text>
        </block>
      </view>

      <!-- ④-3 十二科全局：同一课，各方向各一句（只作对照看全局，深读仍是一课一科） -->
      <view class="card ovcard">
        <text class="ct">{{ member ? '十 二 科 · 这 一 课 的 全 局' : '基 础 六 科 · 这 一 课 的 全 局' }}</text>
        <text class="csub">同一宫，问的事不同，看法也不同。下面每科各一句，供对照着看；想深读另一科，可重测一桩，各看各的读法。</text>
        <view v-for="o in overview" :key="o.k" class="ovrow" :class="{ oc: o.k === kind }">
          <text class="ovn">{{ o.n }}</text>
          <text class="ovd">{{ o.duan }}</text>
        </view>
        <view v-if="!member" class="ovu" @tap="goMember">
          <text class="ovu-t">后六科的对照，会员可看</text>
          <text class="ovu-s">去 了 解 研 习 通 行 证 →</text>
        </view>
      </view>

      <!-- 出处 + 免责合并成一段（2026-10-02 主人：免责说明太多，留一个就好；
           原先卡内两段 + 末尾两段共四段，说的都是同一件事） -->
      <text class="disc">{{ cur.src }}{{ cur.disclaimer }}</text>
      <text class="reg" @tap="again">再 测 一 桩</text>
    </block>

    <!-- 课历：起过的课自动留痕，点开回看那一课（不重计次、不重起） -->
    <view class="card kelog">
      <text class="ct">近 期 起 过 的 课</text>
      <view v-if="displayKe.length === 0" class="klempty">还没有起过课，先去上面起一桩</view>
      <view v-for="(r, i) in displayKe" :key="r.id" class="krow" @tap="openKe(r)">
        <view class="kr-main">
          <text class="kr-t">{{ r.ts }}</text>
          <text class="kr-m">{{ r.cur.name }}{{ r.kindName ? ' · ' + r.kindName : '' }}</text>
        </view>
        <text class="kr-del" @tap.stop="delThisKe(r.id)">删</text>
      </view>
      <text v-if="!keShowAll && keList.length > 6" class="krmore" @tap="showAllKe">展开全部 {{ keList.length }} 条 →</text>
    </view>

    <view class="btn ghost" @tap="goCourse">去 学 小 六 壬</view>
  </view>

  <!-- #endif -->

  <!-- 小程序端：与今日一课同一口径，这一块先在掌上版收着。
       ⚠️ 写 v-if="!show" 而不是 v-else：MP 端上面的块被整块切掉，
          落单的 v-else 没有 v-if 配对，小程序编译器会报错。 -->
  <view v-if="!show" class="wrap">
    <view class="card">
      <text class="ct">{{ keXiaoLabel }}</text>
      <text class="bai">{{ keHoldXiao }}</text>
    </view>
    <view class="btn ghost" @tap="back">回 府 邸</view>
  </view>
</template>

<script>
import { qiKeByNums, qiKeByOne, qiKeTodayByShichen, askKinds, keAnswer, keOverview, godLean, keTriAnswer } from '../../../logic/liuren.js';
import { LIU_GODS, SHI_CHEN } from '../../../data/liuren-xiao.js';
import LiurenPalm from '../../../components/liuren-palm/liuren-palm.vue';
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
import { saveKe, listKe, delKe, nowStamp } from '../../../store/ke-log.js';
import { KE_COPY, KE_COST } from '../../../logic/ke-quota.js';
import { isMember } from '../../../store/membership.js';
import { keTake, keStat, creditTotal } from '../../../store/progress.js';
// 2026-10-04 阿达：对外文案取分端常量，不写死（写死则 MP 包里照样有字面量）
import { KE_LABEL_XIAO, KE_HOLD_XIAO, KE_TOAST, KE_GUIDE_XIAO, KE_NUM_NOTE, KE_REKIND_TOAST } from '../../../data/copy-mode.js';

// 起课属课式展示，小程序端不上（H5 才渲染）。条件编译注释对 JS 生效。
let show = false;
// #ifdef H5
show = true;
// #endif

export default {
  components: { LiurenPalm },
  data() {
    return {
      show,
      cur: null,  // 当前这一课（报三数起出的）
      /* 起法三选（2026-10-29）：nums 报三数 / one 报一数 / shi 按时辰（正统月日时三盘） */
      mode: 'nums',
      modes: [
        { k: 'nums', n: '报三数' },
        { k: 'one', n: '报一数' },
        { k: 'shi', n: '按时辰' },
      ],
      zhiList: SHI_CHEN,
      hourIdx: 0,
      /* 会员态快照（2026-10-29）：H5 端据此拦 vip 科与全局对照；MP 端 isMember 恒 true */
      member: true,
      /* 自断训练：用户先判进/守，再对照六宫本义 */
      qzPick: '',
      kinds: askKinds(),  // 十二科清单（模板只能读 data，import 的裸函数模板够不着）
      kind: '',   // 当前选的方向；空 = 不挑，只看本课断辞
      // 课历：起过的课留痕（仅展示用，写入在 qiByNum 成功后）
      keList: [],
      keShowAll: false,
      lunarStr: '',
      zhiStr: '子',
      tstStr: '--:--',
      clockStr: '--:--',
      dateStr: '',
      n1: '', n2: '', n3: '',
      guide: KE_GUIDE_XIAO,
      // 掌上版兜底卡 + 报数脚注（兜底卡 MP 端真会渲染，故走中性词）
      keXiaoLabel: KE_LABEL_XIAO,
      keHoldXiao: KE_HOLD_XIAO,
      keNumNote: KE_NUM_NOTE,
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
    /** 起法说明：三法各一句话，说清「正统」与「变通」，不含糊 */
    modeNote() {
      if (this.mode === 'one') {
        return '民间变通取法：只报一个数，顺数两遍落宫。非月日时三盘，只作随手取象。';
      }
      if (this.mode === 'shi') {
        return '正统起法：农历月日起今日，时辰由你自选——自大安起正月，顺数到月、到日、到时辰，三步落一宫。';
      }
      return '民间变通取法：随手上报三个数，各顺数一遍落宫。非月日时三盘，只作随手取象。';
    },
    /** 全局对照：会员十二科，未开通只给基础六科（vip 科留作权益） */
    overview() {
      const all = keOverview(this.cur);
      if (this.member) return all;
      return all.filter((o) => {
        const hit = (this.kinds || []).filter((x) => x.k === o.k)[0];
        return !(hit && hit.vip);
      });
    },
    /** 这一课偏进还是偏守（自断训练的对照答案） */
    lean() {
      return godLean(this.cur && this.cur.god);
    },
    /** 分科读法：选了方向且这一格有料才出；否则结果区只显示本课断辞 */
    ans() {
      return keAnswer(this.cur, this.kind);
    },
    /** 三宫同参：初/中/末三宫各读一段（2026-10-31 严谨化：三宫通读，不单看末宫） */
    triRead() {
      return keTriAnswer(this.cur, this.kind);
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
    /** 课历展示：默认前 6 条，点「展开全部」看更多 */
    displayKe() {
      return this.keShowAll ? this.keList : this.keList.slice(0, 6);
    },
  },
  onLoad() {
    // 起课属课式展示，小程序端不开放。若被路径直达/分享深链带进来，温和退回府邸，
    // 绝不留白屏——空白页是提审驳回的常见理由。
    if (!this.show) {
      uni.showToast({ title: KE_TOAST, icon: 'none', duration: 2000 });
      setTimeout(() => { uni.reLaunch({ url: '/pages/home/home' }); }, 900);
      return;
    }
    // 2026-10-02 二改：进页不再自动起课（也就不占当日次数），只刷时辰与科普
    this.member = isMember();
    this.initQuota();
    this.clock();
  },
  /* 从会员中心返回时重读会员态，开通后锁标立刻消失（免得要退页重进） */
  onShow() {
    if (this.show) this.member = isMember();
    this.keList = listKe();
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
      // 起法「按时辰」的默认选中 = 当下时辰
      this.hourIdx = Math.max(0, this.zhiList.indexOf(sc.zhi));
      this.tstStr = tst.str;
      this.clockStr = tst.clockStr;
      this.dateStr = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    },
    /** 挑方向。
     * 【2026-10-02 主人定的计费口径】一课只答一个方向：选方向、报三数、起一课，
     * 这是一桩。起完课再点别的方向 = 要问下一桩——清掉当前课，重新点「起一课」
     * 时再计次，绝不是当场免费换读法。点当前已选方向不算切换，不动。 */
    pickKind(k) {
      const kk = (this.kinds || []).filter((x) => x.k === (k || ''))[0] || null;
      // 会员研习科：未开通时先说明再引导，不在页内直接弹付费墙（起课页不打断取象）
      if (kk && kk.vip && !this.member) {
        uni.showModal({
          title: '会员研习内容',
          content: '「' + kk.n + '」这一科属进阶研习；基础六科、起课与掌诀都不计，可先用着。',
          confirmText: '去看看',
          cancelText: '先不了',
          success: (r) => { if (r.confirm) this.goMember(); },
        });
        return;
      }
      if (this.cur) {
        if ((k || '') === this.kind) return;
        this.kind = k || '';
        this.cur = null;
        this.guide = kk ? kk.guide : this.guide;
        uni.showToast({ title: KE_REKIND_TOAST, icon: 'none', duration: 2200 });
        return;
      }
      this.kind = k || '';
      this.guide = kk ? kk.guide : KE_GUIDE_XIAO;
    },
    /** 去会员中心（小六壬 vip 科与全局对照的引导出口） */
    goMember() {
      uni.navigateTo({ url: '/pkg-school/pages/member/member' });
    },
    /** 起一课（按当前起法）。免费次数用完时入口已换成说明卡，这里只管免费额度内的起课 */
    qiByNum() {
      if (!this.take()) return;
      this.doQi();
      this.saveThis();
    },
    /** 起课成功后留痕（计次已发生，这里只记录） */
    saveThis() {
      const cur = this.cur;
      if (!cur) return;
      const r = {
        id: Date.now() + '_' + Math.floor(Math.random() * 1000),
        ts: nowStamp(),
        mode: this.mode,
        nums: this.mode === 'nums'
          ? [Number(this.n1) || 1, Number(this.n2) || 1, Number(this.n3) || 1]
          : this.mode === 'one' ? [Number(this.n1) || 1] : null,
        hourIdx: this.mode === 'shi' ? this.hourIdx : null,
        lunarNote: cur.lunarNote || null,
        cur: cur,
        kind: this.kind || '',
        kindName: (this.kinds.find((x) => x.k === this.kind) || {}).n || '',
      };
      saveKe(r);
      this.keList = listKe();
    },
    /** 回看一条：把存的课灌回结果区（不重计次、不重起） */
    openKe(rec) {
      if (!rec || !rec.cur) return;
      this.cur = rec.cur;
      this.kind = rec.kind || '';
      this.qzPick = '';
      try { uni.pageScrollTo({ scrollTop: 0, duration: 200 }); } catch (e) { /* 降级 */ }
    },
    delThisKe(id) {
      delKe(id);
      this.keList = listKe();
    },
    showAllKe() { this.keShowAll = true; },
    /** 切起法：只换取数方式，不动已起的那一课（重起才计次） */
    pickMode(k) {
      if (this.mode === k) return;
      this.mode = k;
      if (k === 'shi') { /* 时辰已由 clock() 对齐当下，不改 */ }
      else if (!this.n1) { this.n1 = ''; }
    },
    /** 选时辰 */
    pickZhi(i) { this.hourIdx = i; },
    /** 自断：先记下用户的选择，对照答案在上面的 lean 里 */
    qzAnswer(v) { this.qzPick = v; },
    doQi() {
      this.qzPick = ''; // 新一课重新自断
      // 正统：农历月日取今日 + 自选时辰
      if (this.mode === 'shi') {
        this.cur = qiKeTodayByShichen(this.hourIdx);
        return;
      }
      // 变通：一数反复
      if (this.mode === 'one') {
        this.cur = qiKeByOne(Number(this.n1) || 1);
        return;
      }
      // 变通：报三数
      const a = Number(this.n1) || 1, b = Number(this.n2) || 1, c = Number(this.n3) || 1;
      this.cur = qiKeByNums(a, b, c);
    },
    /** 再测一桩：清掉输入与方向，滚回测算卡；不自动起课、不占次数 */
    again() {
      this.n1 = ''; this.n2 = ''; this.n3 = '';
      this.kind = '';
      this.guide = KE_GUIDE_XIAO;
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

/* 起法三选 + 时辰选择（2026-10-29） */
.modes { display: flex; margin-top: 12rpx; }
.md { flex: 1; margin-right: 10rpx; padding: 14rpx 4rpx; text-align: center; box-sizing: border-box;
  border: 1rpx solid rgba(120, 100, 60, 0.24); border-radius: 10rpx; background: #fff; }
.md:last-child { margin-right: 0; }
.md.on { background: #f6e6c8; border-color: #c8863a; }
.mdn { font-size: 23rpx; font-weight: 600; color: #8a4a26; }
.md.on .mdn { color: #a4561c; }
.mnote { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 10rpx; }
.zhis { display: flex; flex-wrap: wrap; margin-top: 12rpx; }
.zh { width: 14.6%; margin: 0 2.1% 10rpx 0; padding: 12rpx 0; text-align: center; box-sizing: border-box;
  border: 1rpx solid rgba(120, 100, 60, 0.24); border-radius: 10rpx; background: #fff; }
.zh:nth-child(6n) { margin-right: 0; }
.zh.on { background: #f6e6c8; border-color: #c8863a; }
.zhn { font-size: 23rpx; font-weight: 600; color: #8a4a26; }
.zh.on .zhn { color: #a4561c; }

/* ① 问的方向选择器（2026-10-02 主人两轮：方块太大 → 只留科名、副标小字不要）
   2026-10-29 扩到十二科：3 列改 4 列，四行排完，不把测算卡拉太长 */
.kinds { display: flex; flex-wrap: wrap; margin-top: 12rpx; }
.kd { position: relative; width: 23.5%; margin: 0 2% 10rpx 0; padding: 12rpx 6rpx; text-align: center; box-sizing: border-box;
  border: 1rpx solid rgba(120, 100, 60, 0.24); border-radius: 10rpx; background: #fff; }
.kd:nth-child(4n) { margin-right: 0; }
.kd.on { background: #f6e6c8; border-color: #c8863a; }
.kdn { display: block; font-size: 23rpx; font-weight: 600; color: #8a4a26; }
.kd.on .kdn { color: #a4561c; }
/* 会员科角标：一个「会」字，不写锁图标，与全站国风一致 */
.kdl { position: absolute; top: -8rpx; right: -4rpx; min-width: 28rpx; height: 28rpx;
  padding: 0 4rpx; box-sizing: border-box; border-radius: 14rpx;
  background: #a4561c; color: #fff8ea; font-size: 17rpx; line-height: 28rpx; text-align: center; }
.kd.lk .kdn { color: #9a8a68; }
.vipnote { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 2rpx; }
.kback { display: block; font-size: 21rpx; color: #a4561c; text-align: right; margin-top: 4rpx; }
.kpre { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 6rpx; }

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

/* ④-1.2 三宫同参（2026-10-31 严谨化：初/中/末三宫各读一段） */
.trp { padding: 12rpx 0; border-top: 1rpx dashed #e6d6b4; }
.trp:first-of-type { border-top: none; }
.trp-hd { display: flex; align-items: baseline; margin-bottom: 4rpx; }
.trp-role { flex: 0 0 auto; font-size: 20rpx; color: #fff; background: #c8863a; border-radius: 6rpx; padding: 2rpx 10rpx; margin-right: 12rpx; }
.trp-god { font-size: 25rpx; font-weight: 600; color: #6b5630; }
.trp-duan { display: block; font-size: 23rpx; color: #5c4a26; line-height: 1.8; }
.trp-ak { display: block; font-size: 23rpx; color: #a4561c; font-weight: 600; line-height: 1.8; margin-top: 6rpx; }
.trp-ay { display: block; font-size: 21rpx; color: #8a744a; line-height: 1.8; margin-top: 4rpx;
  background: #f6f1e2; border-radius: 8rpx; padding: 8rpx 12rpx; }
.trp-sum { display: block; font-size: 21rpx; color: #8a6f3c; line-height: 1.9; margin-top: 14rpx;
  background: #faf6ea; border-left: 4rpx solid #d9c9a3; border-radius: 6rpx; padding: 12rpx 14rpx; text-align: left; }

/* ④-2 落宫 + 分科融合卡 */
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
.gtip { display: block; font-size: 20rpx; color: #a4561c; line-height: 1.7; margin-top: 12rpx;
  background: #f6f1e2; border-radius: 10rpx; padding: 10rpx 14rpx; text-align: left; }

/* 分科读法（融在落宫卡里，左对齐一块） */
.ansbody { text-align: left; }
.aduan { display: block; font-size: 28rpx; font-weight: 600; color: #a4561c; line-height: 1.8; margin-top: 14rpx; }
.abai { display: block; font-size: 24rpx; color: #5c4a26; line-height: 1.9; margin-top: 10rpx; }
.ayi { display: block; font-size: 22rpx; color: #8a744a; line-height: 1.8; margin-top: 10rpx;
  background: #f6f1e2; border-radius: 10rpx; padding: 12rpx 14rpx; }
.afang { display: flex; align-items: center; margin-top: 12rpx; padding: 10rpx 14rpx;
  background: #fff; border: 1rpx dashed #c9b48a; border-radius: 10rpx; }
.afl { flex: 0 0 auto; font-size: 20rpx; color: #a08a5c; margin-right: 14rpx; }
.afv { flex: 1; font-size: 24rpx; font-weight: 600; color: #8a4a26; }

/* 再测一桩（原在三步演算卡里，2026-10-02 演算卡删后挪到结果区末尾） */
.reg { display: block; font-size: 22rpx; color: #a4561c; text-align: right; margin: 10rpx 4rpx; }

/* 课历卡（2026-10-30）：起过的课留痕 + 回看 */
.kelog { background: #fffcf3; }
.klempty { display: block; font-size: 21rpx; color: #a5947a; line-height: 1.8; padding: 4rpx 0 8rpx; }
.krow { display: flex; align-items: center; justify-content: space-between; padding: 14rpx 0;
  border-top: 1rpx dashed rgba(120, 100, 60, 0.2); }
.krow:first-of-type { border-top: none; }
.kr-main { display: flex; flex-direction: column; }
.kr-t { font-size: 19rpx; color: #a5947a; }
.kr-m { font-size: 24rpx; font-weight: 600; color: #5a3a1c; margin-top: 2rpx; }
.kr-del { font-size: 20rpx; color: #b06a3a; padding: 6rpx 14rpx; border: 1rpx solid rgba(176, 106, 58, 0.4);
  border-radius: 8rpx; }
.krmore { display: block; font-size: 21rpx; color: #a4561c; margin-top: 10rpx; }

/* ④-3 十二科全局（同一课，各方向各一句） */
.ovrow { display: flex; align-items: baseline; padding: 10rpx 0; border-bottom: 1rpx dashed #e6d9bd; }
.ovrow:last-child { border-bottom: none; }
.ovn { flex: 0 0 78rpx; font-size: 22rpx; font-weight: 600; color: #8a4a26; }
.ovrow.oc .ovn { color: #a4561c; }
.ovd { flex: 1; font-size: 22rpx; color: #5c4a26; line-height: 1.7; }
.ovu { margin-top: 14rpx; padding: 16rpx 18rpx; border-radius: 10rpx;
  background: #f6f1e2; border: 1rpx dashed #c9b48a; }
.ovu-t { display: block; font-size: 21rpx; color: #8a4a26; line-height: 1.7; }
.ovu-s { display: block; font-size: 21rpx; color: #a4561c; font-weight: 600; margin-top: 4rpx; }

/* ④-1.8 自断训练（先判进/守，再对照） */
.qzbtns { display: flex; margin-top: 14rpx; }
.qz { flex: 1; margin-right: 14rpx; padding: 20rpx 0; text-align: center;
  border: 1rpx solid rgba(120, 100, 60, 0.24); border-radius: 12rpx; background: #fff; }
.qz:last-child { margin-right: 0; }
.qz.on { background: #f6e6c8; border-color: #c8863a; }
.qzt { font-size: 30rpx; font-weight: 600; color: #8a4a26; letter-spacing: 6rpx; }
.qz.on .qzt { color: #a4561c; }
.qzres { margin-top: 14rpx; padding: 14rpx 16rpx; border-radius: 10rpx; background: #f6f1e2; }
.qzr { display: block; font-size: 23rpx; font-weight: 600; color: #8a6f3c; }
.qzr.ok { color: #6f6220; }
.qzw { display: block; font-size: 22rpx; color: #5c4a26; line-height: 1.8; margin-top: 6rpx; }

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
