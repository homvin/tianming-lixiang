// 江氏小六壬 · 配表与盘面常量（起课链路的单一事实源）
// ---------------------------------------------------------------------------
// 【体系分界 · 必读】
// 本文件只服务「起一课」页与江氏引擎。课程／题库／科普卡讲的仍是通行掌诀一系
// （月起日、日上起时三转），见 liuren-xiao.js；两套共享的只有掌诀点位与六宫次序，
// 配表、断辞、读法绝不交叉引用。过渡期的显式标注见 JS_COURSE_NOTE。
//
// 【资料来源】
// 据《江春义小六壬祖传授徒资料》上册整理，配表一律取开头「校订要目」的人工核对数据；
// 正文为影印件 OCR 转写、错字较多，能反向验算的规则才写成定论。下册整册不进产品。
//
// 【合规 · 全库扫描连注释一起读】
// 展示层一律大白话、比喻先行、零术语；术语只以拼音 key 存在于本文件与引擎，
// 需要给人看的名字走 JS_*_CN 的替换词。注释里不抄硬禁单字、不写那两字连用的说法。
// 宫名常量按既有六宫固定名保留，新增句子里只用「空」或「这一格空着」指代末宫。
//
// 【三盘口径】六宫＝地盘（不动）；地支与六亲＝人盘；五星＝天盘。
// 主次：六亲为主、六宫为重、五星为辅、六神管性质。

/** 六宫江氏校订要目（idx 即顺时针掐算次序，不可调换）
 *  nums 定数 / wx 五行 / pos 方位 / yy 阴阳 / season 四季
 *  带「·」的方位是原表两可写法，标 pending 待核，不择一取定。
 *  xiang/duan/bai/yi 是六宫本义与行事节奏，沿用 A 档全软化：只讲节奏与分寸，不判成败。 */
export const JS_GODS = [
  {
    k: 'daan', n: '大安', idx: 0,
    nums: [1, 4, 7], wx: '木', pos: '东', posPending: '', yy: '阳', season: '春',
    xiang: '身未动',
    duan: '这一格主稳，宜守成。',
    bai: '像一块没挪过的地，照原样走就好，不必折腾。',
    yi: '宜静守、宜按原计划推进；不宜临时起意改道。',
  },
  {
    k: 'liulian', n: '留连', idx: 1,
    nums: [2, 5, 8], wx: '火', pos: '东南 · 南', posPending: '原表两可，待影印页核', yy: '阴', season: '夏',
    xiang: '事缠绵',
    duan: '这一格主慢，宜缓不宜急。',
    bai: '像线头还绕着，人和事都还在路上，多给一点时间。',
    yi: '宜等待、宜再问一句；不宜在没回音时自行加码。',
  },
  {
    k: 'suxi', n: '速喜', idx: 2,
    nums: [3, 6, 9], wx: '阳土', pos: '南 · 西南', posPending: '原表两可，待影印页核', yy: '阳', season: '长夏',
    xiang: '信将来',
    duan: '这一格主快，宜主动。',
    bai: '像有人隔着街朝你招手，趁人还在、趁记得清，开口就对了。',
    yi: '宜开口、宜快行、宜当日就办；不宜反复盘算错过时机。',
  },
  {
    k: 'chikou', n: '赤口', idx: 3,
    nums: [1, 4, 7], wx: '金', pos: '西', posPending: '', yy: '阴', season: '秋',
    xiang: '言语慎',
    duan: '这一格主慎，宜把话说软。',
    bai: '像两块石头碰在一处，容易在话上起摩擦，少争一句、多让一步。',
    yi: '宜少辩、宜退一步、宜把话说软；不宜当场争个明白。',
  },
  {
    k: 'xiaoji', n: '小吉', idx: 4,
    nums: [2, 5, 8], wx: '水', pos: '西北 · 北', posPending: '原表两可，待影印页核', yy: '阳', season: '冬',
    xiang: '人有助',
    duan: '这一格主和，宜商议。',
    bai: '像身边多了个搭子，谈事情、找人商量都合适，有人帮衬。',
    yi: '宜谈事、宜结缘、宜找人商量；不宜一个人闷头拿主意。',
  },
  {
    k: 'kongwang', n: '空亡', idx: 5,
    nums: [3, 6, 9], wx: '阴土', pos: '北 · 东北', posPending: '原表两可，待影印页核', yy: '阴', season: '长冬',
    xiang: '信未至',
    duan: '这一格主空，宜另寻他途。',
    bai: '像敲门没人应，眼下多半没回音，别干等，换个办法或换个时间。',
    yi: '宜改期、宜换条路走；不宜在没着落的事上硬耗。',
  },
];

/** 十二地支（0=子 … 11=亥），与 course-clock 的时辰序号同一把尺子 */
export const JS_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/** 地支五行（我 = 时辰地支的五行） */
export const JS_ZHI_WX = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};

/** 五行相生：x 生 y 用 SHENG[x] === y */
export const JS_SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
/** 五行相管：x 管 y 用 GUAN[x] === y（旧称另一套单字术语，此处只存关系） */
export const JS_GUAN = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

/** 六亲拼音 key（标签不进展示） */
export const JS_QIN = {
  fumu: 'fumu', xiongdi: 'xiongdi', zisun: 'zisun',
  qicai: 'qicai', guangui: 'guangui', zishen: 'zishen',
};

/** 六亲展示替换词：零术语、比喻打头 */
export const JS_QIN_CN = {
  fumu: '帮你的人', xiongdi: '同辈搭子', zisun: '你手上的活',
  qicai: '钱、东西、这笔账', guangui: '管着这件事的那一头', zishen: '你自己',
};

/** 六神固定表：按地支配，不是循环起神（12 支全覆盖） */
export const JS_SHEN_BY_ZHI = {
  寅: 'qinglong', 卯: 'qinglong',
  巳: 'zhuque', 午: 'zhuque',
  申: 'baihu', 酉: 'baihu',
  亥: 'xuanwu', 子: 'xuanwu',
  丑: 'gouchen', 辰: 'gouchen',
  未: 'tengshe', 戌: 'tengshe',
};

/** 六神展示替换词（只讲事情的性质与色彩，不带旧书里那类狠词） */
export const JS_SHEN_CN = {
  qinglong: '正经文书、有人帮着说话',
  zhuque: '消息、口信、话上的事',
  baihu: '这一段多留个心眼，别硬顶',
  xuanwu: '还没露面、暂时看不真切',
  gouchen: '旧事、来回拉扯、慢工',
  tengshe: '绕了点弯、心里没底',
};

/** 五星序列：日落之宫起，六宫顺行；比五行多一个「天空」 */
export const JS_STARS = ['mu', 'huo', 'tu', 'jin', 'shui', 'tiankong'];
export const JS_STAR_CN = {
  mu: '木星', huo: '火星', tu: '土星', jin: '金星', shui: '水星', tiankong: '天空',
};
/** 五星五行（天空无五行，不参与帮压） */
export const JS_STAR_WX = { mu: '木', huo: '火', tu: '土', jin: '金', shui: '水', tiankong: '' };

/** 十二科 → 用神映射。
 *  type: qin（六亲）/ shen（六神）/ gong（宫）。取错用神则后面全白算，故在此定稿。
 *  原书第十章条目经 OCR 复核；婚姻、疾病、身体一类按主人红线不设，也不做合婚判断。 */
export const JS_YONGSHEN = {
  xunwu:   { type: 'shen', key: 'xuanwu',  cn: '还没露面的那样东西' },
  chuxing: { type: 'gong', key: 'xiaoji',  cn: '这一趟出门' },
  dengren: { type: 'shen', key: 'zhuque',  cn: '要等的那条音信' },
  banshi:  { type: 'qin',  key: 'zishen',  cn: '这件事里你自己' },
  koushe:  { type: 'shen', key: 'zhuque',  cn: '那场卡住你的对话' },
  qiucai:  { type: 'qin',  key: 'qicai',   cn: '钱、东西、这笔账' },
  yinyuan: { type: 'qin',  key: 'xiongdi', cn: '相处里的同辈搭子' },
  qiumou:  { type: 'qin',  key: 'guangui', cn: '管着这件事的那一头' },
  wenshu:  { type: 'shen', key: 'zhuque',  cn: '那一纸文书或消息' },
  yitu:    { type: 'gong', key: 'xiaoji',  cn: '要搬动的那一处' },
  cisong:  { type: 'shen', key: 'gouchen', cn: '那段来回拉扯的争议' },
  fangren: { type: 'shen', key: 'zhuque',  cn: '要见的那个人' },
};

/** 三盘展示名（二级折叠里才出现） */
export const JS_PAN_CN = {
  di: '座位（六宫，不动）',
  ren: '坐着的人（地支与六亲）',
  tian: '头顶那层（五星）',
};

/** 江氏一脉溯源（对外展示，别假托古籍、别杜撰书名） */
export const JS_SRC = '此处用江氏一脉的读法，据《江春义小六壬祖传授徒资料》上册整理；'
  + '该稿为影印件 OCR 转写，正文错字较多，配表以校订要目为准。各家口诀文字略有出入。';

/** 免责（与八字侧同一口径：不承诺结果；全页只留这一处） */
export const JS_DISCLAIMER = '所问之课只讲这一段的行事节奏，供参照自省，不能替代现实判断。';

/** 过渡期显式标注：课程教三转、起课页跑两转，不许悄悄两套并存 */
export const JS_COURSE_NOTE = '本页讲通行掌诀一系（月起日、日上起时三转），'
  + '与起课页所用江氏一脉（占事日→时两转、落宫为原点）不同源；'
  + '此处为课程研习内容，不作为起课页的读法依据。';

/** 下册与个体化科目的边界（写进代码，防日后有人拿旧稿补断辞） */
export const JS_SCOPE_NOTE = '下册一类民间信仰文本仅作史料归档，不复原操作步骤、不作现实指导；'
  + '不设疾病、身体、婚姻合婚类科目。';

export default {
  JS_GODS, JS_ZHI, JS_ZHI_WX, JS_SHENG, JS_GUAN, JS_QIN, JS_QIN_CN,
  JS_SHEN_BY_ZHI, JS_SHEN_CN, JS_STARS, JS_STAR_CN, JS_STAR_WX,
  JS_YONGSHEN, JS_PAN_CN, JS_SRC, JS_DISCLAIMER, JS_COURSE_NOTE, JS_SCOPE_NOTE,
};
