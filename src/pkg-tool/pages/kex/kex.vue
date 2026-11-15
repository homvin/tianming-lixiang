<template>
  <!-- 小六壬 · 起课（2026-10-01 建页；2026-11-15 换江氏一脉；同日 v3.1 重排解读层）
       【2026-11-15 v3.1 改造后的版面，从上到下三段】
         ① 当下时辰卡（原样不动）；
         ② 测算卡——报一个数（先除以六取余）或按今日农历日，选占事时辰，
            挑「问的方向」（主科清单）与「问的是谁」（第二层对象位），点「起一课」；
         ③ 结果区——掌诀图 → 答案卡（结论前置 / 主次分明 / 推理链固定顺序）
            → 六宫四层盘面（只作证据）→ 方向 / 应期两个常驻段 → 出处与免责一处 → 课历。
       【解读链】分科 → 取用神（对象位可换牌）→ 该科专属分类断法读用神临宫
            → 叠自身 / 五星 / 六神 → 收束成一句 → 落地动作；六宫通用义只作语料。
       【2026-10-29 主人：六宫科普卡挪去 书院—考选—六壬 门口，起课页不放】
         科普卡本体见 components/liuren-gongcard（挂在 pkg-school/pages/exam 的六壬 tab）。
       【次数】一天免费测 2 次（ke-quota.js），多了以官声换；进页不起课也不计次。
            一课只答一个方向（2026-10-02 主人定）：起完课再换方向 = 下一桩，
            重新起课时才计次。
       【口径 · 江氏】占事只两转：日起一转、时辰一转。末宫是「自身」这个坐标原点，
            不是答案；主答案先取该盯的那张名牌，看它落在哪一宫，再对照自身与头顶那层。
            三宫同参（三传叙事）与三起法已随两转下线，勿凑三卡、勿接旧引擎。
            只讲节奏与分寸，不判结果、不承诺成败；出处如实写江氏一脉，不假托古籍。
       分端口径：小程序端整块不渲染（H5 放开、小程序收敛），与今日一课一致。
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

    <!-- ② 测算卡：江氏占事两转（日起一转、时辰一转）+ 挑方向 + 起一课 -->
    <view v-if="!blocked" class="card">
      <text class="ct">测 一 桩</text>
      <text class="csub">先点下面「问的方向」选好要问哪类事，想再细分就点「问的是谁」，然后起一课。结果先给一句结论，再摊开推它的四步，盘面放最后当证据。</text>

      <text class="ct ct2">起 法</text>
      <view class="modes">
        <view v-for="m in modes" :key="m.k" class="md" :class="{ on: mode === m.k }" @tap="pickMode(m.k)">
          <text class="mdn">{{ m.n }}</text>
        </view>
      </view>
      <text class="mnote">{{ modeNote }}</text>

      <!-- 报一个数：先除以 6 取余，作为第一转的日 -->
      <view v-if="mode === 'num'" class="inputs">
        <input class="in" type="number" v-model="n1" placeholder="报一个数" />
      </view>

      <!-- 时辰：两转里第二转都要用，两种起法都可选（默认当下时辰） -->
      <text class="ct ct2">占 事 时 辰</text>
      <view class="zhis">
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
      <text v-if="!member" class="vipnote">带「会」的那几科（{{ vipNames }}）是会员研习内容，其余不限。</text>

      <!-- 第二层「问的是谁」（主人 2026-11-15 拍板一期上；18:48 追加 B 案转太极）：
           只列一盘里 100% 必现的五个对象位。改的是**看盘的原点**，六亲整盘重贴，
           主科原来那张名牌在重贴盘重新落宫；用神类别与断法表一律不换。
           非六亲类主科换原点不会动任何一格，整块置灰；同辈位必现率不足，不进界面。 -->
      <text class="ct ct2">再 选 · 问 的 是 谁</text>
      <view class="objs" :class="{ off: !objectEnabled }">
        <view v-for="o in objects" :key="o.k" class="ob" :class="{ on: objectKey === o.k, dis: !objectEnabled }" @tap="pickObject(o.k)">
          <text class="obn">{{ o.n }}</text>
        </view>
      </view>
      <text v-if="objectEnabled" class="obnote">不点就按这一科本来的那张牌读；点了，就改从那一头看，六亲按那一头重贴，读法仍按上面选的方向。</text>
      <text v-else class="obnote off">这一科只看事，不用挑人；这一块先搁着。</text>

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
      <!-- ④-0 掌诀图：这一课在掌上是怎么走的（2026-11-13 主人定：挪到起一课下面、结果区第一个板块
           ——先看见这一课在掌上走过的路，再读答案） -->
      <view class="card">
        <text class="ct">掌 诀 · 这 一 课 走 的 路</text>
        <liuren-palm :route="cur.route" :name="cur.name" />
        <text class="palm-sub">六宫在三拃六节上，顺时针数；亮起的就是这一课走过的路。</text>
      </view>

      <!-- ④-A 答案卡：结论前置 / 主次分明 / 推理链固定顺序
           （v2 §4 八段结构契约 + v3.1 §4.7 四条；八行属性平铺已废） -->
      <view class="card godcard">
        <text class="ct">{{ ans ? (ans.kindName + ' · 这 一 问') : '这 一 课 · 先 看 盘 面' }}</text>

        <!-- ⓪ 输入回显 + ① 推算来路：数字、时辰、取余、转数与两个落宫的职责全摆出来 -->
        <view v-if="derive.length" class="dv">
          <text class="dv-l">怎么落的</text>
          <view class="dv-r">
            <text class="dv-from">自大安起</text>
            <text v-for="(s, i) in derive" :key="i" class="dv-s">{{ s.tag }} → {{ s.v }}</text>
          </view>
        </view>
        <text class="dv-duty">{{ echoNote }}</text>

        <!-- ② 一句话结论：加粗独立一行，明确倾向，且必须排在盘面表之前 -->
        <view class="hlcard">
          <text class="hl-l">这 一 句</text>
          <text class="hl-v">{{ headline }}</text>
        </view>

        <view v-if="ans" class="ansbody">
          <!-- ③ 挑牌：一句话把视线从六格收到一格，并说清这一问按哪套读法 -->
          <view class="pickrow">
            <text class="pk-l">该盯哪张</text>
            <text class="pk-v">「{{ ans.yongshen.cn }}」，它落在「{{ ans.yongGod }}」</text>
          </view>
          <view class="pickrow pk-src">
            <text class="pk-l">按哪套读</text>
            <text class="pk-v">{{ ans.fenleiShort }}<text v-if="ans.rotated && ans.objectName"> · 改从「{{ ans.objectName }}」那头看</text></text>
          </view>
          <!-- v4：只在真换了原点时出现，说明同一科这次为什么落在另一格 -->
          <view v-if="ans.taijiNote" class="taijirow">
            <text class="tj-l">换了原点</text><text class="tj-v">{{ ans.taijiNote }}</text>
          </view>

          <!-- ④ 四步叠读：顺序固定、带序号，不并列平铺、不堆形容词 -->
          <view class="steps">
            <view class="step"><text class="sn">1</text><view class="sb"><text class="st">这一格怎么读</text><text class="sv">{{ ans.duan }} {{ ans.bai }}</text></view></view>
            <view class="step"><text class="sn">2</text><view class="sb"><text class="st">回头看自己</text><text class="sv">{{ ans.selfNote }}</text></view></view>
            <view class="step"><text class="sn">3</text><view class="sb"><text class="st">头顶那层</text><text class="sv">{{ ans.starNote }}</text></view></view>
            <view class="step"><text class="sn">4</text><view class="sb"><text class="st">事情性质</text><text class="sv">{{ ans.shenNote }}</text></view></view>
          </view>

          <!-- ⑤ 落地：可照做的条目 + 六宫配表方位（与下面的「往哪边留意」两套并存） -->
          <view class="arow ado"><text class="arl">怎么做</text>
            <view class="arv-col"><text v-for="(s, i) in doSteps" :key="i" class="arv">{{ s }}</text></view>
          </view>
          <view class="arow"><text class="arl">这一宫的方位</text><text class="arv">{{ ans.fang }}</text></view>
        </view>
        <block v-else>
          <!-- 兜底：没选方向也有一句话 + 引导，不回退成六行裸表当结论 -->
          <view class="arow"><text class="arl">这一课</text><text class="arv">这一课只落下你自己这头的位置，不是答案；六宫盘面在下面，当证据看。</text></view>
          <text class="gtip">想看某一问怎么读？下次先点「问的方向」选好再起课，结果会先替你找出该盯的那张名牌。</text>
        </block>
      </view>

      <!-- ④-1 江氏三盘盘面：六宫 × 地支/六亲/六神/五星。
           三宫同参（初/中/末三传叙事）已随两转下线——原书不按三段叙事断，勿凑三卡。 -->
      <view class="card">
        <text class="ct">六 宫 · 四 层 盘 面</text>
        <text class="csub">这是证据，不是答案。座位是六宫（不动），坐着的人随这一课的地支来，头顶那层从日落之宫顺排；亮起的两行分别是你自己与这一问该盯的那张名牌。</text>
        <view class="pan-hd">
          <text class="ph">座 位</text><text class="ph">坐 着 的 人</text>
          <text class="ph">头 顶 那 层</text><text class="ph">性 质</text>
        </view>
        <view v-for="(r, i) in panRows" :key="i" class="pan-row" :class="{ pself: r.self, pyong: r.yong }">
          <view class="prow-l">
            <text class="pg">{{ r.god }}</text>
            <text v-if="r.self" class="ptag">你自己站这儿</text>
            <text v-else-if="r.yong" class="ptag">该盯的在这</text>
          </view>
          <view class="prow-r">
            <text class="pc">{{ r.qin }}</text>
            <text class="pc">{{ r.star }}</text>
            <text class="pc">{{ r.shen }}</text>
          </view>
        </view>
        <view class="pan-fold" @tap="panFold = !panFold">
          <text class="pf-t">{{ panFold ? '收起那一层说法' : '看看地支与三层名字' }}</text>
        </view>
        <view v-if="panFold" class="pan-extra">
          <view v-for="(r, i) in panRows" :key="'e' + i" class="pe-row">
            <text class="pe-g">{{ r.god }}</text>
            <text class="pe-v">地支 {{ r.zhi }} · 六亲「{{ r.qin }}」 · 六神「{{ r.shenCn }}」 · 五星「{{ r.starCn }}」</text>
          </view>
        </view>
      </view>

      <!-- ⑥ 两个常驻段（原书第 16 / 25 项）：方向以自身宫为坐标、应期以用神临宫为准。
           任一主科都带，没挑方向的兜底课也带；一律免费、不占主科格子、不占会员名额。
           旧 72 格的「节奏提醒」卡已随 v3.1 整块下线，旧读法不再进起课链路。 -->
      <view class="card notes2">
        <text class="ct">再 补 两 句</text>
        <view class="nrow"><text class="nl">往哪边留意</text><text class="nv">{{ notes.dir }}</text></view>
        <view class="nrow"><text class="nl">这一阵的量级</text><text class="nv">{{ notes.qi }}</text></view>
        <text class="nsrc">{{ notes.src }}</text>
      </view>

      <!-- 出处 + 免责合并成一段（2026-10-02 主人：免责说明太多，留一个就好） -->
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
import { qiKeJiangByNum, qiKeJiangToday, jiangKinds, jiangObjects, keAnswerJiang } from '../../../logic/liuren-jiang.js';
import {
  JS_ZHI, JS_GODS, JS_QIN_CN, JS_SHEN_CN, JS_STAR_CN, JS_YONGSHEN,
  JS_DIR_NOTE, JS_DIR_SRC, JS_QI_NO_KIND,
} from '../../../data/liuren-jiang.js';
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
// 2026-10-04 阿达：对外文案取分端常量，不设常量（写进模板则 MP 包里照样有字面量）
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
      cur: null,  // 当前这一课（江氏占事两转起出）
      /* 江氏占事两转：日起一转、时辰一转。起法只分「报一个数」与「按今日农历日」。 */
      mode: 'num',
      modes: [
        { k: 'num', n: '报一个数' },
        { k: 'shi', n: '按今日' },
      ],
      zhiList: JS_ZHI,
      hourIdx: 0,
      panFold: false,  // 术语进二级折叠（主人：主文案比喻打头、零术语）
      /* 会员态快照（2026-10-29）：H5 端据此拦 vip 科与全局对照；MP 端 isMember 恒 true */
      member: true,
      kinds: jiangKinds(),  // 主科清单（模板只能读 data，import 的裸函数模板够不着）
      objects: jiangObjects(), // 第二层「问的是谁」：只列一盘里必现的对象位
      kind: '',   // 当前选的方向；空 = 不挑，只看盘面
      objectKey: '', // 当前改盯的那一头；空 = 按主科本来的名牌读
      // 课历：起过的课留痕（仅展示用，写入在 qiByNum 成功后）
      keList: [],
      keShowAll: false,
      lunarStr: '',
      zhiStr: '子',
      tstStr: '--:--',
      clockStr: '--:--',
      dateStr: '',
      n1: '',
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
    /**
     * 推算来路：把两转演算摊成一步一格，让人看得懂这一宫是怎么数出来的
     * （外部那份答案之所以清楚，第一步就是推算过程可查）。
     * 江氏占事只有两转：日（或报数取余）一转、时辰一转，不再有月／日／时三盘。
     */
    derive() {
      const ke = this.cur || {};
      const st = ke.steps || [];
      // 江氏占事只有两转：日（或报数取余）一转、时辰一转。
      const tags = [
        ke.mode === 'number' ? ('报数 ' + ke.rawNum + ' 取余 ' + ke.dayNum) : ('农历 ' + ke.dayNum + ' 日'),
        (ke.zhi || '') + '时',
      ];
      return st.map((s, i) => ({ tag: tags[i] || ('第 ' + (i + 1) + ' 步'), v: s.to }));
    },
    /**
     * 「怎么做」拆成一条条可照做的条目（按分号断句）。
     * 答案清楚的重要原因之一：收口给的是几条行动，不是一串含糊的话。
     */
    doSteps() {
      const src = this.ans ? this.ans.yi : '';
      const parts = String(src || '').split(/[；;]/).map((s) => s.trim()).filter(Boolean);
      return parts.length ? parts : (src ? [String(src).trim()] : []);
    },
    /** 起法说明：江氏占事两转，两法只差第一转的「日」从哪来 */
    modeNote() {
      if (this.mode === 'shi') {
        return '占事以今日农历日为第一转，自大安数到这一日；再由那一宫起时辰，数到所选时辰。两转落定，末宫只是站的位置。';
      }
      return '报一个数，先除以 6 取余（整除作 6），以余数作第一转的日；再由那一宫起时辰，数到所选时辰。';
    },
    /** 第二层只对六亲类主科开放：用神不是六亲时，换原点一格都不会动，故整块置灰。
     *  v4 §6：七科只看事，不用挑人；「自己」位保留界面、实现为不转。 */
    objectEnabled() {
      const kk = (this.kinds || []).filter((x) => x.k === this.kind)[0] || null;
      const ys = kk ? JS_YONGSHEN[kk.k] : null;
      return !!ys && ys.type === 'qin';
    },
    /** 江氏断课：分科（用神类别恒由主科定）+ 可选换原点重贴 → 该科专属断法；
     *  未选方向则只给盘面，不把落宫当答案 */
    ans() {
      return keAnswerJiang(this.cur, this.kind, this.objectKey);
    },
    /** 会员研习科名由清单派生（科目换了不用跟着改这行小字） */
    vipNames() {
      return (this.kinds || []).filter((k) => k.vip).map((k) => k.n).join(' · ');
    },
    /** 输入回显 + 两转职责：可复现、可验算（v2 §4 第 0 / 1 段） */
    echoNote() {
      const ke = this.cur;
      if (!ke) return '';
      const first = ke.mode === 'number'
        ? ('报数 ' + ke.rawNum + ' → 除以 6 余 ' + ke.dayNum + '（余 0 当 6）')
        : ('农历 ' + ke.dayNum + ' 日');
      let s = first + ' · ' + ke.zhi + '时 · 共两转（起始那格算第 1 下）。'
        + '日落之宫是头顶那层的起点，末宫只是你自己站的位置。';
      if (this.objectKey && this.objectEnabled) {
        const o = (this.objects || []).filter((x) => x.k === this.objectKey)[0];
        if (o) s += ' 这一问改从「' + o.n + '」那头看，六亲按那一头重贴。';
      }
      return s;
    },
    /** 一句话结论：加粗独立一行。挑了科用解读层收束句，没挑科也不降级成裸表 */
    headline() {
      if (this.ans) return this.ans.headline;
      if (this.cur) return '这一课只落下你自己这头的位置，还没定方向；先挑一问，才谈得上怎么读。';
      return '';
    },
    /** 方向 / 应期两个常驻段：任一主科与兜底课都给，恒与 fang 两套并存 */
    notes() {
      if (this.ans) return { dir: this.ans.dirNote, qi: this.ans.qiNote, src: this.ans.dirSrc };
      if (!this.cur) return { dir: '', qi: '', src: '' };
      return {
        dir: JS_DIR_NOTE[this.cur.selfPalace] || '',
        qi: JS_QI_NO_KIND,
        src: JS_DIR_SRC,
      };
    },
    /** 六宫四层盘面：主行全是替换词（零术语），术语在二级折叠里才出现 */
    panRows() {
      const ke = this.cur;
      if (!ke || !ke.pan) return [];
      const yp = this.ans ? this.ans.yongPalace : -1;
      return JS_GODS.map((g, i) => {
        const c = ke.pan[i] || {};
        return {
          god: g.n,
          zhi: c.zhi || '',
          qin: JS_QIN_CN[c.qin] || '',
          qinKey: c.qin || '',
          shen: JS_SHEN_CN[c.shen] || '',
          shenCn: JS_SHEN_CN[c.shen] || '',
          star: JS_STAR_CN[c.star] || '',
          starCn: JS_STAR_CN[c.star] || '',
          self: i === ke.selfPalace,
          yong: i === yp,
        };
      });
    },
    /* 已移除：三宫同参板块（江氏两转无三传叙事，2026-11-15 下线） */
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
     * 【2026-10-02 主人定的计费口径】一课只答一个方向：选方向、报一个数、起一课，
     * 这是一桩。起完课再点别的方向 = 要问下一桩——清掉当前课，重新点「起一课」
     * 时再计次，绝不是当场免费换读法。点当前已选方向不算切换，不动。 */
    pickKind(k) {
      const kk = (this.kinds || []).filter((x) => x.k === (k || ''))[0] || null;
      // v4：切到「只看事」的科目时顺手清掉对象位，免得界面留着一个点不动的选中态。
      const objEnabled = !!(kk && JS_YONGSHEN[kk.k] && JS_YONGSHEN[kk.k].type === 'qin');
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
        if (!objEnabled) this.objectKey = '';
        this.cur = null;
        this.guide = kk ? kk.guide : this.guide;
        uni.showToast({ title: KE_REKIND_TOAST, icon: 'none', duration: 2200 });
        return;
      }
      this.kind = k || '';
      if (!objEnabled) this.objectKey = '';
      this.guide = kk ? kk.guide : KE_GUIDE_XIAO;
    },
    /** 第二层「问的是谁」：与挑方向同一计费口径 —— 起完课再换对象 = 下一桩，
     *  清掉当前课，重新点「起一课」才计次；点当前已选不算切换。
     *  v4：换的是看盘的原点，不是用神；非六亲类主科整块置灰，点了也不动。 */
    pickObject(k) {
      if (!this.objectEnabled) return;
      const kk = String(k || '');
      if (this.cur) {
        if (kk === this.objectKey) return;
        this.objectKey = kk;
        this.cur = null;
        uni.showToast({ title: KE_REKIND_TOAST, icon: 'none', duration: 2200 });
        return;
      }
      this.objectKey = kk;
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
        num: this.mode === 'num' ? (Number(this.n1) || 1) : null,
        hourIdx: this.hourIdx,
        lunarNote: cur.lunarNote || null,
        cur: cur,
        kind: this.kind || '',
        kindName: (this.kinds.find((x) => x.k === this.kind) || {}).n || '',
        objectKey: this.objectKey || '',
        objectName: (this.objects.find((x) => x.k === this.objectKey) || {}).n || '',
      };
      saveKe(r);
      this.keList = listKe();
    },
    /** 回看一条：把存的课灌回结果区（不重计次、不重起）
     *  旧起法的存档没有盘面，灌进来会渲染出空盘，故温和提示、请重起一课。 */
    openKe(rec) {
      if (!rec || !rec.cur) return;
      if (!rec.cur.jiang) {
        try { uni.showToast({ title: '这条是旧起法留的，重起一课看新盘面', icon: 'none', duration: 2200 }); } catch (e) { /* 降级 */ }
        return;
      }
      this.cur = rec.cur;
      this.kind = rec.kind || '';
      this.objectKey = rec.objectKey || '';
      try { uni.pageScrollTo({ scrollTop: 0, duration: 200 }); } catch (e) { /* 降级 */ }
    },
    delThisKe(id) {
      delKe(id);
      this.keList = listKe();
    },
    showAllKe() { this.keShowAll = true; },
    /** 切起法：只换第一转的「日」从哪来，不动已起的那一课（重起才计次） */
    pickMode(k) {
      if (this.mode === k) return;
      this.mode = k;
    },
    /** 选时辰：两转里的第二转 */
    pickZhi(i) { this.hourIdx = i; },
    /** 起课：江氏占事两转（日起一转、时辰一转） */
    doQi() {
      if (this.mode === 'shi') {
        this.cur = qiKeJiangToday(this.hourIdx);
        return;
      }
      this.cur = qiKeJiangByNum(Number(this.n1) || 1, this.hourIdx);
    },
    /** 再测一桩：清掉输入与方向，滚回测算卡；不自动起课、不占次数 */
    again() {
      this.n1 = '';
      this.kind = '';
      this.objectKey = '';
      this.panFold = false;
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

/* 起法二选 + 时辰选择（2026-11-15 江氏：报一个数 / 按今日） */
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
/* 第二层「问的是谁」：三列一行，只留对象名 */
.objs { display: flex; flex-wrap: wrap; margin-top: 12rpx; }
.ob { width: 31.5%; margin: 0 2.5% 10rpx 0; padding: 11rpx 4rpx; text-align: center; box-sizing: border-box;
  border: 1rpx solid rgba(120, 100, 60, 0.24); border-radius: 10rpx; background: #fff; }
.ob:nth-child(3n) { margin-right: 0; }
.ob.on { background: #f6e6c8; border-color: #c8863a; }
.obn { display: block; font-size: 21rpx; font-weight: 600; color: #8a744a; }
.ob.on .obn { color: #a4561c; }
.obnote { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 2rpx; }
/* v4：非六亲类主科整块置灰，看得见但点不动；说明行也跟着淡一层 */
.objs.off { opacity: 0.72; }
.ob.dis { background: #f5f1e6; border-color: rgba(120, 100, 60, 0.12); }
.ob.dis .obn { color: #b6a98c; }
.obnote.off { color: #b6a98c; }
.kback { display: block; font-size: 21rpx; color: #a4561c; text-align: right; margin-top: 4rpx; }
.kpre { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 6rpx; }

/* 起课按钮与输入 */
.inputs { display: flex; align-items: center; margin-top: 14rpx; }
.in { width: 96rpx; height: 62rpx; border: 1rpx solid rgba(120, 100, 60, 0.3); border-radius: 10rpx;
  background: #fff; text-align: center; font-size: 26rpx; color: #3d2f14; margin-right: 12rpx; }
.go { margin-top: 16rpx; padding: 18rpx 0; border-radius: 12rpx; background: #c8863a; color: #fff;
  font-size: 28rpx; letter-spacing: 8rpx; text-align: center; }
.btnote { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 12rpx; }

/* 江氏六宫四层盘面（三宫同参已随两转下线，样式一并换成盘面） */
.pan-hd { display: flex; align-items: center; margin-top: 14rpx; padding: 8rpx 10rpx;
  background: #f3ead4; border-radius: 8rpx; }
.ph { flex: 1; font-size: 18rpx; color: #8a744a; letter-spacing: 1rpx; text-align: center; }
.ph:first-child { flex: 0 0 168rpx; text-align: left; }
.pan-row { display: flex; align-items: center; padding: 12rpx 10rpx; border-top: 1rpx dashed #e6d6b4; }
.prow-l { flex: 0 0 168rpx; }
.prow-r { flex: 1; display: flex; align-items: flex-start; }
.pc { flex: 1; font-size: 19rpx; color: #5c4a26; line-height: 1.6; text-align: center; }
.pg { display: block; font-size: 25rpx; font-weight: 600; color: #6b5630; }
.ptag { display: block; font-size: 17rpx; color: #a4561c; line-height: 1.5; margin-top: 2rpx; }
.pself { background: #fdf4e2; }
.pyong { background: #f8ead0; border-left: 4rpx solid #c8863a; }
.pan-fold { margin-top: 12rpx; padding: 10rpx 0 2rpx; text-align: center; }
.pf-t { font-size: 20rpx; color: #a4561c; }
.pan-extra { margin-top: 10rpx; background: #faf6ea; border-radius: 10rpx; padding: 6rpx 14rpx; }
.pe-row { display: flex; align-items: flex-start; padding: 8rpx 0; border-top: 1rpx dashed #e6d6b4; }
.pe-row:first-child { border-top: none; }
.pe-g { flex: 0 0 96rpx; font-size: 21rpx; color: #6b5630; font-weight: 600; }
.pe-v { flex: 1; font-size: 19rpx; color: #8a744a; line-height: 1.7; }

/* 输入回显与两转职责（结论之前的可验算信息） */
.dv-duty { display: block; font-size: 19rpx; color: #8a744a; line-height: 1.75; margin-top: 8rpx; text-align: left; }

/* 一句话结论：加粗独立卡，必须排在盘面表之前 */
.hlcard { margin-top: 16rpx; padding: 18rpx; background: #f6e6c8; border-left: 6rpx solid #c8863a;
  border-radius: 10rpx; text-align: left; }
.hl-l { display: block; font-size: 19rpx; color: #a4561c; letter-spacing: 2rpx; margin-bottom: 8rpx; }
.hl-v { display: block; font-size: 29rpx; font-weight: 700; color: #3d2f14; line-height: 1.75; }

/* 挑牌 + 这一问按哪套读法 */
.pickrow { display: flex; align-items: flex-start; margin-top: 14rpx; text-align: left; }
.pk-l { flex: 0 0 132rpx; font-size: 20rpx; color: #a08a5c; padding-top: 4rpx; }
.pk-v { flex: 1; font-size: 24rpx; color: #5c4a26; line-height: 1.8; }
.pk-src { margin-top: 8rpx; padding-bottom: 12rpx; border-bottom: 1rpx dashed #e0d0ad; }
.pk-src .pk-v { font-size: 21rpx; color: #8a6f3c; }
/* v4：只在真换了原点时出现的一行说明（同一科这次为什么落在另一格） */
.taijirow { display: flex; align-items: flex-start; margin-top: 12rpx; padding: 12rpx 14rpx;
  background: #fff8e8; border-left: 4rpx solid #d9b57c; border-radius: 8rpx; text-align: left; }
.tj-l { flex: 0 0 132rpx; font-size: 20rpx; color: #a08a5c; padding-top: 3rpx; }
.tj-v { flex: 1; font-size: 21rpx; color: #6b5630; line-height: 1.75; }

/* 四步叠读：顺序固定、带序号，不并列平铺 */
.steps { margin-top: 14rpx; text-align: left; }
.step { display: flex; align-items: flex-start; margin-bottom: 12rpx; }
.sn { flex: 0 0 36rpx; height: 36rpx; line-height: 36rpx; text-align: center; border-radius: 18rpx;
  background: #c58f4e; color: #fff; font-size: 20rpx; margin-right: 12rpx; }
.sb { flex: 1; }
.st { display: block; font-size: 20rpx; color: #a4561c; margin-bottom: 2rpx; }
.sv { display: block; font-size: 23rpx; color: #5c4a26; line-height: 1.8; }

/* 方向 / 应期两个常驻段（旧「节奏提醒」卡已整块下线） */
.notes2 { background: #fffcf3; }
.nrow { display: flex; align-items: flex-start; margin-top: 12rpx; text-align: left; }
.nl { flex: 0 0 150rpx; font-size: 20rpx; color: #fff; background: #9a8a68; border-radius: 6rpx;
  padding: 3rpx 10rpx; margin-right: 14rpx; line-height: 1.5; }
.nv { flex: 1; font-size: 22rpx; color: #5c4a26; line-height: 1.8; }
.nsrc { display: block; font-size: 18rpx; color: #a5947a; line-height: 1.7; margin-top: 12rpx; }

/* 掌诀卡副注（2026-11-13 挪位后补：图下一行小字，说清怎么看） */
.palm-sub { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 10rpx; text-align: center; }

/* 答案卡：用神临宫断课（原落宫 + 分科融合卡，2026-11-15 江氏改造） */
.godcard { text-align: center; }
.grow { display: flex; align-items: center; justify-content: center; margin-top: 6rpx; }
.gimg { width: 108rpx; height: 108rpx; margin-right: 20rpx; flex-shrink: 0; }
.gname { font-size: 56rpx; font-weight: 600; color: #a4561c; }
.gmeta { display: block; font-size: 21rpx; color: #8a6f3c; margin-top: 8rpx; }
/* 推算来路：一步一格，看得懂这一宫是怎么数出来的 */
.dv { display: flex; align-items: flex-start; margin-top: 12rpx; padding: 12rpx 16rpx;
  background: #faf5ea; border-radius: 12rpx; text-align: left; }
.dv-l { flex: 0 0 auto; font-size: 21rpx; color: #a08a5c; margin-right: 16rpx; padding-top: 2rpx; }
.dv-r { flex: 1; display: flex; flex-wrap: wrap; align-items: baseline; }
.dv-from { font-size: 22rpx; color: #8a744a; margin-right: 10rpx; }
.dv-s { font-size: 24rpx; color: #6b5630; font-weight: 600; margin-right: 14rpx; }
.gduan { display: block; font-size: 26rpx; color: #3d2f14; margin-top: 12rpx; }
.gbai { display: block; font-size: 24rpx; color: #6b5630; line-height: 1.8; margin-top: 8rpx; }
.gyi { display: block; font-size: 22rpx; color: #8a744a; line-height: 1.8; margin-top: 10rpx;
  background: #f6f1e2; border-radius: 10rpx; padding: 12rpx 14rpx; text-align: left; }
.gnum { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 10rpx; }
.galt { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.7; margin-top: 10rpx;
  background: #faf6ea; border-left: 4rpx solid #d9c9a3; border-radius: 6rpx; padding: 10rpx 12rpx; text-align: left; }
.gtip { display: block; font-size: 20rpx; color: #a4561c; line-height: 1.7; margin-top: 12rpx;
  background: #f6f1e2; border-radius: 10rpx; padding: 10rpx 14rpx; text-align: left; }

/* 答案区：标签化的分段读法（这一句 / 展开说 / 怎么做 / 留意方位），一段一望而知 */
.ansbody { text-align: left; }
.arow { display: flex; align-items: flex-start; margin-top: 14rpx; text-align: left; }
.arl { flex: 0 0 auto; font-size: 20rpx; color: #fff; background: #c58f4e; border-radius: 6rpx;
  padding: 3rpx 10rpx; margin-right: 14rpx; line-height: 1.5; }
.arv { flex: 1; font-size: 24rpx; color: #5c4a26; line-height: 1.85; }
.arv-col { flex: 1; }
.arv-col .arv { display: block; margin-top: 6rpx; }
.arv-col .arv:first-child { margin-top: 0; }
/* 「怎么做」拆成条目：逐条独立成行，一眼照着做 */
.ado { padding: 12rpx 14rpx; background: #f6f1e2; border-radius: 10rpx; }
.abriefrow .arl { background: #9a8a68; }
.abriefrow { margin-top: 18rpx; padding-top: 14rpx; border-top: 1rpx dashed #e0d0ad; }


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
