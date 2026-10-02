// 三位先生：简历卡素材 + 每日点拨语录
// 数据沿袭 H5 原型（prototype-src.html），语录接师承库 corpus.quotes —— 每条都挂原书出处与白话

import CORPUS from './corpus.js';
import SHIFU_IMG from './shifu-img.js';

/** 三位先生的简历卡 */
export const MASTERS = [
  {
    name: '李淳风',
    title: '司天监正',
    color: '#5b7db1',
    quote: '字都不认得，倒想看命？来，从头教起。',
    bio: '唐代司天监之首，注《周髀》、修《麟德历》，相传与袁天罡同作《推背图》。他执掌的正是你如今站着的这座值房。',
    tags: ['星象', '麟德历', '点拨你'],
  },
  {
    name: '一行禅师',
    title: '历算国师',
    color: '#6a9955',
    quote: '天文也好，历法也罢，先记刻度。',
    bio: '俗名张遂，编制《大衍历》，主持世界上最早的子午线实测。他告诉你：天上的刻度，落到地上就是时辰。',
    tags: ['大衍历', '子午线', '十二辰'],
  },
  {
    name: '李虚中',
    title: '命籍祖师',
    color: '#b4552d',
    quote: '以人之始生年月日所直日辰支干，相生胜衰死王相，斟酌推人寿夭贵贱。',
    bio: '唐代殿中侍御史，韩愈为他写墓志铭，称其推算"百不失一二"。后世以年月日推命的祖师——就是他。',
    tags: ['三柱推命', '墓志铭', '命籍'],
  },
  {
    name: '邵彦和',
    title: '六壬国手',
    // 六壬问答语料未接入前不进「问师父」名单（问师父页接的是八字按盘作答），
    // 只在「师傅简历」与六壬课程里露面；语料就绪后把这里翻 true 即可。
    askable: false,
    color: '#95230b',
    quote: '课不必奇，理明则断自正。',
    bio: '宋代浙江人，以六壬名世，后人辑其课例为《六壬断案》，两百二十二案、每案天地盘四课三传俱全——六壬堂的课，多半从他的案卷里来。',
    tags: ['六壬断案', '宋代', '以案教课'],
  },
];

/** 监里日常：三位先生的原创作风语（未挂原书的，是监里先生自己说的话） */
const HOME_QUOTES = [
  ['李淳风', '别光顾着往前赶。把判过的盘回头再看一遍，才算真会。'],
  ['一行禅师', '天上的刻度，落到地上就是时辰。慢一点，看得清。'],
  ['李虚中', '年月日六字先立住，时辰是宋人后添的。根基要稳。'],
  ['李淳风', '断错了不丢人，丢人的是把错处藏起来。'],
  ['一行禅师', '每日三课做齐了再来见我——神是养出来的，不是求出来的。'],
];

// 先生画像远程地址前缀（云存储 / CDN）。留空 = 用包内那份。
// 主人配好图床后把前缀填进来（末尾带斜杠，如 'https://<域名>/shifu/'），
// avatarOf 就自动改走远程，包内这份退为兜底；等线上跑稳再把 base64 删掉，主包还能再瘦 ~40 KB。
// 小程序端走远程图，记得在微信后台把该域名加进 downloadFile 合法域名，否则真机加载不出来。
export const SHIFU_AVATAR_BASE = '';

/** 先生画像：远程优先，包内兜底 */
export function avatarOf(name) {
  if (SHIFU_AVATAR_BASE) return SHIFU_AVATAR_BASE + encodeURIComponent(name) + '.jpg';
  return SHIFU_IMG[name] || '';
}

/** 今日日期串 YYYY-MM-DD（只用本地时区，不做真太阳时换算） */
export function todayKey(d) {
  const t = d || new Date();
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}

/** 全部语录：监里的话 + 师承库原句（每条 [先生, 原句, 出处, 白话]） */
export function masterQuotes() {
  return HOME_QUOTES.concat((CORPUS && CORPUS.quotes ? CORPUS.quotes : []).map((q) => [q[0], q[1], q[2], q[3]]));
}

/** 按日期取当日一句——同一天进来看到的是同一句 */
export function pickMasterQ(key) {
  const q = masterQuotes();
  const k = key || todayKey();
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 997;
  return q[h % q.length];
}

export default { MASTERS, avatarOf, todayKey, masterQuotes, pickMasterQ };
