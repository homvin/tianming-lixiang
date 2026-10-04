// 二十一日 · 养成计划 —— 单一事实源
//
// ⚠️ 2026-10-04 主人令：**严格按素材文档重做**。
//    素材就是三张周表：21 天，每天三列 —— 养生（身体）/ 养心（情绪）/ 养行（行动），
//    每周末（第 7、14、21 天）一条复盘。本文件的 63 条动作**逐格照抄素材**，
//    不重排顺序、不借四课池、不借随时课池、不加不减。
//
//    与旧版（v4 重排：主线 1 件 + 本阶段轮换 2 件、五纲）的区别：
//      · 一天三件 = 素材那一行三格，三格平权，不再有主线/轮换之分；
//      · 五纲收敛为素材的三纲：养生 / 养心 / 养行；
//      · 阶段名回到素材的三周：启动与适应 / 进阶与稳定 / 巩固与个性化。
//
// ⚠️ 2026-10-04 主人二次令：**养行这一列接「学本事」**，但不要整列都变成上课。
//    取法是「三周递进、只占三分之一」：
//      第一周 1 天（第 4 天）→ 第二周 2 天（第 9、12 天）→ 第三周 3 天（第 16、18、21 天）= 共 6 天。
//    其余 15 天**逐字保留素材原动作**（伸懒腰 / 走路 / 深蹲 / 家务 / 整理房间……）。
//    ⚠️ 换格的选法有讲究：第 3、17、20 天的养行格挂着古籍出处（朱子家训 / 遵生八笺），
//       一律不动 —— 免得为了接学习把出处链也打断。
//    这 6 格里又分两种形态：
//      · kind='link'（第 4、9、16、18 天）：面板上给「去学本事 / 去温课 / 去答问 / 去问师父」，
//        点了真跳过去；**要不要记上，看学习足迹对账**（check 字段）——
//        今天真学完过一课（答问全对）/ 真问出去过一句，回到本页自动记上，不靠手点
//        （2026-10-04 主人二次令：要真实记录是否过关。足迹账在 store/studylog.js）；
//      · kind='action'（第 12、21 天）：抄一句、定学程，是要动笔写的，走原来的起身口径。
//    跳转路径见 PLAN_GO_ROUTES，**改路径前先确认它在 pages.json 里存在**（verify 会查）。
//
// ⚠️ 两处与素材原文的**用字差异**（合规硬约束，不是改内容）：
//    ① 素材第 5、11 天的那个步行动作，词里带全库禁用单字（见 tools/_ban.mjs 的 BANNED）
//       → 一律写「缓步走」；
//    ② 素材第 11 天「正念吃一口」的「正念」是佛家语 → 写「专心吃一口」。
//    ③ 其余逐字照抄素材，包括第 14、20 天那两处静坐类动作的原词。
//
// ⚠️ 合规红线（改文案前先背一遍）：
//   ① 不做个体化健康结论，不写疗效 / 调理 / 改善；
//   ② 古籍出处只给有把握的四书五经常见句，**没把握的一律留空**（页面不显示出出处行，
//      绝不硬编古籍原句）；
//   ③ 二十一日是日课的新主体。四课与随时课**撤下入口、代码一行不删**
//      （data/daycourse.js / logic/course-clock.js / components/course-pane 全留着，git 里可回）；
//   ④ 对外不写「二十一天养成习惯」，统一口径「二十一日，是把一件事做熟的开始」；
//   ⑤ ⚠️ 注释里不许抄禁用词，全库扫描器连注释一起读（见 tools/_ban.mjs）。

/** 总天数与达成线：一天三件，做成两件 = 达成（素材原话「完成 60% 就算赢」） */
export const PLAN_TOTAL = 21;
export const PLAN_PER_DAY = 3;
export const PLAN_PASS = 2;

/** 补卡：免费 3 次；之后花官声补，最多再补 3 次 */
export const PLAN_MEND_FREE = 3;
export const PLAN_MEND_MAX = 3;
export const PLAN_MEND_COST = 10;

/** 连断几天中止（可重开） */
export const PLAN_BREAK_AT = 3;

/** 三列：素材表头的三列。col 1/2/3 = 养生 / 养心 / 养行 */
export const PLAN_COLS = [
  { col: 1, gang: '养生', head: '养生（身体）' },
  { col: 2, gang: '养心', head: '养心（情绪）' },
  { col: 3, gang: '养行', head: '养行（行动）' },
];

/**
 * 养行接「学本事」的那几天（主人 2026-10-04 令：接上学，但别整列都是课）。
 * 三周递进：1 + 2 + 3 = 6 天，占 21 天不到三分之一，其余照素材走。
 */
export const PLAN_STUDY_DAYS = [4, 9, 12, 16, 18, 21];

/**
 * 学习类任务可跳的去处（白名单，写死路径，别拼字符串）。
 * ⚠️ 改动前先确认 pages.json 里有这条 —— tools/verify-plan21.mjs 会读 pages.json 对账。
 */
export const PLAN_GO_ROUTES = {
  school: '/pkg-school/pages/school/school', // 学本事（三十六课目录，自动认最近学的那门）
  ask: '/pkg-tool/pages/ask/ask',            // 问师父
};

/** 复盘日：素材三张周表下面那行「第 N 天复盘：____」 */
export const PLAN_REVIEW_DAYS = [7, 14, 21];
export const PLAN_REVIEW_ASK = [
  '这一周，哪一件你做得最顺？',
  '这一周，哪一件差点没做成？',
  '这一周，你对自己多知道了一点什么？',
];
export const PLAN_REVIEW_QUOTE = '吾日三省吾身';
export const PLAN_REVIEW_SRC = '《论语·学而》';

/**
 * 每日一句话（主人 2026-10-04 拟的 21 句，逐句照录，一字不改）：
 * 摆在今日卡「第 N 天」那行下面，一天一句，随天推进。
 * ⚠️ 下标 = 天序号 - 1；取用一律走 logic/plan21.js 的 dayWordOf()，别在这里直接按下标取。
 */
export const PLAN_DAY_WORDS = [
  '开始了，就已经赢过昨天的自己。',
  '不用多做，做完就好。',
  '简单的重复，正在悄悄改变你。',
  '你不需要很厉害才开始，你需要开始才会很厉害。',
  '身体在适应，心也在安静下来。',
  '今天做到的，是明天的基础。',
  '第一周完成，你比想象中更有韧性。',
  '新鲜感会退，习惯会留下。',
  '不是每天都想坚持，而是每天都选择继续。',
  '你正在把“想做”变成“在做”。',
  '慢一点没关系，方向对了就好。',
  '身体知道你在对它好。',
  '情绪稳了，日子就顺了。',
  '两周了，你已经不是开始时的你。',
  '最后一周，把习惯变成自然。',
  '你坚持的每一天，都在为未来铺路。',
  '不是任务在推你，是你在带自己走。',
  '越到最后，越要温柔地对自己。',
  '快到了，但不必急，稳稳走完。',
  '明天就是终点，也是新的起点。',
  '你完成了。请记住这种感觉。',
];

/**
 * ⚠️ 测试开关（2026-10-04 主人令：做完后给他权限测 21 天内容，**测完由阿辰关闭**）。
 * 开着时：日课面板底部出现调试条，可「下一日 / 跳到第 N 日 / 重置」，
 * 跳过的日子按补卡记账（不发官声），免得测到一半被「连断三天中止」拦下。
 * 关掉时：三个调试函数内部二次守卫，点了也不生效（双保险，防止忘了摘按钮）。
 */
// ⚠️ 只开 H5：小程序端要提审，调试条出现在审核版里是未完工痕迹（且 MP 端跳日也无意义）。
//    条件编译用赋值式（不能写两个同名 export，Node 会报重复声明）。
//    另：Node 跑 verify 时条件编译不生效 → 恒 false，断言绝不能钉它为 true。
let TEST_FLAG = false;
// #ifdef H5
TEST_FLAG = true;
// #endif
export const PLAN_TEST_OPEN = TEST_FLAG;

/** 官声：每日达成 +2（42）／阶段 +15（45）／通关 +40 —— 封顶 127，重开不再发 */
export const PLAN_REP = { day: 2, stage: 15, fin: 40 };
export const PLAN_REP_CAP = PLAN_REP.day * PLAN_TOTAL + PLAN_REP.stage * 3 + PLAN_REP.fin;

/** 灵泉：每完成一件 +1（当日最多 3），阶段完成额外 +2 */
export const PLAN_SPRING_PER = 1;
export const PLAN_SPRING_DAY_CAP = 3;
export const PLAN_SPRING_STAGE = 2;

/** 通关徽章 */
export const PLAN_BADGE = {
  name: '日就月将',
  quote: '日就月将，学有缉熙于光明',
  src: '《诗·周颂·敬之》',
  word: '二十一日走完 —— 不是习惯已经长成，是这件事已经做熟了。',
};

/** 三阶段：素材三张周表的标题 */
export const PLAN_STAGES = [
  {
    i: 0, name: '启动与适应', from: 1, to: 7,
    goal: '动作都很小，先把「每天都做一点」这件事立住',
    word: '第一周：不求多，只求天天有',
  },
  {
    i: 1, name: '进阶与稳定', from: 8, to: 14,
    goal: '情绪与呼吸进来，量也慢慢加上去',
    word: '第二周：开始往里走，也往外加一点量',
  },
  {
    i: 2, name: '巩固与个性化', from: 15, to: 21,
    goal: '把这些事调成你自己的节奏，走完能带走',
    word: '第三周：挑出属于你的那几件',
  },
];

/** 三纲：素材表头的三列，统计与展示都用这三条 */
export const GANGS = [
  { key: '养生', mu: ['身体'], desc: '养生（身体）：吃喝动息' },
  { key: '养心', mu: ['情绪'], desc: '养心（情绪）：情绪这一层' },
  { key: '养行', mu: ['行动'], desc: '养行（行动）：起身去做的事' },
];

/** 每个阶段底部挂的那句总兜底 */
export const PLAN_MINI_FALLBACK = '实在做不动，就做最小的那一件。做一件，也算今天来过。';

/**
 * 二十一日任务表（严格照抄素材：21 天 × 三列 = 63 条）。
 *   d    第几天（1–21）
 *   col  第几列（1 养生 / 2 养心 / 3 养行）
 *   k    唯一键 = d*10 + col（存档里记的就是这个，别改算法）
 *   kind 'action'（起身去做，hold 秒） / 'timer'（计时陪伴，min 分钟） / 'link'（跳去做）
 *   check 学习格的对账键（'lesson' 学完一课 / 'ask' 问师父一句）：今天足迹有了才自动记上
 *   mini 做不动时的最小版（做了它，仍算这一件完成）
 *   hard 易 / 中 / 难 —— 只用于页面上的小标记，不做任何排序逻辑
 *   quote/src 古籍出处：**没把握的留空**，页面就不显示出出处行
 */
export const PLAN_TASKS = [
  /* ---------------- 第一周 · 启动与适应（1–7） ---------------- */
  {
    d: 1, col: 1, k: 11, gang: '养生', t: '起床后喝一杯温水',
    mini: '只喝几口', kind: 'action', hold: 60,
    hint: '不用急，慢慢喝完再回来。这是一天里第一件只为你自己做的事。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 1, col: 2, k: 12, gang: '养心', t: '深呼吸3次再开始',
    mini: '只做一次', kind: 'action', hold: 45,
    hint: '吸气慢一点，呼气更慢一点。做完三次，再伸手去拿今天第一件要用的东西。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 1, col: 3, k: 13, gang: '养行', t: '站起来伸个懒腰',
    mini: '只伸一下', kind: 'action', hold: 30,
    hint: '坐久了就站起来，把手举高，慢慢往上够。肩膀松开就可以停。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 2, col: 1, k: 21, gang: '养生', t: '比平时早睡15分钟',
    mini: '只早5分钟', kind: 'action', hold: 30,
    hint: '把你平时上床的那一刻往前挪一点。挪得动多少算多少，别一次挪太多。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 2, col: 2, k: 22, gang: '养心', t: '写下1件顺利的事',
    mini: '只想一件，不写也行', kind: 'action', hold: 90,
    hint: '多小都算：赶上了车、没人排队、有人回了一句。写下来，这一天就有了一个落点。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 2, col: 3, k: 23, gang: '养行', t: '走5分钟路',
    mini: '只走1分钟', kind: 'timer', min: 5,
    hint: '下楼丢个垃圾、绕一圈回来都算。走的时候别看手机。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 3, col: 1, k: 31, gang: '养生', t: '上午吃一份水果',
    mini: '只吃几口', kind: 'action', hold: 30,
    hint: '放在上午，别拖到晚上。手边有什么吃什么，不必特意去买。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 3, col: 2, k: 32, gang: '养心', t: '对自己说“不急”',
    mini: '只说一次', kind: 'action', hold: 30,
    hint: '挑一个你最容易急的时刻，在心里说这三个字。说出来，手上的事会慢半拍。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 3, col: 3, k: 33, gang: '养行', t: '整理手边1分钟',
    mini: '只清一小块', kind: 'action', hold: 60,
    hint: '只收拾眼前这一小块地方：桌面的一角、床头的一叠。一分钟就停。',
    quote: '黎明即起，洒扫庭除', src: '朱柏庐《朱子家训》',
    bai: '把身边最小的一块地方收拾干净，心也跟着不毛躁。古人把它放在一天的最前面。',
    hard: '易',
  },
  {
    d: 4, col: 1, k: 41, gang: '养生', t: '睡前泡脚5分钟',
    mini: '只泡1分钟', kind: 'timer', min: 5,
    hint: '水温别烫，坐下来安安静静待一会儿，泡完把脚擦干。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 4, col: 2, k: 42, gang: '养心', t: '安静待2分钟',
    mini: '只待30秒', kind: 'timer', min: 2,
    hint: '什么都不做，也不看手机。坐着就好，脑子里过什么随它去。',
    quote: '', src: '', hard: '易',
  },
  {
    // 学习格（主人令：养行接学本事）。素材原格是「做3个深蹲」，换在这儿：第一周只放一天，先试水。
    // check='lesson'：对账学习足迹 —— 今天在学本事答问全对过一课，回来自动记上（不靠手点）。
    d: 4, col: 3, k: 43, gang: '养行', t: '翻开书院，上一课',
    mini: '只看一屏也算', kind: 'link', tag: '学', check: 'lesson',
    go: PLAN_GO_ROUTES.school, gobtn: '去学本事',
    hint: '二十一日走到这儿，往里加一点自己的东西。今天学完一课就自动记上，学到哪算哪。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 5, col: 1, k: 51, gang: '养生', t: '上下午各喝1杯水',
    mini: '只补一杯', kind: 'action', hold: 30,
    hint: '上午一杯、下午一杯。放在桌上看见就喝，别等渴了。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 5, col: 2, k: 52, gang: '养心', t: '写3件感恩的事',
    mini: '只写一件', kind: 'action', hold: 120,
    hint: '写人写事都行，写多小都行。写完看一遍，这三行是今天攒下的。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 5, col: 3, k: 53, gang: '养行', t: '缓步走10分钟',
    mini: '只走3分钟', kind: 'timer', min: 10,
    hint: '走得慢一点，看看路边。慢比对更要紧。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 6, col: 1, k: 61, gang: '养生', t: '睡前30分钟放下手机',
    mini: '只提前10分钟', kind: 'action', hold: 30,
    hint: '定个提醒，响了就放下。躺着翻手机的那半小时，最难也最值。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 6, col: 2, k: 62, gang: '养心', t: '闭眼发呆5分钟',
    mini: '只待1分钟', kind: 'timer', min: 5,
    hint: '闭眼，什么都不想。想了也没关系，不追着它走就行。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 6, col: 3, k: 63, gang: '养行', t: '爬楼梯代替电梯',
    mini: '只爬一层', kind: 'action', hold: 45,
    hint: '今天遇上楼梯就走楼梯。楼层太高，就只爬一层再换乘。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 7, col: 1, k: 71, gang: '养生', t: '泡一杯养生茶',
    mini: '只泡一杯白水也行', kind: 'action', hold: 60,
    hint: '手边有什么泡什么：枸杞、菊花、一片柠檬都行。看着它泡开也算。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 7, col: 2, k: 72, gang: '养心', t: '给自己一个拥抱',
    mini: '只拍拍肩膀', kind: 'action', hold: 30,
    hint: '双手抱住自己，停一会儿。不好意思是正常的，做一下就好。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 7, col: 3, k: 73, gang: '养行', t: '拉伸5分钟',
    mini: '只拉1分钟', kind: 'timer', min: 5,
    hint: '脖子、肩膀、腰、腿，各拉几下。拉到微微发紧就停，别拉到疼。',
    quote: '', src: '', hard: '易',
  },

  /* ---------------- 第二周 · 进阶与稳定（8–14） ---------------- */
  {
    d: 8, col: 1, k: 81, gang: '养生', t: '喝养生茶（枸杞/菊花）',
    mini: '只喝一杯', kind: 'action', hold: 30,
    hint: '枸杞或菊花，抓一点泡上。喝完把杯子洗了，也算做完。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 8, col: 2, k: 82, gang: '养心', t: '写一段情绪日记',
    mini: '只写三行', kind: 'action', hold: 120,
    hint: '写今天最占你心思的那件事，和它带来的感觉。不用讲道理，写完就好。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 8, col: 3, k: 83, gang: '养行', t: '快走15分钟',
    mini: '只走5分钟', kind: 'timer', min: 15,
    hint: '比平时快一点，走到微微发热。路不平就慢下来，安全要紧。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 9, col: 1, k: 91, gang: '养生', t: '按揉合谷穴',
    mini: '只按30秒', kind: 'action', hold: 60,
    hint: '虎口那块肌肉最厚的地方，用另一只手的大拇指按住，慢慢打圈。力度到自己舒服为止。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 9, col: 2, k: 92, gang: '养心', t: '做一次4-7-8呼吸法',
    mini: '只做一轮', kind: 'action', hold: 60,
    hint: '吸气数 4，停住数 7，呼气数 8。一轮做完，接着做第二轮。',
    quote: '', src: '', hard: '中',
  },
  {
    // 学习格（素材原格「做10个深蹲」）：第二周头一格是「温」，不催进度。
    // check='lesson'：温课也走答问全对那一处，足迹对得上。
    d: 9, col: 3, k: 93, gang: '养行', t: '把上一课再看一遍',
    mini: '只看一眼课名也算', kind: 'link', tag: '学', check: 'lesson',
    go: PLAN_GO_ROUTES.school, gobtn: '去温课',
    hint: '新的一课先不急。回头把前一课翻一遍、答一遍 —— 看一遍，比学一遍记得住。学完自动记上。',
    quote: '温故而知新', src: '《论语·为政》',
    bai: '把学过的再温一遍，往往能看出新东西。古人把「温」放在「学」的后头。',
    hard: '易',
  },
  {
    d: 10, col: 1, k: 101, gang: '养生', t: '晚餐七分饱',
    mini: '只少一口', kind: 'action', hold: 30,
    hint: '吃到还想再吃一点的时候就停。顺手把这一口多嚼几下。',
    quote: '不多食', src: '《论语·乡党》',
    bai: '孔子吃饭的规矩里有一句「不多食」。吃到七分就停，是最省力也最难的一条。',
    hard: '中',
  },
  {
    d: 10, col: 2, k: 102, gang: '养心', t: '列出3件放下的事',
    mini: '只写一件', kind: 'action', hold: 90,
    hint: '写三件你打算不再较劲的事。写下来，是给自己一个交代。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 10, col: 3, k: 103, gang: '养行', t: '站立20分钟',
    mini: '只站5分钟', kind: 'timer', min: 20,
    hint: '能站着做的事就站着做。坐着久了，站起来那一下最有用。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 11, col: 1, k: 111, gang: '养生', t: '11点前入睡',
    mini: '只提前20分钟', kind: 'action', hold: 30,
    hint: '11 点只是个参照。做不到的就先按你能做到的那个时刻，往前挪一点。',
    quote: '起居有常，不妄作劳', src: '《素问·上古天真论》',
    bai: '作息这件事，靠的是日日一样的节奏，不是靠某一晚的决心。',
    hard: '中',
  },
  {
    d: 11, col: 2, k: 112, gang: '养心', t: '吃饭时专心吃一口',
    mini: '只专心一口', kind: 'action', hold: 45,
    hint: '这一口不看手机、不说话，只尝它的味道。就一口，其余照常。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 11, col: 3, k: 113, gang: '养行', t: '缓步走20分钟',
    mini: '只走5分钟', kind: 'timer', min: 20,
    hint: '走得松松的，让身体自己慢慢松开。有夕阳更好。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 12, col: 1, k: 121, gang: '养生', t: '早餐喝杂粮粥',
    mini: '只喝半碗', kind: 'action', hold: 30,
    hint: '前一晚泡上，早上煮开就成。来不及就买一碗。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 12, col: 2, k: 122, gang: '养心', t: '对镜子微笑1分钟',
    mini: '只笑10秒', kind: 'timer', min: 1,
    hint: '看着镜子里的自己，笑一下，停一分钟。笑不出来也没关系，站着就好。',
    quote: '', src: '', hard: '易',
  },
  {
    // 学习格（素材原格「做肩颈放松操」）：这一件要动笔，走起身口径，不跳页。
    d: 12, col: 3, k: 123, gang: '养行', t: '抄一句今天学到的',
    mini: '只抄半句', kind: 'action', tag: '学', hold: 120,
    hint: '把今天学到的一句抄下来。抄在纸上、抄在手机里都行，抄一遍比看三遍管用。',
    quote: '学而时习之', src: '《论语·学而》',
    bai: '学过的事，时常拿来温一温。抄一遍，就是温一遍。',
    hard: '易',
  },
  {
    d: 13, col: 1, k: 131, gang: '养生', t: '晒太阳15分钟',
    mini: '只晒5分钟', kind: 'timer', min: 15,
    hint: '挑上午或傍晚的光，别挑正午。晒的时候别看手机。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 13, col: 2, k: 132, gang: '养心', t: '写一句自我肯定',
    mini: '只写半句', kind: 'action', hold: 60,
    hint: '写一句你说得出口的、关于自己的话。别写勉强的，写真的。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 13, col: 3, k: 133, gang: '养行', t: '做15分钟家务',
    mini: '只做5分钟', kind: 'timer', min: 15,
    hint: '擦一张桌子、洗几个碗、收一叠衣服。做完回头看一眼，就算完。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 14, col: 1, k: 141, gang: '养生', t: '睡前泡脚15分钟',
    mini: '只泡5分钟', kind: 'timer', min: 15,
    hint: '水温别烫，水凉了就添一点热的。这是一天的收尾动作。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 14, col: 2, k: 142, gang: '养心', t: '睡前冥想10分钟',
    mini: '只坐3分钟', kind: 'timer', min: 10,
    hint: '坐着就好，不用盘腿，不用清空脑子。念头来了就来了，随它去。',
    quote: '虚室生白，吉祥止止', src: '《庄子·人间世》',
    bai: '房间空着才亮得起来；心里腾出一点空，也是这个道理。',
    hard: '中',
  },
  {
    d: 14, col: 3, k: 143, gang: '养行', t: '做20个开合跳',
    mini: '只做5个', kind: 'timer', min: 3,
    hint: '分两组做也行。做完喘一会儿，喝口水。',
    quote: '', src: '', hard: '中',
  },

  /* ---------------- 第三周 · 巩固与个性化（15–21） ---------------- */
  {
    d: 15, col: 1, k: 151, gang: '养生', t: '早睡+早起15分钟',
    mini: '只做到一头', kind: 'action', hold: 30,
    hint: '两头一起挪最容易落空。先挑一头，做到了再挪另一头。',
    quote: '起居有常，不妄作劳', src: '《素问·上古天真论》',
    bai: '作息靠的是日日一样的节奏，不是某一晚的决心。与第 6 天（手机放远）是一对。',
    hard: '中',
  },
  {
    d: 15, col: 2, k: 152, gang: '养心', t: '写给三个月后的自己',
    mini: '只写三行', kind: 'action', hold: 120,
    hint: '写你希望那时自己在做什么、什么状态。写完折起来，三个月后再看。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 15, col: 3, k: 153, gang: '养行', t: '晨练20分钟',
    mini: '只做5分钟', kind: 'timer', min: 20,
    hint: '跑、走、操、拳都行。刚醒先喝口水、缓十分钟再开始。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 16, col: 1, k: 161, gang: '养生', t: '一天喝够8杯水',
    mini: '只多喝两杯', kind: 'action', hold: 30,
    hint: '八杯只是个大约数。把杯子放在看得见的地方，看见就喝。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 16, col: 2, k: 162, gang: '养心', t: '睡前感恩3件事',
    mini: '只想一件', kind: 'action', hold: 120,
    hint: '躺下以后想三件今天值得记的事。想着想着睡着，也算。',
    quote: '', src: '', hard: '易',
  },
  {
    // 学习格（素材原格「走够8000步」）：学到第三周，开始答课后的问（答错不打紧，全对才过关）。
    d: 16, col: 3, k: 163, gang: '养行', t: '学一课，答完课后的问',
    mini: '只答一题', kind: 'link', tag: '学', check: 'lesson',
    go: PLAN_GO_ROUTES.school, gobtn: '去答问',
    hint: '学完一课，把课后的那几道问答了。答上了这一件自动记上；答不上，回去再翻一遍。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 17, col: 1, k: 171, gang: '养生', t: '午餐加彩虹蔬菜',
    mini: '只加一种', kind: 'action', hold: 30,
    hint: '颜色越多越好：绿的、红的、黄的。加一种也算。',
    quote: '', src: '', hard: '易',
  },
  {
    d: 17, col: 2, k: 172, gang: '养心', t: '断网1小时',
    mini: '只断20分钟', kind: 'action', hold: 60,
    hint: '挑一段你本来就要做事的时间，把网断掉。做完再连回来。',
    quote: '', src: '', hard: '难',
  },
  {
    d: 17, col: 3, k: 173, gang: '养行', t: '做瑜伽/八段锦',
    mini: '只做三式', kind: 'timer', min: 15,
    hint: '两样里挑一样：瑜伽，或者八段锦。动作做不全就做三式。',
    quote: '八段锦导引法', src: '明·高濂《遵生八笺》',
    bai: '八段锦是明代人就记下来的一套导引动作，八式，慢慢做一遍十几分钟。',
    hard: '中',
  },
  {
    d: 18, col: 1, k: 181, gang: '养生', t: '睡前不玩手机',
    mini: '只做到躺着不看', kind: 'action', hold: 30,
    hint: '这一件靠的是环境：把手机放远一点。躺着伸手够不着，就赢了一半。',
    quote: '', src: '', hard: '难',
  },
  {
    d: 18, col: 2, k: 182, gang: '养心', t: '自我对话5分钟',
    mini: '只说两句', kind: 'timer', min: 5,
    hint: '出声问自己一句：今天哪件事最占我心？然后自己答。说两句也算。',
    quote: '', src: '', hard: '中',
  },
  {
    // 学习格（素材原格「骑行/游泳」）：第三周给一次「问师父」——学进去了才问得出问题。
    // check='ask'：对账问师父的足迹 —— 今天真问出去一句，回来自动记上。
    d: 18, col: 3, k: 183, gang: '养行', t: '问师父一个问题',
    mini: '只想一个问题', kind: 'link', tag: '学', check: 'ask',
    go: PLAN_GO_ROUTES.ask, gobtn: '去问师父',
    hint: '挑一件你真想问的：这句怎么讲、这门课该往哪走。问出去了，这一件自动记上。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 19, col: 1, k: 191, gang: '养生', t: '晚餐轻断食',
    mini: '只减半碗', kind: 'action', hold: 30,
    hint: '晚餐吃少一点、素一点。饿得难受就别硬扛，加个鸡蛋。',
    quote: '', src: '', hard: '难',
  },
  {
    d: 19, col: 2, k: 192, gang: '养心', t: '写情绪释放清单',
    mini: '只写三行', kind: 'action', hold: 120,
    hint: '把憋着的事一条条写下来，不评判、不讲道理。写完可以撕掉。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 19, col: 3, k: 193, gang: '养行', t: '爬山/长走',
    mini: '只走25分钟', kind: 'timer', min: 30,
    hint: '有山爬山，没山就走长路。走完记得拉伸两下。',
    quote: '', src: '', hard: '难',
  },
  {
    d: 20, col: 1, k: 201, gang: '养生', t: '全身拉伸',
    mini: '只拉两处', kind: 'timer', min: 10,
    hint: '从上到下走一遍：脖子、肩、腰、腿。拉到微微发紧就停。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 20, col: 2, k: 202, gang: '养心', t: '睡前冥想15分钟',
    mini: '只坐5分钟', kind: 'timer', min: 15,
    hint: '比第 14 天多五分钟。坐不住就先坐五分钟，坐下就算。',
    quote: '虚室生白，吉祥止止', src: '《庄子·人间世》',
    bai: '房间空着才亮得起来；心里腾出一点空，也是这个道理。',
    hard: '难',
  },
  {
    d: 20, col: 3, k: 203, gang: '养行', t: '整理房间',
    mini: '只收一个角落', kind: 'timer', min: 15,
    hint: '只挑一个角落收拾干净。整间屋子太难，一个角落刚刚好。',
    quote: '黎明即起，洒扫庭除', src: '朱柏庐《朱子家训》',
    bai: '把身边的一块地方收拾干净，心也跟着不毛躁。第 3 天只收了一角，今天收一个房间。',
    hard: '中',
  },
  {
    d: 21, col: 1, k: 211, gang: '养生', t: '制定长期养生计划',
    mini: '只写三条', kind: 'action', hold: 180,
    hint: '从这二十一日里挑出你真做得来的三条，写下来，往后就照这三条。',
    quote: '', src: '', hard: '中',
  },
  {
    d: 21, col: 2, k: 212, gang: '养心', t: '写21天总结',
    mini: '只写三行', kind: 'action', hold: 180,
    hint: '写这二十一日里最大的变化是什么。写不出的变化，也是变化。',
    quote: '锲而不舍，金石可镂', src: '《荀子·劝学》',
    bai: '一直刻下去，金石也能刻穿。二十一日不是终点，是那把刻刀已经握稳了。',
    hard: '中',
  },
  {
    // 学习格（素材原格「定下月运动目标」）：收尾三件套 —— 养生定计划 / 养心写总结 / 养行定学程。
    d: 21, col: 3, k: 213, gang: '养行', t: '定下下个月的学程',
    mini: '只定一条', kind: 'action', tag: '学', hold: 120,
    hint: '从这二十一日里挑出你想接着学的那一门，写下下个月要走几课。小到你不好意思才算小。',
    quote: '', src: '', hard: '中',
  },
];

/**
 * 动作的三种形态：action 起身去做 / timer 计时陪伴（与 logic/course-timer.js 对齐）
 * link 跳去做（学习类：点按钮进学本事，回来再记上，**原地白点不算**）
 */
export const PLAN_KINDS = { action: 'action', timer: 'timer', link: 'link' };

export const PLAN_DISCLAIMER =
  '这里记的是你这二十一日做过的事，不构成任何健康建议。' +
  '身体不舒服请去看医生。二十一日，是把一件事做熟的开始。';

export default {
  PLAN_TOTAL, PLAN_PER_DAY, PLAN_PASS,
  PLAN_MEND_FREE, PLAN_MEND_MAX, PLAN_MEND_COST, PLAN_BREAK_AT, PLAN_TEST_OPEN,
  PLAN_REP, PLAN_REP_CAP,
  PLAN_SPRING_PER, PLAN_SPRING_DAY_CAP, PLAN_SPRING_STAGE,
  PLAN_BADGE, PLAN_STAGES, GANGS,
  PLAN_MINI_FALLBACK, PLAN_TASKS, PLAN_KINDS, PLAN_DISCLAIMER,
  PLAN_COLS, PLAN_REVIEW_DAYS, PLAN_REVIEW_ASK, PLAN_REVIEW_QUOTE, PLAN_REVIEW_SRC,
  PLAN_STUDY_DAYS, PLAN_GO_ROUTES, PLAN_DAY_WORDS,
};
