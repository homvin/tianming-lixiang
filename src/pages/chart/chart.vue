<template>
  <view class="wrap">
    <!-- 抬头 -->
    <view v-if="loaded" class="head">
      <view class="headl">
        <view class="big">司 天 监 命 籍</view>
        <view class="line">{{ meta.gong }} · {{ meta.sunStr }}<text v-if="meta.tstStr">（真太阳时 {{ meta.tstStr }}）</text></view>
      </view>
      <view class="archbtn" @tap="openArch">存 档</view>
      <view class="archbtn" @tap="goShare">分 享</view>
    </view>

    <!-- 存盘：点这里才把当前命籍收进府邸存档阁 -->
    <view v-if="loaded" class="saverow">
      <view class="savebtn" @tap="saveCurrent">存 盘 · 收入存档阁</view>
    </view>

    <block v-if="loaded">
      <!-- 问真式专业细盘：标签列 + 流年/大运/四柱 -->
      <view class="card">
        <view class="ptable">
          <!-- 表头 -->
          <view class="prow head">
            <view class="plab">日期</view>
            <view v-for="(c, i) in cols" :key="'h' + i" class="pcell" :class="{ day: c.day }">
              <text :class="{ ynlab: c.key === 'liunian' || c.key === 'dayun' }">{{ c.label }}</text>
            </view>
          </view>
          <!-- 九行 -->
          <view v-for="(r, ri) in rows" :key="ri" class="prow" :class="{ last: r.last }">
            <view class="plab">{{ r.lab }}</view>
            <view v-for="(cell, ci) in r.cells" :key="ci" class="pcell" :class="{ day: cols[ci].day }">
              <text v-if="cell.t === 'text'" class="t1">{{ cell.v }}</text>
              <view v-else-if="cell.t === 'gz'" class="gzbox">
                <text class="gzbig" :style="{ color: cell.c }">{{ cell.v }}</text>
                <text class="gzwx" :style="{ color: cell.c }">{{ cell.wx }}</text>
              </view>
              <view v-else-if="cell.t === 'hide'">
                <view v-for="(h, hi) in cell.v" :key="hi" class="hgbox">
                  <text class="hggan" :style="{ color: h.c }">{{ h.v }}{{ h.wx }}</text>
                  <text v-if="h.ss" class="hgss">{{ h.ss }}</text>
                </view>
              </view>
              <view v-else-if="cell.t === 'list'" class="listwrap">
                <text v-for="(s, si) in cell.v" :key="si" class="lstitem">{{ s }}</text>
                <text v-if="cell.none" class="none">—</text>
              </view>
            </view>
          </view>
        </view>

        <!-- 大运 / 流年横排条带 -->
        <view v-if="yun.dayun.length" class="yunbox">
          <view class="yunttl">大 运<text class="yuntip">点一步大运，展开它的十年</text></view>
          <scroll-view class="yunstrip" scroll-x="true" :scroll-into-view="dyInto">
            <view v-for="(d, i) in yun.dayun" :key="'d' + i" :id="'dy' + i" class="yuncol" :class="{ cur: d.cur || selDy === i }" @tap="tapDy(i)">
              <view class="yunlab">{{ d.year }}<text class="yunage">{{ d.age }}</text></view>
              <view class="yungz">
                <view><text class="yunch" :style="{ color: d.gc }">{{ d.g }}</text><text class="yunss">{{ d.gss }}</text></view>
                <view><text class="yunch" :style="{ color: d.zc }">{{ d.z }}</text><text class="yunss">{{ d.zss }}</text></view>
              </view>
              <view v-if="d.tone" class="yuntone" :class="toneCls(d.tone)">{{ d.tone }}</view>
            </view>
          </scroll-view>
        </view>
        <!-- 展开的十年流年 -->
        <view v-if="selDy >= 0 && dyYears.length" class="yunbox">
          <view class="yunttl">{{ dyTitle }} · 十年流年<text class="yuntip">点一年，带出流月</text></view>
          <scroll-view class="yunstrip" scroll-x="true">
            <view v-for="(yy, i) in dyYears" :key="'dyv' + i" class="yuncol sm" :class="{ cur: yy.year === selYear }" @tap="applyYear(yy)">
              <view class="yunlab">{{ yy.year }}</view>
              <view class="yungz">
                <view><text class="yunch smch" :style="{ color: yy.gc }">{{ yy.g }}</text><text class="yunss">{{ yy.gss }}</text></view>
                <view><text class="yunch smch" :style="{ color: yy.zc }">{{ yy.z }}</text><text class="yunss">{{ yy.zss }}</text></view>
              </view>
            </view>
          </scroll-view>
          <view v-if="dyQixiang" class="yunread">{{ dyQixiang }}</view>
        </view>
        <view v-if="yun.liunian.length" class="yunbox">
          <view class="yunttl">流 年<text class="yuntip">点一年，带出流月</text></view>
          <scroll-view class="yunstrip" scroll-x="true" :scroll-into-view="lnInto">
            <view v-for="(x, i) in yun.liunian" :key="'l' + i" :id="'ln' + i" class="yuncol" :class="{ cur: x.cur, sel: x.year === selYear }" @tap="applyYear(x)">
              <view class="yunlab">{{ x.year }}</view>
              <view class="yungz">
                <view><text class="yunch" :style="{ color: x.gc }">{{ x.g }}</text><text class="yunss">{{ x.gss }}</text></view>
                <view><text class="yunch" :style="{ color: x.zc }">{{ x.z }}</text><text class="yunss">{{ x.zss }}</text></view>
              </view>
              <view v-if="x.tone" class="yuntone" :class="toneCls(x.tone)">{{ x.tone }}</view>
            </view>
          </scroll-view>
        </view>
        <!-- 流月：选中年份后出现（v-show 常驻节点，规避 mp 端动态插入块的数据丢失） -->
        <view v-show="selYear" class="yunbox">
          <view class="yunttl">流 月 · {{ selYear || '——' }} {{ selYearGz }}<text class="yuntip">节气换月</text></view>
          <scroll-view class="yunstrip" scroll-x="true">
            <view v-for="(mm, i) in months" :key="i" class="yuncol mn">
              <view class="yunlab">{{ mm.jie }}<text class="yunage">{{ mm.md }}</text></view>
              <view class="yungz">
                <view><text class="yunch smch" :style="{ color: mm.gc }">{{ mm.g }}</text><text class="yunss">{{ mm.gss }}</text></view>
                <view><text class="yunch smch" :style="{ color: mm.zc }">{{ mm.z }}</text><text class="yunss">{{ mm.zss }}</text></view>
              </view>
              <!-- 十二长生：星运(日主对本月支) / 自坐(本月干坐本月支)，口径同上方排盘表 -->
              <view class="yunstage"><text class="stglab">星</text>{{ mm.xingYun }}</view>
              <view class="yunstage sub"><text class="stglab">坐</text>{{ mm.ziZuo }}</view>
            </view>
          </scroll-view>
          <view v-if="lnJudge" class="yunread">
            <text v-for="(g, i) in lnJudge.good" :key="'g' + i" class="lnln good">＋{{ g }}</text>
            <text v-for="(b, i) in lnJudge.bad" :key="'b' + i" class="lnln bad">－{{ b }}</text>
          </view>
          <text class="tip">每格下面两行说的是这个月的节奏：「星」＝你这个人在这个月的劲头走到哪一步，「坐」＝这个月自己的两个字搭在一起是什么状态。只是节奏，不说好坏，也不预告结果。</text>
        </view>
        <text class="tip">星运＝日主落在此支的状态（十二长生）；自坐＝本柱天干坐本柱地支。<text v-if="yun.note">{{ yun.note }}。</text>左右可滑。</text>
      </view>

      <!-- 旺衰判定：三问分开摆 -->
      <view class="card">
        <view class="sechead">
          <view class="sec">旺 衰 判 定</view>
          <view class="lvbig" :class="{ hot: meta.level === '身旺', mid: meta.level === '中和' }">{{ meta.level }}</view>
        </view>
        <view class="tags">
          <text class="tag">日主 {{ meta.dayGan }}（{{ meta.dayWx }}）</text>
          <text class="tag">纳音 {{ meta.dayNayin }}</text>
          <text class="tag">综合 {{ meta.wangScore }} 分</text>
        </view>
        <view class="witem">
          <view class="wrow">
            <text class="wname">一问 · 得令</text>
            <text class="wkey">{{ meta.lingKey }}</text>
            <text v-if="meta.lingScore !== null" class="wscore">{{ meta.lingScore }} 分</text>
          </view>
          <view class="wdesc">{{ meta.lingTxt }}</view>
        </view>
        <view class="witem">
          <view class="wrow">
            <text class="wname">二问 · 得地</text>
            <text v-if="meta.diScore !== null" class="wscore">{{ meta.diScore }} 分</text>
          </view>
          <view class="wdesc">{{ meta.diDesc }}</view>
        </view>
        <view class="witem">
          <view class="wrow">
            <text class="wname">三问 · 得势</text>
            <text v-if="meta.shiScore !== null" class="wscore">{{ meta.shiScore }} 分</text>
          </view>
          <view class="wdesc">{{ meta.shiDesc }}</view>
        </view>
        <text class="wfoot">三问合计定旺衰：占三问身旺、占两问中和、不足两问身弱——古人看盘，先看日主站得稳不稳。</text>
      </view>

      <!-- 喜用忌：三神分开 -->
      <view class="card">
        <view class="sec">喜 用 忌</view>
        <view class="yxj">
          <view class="yxjrow">
            <view class="yxjbadge yong" :style="{ background: wxColor(meta.yongWx) }">用神</view>
            <view class="yxjmain">
              <view class="yxjname">{{ meta.yongWx }}<text class="yxjrole" :style="{ color: wxColor(meta.yongWx) }">{{ wxRole(meta.yongWx) }}</text></view>
              <view class="yxjbai">{{ meta.yongBai }}</view>
              <view v-if="meta.rootNote" class="yxjroot">{{ meta.rootNote }}</view>
            </view>
          </view>
          <view v-for="(x, i) in meta.xi" :key="'x' + i" class="yxjrow">
            <view class="yxjbadge xi" :style="{ background: wxColor(x) }">喜神</view>
            <view class="yxjmain">
              <view class="yxjname">{{ x }}<text class="yxjrole" :style="{ color: wxColor(x) }">{{ wxRole(x) }}</text></view>
              <view class="yxjbai">{{ meta.xiBai }}</view>
            </view>
          </view>
          <view v-for="(j, i) in meta.ji" :key="'j' + i" class="yxjrow">
            <view class="yxjbadge ji">忌神</view>
            <view class="yxjmain">
              <view class="yxjname">{{ j }}<text class="yxjrole jrole">{{ wxRole(j) }}</text></view>
              <view class="yxjbai">{{ meta.jiBai }}</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 白话判语 -->
      <view class="card">
        <view class="sec">判 语</view>
        <view class="bai">{{ meta.baihua }}</view>
      </view>

      <!-- 性格分析（纯函数报告：日主底色 + 人前/私下 + 气场 + 四时气质 + 充电与耗神） -->
      <view class="card">
        <view class="sec">性 格 分 析</view>
        <block v-if="persona.ready">
          <!-- 底色：日主天干取象，挂《滴天髓》原句 -->
          <view v-if="persona.base" class="perbase">
            <view class="perhead">
              <text class="pertag">{{ persona.base.gan }} · {{ persona.base.tag }}</text>
              <text class="shatag src">{{ persona.base.src }}</text>
            </view>
            <view class="percore">{{ persona.base.core }}</view>
            <view class="caretags">
              <text v-for="(t, i) in persona.base.traits" :key="'pt' + i" class="caretag tag2">{{ t }}</text>
            </view>
            <view v-if="persona.base.wen" class="shawen">『{{ persona.base.wen }}』</view>
            <view v-if="persona.base.bai" class="shabai">{{ persona.base.bai }}</view>
          </view>

          <view v-if="persona.front" class="carerow">
            <text class="carelab">人前一面</text>
            <view class="caremain">
              <text class="caretag tag3">{{ persona.front.tag }}</text>
              <text class="caredesc">{{ persona.front.desc }}</text>
            </view>
          </view>
          <view v-if="persona.inner" class="carerow">
            <text class="carelab">私下里</text>
            <view class="caremain">
              <text class="caretag tag3">{{ persona.inner.tag }}</text>
              <text class="caredesc">{{ persona.inner.desc }}</text>
            </view>
          </view>
          <view v-if="persona.personaLevel" class="carerow">
            <text class="carelab">气 场</text>
            <view class="caremain">
              <text class="caretag tag3">{{ persona.personaLevel.tag }}</text>
              <text class="caredesc">{{ persona.personaLevel.desc }}</text>
            </view>
          </view>
          <view v-if="persona.season" class="carerow">
            <text class="carelab">四时气质</text>
            <view class="caremain">
              <text class="caretag tag3">{{ persona.season.zhi }}月（{{ persona.season.key }}）· {{ persona.season.tag }}</text>
              <text class="caredesc">{{ persona.season.desc }}</text>
            </view>
          </view>
          <view v-if="persona.season && persona.season.wen" class="perquote">
            <text class="shawen">『{{ persona.season.wen }}』</text>
            <text class="shatag src">{{ persona.season.src }}</text>
          </view>

          <view v-if="persona.charge" class="carerow">
            <text class="carelab">怎么充电</text>
            <view class="caremain"><text class="caredesc">{{ persona.charge }}</text></view>
          </view>
          <view v-if="persona.drains && persona.drains.length" class="carerow">
            <text class="carelab">哪里耗神</text>
            <view class="caremain">
              <view v-for="(d, i) in persona.drains" :key="'pd' + i" class="perdrain">
                <text class="caretag">{{ d.wx }}</text>
                <text class="caredesc">{{ d.text }}</text>
              </view>
            </view>
          </view>

          <view class="bai">{{ persona.summary }}</view>
          <text class="mini">{{ persona.disclaimer }}</text>
        </block>
        <text v-else class="mini">性格分析这次没算出来（{{ persona.error || '数据未就绪' }}），退出重进一页再试试。</text>
      </view>

      <!-- 职业天赋（纯函数报告：用神行业 + 格局天赋 + 行事风格） -->
      <view class="card">
        <view class="sec">职 业 天 赋</view>
        <block v-if="career.ready">
          <view class="carerow">
            <text class="carelab">用神方向</text>
            <view class="caretags">
              <text v-for="(t, i) in career.yongTrades" :key="'yt' + i" class="caretag" :style="{ background: wxColor(meta.yongWx) }">{{ t }}</text>
            </view>
          </view>
          <view v-if="career.xiTrades && career.xiTrades.length" class="carerow">
            <text class="carelab">喜神加成</text>
            <view class="caretags">
              <text v-for="(t, i) in career.xiTrades" :key="'xt' + i" class="caretag">{{ t }}</text>
            </view>
          </view>
          <view v-if="career.families && career.families.length" class="carerow">
            <text class="carelab">格局天赋</text>
            <view class="caretags">
              <text v-for="(f, i) in career.families" :key="'f' + i" class="caretag tag2">{{ f.tag }}</text>
            </view>
          </view>
          <view class="carerow">
            <text class="carelab">行事风格</text>
            <view class="caremain">
              <text class="caretag tag3">{{ career.levelStyle && career.levelStyle.tag }}</text>
              <text class="caredesc">{{ career.levelStyle && career.levelStyle.desc }}</text>
            </view>
          </view>
          <view class="bai">{{ career.summary }}</view>
          <text class="mini">{{ career.disclaimer }}</text>
          <text class="lk" @tap="goTruesight">看完整{{ zhenjieLabel }} →</text>
        </block>
        <text v-else class="mini">职业报告这次没算出来（{{ career.error || '数据未就绪' }}），退出重进一页再试试。</text>
      </view>

      <!-- 感情 · 婚姻 -->
      <view class="card">
        <view class="sec">感 情 · 婚 姻</view>
        <block v-if="love.ready">
          <view v-if="love.oneLine" class="bai" style="margin-bottom:10rpx;">{{ love.oneLine }}</view>
          <view v-for="(p, i) in love.points" :key="'lv' + i" class="carerow">
            <text class="carelab">{{ p.label }}</text>
            <view class="caremain"><text class="caredesc">{{ p.text }}</text></view>
          </view>
          <text v-if="love.tip" class="mini">{{ love.tip }}</text>
        </block>
        <text v-else class="mini">感情解读这次没算出来，退出重进一页再试试。</text>
      </view>

      <!-- 健康趋势 -->
      <view class="card">
        <view class="sec">健 康 趋 势</view>
        <block v-if="health.ready">
          <view v-if="health.oneLine" class="bai" style="margin-bottom:10rpx;">{{ health.oneLine }}</view>
          <view v-for="(p, i) in health.points" :key="'hp' + i" class="carerow">
            <text class="carelab">{{ p.label }}</text>
            <view class="caremain"><text class="caredesc">{{ p.text }}</text></view>
          </view>
          <text v-if="health.tip" class="mini">{{ health.tip }}</text>
        </block>
        <text v-else class="mini">健康趋势这次没算出来，退出重进一页再试试。</text>
      </view>

      <!-- 盘面关系 -->
      <view class="card">
        <view class="sec">盘 面 关 系</view>
        <block v-if="rel.length">
          <view v-for="(r, i) in rel" :key="'rl' + i" class="relitem">
            <view class="relhead">
              <text class="relbadge" :style="{ background: r.color }">{{ r.type }}</text>
              <text class="relname">{{ r.name }}</text>
              <text class="relparts">{{ r.parts }}</text>
            </view>
            <view v-if="r.note" class="relnote">{{ r.note }}</view>
          </view>
        </block>
        <text v-else class="mini">盘面暂无明显刑冲合害关系。</text>
      </view>

      <!-- 本命神已迁观象页（home.vue 观象区首卡，含神像位与每日三炷香） -->

      <!-- 神煞释义 -->
      <view v-for="(g, gi) in shas" :key="gi" class="card">
        <view class="sec">盘 内 神 煞 · {{ g.grp }}</view>
        <view v-for="(it, ii) in g.items" :key="ii" class="shaitem">
          <view class="sharow">
            <text class="shaname">{{ it.n }}</text>
            <text class="shatag" :style="{ background: g.color }">{{ g.grp }}</text>
            <text class="shatag src">{{ it.src }}</text>
          </view>
          <view v-if="it.wen" class="shawen">『{{ it.wen }}』</view>
          <view v-if="it.bai" class="shabai">{{ it.bai }}</view>
          <view v-if="it.kou" class="shakou">{{ it.kou }}</view>
        </view>
      </view>

      <!-- 晚子时说明：只在真的是 23 点出生时才出现 -->
      <view v-if="lateNote" class="card">
        <view class="sec">时 辰 说 明</view>
        <view class="bai">{{ lateNote }}</view>
      </view>

      <text class="disclaim">本结果基于《三命通会》算法模拟，仅供娱乐与文化学习，不构成任何人生、医疗、投资建议。</text>
    </block>

    <view v-else class="card empty">
      <text class="story">先回府邸「重录生辰」，监里才能为你立籍。</text>
      <view class="btn" @tap="reBirth">去 录 生 辰</view>
    </view>

    <!-- 存档弹层 -->
    <view v-if="showArch" class="mask" @tap="showArch = false">
      <view class="sheet" @tap.stop>
        <view class="shtitle">命 籍 存 档</view>
        <view class="shsub">可存 {{ slotN }} 卷 · 第 1 格为主位</view>
        <scroll-view scroll-y class="shlist">
          <view v-for="(s, i) in slots" :key="i" class="slot" :class="{ has: !!s }">
            <view class="slotbody">
              <block v-if="s">
                <view class="slotname">{{ s.name }} · {{ s.pillars }}</view>
                <view class="slottime">{{ s.tstr }}</view>
              </block>
              <text v-else class="slitempty">第 {{ i + 1 }} 卷 · 空</text>
            </view>
            <view class="slotact">
              <text class="sact" @tap="archSave(i)">存</text>
              <text v-if="s" class="sact ld" @tap="archLoad(i)">读</text>
              <text v-if="s" class="sact dl" @tap="archDel(i)">删</text>
            </view>
          </view>
        </scroll-view>
        <view class="shnew" @tap="reBirth">＋ 另立新籍（重录生辰）</view>
      </view>
    </view>
  </view>
</template>

<script>
import { getChart, getProfile, setProfile } from '../../store/session.js';
import { slotCount, loadSlots, saveTo, removeAt, profileKey } from '../../store/archives.js';
import { proTable, proRows, yunStrip, dayunYears, liuyue, chartMeta, shaGroups, careerReport, personalityReport, relationReport, healthReport, loveReport } from '../../logic/chart-view.js';
// careerReport 已并入 chart-view（mp 端独立模块 report.js 引用偶发丢失之鉴），
// report.js 只剩薄转发给命令行验证脚本用，页面不再引它。
// personalityReport 同理，一并内联在 chart-view，避免新模块绑定丢失。
import { pillarsStr } from '../../logic/chart-from-lunar.js';
import { ZHENJIE_LABEL } from '../../data/copy-mode.js';

/** 块报错转人话：is not a function 一律是「新旧块混杂」（本项目 mp 端屡犯），
 *  给主人一句能直接照做的指引，别甩原始堆栈。 */
function blockErrMsg(e) {
  const msg = String((e && e.message) || e);
  if (/is not a function|is not undefined|Cannot read/.test(msg)) {
    return '程序块没跟上（清缓存重编即可）：开发者工具「清缓存→全部清除」后重新编译';
  }
  return msg;
}

export default {
  data() {
    return {
      // 对外名词一律走 copy-mode（H5 用原名、小程序端用中性词），别在页面里写死
      zhenjieLabel: ZHENJIE_LABEL,
      loaded: false,
      meta: {},
      cols: [],
      rows: [],
      yun: { dayun: [], liunian: [], note: '' },
      shas: [],
      career: {},
      persona: {},
      rel: [],
      health: { ready: false },
      love: { ready: false },
      dyQixiang: '',
      lnJudge: null,
      lateNote: '',
      pillars: '',
      dyInto: '',
      lnInto: '',
      selDy: -1,
      dyYears: [],
      dyTitle: '',
      selYear: 0,
      selYearGz: '',
      months: [],
      showArch: false,
      slots: [],
      slotN: 5,
    };
  },
  onShow() {
    this.build();
  },
  // #ifdef H5
  onReady() {
    /* 2026-11-18 电脑版横排滚轮代理（主人实测：电脑版流月拉不动）。
       电脑鼠标滚轮只会上下滚；系统滚动条又可能被新版 Edge 的悬浮式样式藏住，
       光放开滚动条还不够。这里做事件委托：滚轮落在任一横排上，就把纵向滚量
       转成横向滚动；横排已滚到头时放行，页面照常上下滚。触屏无 wheel、不受影响。 */
    this._wheelProxy = (e) => {
      const strip = e.target && e.target.closest && e.target.closest('.yunstrip');
      if (!strip) return;
      const layers = strip.querySelectorAll('.uni-scroll-view');
      let inner = null;
      for (let i = 0; i < layers.length; i++) {
        const el = layers[i];
        if (el.scrollWidth > el.clientWidth + 2) { inner = el; break; }
      }
      if (!inner) return;
      const dy = e.deltaY;
      const maxL = inner.scrollWidth - inner.clientWidth;
      const canMove = (dy > 0 && inner.scrollLeft < maxL - 1) || (dy < 0 && inner.scrollLeft > 1);
      if (!canMove) return; // 已到头：放行，页面继续上下滚
      inner.scrollLeft += dy;
      e.preventDefault();
    };
    document.addEventListener('wheel', this._wheelProxy, { passive: false });
  },
  onUnload() {
    if (this._wheelProxy) document.removeEventListener('wheel', this._wheelProxy);
  },
  // #endif
  methods: {
    /* 命籍里的职业速览只是真解的第五章，想看全十章就跳过去 */
    goTruesight() {
      uni.navigateTo({ url: '/pkg-tool/pages/truesight/truesight' });
    },
    /* 五行 → 颜色（与排盘表 c5 同一套色系） */
    wxColor(wx) {
      return { 木: '#4a7c3f', 火: '#c04a2e', 土: '#9a7b2e', 金: '#8a8a8a', 水: '#3a6ea5' }[wx] || '#8a7a5e';
    },
    /* 五行对日主的角色白话（谁生谁克决定它站在哪一边） */
    wxRole(wx) {
      const me = this.meta.dayWx;
      if (!me || !wx) return '';
      const sheng = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
      const ke = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
      if (wx === me) return '同类 · 帮你的';
      if (sheng[me] === wx) return '你输出的 · 耗你';
      if (sheng[wx] === me) return '滋养你的';
      if (ke[me] === wx) return '你掌控的';
      if (ke[wx] === me) return '管束你的';
      return '';
    },
    build() {
      const chart = getChart();
      if (!chart) {
        this.loaded = false;
        return;
      }
      this.loaded = true;
      this.pillars = pillarsStr(chart);
      // 换盘时清掉上一次的联动展开
      this.selDy = -1;
      this.dyYears = [];
      this.dyTitle = '';
      this.selYear = 0;
      this.selYearGz = '';
      this.months = [];
      this.meta = chartMeta(chart);
      this.cols = proTable(chart).cols;
      this.rows = proRows(chart);
      this.yun = yunStrip(chart, new Date().getFullYear());
      // 神煞释义：2026-11-01 主人指示点亮（四柱/大运/流年三组，原书释义 + 白话）。
      // 古人语料自认「神煞是点缀，格局和用神才是主干」（corpus 319/459），故只展示、不喧宾夺主。
      this.shas = shaGroups(chart, new Date().getFullYear());
      this.lateNote = chart.lateZiNote || '';
      // 性格分析（纯函数，命令行可断言）。同职业报告，套安全壳：
      // 性格块单独降级为空，绝不连累整页渲染（refresh 半路断的教训）。
      try {
        this.persona = personalityReport(chart);
      } catch (e) {
        console.error('personalityReport 失败：', e);
        this.persona = { ready: false, error: blockErrMsg(e) };
      }
      // 职业天赋报告（纯函数，命令行可断言）。套安全壳：
      // 万一再有运行时意外，卡上直接显示错误信息，不再无声空壳。
      try {
        this.career = careerReport(chart);
      } catch (e) {
        console.error('careerReport 失败：', e);
        this.career = {
          ready: false,
          error: blockErrMsg(e),
          yongTrades: [], families: [], levelStyle: { tag: '', desc: '' },
          summary: '', disclaimer: '',
        };
      }

      // 盘面关系 / 健康趋势 / 感情婚姻：纯函数报告，套安全壳，单块降级不连累整页
      try { this.rel = relationReport(chart); } catch (e) { console.error('relationReport 失败：', e); this.rel = []; }
      try { this.health = Object.assign(healthReport(chart), { ready: true }); } catch (e) { console.error('healthReport 失败：', e); this.health = { ready: false }; }
      try { this.love = Object.assign(loveReport(chart), { ready: true }); } catch (e) { console.error('loveReport 失败：', e); this.love = { ready: false }; }

      // 条带滚到当前位；放在下一个 tick，等 DOM 有宽度
      const di = this.yun.dayun.findIndex((d) => d.cur);
      const li = this.yun.liunian.findIndex((x) => x.cur);
      this.$nextTick(() => {
        this.dyInto = di >= 0 ? 'dy' + di : '';
        this.lnInto = li >= 0 ? 'ln' + li : '';
      });
      // 2026-11-06：默认展开当前年份的流月，一进命籍页就能看见十二长生，不用先点流年格子。
      // 复用 applyYear 的「先定年、下一拍填流月」两段 setData 时序（mp 端新增动态块丢过数据），
      // 不另起一套数据流；上面已把 selYear 重置为 0，故不会落进「再点同一年收起」分支。
      const ci = li >= 0 ? li : 0;
      if (this.yun.liunian.length) this.applyYear(this.yun.liunian[ci]);
    },
    reBirth() {
      uni.reLaunch({ url: '/pages/title/title' });
    },

    /* ---- 大运展开十年 / 流年带出流月 ---- */
    tapDy(i) {
      // 再点同一收起
      if (this.selDy === i) {
        this.selDy = -1;
        this.dyYears = [];
        this.dyQixiang = '';
        return;
      }
      const chart = getChart();
      if (!chart) return;
      const raw = (chart.dayun || []).filter((d) => d.gz && !d.pre);
      const d = raw[i];
      if (!d) return;
      this.selDy = i;
      this.dyYears = dayunYears(chart, d);
      const gz = typeof d.gz === 'string' ? d.gz : d.gz.join('');
      this.dyTitle = gz + ' 运 · ' + d.startYear + '–' + (d.startYear + 9);
      this.dyQixiang = (this.yun.dayun[i] && this.yun.dayun[i].qxText) || '';
    },
    applyYear(x) {
      if (this.selYear === x.year) {
        this.selYear = 0;
        this.selYearGz = '';
        this.months = [];
        this.lnJudge = null;
        return;
      }
      const chart = getChart();
      if (!chart) return;
      const year = Number(x.year) || x.year;
      const gan = x.g || (String(x.gz || '')[0] || '');
      // 先定年，再下一拍填流月：两段 setData，避开 mp 端新增块的数据时序问题
      this.selYear = year;
      this.selYearGz = (x.gz || (x.g || '') + (x.z || '') || '');
      this.months = [];
      this.lnJudge = (x && ((x.good && x.good.length) || (x.bad && x.bad.length))) ? { good: x.good || [], bad: x.bad || [] } : null;
      this.$nextTick(() => {
        try {
          this.months = liuyue(chart, year, gan);
        } catch (e) {
          this.months = [];
          uni.showToast({ title: '流月算不出来：' + (e && e.message || e), icon: 'none', duration: 2600 });
        }
      });
    },

    toneCls(tone) {
      return tone === '顺' ? 'tone-shun' : tone === '压' ? 'tone-ya' : 'tone-ping';
    },

    /* ---- 存档 ---- */
    /** 存盘：智能落格。同一个人更新原格；新人落第一个空位。
     * 「已立命籍」只在格位第一次被占用（空 → 有）时报，更新走另一句。 */
    saveCurrent() {
      const p = getProfile();
      if (!p || !p.chart) {
        uni.showToast({ title: '还没有命籍可存', icon: 'none' });
        return;
      }
      let key = '';
      try { key = profileKey(p); } catch (e) { key = ''; }
      const slots = loadSlots();
      if (key) {
        for (let i = 0; i < slots.length; i++) {
          const s = slots[i];
          if (s && s.profile && profileKey(s.profile) === key) {
            saveTo(i, p);
            uni.showToast({ title: '已存盘 · 第 ' + (i + 1) + ' 格', icon: 'none' });
            return;
          }
        }
      }
      for (let i = 0; i < slots.length; i++) {
        if (!slots[i]) {
          saveTo(i, p);
          uni.showToast({ title: '已立命籍 · 第 ' + (i + 1) + ' 格', icon: 'none', duration: 1800 });
          return;
        }
      }
      uni.showToast({ title: '存档阁已满，回府邸长按卷宗可销旧档', icon: 'none', duration: 2200 });
    },
    openArch() {
      const p = getProfile();
      if (!p || !p.chart) {
        uni.showToast({ title: '还没有命籍可存', icon: 'none' });
        return;
      }
      this.slotN = slotCount();
      this.refreshSlots();
      this.showArch = true;
    },
    goShare() {
      uni.navigateTo({ url: '/pkg-tool/pages/share/share' });
    },
    refreshSlots() {
      this.slots = loadSlots().map((s) => {
        if (!s) return null;
        const d = new Date(s.t);
        const pad = (x) => (x < 10 ? '0' + x : '' + x);
        return {
          ...s,
          pillars: pillarsStr(s.profile.chart),
          tstr: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()),
        };
      });
    },
    archSave(i) {
      const doSave = (isNew) => {
        saveTo(i, getProfile());
        this.refreshSlots();
        // 「已立命籍」只在格位第一次被占用时报；覆盖旧档是更新，不算立
        uni.showToast({
          title: isNew ? '已立命籍 · 第 ' + (i + 1) + ' 格' : '已更新 · 第 ' + (i + 1) + ' 卷',
          icon: 'none',
          duration: isNew ? 1800 : 1200,
        });
      };
      if (this.slots[i]) {
        uni.showModal({
          title: '这一卷已有命籍',
          content: '「' + this.slots[i].name + ' · ' + this.slots[i].pillars + '」将被覆盖。',
          success: (r) => { if (r.confirm) doSave(false); },
        });
        return;
      }
      doSave(true);
    },
    archLoad(i) {
      const s = this.slots[i];
      if (!s) return;
      setProfile(s.profile);
      this.build();
      this.showArch = false;
      uni.showToast({ title: '已换读第 ' + (i + 1) + ' 卷', icon: 'none' });
    },
    archDel(i) {
      uni.showModal({
        title: '销去这一卷？',
        content: '「' + this.slots[i].name + ' · ' + this.slots[i].pillars + '」销去后不可找回。',
        success: (r) => {
          if (!r.confirm) return;
          removeAt(i);
          this.refreshSlots();
        },
      });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 20rpx 60rpx; }
.head { display: flex; align-items: center; margin-bottom: 18rpx; }
.headl { flex: 1; min-width: 0; text-align: center; }
.big { font-size: 36rpx; font-weight: 600; color: #4a3c28; letter-spacing: 6rpx; }
.line { font-size: 22rpx; color: #8a7a5e; margin-top: 8rpx; }
.archbtn { flex-shrink: 0; margin-left: 12rpx; font-size: 22rpx; color: #8a4a26; background: #fff; border: 1rpx solid #c9b48a; border-radius: 22rpx; padding: 8rpx 22rpx; }

/* 存盘按钮：手动收档进存档阁 */
.saverow { margin: 0 0 18rpx; }
.savebtn { text-align: center; background: #8a4a26; color: #fff; font-size: 26rpx; letter-spacing: 4rpx; border-radius: 14rpx; padding: 18rpx 0; }

/* ---- 存档弹层 ---- */
.mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(40, 28, 12, 0.45); z-index: 99; display: flex; align-items: center; justify-content: center; }
.sheet { width: 620rpx; max-height: 76vh; background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 18rpx; padding: 26rpx 24rpx 20rpx; box-sizing: border-box; display: flex; flex-direction: column; }
.shtitle { text-align: center; font-size: 30rpx; font-weight: 600; color: #4a3c28; letter-spacing: 4rpx; }
.shsub { text-align: center; font-size: 20rpx; color: #a5947a; margin-top: 6rpx; }
.shlist { flex: 1; margin-top: 16rpx; max-height: 52vh; }
.slot { display: flex; align-items: center; background: #fff; border: 1rpx solid #e6d9bd; border-radius: 12rpx; padding: 14rpx 16rpx; margin-bottom: 10rpx; }
.slot.has { background: #fdf7e8; }
.slotbody { flex: 1; min-width: 0; }
.slotname { font-size: 24rpx; color: #4a3c28; font-weight: 600; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.slottime { font-size: 19rpx; color: #a5947a; margin-top: 3rpx; }
.slitempty { font-size: 21rpx; color: #c4b696; }
.slotact { flex-shrink: 0; margin-left: 10rpx; display: flex; }
.sact { font-size: 22rpx; color: #8a4a26; border: 1rpx solid #c9b48a; border-radius: 18rpx; padding: 5rpx 18rpx; margin-left: 8rpx; background: #fff; }
.sact.ld { color: #4a7c3f; border-color: #9fb98f; }
.sact.dl { color: #b03a22; border-color: #d9a08e; }
.shnew { text-align: center; font-size: 23rpx; color: #8a4a26; border-top: 1rpx dashed #e2d3b4; padding-top: 14rpx; margin-top: 6rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 20rpx; margin-bottom: 20rpx; }
.sec { font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; }

/* ---- 问真式排盘表：标签列 + 流年/大运/四柱，行间浅横线、无竖线 ---- */
.ptable { border-top: 1rpx solid #e2d3b4; border-bottom: 1rpx solid #e2d3b4; }
.prow { display: flex; }
.prow.last .plab, .prow.last .pcell { border-bottom: none; }
.plab { width: 60rpx; flex-shrink: 0; font-size: 18rpx; color: #a5947a; text-align: center; padding: 10rpx 0; border-bottom: 1rpx solid #e6dcc4; display: flex; align-items: center; justify-content: center; background: #f9f3e4; }
.pcell { flex: 1; min-width: 0; padding: 10rpx 2rpx; border-bottom: 1rpx solid #e6dcc4; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.prow.head .plab, .prow.head .pcell { background: #f3ead6; }
.prow.head .pcell { font-size: 21rpx; color: #6b5f4a; font-weight: 600; padding: 12rpx 0; }
.prow.head .ynlab { color: #8a4a26; }
.pcell.day { background: #fbf5e7; }
.t1 { font-size: 19rpx; color: #5c503e; }
.gzbox { display: flex; flex-direction: column; align-items: center; }
.gzbig { font-size: 34rpx; font-weight: 600; line-height: 1.15; }
.gzwx { font-size: 16rpx; margin-top: 2rpx; }
.hgbox { margin: 3rpx 0; }
.hggan { display: block; font-size: 18rpx; line-height: 1.4; }
.hgss { display: block; font-size: 15rpx; color: #a5947a; line-height: 1.4; }
.listwrap { width: 100%; }
.lstitem { display: inline-block; font-size: 17rpx; color: #7c7059; line-height: 1.7; margin: 0 3rpx; }
.none { font-size: 19rpx; color: #c4b696; }

/* ---- 大运 / 流年横排条带 ---- */
.yunbox { margin-top: 20rpx; }
.yunttl { font-size: 21rpx; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 8rpx; }
.yuntip { font-size: 17rpx; color: #b0a184; letter-spacing: 0; margin-left: 10rpx; }
.yunstrip { white-space: nowrap; width: 100%; }
.yuncol { display: inline-block; width: 92rpx; margin-right: 8rpx; border: 1rpx solid #e2d3b4; border-radius: 10rpx; padding: 8rpx 0; text-align: center; vertical-align: top; }
.yuncol.cur { background: #8a4a26; border-color: #8a4a26; }
.yunlab { font-size: 19rpx; color: #6b5f4a; }
.yuncol.cur .yunlab { color: #f0e4c8; }
.yunage { display: block; font-size: 16rpx; color: #a5947a; }
.yuncol.cur .yunage { color: #e0cba4; }
.yungz { margin-top: 4rpx; }
.yunch { font-size: 30rpx; font-weight: 600; }
.yuncol.cur .yunch { color: #fff6e2 !important; }
.yunss { font-size: 15rpx; color: #a5947a; margin-left: 2rpx; }
.yuncol.cur .yunss { color: #e0cba4; }
/* 展开的十年 / 流月：更窄更小 */
.yuncol.sm { width: 78rpx; background: #fffdf6; border-style: dashed; }
.yuncol.mn { width: 86rpx; background: #fffdf6; }
.yuncol.sel { background: #f0e0c4; border-color: #b4552d; border-style: solid; }
.yuncol.sm.cur { background: #8a4a26; border-color: #8a4a26; border-style: solid; }
.smch { font-size: 26rpx; }
/* 流月格：十二长生两行（星运 / 自坐） */
.yunstage { font-size: 16rpx; color: #8a4a26; line-height: 1.5; margin-top: 4rpx; white-space: nowrap; }
.yunstage.sub { color: #7c7059; margin-top: 2rpx; }
.yunstage .stglab { display: inline-block; font-size: 14rpx; color: #fff6e2; background: #b08a58; border-radius: 4rpx; padding: 0 4rpx; margin-right: 4rpx; }
.yunstage.sub .stglab { background: #b0a184; }
.tip { display: block; font-size: 19rpx; color: #a5947a; margin-top: 12rpx; line-height: 1.6; }

/* 大运/流年条带上的运势小标签 */
.yuntone { display: inline-block; margin-top: 6rpx; font-size: 16rpx; color: #fff6e2; border-radius: 14rpx; padding: 1rpx 12rpx; line-height: 1.5; }
.yuntone.tone-shun { background: #3d7a4f; }
.yuntone.tone-ping { background: #a5947a; }
.yuntone.tone-ya { background: #b3432b; }
.yunread { font-size: 20rpx; color: #6b5f4a; line-height: 1.7; margin-top: 10rpx; padding: 10rpx 14rpx; background: #fbf5e7; border-radius: 10rpx; text-align: justify; }
.lnln { display: block; font-size: 20rpx; line-height: 1.7; }
.lnln.good { color: #3d7a4f; }
.lnln.bad { color: #b3432b; }

/* 盘面关系卡 */
.relitem { padding: 10rpx 0; border-bottom: 1rpx dashed #e6dcc4; }
.relitem:last-child { border-bottom: none; }
.relhead { display: flex; align-items: center; flex-wrap: wrap; }
.relbadge { flex-shrink: 0; font-size: 19rpx; color: #fff6e2; border-radius: 8rpx; padding: 3rpx 12rpx; margin-right: 12rpx; }
.relname { font-size: 23rpx; font-weight: 600; color: #4a3c28; }
.relparts { font-size: 19rpx; color: #a5947a; margin-left: 12rpx; }
.relnote { font-size: 20rpx; color: #6b5f4a; line-height: 1.7; margin-top: 4rpx; text-align: justify; }

/* ---- 旺衰 / 喜用忌 ---- */
.sechead { display: flex; align-items: center; justify-content: space-between; }
.lvbig { font-size: 40rpx; font-weight: 600; color: #2f6db4; letter-spacing: 3rpx; }
.lvbig.mid { color: #9a7b2e; }
.lvbig.hot { color: #c04a2e; }
.witem { margin-top: 16rpx; padding-top: 14rpx; border-top: 1rpx dashed #e2d3b4; }
.wrow { display: flex; align-items: center; }
.wname { font-size: 25rpx; font-weight: 600; color: #4a3c28; flex: 1; }
.wkey { font-size: 21rpx; color: #8a4a26; margin-right: 14rpx; }
.wscore { font-size: 20rpx; color: #b4552d; font-weight: 600; }
.wdesc { font-size: 21rpx; color: #6b5f4a; line-height: 1.75; margin-top: 6rpx; text-align: justify; }
.wfoot { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 14rpx; padding-top: 12rpx; border-top: 1rpx dashed #e2d3b4; }
.yxjrow { display: flex; align-items: flex-start; margin-top: 16rpx; }
.yxjbadge { flex-shrink: 0; width: 76rpx; text-align: center; font-size: 21rpx; color: #fff6e2; border-radius: 10rpx; padding: 8rpx 0; margin-right: 16rpx; }
.yxjbadge.ji { background: #7a8a99; }
.yxjmain { flex: 1; min-width: 0; }
.yxjname { font-size: 30rpx; font-weight: 600; color: #4a3c28; }
.yxjrole { font-size: 20rpx; font-weight: 400; margin-left: 12rpx; }
.yxjrole.jrole { color: #7a8a99; }
.yxjbai { font-size: 21rpx; color: #6b5f4a; line-height: 1.7; margin-top: 4rpx; }
.yxjroot { font-size: 20rpx; color: #8a4a26; line-height: 1.7; margin-top: 6rpx; padding: 10rpx 14rpx; background: #fbf5e7; border-radius: 10rpx; }

/* ---- 判语 ---- */
.tags { display: flex; flex-wrap: wrap; }
.tag { font-size: 20rpx; color: #7c7059; background: #f0e6d0; border-radius: 20rpx; padding: 6rpx 16rpx; margin: 0 10rpx 10rpx 0; }
.tag.hot { color: #fff; background: #b4552d; }
.bai { font-size: 23rpx; color: #6b5f4a; line-height: 1.85; text-align: justify; }

/* 本命神卡已迁观象页（home.vue） */
.mini { font-size: 19rpx; color: #a5947a; }
.lk { display: block; font-size: 21rpx; color: #b4552d; margin-top: 12rpx; }

/* ---- 职业天赋 ---- */
.carerow { display: flex; align-items: flex-start; margin-bottom: 14rpx; }
.carelab { flex-shrink: 0; width: 110rpx; font-size: 22rpx; color: #8a4a26; font-weight: 600; padding-top: 6rpx; }
.caretags { flex: 1; display: flex; flex-wrap: wrap; }
.caretag { font-size: 20rpx; color: #fff6e2; background: #8a8a8a; border-radius: 20rpx; padding: 6rpx 16rpx; margin: 0 10rpx 10rpx 0; }
.caretag.tag2 { background: #6a9955; }
.caretag.tag3 { background: #9a7b2e; }
.caremain { flex: 1; display: flex; align-items: flex-start; flex-wrap: wrap; }
.caredesc { font-size: 20rpx; color: #6b5f4a; line-height: 1.7; margin-left: 12rpx; flex: 1; min-width: 0; }

/* ---- 神煞 ---- */
/* ---- 性格分析 ---- */
.perbase { margin-bottom: 16rpx; }
.perhead { display: flex; align-items: center; flex-wrap: wrap; }
.pertag { font-size: 32rpx; font-weight: 600; color: #8a4a26; letter-spacing: 2rpx; margin-right: 12rpx; }
.percore { font-size: 23rpx; color: #4a3c28; line-height: 1.7; margin: 8rpx 0 10rpx; }
.perquote { display: flex; align-items: center; flex-wrap: wrap; margin: -6rpx 0 14rpx 110rpx; }
.perdrain { display: flex; align-items: flex-start; margin-bottom: 8rpx; width: 100%; }
.perdrain .caredesc { margin-left: 10rpx; }

.shaitem { margin-top: 14rpx; padding-top: 12rpx; border-top: 1rpx dashed #e2d3b4; }
.sharow { display: flex; align-items: center; flex-wrap: wrap; }
.shaname { font-size: 26rpx; font-weight: 600; color: #4a3c28; margin-right: 10rpx; }
.shatag { font-size: 17rpx; color: #fff; padding: 3rpx 10rpx; border-radius: 16rpx; margin-right: 8rpx; }
.shatag.src { background: #7a6a4a; }
.shawen { font-size: 21rpx; color: #6b5f4a; line-height: 1.7; margin-top: 6rpx; }
.shabai { font-size: 20rpx; color: #8a7a5e; line-height: 1.7; margin-top: 4rpx; }
.shakou { font-size: 21rpx; color: #b4552d; line-height: 1.7; margin-top: 4rpx; }

.disclaim { display: block; text-align: center; font-size: 19rpx; color: #b0a184; line-height: 1.7; margin-top: 8rpx; }
.empty { text-align: center; padding: 60rpx 20rpx; }
.story { font-size: 25rpx; color: #8a7a5e; line-height: 1.9; }
.btn { margin-top: 24rpx; background: #8a4a26; color: #fff; text-align: center; padding: 20rpx 0; border-radius: 14rpx; font-size: 28rpx; letter-spacing: 6rpx; }
</style>
