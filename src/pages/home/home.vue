<template>
  <view class="wrap">
    <!-- 历象 -->
    <view class="signalbar">
      <text class="sig">历象</text>
      <view class="who">
        <view class="av">
          <image class="av-img" :src="avatar" mode="aspectFill" />
        </view>
        <text class="whotxt">{{ master.name }} 门下 · {{ rank.n }} · 声望 {{ rep }}</text>
      </view>
    </view>

    <!-- 当前命籍全局入口（2026-10-02 主人：新盘入监后，府邸主位上面要有一个显眼的入口，
         藏在命籍分区里玩家找不到——排好的盘点这里看，点「存盘」收进存档阁。
         全局常驻：不管停在哪个分区都看得见，存盘或同人入阁后自动熄掉 -->
    <view v-if="curChart" class="newpan" @tap="openCur">
      <text class="np-ic">📜</text>
      <view class="np-body">
        <text class="np-t">{{ curChart.name }} · 新盘已排，未存盘</text>
        <text class="np-s">{{ curChart.info }}</text>
      </view>
      <text class="np-go">看排盘 · 可存盘 ›</text>
    </view>

    <!-- 真机错误可视条：App.onError 落盘的最新一条，白屏时主人截图即得现场 -->
    <view v-if="bootErr" class="booterr" @tap="clearBootErr">
      <text class="booterr-t">启动报错：{{ bootErr }}</text>
      <text class="booterr-x">点我清除</text>
    </view>

    <!-- 添加到桌面（仅 H5）：安卓 Chrome 会自行弹安装横幅，这里给个常驻入口；
         iOS Safari 从不自动提示，不引导用户根本不知道能装。已装成独立应用或关过一次就不再打扰 -->
    <!-- #ifdef H5 -->
    <view v-if="athShow" class="athbar">
      <view class="ath-l">
        <text class="ath-t">装到桌面，用起来像 App</text>
        <text class="ath-s">{{ athTip }}</text>
      </view>
      <view class="ath-r">
        <text v-if="athCanInstall" class="ath-btn" @tap="doInstall">添加到桌面</text>
        <!-- iOS 内嵌浏览器：有的只给「书签」，不给「用 Safari 打开」—— 那就别指望它的菜单，
             直接把网址给他，粘到 Safari 里走底部分享，哪款内嵌浏览器都绕得过去。 -->
        <text v-else-if="athInApp" class="ath-btn" @tap="copyUrl">拷网址</text>
        <text class="ath-x" @tap="closeAth">×</text>
      </view>
    </view>
    <!-- #endif -->

    <!-- （2026-09-29 主人拍板）底部 Tab 已有「日课」入口，顶端「今日日课/起居注」两卡撤掉，
         起居注走日课页内的入口，不在府邸重复占位 -->

    <!-- 分区内容 -->
    <view class="tabpane">
      <!-- 命籍：存档格列表，点击档案进入个人命籍 -->
      <block v-if="cur === 'ming'">
        <view class="capline">存档阁 · 共 {{ slotN }} 格 · 已立 {{ usedN }} · 第 1 格为主位（本命神随主位）</view>
        <!-- 当前命籍入口已升到府邸门面正下方（全局常驻），这里不再放第二张防重复 -->
        <view
          v-for="(s, i) in slots"
          :key="'slot' + i"
          class="card filecard"
          :class="{ empty: !s }"
          @tap="openSlot(i)"
          @longpress="delSlot(i)"
        >
          <view class="fc-top">
            <view class="fc-av">{{ s ? (i === 0 ? '🏮' : '📜') : '＋' }}</view>
            <view class="fc-info">
              <view class="fc-name">
                <text v-if="s && i === 0" class="fc-badge">主位</text>
                {{ s ? s.name || '监生' : '第 ' + (i + 1) + ' 格 · 空位' }}
              </view>
              <view class="fc-sub">{{ s ? s.info : '点击录入生辰，立一卷《司天监命籍》' }}</view>
            </view>
          </view>
          <view v-if="!s" class="fc-go">去录入 ›</view>
          <!-- 操作：销档（点）/ 设为主位（点）；长按卷宗同样可销 -->
          <view v-if="s" class="fc-acts">
            <view class="fc-act" @tap.stop="delSlot(i)">销 档</view>
            <view v-if="i > 0" class="fc-act main" @tap.stop="setMain(i)">设为主位</view>
          </view>
        </view>
        <!-- 加格：5 格之外再开第 6/7/8 格，拿官声换（学出来的官声才有去处） -->
        <view v-if="slotBuy.price > 0" class="card buycard" @tap="buySlot">
          <view class="bc-l">
            <text class="bc-t">加 一 格</text>
            <text class="bc-s">第 {{ slotBuy.no }} 格 · 以 {{ slotBuy.price }} 官声开启</text>
          </view>
          <view class="bc-go">加 格 ›</view>
        </view>
        <view v-else-if="slotBuy.done" class="capend">存档阁已开满 {{ slotN }} 格</view>
      </block>

      <!-- 观象：十二消息卦 + 盘面对读工具，以后陆续增加 -->
      <block v-else-if="cur === 'guan'">
        <!-- 本命神：神像（src/assets/gods/{年支拼音}.png）+ 每日三炷香。
             小程序端不打神像图：神像位改放 CSS 手绘的十二消息卦卦印（2026-09-29 主人拍板），
             左右结构与 H5 一致——左卦印、右神名香火；阳爻整线、阴爻断线，按年支自动变卦，零包体 -->
        <view class="card godcard">
          <view class="godsec">本 命 神</view>
          <block v-if="hasChart">
            <view class="godrow">
              <view class="godfxwrap" :class="fxClass">
              <!-- #ifndef MP-WEIXIN -->
              <view class="godframe">
                <image v-if="godImg" class="godimg" :src="godImg" mode="aspectFill" @error="godImg = ''" />
                <view v-else class="godholder">
                  <text class="godhold-ic">☯</text>
                  <text class="godhold-t">神像位 · 待安座</text>
                </view>
              </view>
              <!-- #endif -->
              <!-- #ifdef MP-WEIXIN -->
              <view class="guaseal">
                <view class="guahalo"></view>
                <view v-if="gua.lines.length" class="gualines">
                  <view v-for="(ln, gi) in gua.lines" :key="'gua' + gi" class="yline" :class="ln.yin ? 'yin' : 'yang'">
                    <block v-if="ln.yin">
                      <view class="yh"></view>
                      <view class="yh h2"></view>
                    </block>
                    <view v-else class="yh whole"></view>
                  </view>
                </view>
                <text v-else class="guahold">☯</text>
                <view v-if="gua.name" class="guaname">{{ gua.name }}</view>
              </view>
              <!-- #endif -->
              <view v-if="godFx.on" class="godfx-badge">{{ godFx.stageUp ? '进阶' : '灵泉' }} +{{ godFx.add }}</view>
              <view v-if="godFx.on && godFx.stageUp" class="godfx-ring"></view>
              </view>
              <view class="godinfo">
                <view class="godname">{{ god.name || '本命神' }}</view>
                <view v-if="god.sub" class="godsub">{{ god.sub }}</view>
                <view class="incense">
                  <view class="sticks">
                    <view v-for="i in incShow" :key="'stick' + i" class="stick" :class="{ lit: i <= incenseN, gold: i > 3 }">
                      <view class="flame"></view>
                      <view class="sbody"></view>
                    </view>
                  </view>
                  <view class="lightbtn" @tap.stop="lightIncense">敬香</view>
                </view>
                <view class="inctip">
                  每日三炷香 · 今日已上 {{ incenseN }}/{{ incShow }}<text v-if="canPayIncense" class="inctip2"> · 三炷之后可用官声续</text>
                </view>
                <!-- 灵泉 → 本命神成长 -->
                <view class="godgrow">
                  <view class="ggrow">
                    <text class="gglabel">本命神 · {{ godStage.name }}</text>
                    <text class="ggspring">灵泉 {{ spring }}</text>
                  </view>
                  <view class="gbar"><view class="gfill" :style="{ width: godStage.pct + '%' }"></view></view>
                  <text v-if="!godStage.maxed" class="gghint">距「{{ godStage.nextName }}」还差 {{ godStage.nextAt - spring }} 滴</text>
                  <text v-else class="gghint">灵泉已圆满，本命神与尔同光</text>
                </view>
              </view>
            </view>
          </block>
          <block v-else>
            <view class="godempty" @tap="goGod">录入生辰，唤醒你的本命神</view>
          </block>
          <text class="mini">守护神由出生年支而定，随灵泉浇灌而长</text>
        </view>
        <!-- 六壬两件套：先小六壬、后大六壬（主人 2026-10-01 拍板，摆在本命神卡下面）
             ⚠️ 小程序端整块剔除。这里必须用 template 条件编译，不能只靠 v-if="showKe"：
                v-if 只挡渲染，两个标题的字面量照样躺在 home.wxml 里，拆包照样看得见。
                （2026-10-04 主人拍板清字面量，改走 template 的 ifdef H5 整块切） -->
        <!-- #ifdef H5 -->
        <view class="card tool" @tap="go('/pkg-tool/pages/kex/kex')">
          <view class="toolic">🎋</view>
          <view class="toolbody">
            <view class="toolt">{{ keXiaoLabel }}<text v-if="locked('/pkg-tool/pages/kex/kex')" class="lock">🔒 会员</text></view>
            <view class="tools">报一个数，两转落宫，先给一句结论</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="go('/pkg-tool/pages/maqian/maqian')">
          <view class="toolic">📿</view>
          <view class="toolbody">
            <view class="toolt">{{ maqianLabel }}</view>
            <view class="tools">月上起日、日上起时，三转落宫就读</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="go('/pkg-tool/pages/ke/ke')">
          <view class="toolic">🌐</view>
          <view class="toolbody">
            <view class="toolt">{{ keDaLabel }}<text v-if="locked('/pkg-tool/pages/ke/ke')" class="lock">🔒 会员</text></view>
            <view class="tools">天地盘 · 四课 · 三传 · 十二天将</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <!-- #endif -->
        <view class="card tool" @tap="go('/pkg-tool/pages/hepan/hepan')">
          <view class="toolic">💞</view>
          <view class="toolbody">
            <view class="toolt">{{ hepanLabel }}<text v-if="locked('/pkg-tool/pages/hepan/hepan')" class="lock">🔒 会员</text></view>
            <view class="tools">两张盘，看你们相处的模式与课题——{{ hepanLabel }}是重点内容</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="go('/pkg-tool/pages/truesight/truesight')">
          <view class="toolic">📜</view>
          <view class="toolbody">
            <view class="toolt">{{ zhenjieLabel }}<text v-if="locked('/pkg-tool/pages/truesight/truesight')" class="lock">🔒 会员</text></view>
            <view class="tools">十章命理报告：总览·五行·性格·天赋·事业·财情·大运·流年·神煞·养命</view>
          </view>
          <text class="arrow">›</text>
        </view>
      </block>

      <!-- 书院：师父点拨 + 目录五件事（顺序见下方工具卡） -->
      <block v-else-if="cur === 'yuan'">
        <view class="card">
          <view class="mrow">
            <view class="mavatar">
              <image class="av-img" :src="avatar" mode="aspectFill" />
            </view>
            <view class="mname-row">
              <text class="pname" @tap="toShifu">{{ master.name }}</text>
              <text class="ptag">师父</text>
              <text class="tipc">点名字看简历</text>
            </view>
          </view>
          <view class="bubble">
            <text class="masterq">「{{ quote.text }}」</text>
            <text v-if="quote.src" class="qsrc">—— {{ quote.src }}</text>
            <text v-if="quote.bai" class="qbai">白话：{{ quote.bai }}</text>
          </view>
        </view>
        <!-- 书院目录（v2 方案 §五）：学本事 → 考选 → 值房当班 → 问师父 → 师父简历 -->
        <view class="card tool" @tap="go('/pkg-school/pages/school/school')">
          <view class="toolic">📖</view>
          <view class="toolbody">
            <view class="toolt">入室修习</view>
            <view class="tools">八字 {{ doneN }}/36 · 六壬 {{ lrN }}/{{ lrTotal }} · 认字→看盘→断盘</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="go('/pkg-school/pages/exam/exam')">
          <view class="toolic">🎋</view>
          <view class="toolbody">
            <view class="toolt">课考关底<text v-if="locked('/pkg-school/pages/exam/exam')" class="lock">🔒 会员</text></view>
            <view class="tools">{{ examLine }}</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="goDuty">
          <view class="toolic">🏯</view>
          <view class="toolbody">
            <view class="toolt">轮值当差<text v-if="dutyBest" class="toolbadge">最佳 {{ dutyBest }}</text><text v-if="locked('/pkg-school/pages/duty/duty')" class="lock">🔒 会员</text></view>
            <view class="tools">{{ dutyLine }}</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="go('/pkg-tool/pages/yaoshi/yaoshi')">
          <view class="toolic">🌿</view>
          <view class="toolbody">
            <view class="toolt">颐养药石<text v-if="yaoshiDone" class="toolbadge">已读 {{ yaoshiDone }}/5</text><text v-if="locked('/pkg-tool/pages/yaoshi/yaoshi')" class="lock">🔒 会员</text></view>
            <view class="tools">{{ yaoshiLine }}</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="go('/pkg-tool/pages/ask/ask')">
          <view class="toolic">🍵</view>
          <view class="toolbody">
            <view class="toolt">问业求教<text v-if="locked('/pkg-tool/pages/ask/ask')" class="lock">🔒 会员</text></view>
            <view class="tools">挑一位先生，问事业、相处、心性、钱财</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="go('/pkg-school/pages/shifu/shifu')">
          <view class="toolic">📜</view>
          <view class="toolbody">
            <view class="toolt">师承小传</view>
            <view class="tools">三位先生是谁，各自说过什么</view>
          </view>
          <text class="arrow">›</text>
        </view>
      </block>

      <!-- 设置：身份卡 + 使用帮助 -->
      <block v-else-if="cur === 'she'">
        <view class="card">
          <view class="idtop">
            <view class="idav">☯</view>
            <view>
              <view class="idtitle">历象</view>
              <view class="idsub">从八字学国学</view>
            </view>
          </view>
          <view class="slogan">命是底色，运是笔——一笔一画，皆由你落。</view>
          <view class="idmeta">师承 <text class="b">{{ master.name }}</text> 门下 · <text class="b">{{ rank.n }}</text></view>
          <view v-if="hasChart" class="idpillar">八字 {{ pillars }} · {{ level }} · 用神 {{ yong }}</view>
          <view class="idpbar">
            <text class="pbt">声望 {{ rep }} · 距「{{ next.n }}」还差 {{ needNext }}</text>
            <view class="bar"><view class="fill" :style="{ width: rankPct + '%' }"></view></view>
          </view>
          <view class="idpbar">
            <text class="pbt">已通课程 {{ doneN }} / 36</text>
            <view class="bar"><view class="fill" :style="{ width: lessonPct + '%' }"></view></view>
          </view>
        </view>
        <!-- 云同步：登录后可跨设备接续命盘、学习进度、日课与灵泉 -->
        <view class="card tool" @tap="goCloud">
          <view class="toolic">☁️</view>
          <view class="toolbody">
            <view class="toolt">云同步 · 跨设备接续</view>
            <view class="tools">{{ cloudTip }}</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view v-if="cloudOn" class="card syncbar">
          <view class="sbbtn" :class="{ off: cloudBusy }" @tap="doBackup">立即备份</view>
          <view class="sbbtn" :class="{ off: cloudBusy }" @tap="doRestore">从云端恢复</view>
          <view class="sbbtn ghost" @tap="doLogout">退出登录</view>
        </view>
        <view class="card tool" @tap="go('/pkg-school/pages/member/member')">
          <view class="toolic">👑</view>
          <view class="toolbody">
            <view class="toolt">会员中心</view>
            <view class="tools">{{ mem ? '会员已开通 · 管理续期与权益' : '开通解锁全部课程与进阶研习' }}</view>
          </view>
          <text class="arrow">›</text>
        </view>
        <view class="card tool" @tap="goHelp">
          <view class="toolic">❓</view>
          <view class="toolbody">
            <view class="toolt">使用帮助</view>
            <view class="tools">怎么用、数据存哪、命理怎么说</view>
          </view>
          <text class="arrow">›</text>
        </view>
      </block>

      <!-- 二十一日：第五分区（2026-09-29 主人拍板：五格用同一种展现方式，去掉页面左右转场）。
           2026-10-04 起日课格换成本格：四课 / 随时课**撤下入口、代码一行不删**
           （components/course-pane 与 data/daycourse.js 全留着，git 里随时可回）。
           v-show 保持挂载，做一半的事切走再回来不丢；active 控制离开即暂停计时。 -->
      <plan21-pane v-if="!plan21Hidden" ref="plan21" v-show="cur === 'course'" :active="cur === 'course'" @switch="switchTab" />
    </view>

    <text class="mini">{{ cloudOn ? '已开启云同步 · ' + cloudLastText : (cloudSupported ? '未登录 · 数据存在本机，换设备不同步' : '本页进度存在本机，换设备不同步') }}</text>

    <!-- 付费墙（沙盒）：会员专属入口被拦时弹出开通弹窗（仅 H5 端会被触发） -->
    <!-- #ifdef H5 -->
    <paywall ref="pw" @opened="onMembered" />
    <!-- #endif -->

    <!-- 底部五宫格导航（2026-09-29：日课入中间格，已读>0 时显示待办角标） -->
    <view class="tabbar">
      <view v-for="t in shownTabs" :key="t.key" class="tab" :class="{ on: cur === t.key }" @tap="switchTab(t.key)">
        <text class="ti">{{ t.icon }}</text>
        <text class="tn">{{ t.name }}</text>
        <view v-if="t.key === 'course' && !plan21Hidden && courseBadge > 0" class="tbadge">{{ courseBadge }}</view>
      </view>
    </view>
  </view>
</template>

<script>
import { pickMasterQ, avatarOf } from '../../data/masters.js';
import { RANKS } from '../../data/ranks.js';
import { prog as progProg, repTotal, rankOf, nextRank, lessonDoneN, dutyStat, dutyDailyLeft, dutyDailyCap, incenseStat, incenseTake } from '../../store/progress.js';
// 官声消耗点：香火续炷（纯配额，见 logic/incense-pay.js）
import { INCENSE_MAX, INCENSE_TOTAL } from '../../logic/incense-pay.js';
import { examList } from '../../logic/exam.js';
import { unlocked as dutyUnlocked } from '../../logic/duty.js';
import { getChart, getProfile, setProfile } from '../../store/session.js';
import { pillarsStr } from '../../logic/chart-from-lunar.js';
import { godOf, godImgOf, guaxiangOf, godStageOf, lightIncense } from '../../logic/chart-view.js';
import { consumeGodFx } from '../../store/godfx.js';
import { peekPendingTab } from '../../store/navtab.js';
import { courseOf } from '../../data/courses.js';
import { C_LIUREN } from '../../data/course-ids.js';
import { progOf } from '../../logic/lesson.js';
import { slotCount, loadSlots, removeAt, profileKey, displayName, promoteToMain, nextSlotPrice, nextSlotNo, buySlot } from '../../store/archives.js';
import { solarTst, courseList } from '../../logic/course-clock.js';
import { courseLng, todayRec, noteState } from '../../store/course.js';
import { planProgress } from '../../store/plan21.js';
import { yaoshiStat, suggestOf } from '../../logic/yaoshi.js';
import { getCloud, cloudOK, cloudSession, maskEmail } from '../../store/cloud.js';
import { pushAll, pullAll, autoSync, syncState, pendingPush } from '../../store/sync.js';
import plan21Pane from '../../components/plan21-pane/plan21-pane.vue';
import { HEPAN_LABEL, ZHENJIE_LABEL, HELP_GUANXIANG_LINE, KE_LABEL_XIAO, KE_LABEL_MAQIAN, KE_LABEL_DA, PLAN21_HIDDEN, ZIWEI_TAB } from '../../data/copy-mode.js';
// 付费墙（沙盒）：H5 端拦截会员专属路径，小程序端 isMember 恒 true 不拦
import { isMember, needMember } from '../../store/membership.js';
import paywall from '../../components/paywall/paywall.vue';

// 六壬入口：小程序端整块剔除（template 里已用 ifdef H5 整块切，
// 故此处不再留 showKe 开关——留着只会让恒 false 的字段变成噪音）。
//
// ⚠️ 血的教训（2026-10-04）：JS 注释里千万别抄「井号 ifdef H5」那一串指令字样。
//    条件编译预处理是全文扫的，注释里的指令会被当真，然后永远等不到配对的 endif，
//    报「#ifdef/#ifndef 缺少配对的 #endif」——而报错行号指的还是八竿子打不着的 import 行。

/* 香火续炷：只在 H5 开。
 * ⚠️ 小程序端绝不能开——神像 + 香火 + 花官声＝「付费供奉」形态，
 *    微信对宗教类目极严，这一项本就挂在《小程序推送清单》的未闭合风险里。
 *    小程序端维持「每日三炷免费香」的传统文化形态，一处不改。 */
let canPayIncense = false;
// #ifdef H5
canPayIncense = true;
// #endif

export default {
  components: { plan21Pane },
  data() {
    return {
      master: { name: '李淳风' },
      quote: { text: '', src: '', bai: '' },
      avatar: '',
      rep: 0,
      rank: RANKS[0],
      next: RANKS[1],
      needNext: 1,
      rankPct: 0,
      doneN: 0,
      lrN: 0,       // 六壬已通课数
      lrTotal: 12,  // 六壬总课数（由课程表自动带出）
      lessonPct: 0,
      hasChart: false,
      pillars: '',
      level: '',
      yong: '',
      god: { name: '', sub: '' },
      godImg: '',
      // 小程序端本命神卡顶上的卦印（十二消息卦爻线），H5/App 不用
      gua: { name: '', lines: [] },
      // 灵泉浇灌本命神：卦象位 / 神像位待播放动画状态（由日课页打完课写入，切回观象时消费）
      godFx: { on: false, add: 0, stageUp: false, stageName: '', react: '' },
      // 灵泉 & 本命神成长阶（灵泉累积推进，神随灵泉而长）
      spring: 0,
      godStage: { i: 0, name: '一缕灵光', nextName: '灵芽破土', nextAt: 8, pct: 0, maxed: false },
      incenseN: 0,
      incenseState: { date: '', n: 0 },
      // 香火续炷（仅 H5 生效）：能否续 / 一天总共几炷可点
      canPayIncense: canPayIncense,
      incShow: canPayIncense ? INCENSE_TOTAL : INCENSE_MAX,
      // 存档阁加格：下一格价钱与编号（买满则 done）
      slotBuy: { price: 0, no: 0, done: false },
      // 云同步：账号与上次同步时间（未登录为空）
      cloudOn: false,
      cloudEmail: '',
      cloudLast: 0,
      cloudBusy: false,
      // 书院目录三行字：考选进度 / 值房门禁与战绩
      examLine: '每章一考 · 二十题混合，答对十六题算过',
      dutyLine: '司礼监当差 · 每天数次，每次十题，全对记功得官声',
      dutyBest: 0,
      yaoshiDone: 0,
      yaoshiLine: '五行养生 · 按你的五行提醒先看哪两格',
      cur: 'ming',
      // 二十一日入口暂收开关（2026-11-16 主人拍板，见 data/copy-mode.js）；翻 false 即恢复底部格与面板
      plan21Hidden: PLAN21_HIDDEN,
      // 六壬三件套的抬头：小程序端整块已剔除，这里只是让 H5 端有值可绑
      keXiaoLabel: KE_LABEL_XIAO,
      maqianLabel: KE_LABEL_MAQIAN,
      keDaLabel: KE_LABEL_DA,
      bootErr: null,
      /** 添加到桌面引导（仅 H5）：是否显示 / 能否一键安装 / 引导文案（按浏览器环境分流） */
      athShow: false,
      athCanInstall: false,
      athTip: '点右边按钮，一键装到桌面',
      /** iOS 且非 Safari（微信等 App 内嵌）：菜单里未必有「用 Safari 打开」，给拷网址这条路 */
      athInApp: false,
      slots: [],
      usedN: 0,
      /** 存档阁总格数（全员统一，付费会员体系已移除） */
      slotN: 5,
      /** 当前命籍（已排未存盘）：true 时在存档阁顶部亮一张卡，保证命籍永远有入口 */
      curChart: null,
      /** 底部「二十一日」tab 的待办角标：今天还差几件（0 则不显示） */
      courseBadge: 0,
      tabs: [
        { key: 'ming', icon: '📜', name: '命籍' },
        { key: 'guan', icon: '☯️', name: '观象' },
        // 二十一日居中：它是唯一「每天都要来」的入口，且跳独立页，不当作第五个分区
        { key: 'course', icon: '📖', name: '二十一日' },
        { key: 'yuan', icon: '📚', name: '书院' },
        { key: 'she', icon: '⚙️', name: '设置' },
      ],
    };
  },
  onLoad() {
    // 添加到桌面引导挂这里而不是只挂 onShow：首屏直接 hash 访问子页时 onShow 不一定触发，
    // onLoad 一定会。放 refresh 前面，免得 refresh 出岔子把它带下去。
    this.initAth();
    this.refresh();
  },
  onBackPress(e) {
    // 2026-10-04 主人定：H5 顶部返回键一律「返回上一页」。二十一日（含旧日课）的
    // 计时浮层 / 知时帖不算一页 —— 返回键先关浮层回到列表，不把人退到输入生辰页。
    // 拦不到的场景（没有浮层）返回 undefined，走 uni 默认的 navigateBack。
    const p = this.$refs.plan21;
    if (p && p.backClose && p.backClose()) return true;
  },
  onShow() {
    // 先把全局错误捞上来显示（真机白屏排查），再刷数据
    try {
      const be = uni.getStorageSync('tdca_booterr') || null;
      this.bootErr = be && be.msg ? (be.msg + (be.stack ? ' @ ' + be.stack : '')) : null;
    } catch (e) {
      this.bootErr = null;
    }
    // 从开场页 / 各子页回来要重读档案与进度
    this.refresh();
    // 二十一日面板同刷：从问师父 / 学本事回来，学习格要拿足迹账自动对账记上。
    // ⚠️ 面板自己只在 active 翻转时刷（watch），tab 一直停在 course 时 onShow 不会带动它
    //    —— 2026-10-04 主人实测踩过：问完师父回来不记上，刷新页面才记。course.vue 独立页
    //    已转发（onShow → $refs.cp.refresh），这里补上 home 内嵌实例的同一转发。
    const p21 = this.$refs.plan21;
    if (p21 && p21.refresh) p21.refresh();
    this.checkGodFx();
    // 日课页（2026-09-29 起也带五宫格）点 Tab 回来：落到它要的分区
    const wantTab = peekPendingTab();
    if (wantTab && wantTab !== 'course') {
      this.cur = wantTab;
      if (wantTab === 'guan') this.checkGodFx();
    }
    this.initAth();
  },
  computed: {
    /* 底部导航：二十一日暂收时滤掉那一格，原 tabs 数组一字不动、flex:1 自动铺满四格 */
    shownTabs() {
      // 二十一日暂收时，中间格不空着——由紫微斗数顶上（2026-12-02 主人拍板）。
      // 原 tabs 数组一字不动、顺序仍五格、flex:1 自动铺满；翻 false 即恢复二十一日。
      if (!this.plan21Hidden) return this.tabs;
      return this.tabs.map((t) => (t.key === 'course' ? { key: 'ziwei', icon: '✧', name: ZIWEI_TAB } : t));
    },
    /* 合盘 / 本命真解的入口名：H5 用原名，小程序端走中性词（见 data/copy-mode.js） */
    hepanLabel() {
      return HEPAN_LABEL;
    },
    zhenjieLabel() {
      return ZHENJIE_LABEL;
    },
    fxClass() {
      if (!this.godFx.on) return '';
      return this.godFx.stageUp ? 'fx-stage' : 'fx-spring';
    },
    cloudSupported() {
      return cloudOK();
    },
    cloudTip() {
      if (!cloudOK()) return '小程序端待开通 · 请在网页端登录';
      if (!this.cloudOn) return '未登录 · 点此用邮箱登录（本机数据不丢）';
      const pn = pendingPush().length;
      const tail = pn ? ' · ' + pn + ' 项待备份' : '';
      return (this.cloudEmail || '已登录') + ' · 上次同步 ' + this.cloudLastText + tail;
    },
    cloudLastText() {
      if (!this.cloudLast) return '尚未同步';
      const d = new Date(this.cloudLast);
      const p = (x) => (x < 10 ? '0' + x : '' + x);
      return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes());
    },
  },
  methods: {
    refresh() {
      const q = pickMasterQ();
      this.master = { name: q[0] };
      this.quote = { text: q[1], src: q[2] || '', bai: q[3] || '' };
      this.avatar = avatarOf(q[0]);

      const rep = repTotal();
      this.rep = rep;
      this.rank = rankOf(rep);
      this.next = nextRank(rep);
      this.needNext = Math.max(1, this.next.need - rep);
      this.rankPct = Math.min(100, Math.round((rep / Math.max(1, this.next.need)) * 100));

      this.doneN = lessonDoneN();
      this.lessonPct = Math.min(100, Math.round((this.doneN / 36) * 100));
      // 第二门课（六壬）的进度：只在这行状态字里带一笔，八字侧的所有统计一字不动
      this.lrN = Object.keys(progOf(progProg(), C_LIUREN)).length;
      this.lrTotal = courseOf(C_LIUREN).curriculum.length;

      // ⑥ 书院目录下两行的状态字：考选进度 / 值房战绩与门禁
      const p6 = progProg();
      const exs = examList(p6.lesson, p6.exams);
      const openN = exs.filter((x) => x.open).length;
      const passN = exs.filter((x) => x.passed).length;
      this.examLine = openN
        ? '三章课考关底 · 已开 ' + openN + ' 场，已及第 ' + passN + ' 场'
        : '每章一个关底 · 二十题混合，答对十六题算过';
      try {
        const d = dutyStat() || {};
        this.dutyBest = d.best || 0;
        this.dutyLine = dutyUnlocked(p6.lesson)
          ? ('今日还可当值 ' + dutyDailyLeft() + '/' + dutyDailyCap() + ' 次')
          : '出师试过了，方可轮值当差';
      } catch (e6) {
        this.dutyBest = 0;
        this.dutyLine = '出师试过了，值房才准你当班';
      }
      // 药石堂：已读几格 + 按命籍建议先看哪两行（盘只决定顺序，文案通用）
      try {
        const ys = yaoshiStat() || {};
        this.yaoshiDone = ys.done || 0;
        const sg = suggestOf(getChart() || {}) || [];
        this.yaoshiLine = sg.length
          ? ('五行养生 · 建议你先看 ' + sg.join('、') + ' 两格')
          : '五行养生 · 按你的五行提醒先看哪两格';
      } catch (e6b) {
        this.yaoshiDone = 0;
        this.yaoshiLine = '五行养生 · 按你的五行提醒先看哪两格';
      }

      // ① 关键渲染数据先行：存档格。后面本命神/香火若出任何意外，
      //    也不许连累命籍 tab 的格位渲染（真机 2026-09-27 教训：新引用挂了，
      //    refresh 半路断掉，存档阁整页空白）。
      // 存档阁为手动存盘（命籍页「存盘」按钮），这里只读不写
      this.slotN = slotCount();
      // 加格入口：价钱/编号（官声买格，买满 price=0 且 done=true）
      this.slotBuy = { price: nextSlotPrice() || 0, no: nextSlotNo(), done: !nextSlotPrice() };
      this.slots = loadSlots().map((s) => {
        if (!s || !s.profile || !s.profile.chart) return null;
        let info = '';
        try {
          const c = s.profile.chart;
          const lv = c.strength && c.strength.level ? ' · ' + c.strength.level : '';
          const yg = c.yong && c.yong.yongWx ? ' · 用神' + c.yong.yongWx : '';
          info = pillarsStr(c) + lv + yg;
        } catch (e) {
          info = '命籍摘要待载入';
        }
        // 名字实时取：顶层名 > 盘内名 > 存档固化名 > 「监生」——改名后不重新存档也跟名
        let nm = '';
        try {
          nm = (s.profile && (s.profile.name || (s.profile.chart && s.profile.chart.name))) || s.name || '';
        } catch (e2) {
          nm = s.name || '';
        }
        return { name: String(nm).trim() || '监生', info, profile: s.profile };
      });
      this.usedN = this.slots.filter(Boolean).length;

      // ③ 当前命籍哨兵：排了盘但还没存进阁的，在顶部亮卡，保证永远有入口。
      //    （2026-09-28 教训：入监后直接跳府邸，存档阁五格全空，命籍像凭空消失）
      try {
        const p = getProfile();
        const c = p && p.chart ? p.chart : null;
        if (!c) {
          this.curChart = null;
        } else {
          const pk = profileKey(p);
          const inSlot = this.slots.some((s) => s && s.profile && profileKey(s.profile) === pk);
          if (inSlot) {
            this.curChart = null;
          } else {
            let info = '';
            try {
              const lv = c.strength && c.strength.level ? ' · ' + c.strength.level : '';
              const yg = c.yong && c.yong.yongWx ? ' · 用神' + c.yong.yongWx : '';
              info = pillarsStr(c) + lv + yg;
            } catch (e2) {
              info = '命籍摘要待载入';
            }
            // 名字取档案顶层（displayName：顶层名 > 盘内名 > 监生）——
            // 盘结构升级重排后 chart.name 会丢，只看盘内名会错显「监生」
            this.curChart = { name: displayName(p), info };
          }
        }
      } catch (e3) {
        this.curChart = null; // 哨兵坏了不拦存档阁
      }

      // ② 本命神卡 + 每日三炷香：整体安全壳，坏了只降级本卡，不上抛
      //    本命神随「主位」（存档阁第 1 格）走——主位一换，神跟着换（2026-09-28 主人拍板）。
      //    主位为空时退回当前命籍，不会没得看。
      let chart = getChart();
      try {
        const main = this.slots[0];
        if (main && main.profile && main.profile.chart) chart = main.profile.chart;
      } catch (e0) { /* 取不到主位就用当前命籍 */ }
      if (chart) {
        this.hasChart = true;
        try {
          this.pillars = pillarsStr(chart);
          this.level = chart.strength ? chart.strength.level : '';
          this.yong = chart.yong ? chart.yong.yongWx : '';
        } catch (e) { /* 摘要算不出就空着 */ }
        try {
          // 封号 + 神像（图未到位时路径 404，@error 自动落回占位框）+ 卦印（小程序端）
          this.god = godOf(chart);
          this.godImg = godImgOf(chart);
          this.gua = guaxiangOf(chart);
          // 灵泉与成长阶：打完课攒的灵泉，喂给本命神推进成长
          this.spring = noteState().spring;
          this.godStage = godStageOf(this.spring);
          // 今日香火：跨天自动归零。total = 免费那几炷 + 用官声续的几炷
          this.incenseState = incenseStat(this.todayStr());
          this.incenseN = this.incenseState.total;
        } catch (e) {
          // 旧编译块缺新导出时走到这里：本命神卡降级，命籍照常
          this.god = { name: '', sub: '' };
          this.godImg = '';
          this.gua = { name: '', lines: [] };
          this.spring = 0;
          this.godStage = godStageOf(0);
          this.incenseState = { date: '', n: 0 };
          this.incenseN = 0;
        }
      } else {
        this.hasChart = false;
        this.god = { name: '', sub: '' };
        this.godImg = '';
        this.gua = { name: '', lines: [] };
        this.spring = 0;
        this.godStage = godStageOf(0);
        this.incenseState = { date: '', n: 0 };
        this.incenseN = 0;
      }

      // ④ 底部「二十一日」角标：今天还差几件（今天这一格记上了就不显示，不打扰）。
      //    顶端两张卡已撤（2026-09-29 主人拍板：有 Tab 就不要顶端卡），只留角标这一份提醒。
      try {
        const p = planProgress();
        this.courseBadge = p.canPlay ? Math.max(1, 2 - (Number(p.todayN) || 0)) : 0;
      } catch (e4) {
        this.courseBadge = 0;
      }

      // ⑤ 云同步状态：登录态与上次同步时间（登录后顺带自动同步一次）
      this.refreshCloud();
    },
    goDuty() {
      // 出师之前不许当班（测试期 ALL_OPEN 会放行）
      if (!dutyUnlocked(progProg().lesson)) {
        uni.showToast({ title: '出师试过了，值房才准你当班', icon: 'none', duration: 2000 });
        return;
      }
      this.go('/pkg-school/pages/duty/duty');
    },
    // 2026-09-29：日课收进府邸第五分区，五格同一种展现方式——瞬时切换，不再 navigateTo 左右转场
    switchTab(key) {
      if (key === 'course') {
        this.cur = 'course';
        return;
      }
      // 紫微占中间格：跳独立排盘页（免费开放，不进付费墙）
      if (key === 'ziwei') {
        this.go('/pkg-tool/pages/ziwei/ziwei');
        return;
      }
      this.cur = key;
      // 切到观象时，若日课页刚打完课写进了待播放动画，就播一下
      if (key === 'guan') this.checkGodFx();
    },
    /** 消费日课页写来的「灵泉浇灌」动画：在本命神卡的卦象位 / 神像位播放 */
    checkGodFx() {
      let f = null;
      try { f = consumeGodFx(); } catch (e) { f = null; }
      if (!f) return;
      this.godFx = {
        on: true,
        add: Number(f.add) || 0,
        stageUp: !!f.stageUp,
        stageName: f.stageName || '',
        react: f.react || '',
      };
      clearTimeout(this._gfxT);
      this._gfxT = setTimeout(() => { this.godFx.on = false; }, f.stageUp ? 2600 : 1800);
    },
    /** 清掉全局错误条（看完了/已处理） */
    clearBootErr() {
      try {
        uni.removeStorageSync('tdca_booterr');
      } catch (e) { /* 存储坏了也不拦 */ }
      this.bootErr = null;
    },

    /**
     * 添加到桌面引导（仅 H5，小程序端整段被条件编译剔除）。
     * 两条路径完全不同：
     *   iOS Safari —— 从不派发 beforeinstallprompt，也没有任何自动提示，
     *                 只能图文引导用户手动「分享 → 添加到主屏幕」，所以直接显示；
     *   安卓/桌面 Chrome —— 会派发 beforeinstallprompt，抓住它存起来，
     *                 点按钮时 prompt() 就能弹出系统安装框（不抓就等于放弃一键安装）。
     * 已装成独立应用（standalone）或用户关过一次，都不再打扰。
     */
    initAth() {
      // #ifdef H5
      try {
        if (uni.getStorageSync('tdca_ath_closed')) return;
        const standalone =
          (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
          window.navigator.standalone === true;
        if (standalone) return;
        const ua = navigator.userAgent || '';
        const ios =
          /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        if (ios) {
          // iOS 也要分家：Safari 底部才有「分享」键；微信等 App 内嵌浏览器没有底栏，
          // 得先从右上「⋯」用 Safari 打开（2026-10-04 主人实测：内嵌浏览器里找不到「分享」）。
          const inApp = /MicroMessenger|QQ\/|Weibo|FxiOS|EdgiOS|GSA|DingTalk|Alipay|baiduboxapp|QBWebView/i.test(ua)
            || !/Safari\//i.test(ua);
          this.athInApp = inApp;
          this.athTip = inApp
            ? '点「拷网址」，粘到 Safari 里打开，再点 Safari 底部「分享」→「添加到主屏幕」'
            : '点底部「分享」→「添加到主屏幕」';
          this.athShow = true;
          return;
        }
        this.athTip = '点右边按钮，一键装到桌面';
        if (this._athLis) return; // 监听只挂一次，onShow 会反复进
        this._athLis = true;
        window.addEventListener('beforeinstallprompt', (e) => {
          e.preventDefault();
          this.athEvt = e; // 事件对象不进 data：避免 Vue 把它响应式化
          this.athCanInstall = true;
          this.athShow = true;
        });
      } catch (e) { /* 引导拿不到不影响任何功能 */ }
      // #endif
    },

    /** 一键安装（安卓/桌面 Chrome）：调起系统安装框，装完自动收起引导条 */
    async doInstall() {
      // #ifdef H5
      const e = this.athEvt;
      if (!e) return;
      this.athEvt = null;
      try {
        e.prompt();
        const choice = await e.userChoice;
        if (choice && choice.outcome === 'accepted') this.athShow = false;
      } catch (err) { /* 用户忽略或浏览器不支持：静默 */ }
      // #endif
    },

    /** 拷网址：iOS 内嵌浏览器装不了桌面图标，先给条走出去的路 */
    copyUrl() {
      // #ifdef H5
      const u = window.location.href;
      try {
        // 优先标准剪贴板接口；老一点的 iOS WebView 没有，退到 execCommand（旧浏览器只认它）
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u);
        else {
          const el = document.createElement('textarea');
          el.value = u;
          el.setAttribute('readonly', 'readonly');
          el.style.position = 'fixed';
          el.style.opacity = '0';
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          document.body.removeChild(el);
        }
        uni.showToast({ title: '网址已拷走，粘到 Safari 里打开', icon: 'none', duration: 2600 });
      } catch (e) {
        uni.showToast({ title: '拷不走，请手抄地址栏里的网址', icon: 'none', duration: 2600 });
      }
      // #endif
    },
    /** 关掉引导条：记一笔，之后不再出现（不反复打扰） */
    closeAth() {
      try {
        uni.setStorageSync('tdca_ath_closed', 1);
      } catch (e) { /* 存不下就这次不显示也行 */ }
      this.athShow = false;
    },

    go(url) {
      // 付费墙（沙盒）：仅 H5 端拦截会员专属路径；小程序端 isMember 恒 true，needMember 不会被触发
      // #ifdef H5
      if (needMember(url) && !isMember()) {
        this.$refs.pw.open('该内容为会员专属，开通历象会员后解锁全部课程与进阶研习');
        return;
      }
      // #endif
      uni.navigateTo({ url });
    },
    /** 模板用：该路径是否会员专属且当前未开通（用于在卡片上显示锁标） */
    locked(url) {
      return needMember(url) && !this.mem;
    },
    /** 付费墙开通成功的回调：刷新会员态，锁标立即消失 */
    onMembered() {
      this.mem = isMember();
    },
    /** 点存档格：有档还原档案进命籍页，空位去录入生辰 */
    openSlot(i) {
      const s = this.slots[i];
      if (s && s.profile && s.profile.chart) {
        setProfile(s.profile);
        uni.navigateTo({ url: '/pages/chart/chart' });
      } else {
        uni.reLaunch({ url: '/pages/title/title' });
      }
    },
    /** 点「当前命籍」卡：直接进命籍页（那里有存盘按钮） */
    openCur() {
      uni.navigateTo({ url: '/pages/chart/chart' });
    },
    /** 设为主位：与主位对调，并把当前命籍切过去（本命神、观象各卡随之更新） */
    setMain(i) {
      const s = this.slots[i];
      if (!s) return;
      uni.showModal({
        title: '设为主位？',
        content: '「' + (s.name || '监生') + '」挪上主位，原主位换到第 ' + (i + 1) + ' 格。本命神随之换成这一位。',
        confirmText: '设为主位',
        confirmColor: '#b4552d',
        success: (r) => {
          if (!r.confirm) return;
          try {
            promoteToMain(i);
            // 当前档案跟着换，保证本命神之外的模块（观象各卡）也以主位为准
            const after = loadSlots();
            if (after[0] && after[0].profile) setProfile(after[0].profile);
          } catch (e) { /* 换主位失败不拦渲染 */ }
          this.refresh();
          uni.showToast({ title: '已设为主位', icon: 'none' });
        },
      });
    },
    /** 销去这一格（点「销档」或长按卷宗都走这里；输错了可以删掉重录） */
    delSlot(i) {
      const s = this.slots[i];
      if (!s) return;
      uni.showModal({
        title: '销去这一格？',
        content: '「' + (s.name || '监生') + '」的命籍销去后不可找回，销去后可重新录入。'
          + (i === 0 ? '这是主位，销去后主位空出，可把别的格挪上来。' : ''),
        confirmText: '销去',
        confirmColor: '#b4552d',
        success: (r) => {
          if (!r.confirm) return;
          try {
            removeAt(i);
          } catch (e) { /* 销档失败不拦渲染 */ }
          this.refresh();
          uni.showToast({ title: '已销去第 ' + (i + 1) + ' 格', icon: 'none' });
        },
      });
    },
    toShifu() {
      uni.navigateTo({ url: '/pkg-school/pages/shifu/shifu' });
    },
    /** 观象 · 本命神：没档先去录入生辰 */
    goGod() {
      uni.showToast({ title: '先录入生辰，唤醒本命神', icon: 'none' });
      setTimeout(() => {
        uni.reLaunch({ url: '/pages/title/title' });
      }, 600);
    },
    /** 本地日期串（香火按自然日归零） */
    todayStr() {
      const d = new Date();
      const pad = (x) => (x < 10 ? '0' + x : '' + x);
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    },
    /**
     * 敬香：每日免费三炷照旧；三炷之后**仅 H5** 可问一句要不要以官声续一炷。
     * ⚠️ 免费那三炷一律走 chart-view 的 lightIncense（老行为，verify-incense 守着 lit=false），
     *    续炷走 store 的 incenseTake，两条路互不相干，小程序端压根不进第二条。
     */
    lightIncense() {
      const d = this.todayStr();
      try {
        // ① 免费三炷（小程序端一生只走这一条，与改前完全一致）
        if (!this.canPayIncense || (this.incenseState && this.incenseState.n < INCENSE_MAX)) {
          const r = lightIncense(this.incenseState, d);
          this.incenseState = r.state;
          this.incenseN = r.state.n;
          if (r.lit) {
            try {
              uni.setStorageSync('tdca_incense', r.state);
            } catch (e) { /* 存不上只影响今日计数，不拦互动 */ }
          }
          uni.showToast({ title: r.word, icon: 'none' });
          return;
        }
        // ② 三炷已满：先探路，看今天还续不续得动、要多少官声
        const probe = incenseTake(false);
        if (probe.full) {
          uni.showToast({ title: probe.word || '今日香火已上满，明日再来', icon: 'none' });
          return;
        }
        if (!probe.need) { this.applyIncense(probe); return; }
        // ③ 要花官声：先问一句，主人点头才动账
        uni.showModal({
          title: '再 敬 一 炷',
          content: '今日三炷已满。以 ' + probe.cost + ' 官声再敬一炷？',
          confirmText: '敬',
          cancelText: '算了',
          success: (res) => { if (res.confirm) this.payIncense(); },
        });
      } catch (e) {
        uni.showToast({ title: '香火这次没点上，重进再试试', icon: 'none' });
      }
    },
    /** 真付账：官声不够时 incenseTake 一分不动，只回来一句话 */
    payIncense() {
      try {
        this.applyIncense(incenseTake(true));
      } catch (e) {
        uni.showToast({ title: '香火这次没点上，重进再试试', icon: 'none' });
      }
    },
    /** 把香火结果写回界面：n 是免费那几炷，total 是免费 + 续的 */
    applyIncense(r) {
      const st = r.stat || incenseStat();
      this.incenseState = st;
      this.incenseN = st.total;
      if (r.paid > 0) {
        // 扣了官声：身份行与段位条的数字要跟手，不然页面上的声望是旧数
        const rep = repTotal();
        this.rep = rep;
        this.rank = rankOf(rep);
        this.next = nextRank(rep);
        this.needNext = Math.max(1, this.next.need - rep);
        this.rankPct = Math.min(100, Math.round((rep / Math.max(1, this.next.need)) * 100));
      }
      if (r.word) uni.showToast({ title: r.word, icon: 'none' });
      else if (r.full) uni.showToast({ title: '今日香火已上满，明日再来', icon: 'none' });
      else if (r.lack > 0) uni.showToast({ title: '官声还差 ' + r.lack + '，去入室修习、课考关底、轮值当差挣了再来', icon: 'none' });
    },
    /** 存档阁加一格：官声换格位，先问后付；买满自动收口 */
    buySlot() {
      try {
        const probe = buySlot(false);
        if (probe.done) { uni.showToast({ title: probe.word, icon: 'none' }); return; }
        uni.showModal({
          title: '加 一 格',
          content: '以 ' + probe.price + ' 官声开启第 ' + probe.no + ' 格？',
          confirmText: '开',
          cancelText: '算了',
          success: (res) => {
            if (!res.confirm) return;
            const r = buySlot(true);
            if (r.ok) this.refresh();
            uni.showToast({ title: r.word || (r.lack > 0 ? '官声还差 ' + r.lack : '这回没开成'), icon: 'none' });
          },
        });
      } catch (e) {
        uni.showToast({ title: '这回没开成，重进再试试', icon: 'none' });
      }
    },
    soon(name) {
      uni.showToast({ title: name + ' · 即将上线', icon: 'none' });
    },
    /* ---------- 云同步（跨设备接续） ---------- */
    refreshCloud() {
      if (!cloudOK()) { this.cloudOn = false; return; }
      cloudSession().then((s) => {
        this.cloudOn = !!s;
        if (s && s.user) this.cloudEmail = maskEmail(s.user.email || '');
        const st = syncState();
        this.cloudLast = st.lastSync || 0;
        // 登录后自动走一遍：先恢复（换设备），再补传本机新数据
        if (this.cloudOn && !this._autoSynced) {
          this._autoSynced = true;
          autoSync().then((r) => {
            const st2 = syncState();
            this.cloudLast = st2.lastSync || 0;
            if (r && ((r.pulled && r.pulled.length) || (r.pushed && r.pushed.length))) this.refresh();
            // 自动同步撞上双写冲突：只提示，绝不擅自取舍，交给主人点按钮决定
            if (r && r.conflict && r.conflict.length) {
              uni.showToast({ title: '有数据两边都改过，请到「云同步」手动选一份', icon: 'none', duration: 2600 });
            }
          }).catch(() => {});
        }
      }).catch(() => { this.cloudOn = false; });
    },
    goCloud() {
      if (!cloudOK()) {
        uni.showToast({ title: '小程序端云同步待开通', icon: 'none' });
        return;
      }
      if (this.cloudOn) { this.doBackup(); return; }
      uni.navigateTo({ url: '/pages/login/login' });
    },
    async doBackup() {
      if (this.cloudBusy) return;
      this.cloudBusy = true;
      uni.showLoading({ title: '备份中' });
      try {
        const r = await pushAll(true, false);
        uni.hideLoading();
        if (r.needLogin) { uni.navigateTo({ url: '/pages/login/login' }); return; }
        if (r.conflict && r.conflict.length) { this.askConflict('push', r); return; }
        uni.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none', duration: 2200 });
        const st = syncState();
        this.cloudLast = st.lastSync || 0;
      } catch (e) {
        uni.hideLoading();
        uni.showToast({ title: '备份没做成，本机数据照常在', icon: 'none' });
      } finally { this.cloudBusy = false; }
    },
    // 双写冲突：不替主人做主 —— 让主人选「用本机覆盖云端」还是「改用云端」
    askConflict(mode, r) {
      const what = r.detail || '';
      uni.showModal({
        title: mode === 'push' ? '云端有更新的备份' : '本机也有未备份的改动',
        content: '涉及：' + what + '。\n' + (mode === 'push'
          ? '点「继续」用本机覆盖云端；点「取消」后可用「从云端恢复」改拿云端版本。'
          : '点「继续」用云端覆盖本机；点「取消」后可用「立即备份」改传本机版本。'),
        confirmText: mode === 'push' ? '用本机覆盖' : '用云端覆盖',
        cancelText: '取消',
        success: async (res) => {
          if (!res.confirm) return;
          this.cloudBusy = true;
          uni.showLoading({ title: mode === 'push' ? '备份中' : '恢复中' });
          try {
            const r2 = mode === 'push' ? await pushAll(true, true) : await pullAll(true, true);
            uni.hideLoading();
            uni.showToast({ title: r2.msg, icon: r2.ok ? 'success' : 'none', duration: 2200 });
            if (r2.ok) this.refresh();
          } catch (e) {
            uni.hideLoading();
            uni.showToast({ title: '这步没做成，数据照常在', icon: 'none' });
          } finally {
            this.cloudBusy = false;
            const st = syncState();
            this.cloudLast = st.lastSync || 0;
          }
        },
      });
    },
    doRestore() {
      if (this.cloudBusy) return;
      uni.showModal({
        title: '从云端恢复',
        content: '会用云端的备份覆盖本机同名数据（以最后修改时间为准）。确定吗？',
        success: async (r) => {
          if (!r.confirm) return;
          this.cloudBusy = true;
          uni.showLoading({ title: '恢复中' });
          try {
            const res = await pullAll(true, false);
            uni.hideLoading();
            if (res.conflict && res.conflict.length) { this.askConflict('pull', res); return; }
            uni.showToast({ title: res.msg, icon: res.ok ? 'success' : 'none', duration: 2200 });
            if (res.ok) this.refresh();
          } catch (e) {
            uni.hideLoading();
            uni.showToast({ title: '恢复没做成，本机数据照常在', icon: 'none' });
          } finally { this.cloudBusy = false; }
        },
      });
    },
    doLogout() {
      uni.showModal({
        title: '退出登录',
        content: '退出后本机数据仍保留，只是不再自动同步。',
        success: async (r) => {
          if (!r.confirm) return;
          try {
            const c = getCloud();
            if (c) await c.auth.signOut();
          } catch (e) { /* 退出失败也按已退出处理 UI */ }
          this.cloudOn = false;
          this.cloudEmail = '';
          this._autoSynced = false;
          uni.showToast({ title: '已退出登录', icon: 'none' });
        },
      });
    },
    goHelp() {
      uni.showModal({
        title: '使用帮助',
        content: '① 入监录入生辰，直接看你的命籍；点「存盘」收进存档阁（共五格）；\n② 命籍页看存档阁，点档案进个人命籍，长按卷宗可销去重录；\n③ 书院入室修习：八字三十六课、六壬十二课，从认字到断盘；\n④ 学满可下山，领一纸《下山文牒》；\n'
          + HELP_GUANXIANG_LINE
          + '\n\n注意：档案只存在本机——删除小程序、清理缓存会把档案一并清空，需重新录入。\n\n命理为传统文化研习，所有结果仅供参考，不能替代现实判断。',
        showCancel: false,
      });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 170rpx; }
.signalbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20rpx; flex-wrap: wrap; }
/* 真机错误可视条 */
.booterr { background: #fbecec; border: 1rpx solid #d8a0a0; border-radius: 12rpx; padding: 14rpx 18rpx; margin-bottom: 20rpx; display: flex; align-items: flex-start; }
.booterr-t { flex: 1; font-size: 20rpx; color: #8a3a3a; line-height: 1.6; word-break: break-all; }
.booterr-x { flex-shrink: 0; font-size: 19rpx; color: #b4552d; margin-left: 12rpx; padding-top: 2rpx; }

/* 当前命籍全局入口条（2026-10-02 主人：新盘入监后在主位上面要有一个入口）：
   门面正下方常驻，暖纸底一眼可辨；存盘或同人入阁后随 curChart 熄掉 */
.newpan { display: flex; align-items: center; background: #fdf3df; border: 1rpx solid #dcb26e;
  border-radius: 12rpx; padding: 16rpx 18rpx; margin-bottom: 20rpx; }
.np-ic { font-size: 36rpx; margin-right: 14rpx; flex-shrink: 0; }
.np-body { flex: 1; min-width: 0; }
.np-t { display: block; font-size: 25rpx; font-weight: 600; color: #8a4a26; }
.np-s { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 4rpx; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np-go { flex-shrink: 0; font-size: 21rpx; color: #a4561c; margin-left: 12rpx; border-bottom: 1rpx dashed #a4561c; padding-bottom: 2rpx; }

/* 添加到桌面引导条（仅 H5）：素纸黄底 + 朱砂按钮，跟整体国风一致，不做浮层不挡内容。
   样式也要条件编译——模板/JS 的 #ifdef 管不到 <style>，不包起来小程序包会白扛这段 CSS */
/* #ifdef H5 */
.athbar { background: #fdf6e8; border: 1rpx solid #d9c9a8; border-radius: 12rpx; padding: 16rpx 18rpx; margin-bottom: 20rpx; display: flex; align-items: center; }
.ath-l { flex: 1; min-width: 0; }
.ath-t { display: block; font-size: 22rpx; color: #6b4a1f; font-weight: 600; margin-bottom: 6rpx; }
.ath-s { display: block; font-size: 19rpx; color: #8a7250; line-height: 1.5; }
.ath-r { flex-shrink: 0; margin-left: 14rpx; display: flex; align-items: center; }
.ath-btn { background: #95230b; color: #fff8ec; font-size: 19rpx; padding: 10rpx 20rpx; border-radius: 8rpx; }
.ath-x { font-size: 30rpx; color: #a08a63; margin-left: 16rpx; line-height: 1; }
/* #endif */
.sig { font-size: 22rpx; color: #8a7a5e; }
.who { display: flex; align-items: center; }
.av { width: 46rpx; height: 46rpx; border-radius: 50%; overflow: hidden; background: #e8dcc2; margin-right: 10rpx; }
.av-img { width: 46rpx; height: 46rpx; }
.whotxt { font-size: 22rpx; color: #7c7059; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 22rpx; }
.idtop { display: flex; align-items: center; }
.idav { width: 76rpx; height: 76rpx; line-height: 76rpx; text-align: center; border-radius: 50%; background: #8a4a26; color: #fff; font-size: 36rpx; margin-right: 18rpx; }
.idtitle { font-size: 34rpx; font-weight: 600; color: #4a3c28; letter-spacing: 2rpx; }
.idsub { font-size: 22rpx; color: #8a7a5e; margin-top: 4rpx; }
.slogan { font-size: 25rpx; color: #6b5f4a; margin-top: 18rpx; line-height: 1.8; }
.idmeta { font-size: 23rpx; color: #7c7059; margin-top: 14rpx; }
.idmeta .b { color: #8a4a26; font-weight: 600; }
.idpillar { font-size: 26rpx; color: #5c503e; margin-top: 10rpx; letter-spacing: 1rpx; }
.idpbar { margin-top: 12rpx; }
.pbt { font-size: 21rpx; color: #8a7a5e; }
.bar { height: 10rpx; background: #eee3cb; border-radius: 6rpx; margin-top: 6rpx; overflow: hidden; }
.fill { height: 10rpx; background: #b4552d; border-radius: 6rpx; }
.mrow { display: flex; align-items: center; }
.mavatar { width: 80rpx; height: 80rpx; border-radius: 50%; overflow: hidden; background: #f2e4cf; }
.av-img { width: 80rpx; height: 80rpx; }
.mname-row { margin-left: 16rpx; display: flex; align-items: center; flex-wrap: wrap; }
.pname { font-size: 30rpx; font-weight: 600; color: #b4552d; border-bottom: 1rpx dashed #b4552d; margin-right: 10rpx; }
.ptag { font-size: 20rpx; color: #fff; background: #8a4a26; padding: 4rpx 12rpx; border-radius: 20rpx; }
.tipc { font-size: 20rpx; color: #a5947a; margin-left: 10rpx; }
.bubble { background: #f7efdd; border-radius: 14rpx; padding: 18rpx; margin-top: 16rpx; }
.masterq { display: block; font-size: 26rpx; color: #5c503e; line-height: 1.8; }
.qsrc { display: block; font-size: 21rpx; color: #a5947a; margin-top: 8rpx; }
.qbai { display: block; font-size: 21rpx; color: #8a7a5e; margin-top: 4rpx; }

/* 分区内容 */
.tabpane { padding-top: 4rpx; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 16rpx; }

/* 命籍存档格 */
.capline { font-size: 21rpx; color: #a5947a; margin: 4rpx 4rpx 14rpx; letter-spacing: 1rpx; }
.filecard { display: flex; align-items: center; justify-content: space-between; }
.filecard.empty { opacity: 0.62; }
/* 销档 / 设为主位：贴在卷宗右下，与整卡点击分开（tap.stop 不冒泡） */
.fc-top { display: flex; align-items: center; flex: 1; min-width: 0; }
.fc-av { width: 84rpx; height: 84rpx; line-height: 84rpx; text-align: center; font-size: 40rpx; border-radius: 16rpx; background: #f3e3c8; margin-right: 20rpx; }
.fc-name { font-size: 30rpx; font-weight: 600; color: #4a3c28; }
.fc-sub { font-size: 22rpx; color: #7c7059; margin-top: 6rpx; line-height: 1.6; }
.fc-go { font-size: 24rpx; color: #8a4a26; flex-shrink: 0; margin-left: 16rpx; }
.fc-badge { display: inline-block; font-size: 19rpx; color: #fff; background: #b4552d; border-radius: 6rpx; padding: 2rpx 10rpx; margin-right: 10rpx; vertical-align: middle; font-weight: 500; }
/* 销档 / 设为主位：贴在卷宗右下，与整卡点击分开（tap.stop 不冒泡） */
.fc-acts { display: flex; gap: 12rpx; margin-left: 16rpx; flex-shrink: 0; }
.fc-act { font-size: 21rpx; color: #7c7059; border: 1rpx solid #d8c8a8; border-radius: 999rpx; padding: 6rpx 16rpx; background: #fdf8ec; }
.fc-act.main { color: #8a4a26; border-color: #d3ab7a; }

/* 存档阁 · 加格（官声换格位） */
.buycard { display: flex; align-items: center; justify-content: space-between;
  border: 1rpx dashed #c9a26a; background: #fdf6e4; }
.bc-l { flex: 1; min-width: 0; }
.bc-t { display: block; font-size: 28rpx; font-weight: 600; color: #8a4a26; }
.bc-s { display: block; font-size: 21rpx; color: #a5947a; margin-top: 6rpx; }
.bc-go { flex-shrink: 0; font-size: 24rpx; color: #8a4a26; margin-left: 16rpx; }
.capend { font-size: 20rpx; color: #a5947a; text-align: center; margin: 16rpx 4rpx 6rpx; letter-spacing: 1rpx; }

/* 通用工具卡 */
.tool { display: flex; align-items: center; }
.toolic { width: 72rpx; height: 72rpx; line-height: 72rpx; text-align: center; font-size: 36rpx; margin-right: 18rpx; flex-shrink: 0; }
.toolbody { flex: 1; }
.toolt { font-size: 28rpx; font-weight: 600; color: #4a3c28; }
.tools { font-size: 22rpx; color: #7c7059; margin-top: 6rpx; line-height: 1.6; }
.arrow { font-size: 30rpx; color: #b4552d; flex-shrink: 0; margin-left: 12rpx; }
.toolbadge { margin-left: 14rpx; font-size: 20rpx; color: #b4552d; border: 1rpx solid #e0c8a8; border-radius: 20rpx; padding: 2rpx 12rpx; }
.soon { opacity: 0.72; }
.soon-t { font-size: 22rpx; color: #a5947a; }
/* 云同步操作条 */
.syncbar { display: flex; gap: 14rpx; }
.sbbtn { flex: 1; text-align: center; padding: 16rpx 0; border-radius: 10rpx; background: #8a4a26; color: #f6ecd4; font-size: 24rpx; }
.sbbtn.ghost { background: #efe2c4; color: #8a4a26; }
.sbbtn.off { opacity: 0.6; }

/* 本命神卡（观象 · 神像位预留 + 每日三炷香） */
.godcard { text-align: left; }
.godsec { font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; text-align: center; }
.godrow { display: flex; align-items: center; }
.godframe { width: 200rpx; height: 272rpx; border-radius: 14rpx; background: #f3e8d2; border: 1rpx solid #ead9b8; overflow: hidden; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.godimg { width: 100%; height: 100%; }
.godholder { display: flex; flex-direction: column; align-items: center; }
.godhold-ic { font-size: 56rpx; color: #c9b48c; line-height: 1.2; }
.godhold-t { font-size: 20rpx; color: #a5947a; margin-top: 10rpx; }
/* 小程序端：神像位让给卦印（左右结构与 H5 一致——左卦印、右神名香火） */
/* #ifdef MP-WEIXIN */
.godinfo { margin-left: 20rpx; }
/* 卦印：占神像位。阳爻整线 · 阴爻断线，卦名落款在爻下，像一枚卦符牌 */
.guaseal { position: relative; width: 180rpx; height: 240rpx; border-radius: 14rpx;
  background: #f3e8d2; border: 1rpx solid #ead9b8; overflow: hidden; flex-shrink: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center; }
.guahalo { position: absolute; left: 14rpx; top: 14rpx; right: 14rpx; bottom: 14rpx; border-radius: 50%;
  background: radial-gradient(circle, #f6ecd4 0%, #efe0bd 62%, rgba(239, 224, 189, 0) 76%); }
.gualines { position: relative; }
.yline { display: flex; justify-content: center; margin-top: 12rpx; }
.yline:first-child { margin-top: 0; }
.yh { width: 60rpx; height: 13rpx; border-radius: 4rpx; background: #8a4a26; }
.yh.whole { width: 136rpx; }
.yline.yin .h2 { margin-left: 16rpx; }
.guaname { position: relative; font-size: 23rpx; color: #8a4a26; letter-spacing: 3rpx; margin-top: 14rpx; font-weight: 600; }
.guahold { position: relative; font-size: 52rpx; color: #c9b48c; }
/* #endif */
/* 信息列与神像垂直居中 + 整列水平居中（2026-10-01 主人指「整体偏左」，左贴图、中定轴、右文字取中） */
.godinfo { flex: 1; margin-left: 28rpx; min-width: 0; display: flex; flex-direction: column;
  justify-content: center; align-items: center; text-align: center; }
.godname { font-size: 32rpx; font-weight: 600; color: #8a4a26; letter-spacing: 2rpx; }
.godsub { font-size: 21rpx; color: #a5947a; margin-top: 6rpx; }
.incense { display: flex; align-items: center; justify-content: center; margin-top: 22rpx; }
.sticks { display: flex; align-items: flex-end; }
.stick { display: flex; flex-direction: column; align-items: center; margin-right: 18rpx; }
.flame { width: 14rpx; height: 14rpx; border-radius: 50%; background: #e6dcc4; margin-bottom: 4rpx; }
.stick.lit .flame { background: #e8842a; box-shadow: 0 0 10rpx #e8842a; }
.sbody { width: 8rpx; height: 52rpx; border-radius: 4rpx; background: #d8c9a6; }
.stick.lit .sbody { background: #8a4a26; }
/* 第 4–6 炷是用官声续的：香体描金，与免费三炷一眼分得开 */
.stick.gold .flame { background: #f0d089; }
.stick.gold.lit .flame { background: #f5c542; box-shadow: 0 0 12rpx #f5c542; }
.stick.gold.lit .sbody { background: linear-gradient(#c9a24a, #8a4a26); }
.lightbtn { margin-left: 12rpx; padding: 12rpx 36rpx; border-radius: 30rpx; background: #b4552d; color: #fff; font-size: 24rpx; letter-spacing: 2rpx; }
.lightbtn:active { opacity: 0.85; }
.inctip { font-size: 20rpx; color: #a5947a; margin-top: 12rpx; }
.inctip2 { color: #b4552d; }
.godempty { text-align: center; font-size: 27rpx; color: #8a4a26; padding: 26rpx 0 12rpx; border-bottom: none; }
.godcard .mini { text-align: center; margin-top: 14rpx; }
/* 灵泉 → 本命神成长（与 H5 共用，落 godinfo 内） */
.godgrow { margin-top: 16rpx; width: 100%; }
.ggrow { display: flex; align-items: baseline; justify-content: space-between; }
.gglabel { font-size: 23rpx; font-weight: 600; color: #8a4a26; letter-spacing: 1rpx; }
.ggspring { font-size: 21rpx; color: #a5947a; }
.gbar { height: 7rpx; background: rgba(120, 100, 60, 0.14); border-radius: 4rpx; margin-top: 8rpx; overflow: hidden; }
.gfill { height: 100%; background: linear-gradient(90deg, #e0b878, #c8863a); border-radius: 4rpx; transition: width 0.5s ease; }
.gghint { font-size: 19rpx; color: #a5947a; margin-top: 6rpx; display: block; }

/* 灵泉浇灌本命神：卦象位（MP）/ 神像位（H5·App）动画，共用 godfxwrap */
.godfxwrap { position: relative; flex-shrink: 0; }
/* 浇灌：神像 / 卦印轻轻一涨再回稳 */
.godfxwrap.fx-spring .godframe,
.godfxwrap.fx-spring .guaseal { animation: godPulse 1.6s ease; }
/* 进阶：更明显的成长起伏 */
.godfxwrap.fx-stage .godframe,
.godfxwrap.fx-stage .guaseal { animation: godStage 2.4s ease; }
@keyframes godPulse {
  0% { transform: scale(1); }
  30% { transform: scale(1.06); }
  100% { transform: scale(1); }
}
@keyframes godStage {
  0% { transform: scale(1); }
  25% { transform: scale(1.1); }
  55% { transform: scale(1.04); }
  100% { transform: scale(1); }
}
/* 进阶时金色光环从卦象位中心扩散 */
.godfx-ring { position: absolute; left: 50%; top: 50%; width: 60rpx; height: 60rpx; margin: -30rpx 0 0 -30rpx;
  border-radius: 50%; border: 4rpx solid #e9c87a; opacity: 0; pointer-events: none; }
.godfxwrap.fx-stage .godfx-ring { animation: godRing 2.4s ease; }
@keyframes godRing {
  0% { transform: scale(0.4); opacity: 0.9; }
  100% { transform: scale(3.2); opacity: 0; }
}
/* 浮标：灵泉 +N / 进阶 +N，从卦象位升起淡出 */
.godfx-badge { position: absolute; left: 50%; top: 0; transform: translateX(-50%);
  font-size: 22rpx; font-weight: 600; color: #fff; background: #b4552d; padding: 4rpx 16rpx; border-radius: 20rpx;
  white-space: nowrap; pointer-events: none; box-shadow: 0 4rpx 14rpx rgba(138, 74, 38, 0.3); }
.godfxwrap.fx-stage .godfx-badge { background: #c8863a; }
.godfxwrap.fx-spring .godfx-badge { animation: godFloat 1.8s ease forwards; }
.godfxwrap.fx-stage .godfx-badge { animation: godFloat 2.6s ease forwards; }
@keyframes godFloat {
  0% { transform: translate(-50%, 10rpx); opacity: 0; }
  20% { opacity: 1; }
  100% { transform: translate(-50%, -72rpx); opacity: 0; }
}

/* 底部五宫格导航 */
.tabbar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; background: #fffcf3; border-top: 1rpx solid #ead9b8; padding-bottom: env(safe-area-inset-bottom); z-index: 20; }
.tab { flex: 1; text-align: center; padding: 14rpx 0 12rpx; position: relative; }
.tab.on { background: #f3e3c8; }
.ti { display: block; font-size: 36rpx; line-height: 40rpx; }
.tn { display: block; font-size: 22rpx; color: #7c7059; margin-top: 4rpx; }
.tab.on .tn { color: #8a4a26; font-weight: 600; }
/* 日课待办角标：今天还剩几课 */
.tbadge { position: absolute; top: 8rpx; left: 50%; margin-left: 8rpx; min-width: 28rpx; height: 28rpx;
  padding: 0 6rpx; box-sizing: border-box; border-radius: 14rpx; background: #b3452f; color: #fff;
  font-size: 18rpx; line-height: 28rpx; text-align: center; }
/* 会员专属锁标：未开通时贴在进阶入口标题旁 */
.lock { font-size: 19rpx; color: #b4552d; margin-left: 12rpx; font-weight: 500; }
</style>
