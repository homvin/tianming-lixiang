// ⚠️ 自动生成，请勿手改。抽取自 ../prototype-src.html
// 藏书阁 111 件：纳音谱 60 + 神煞十神 29 + 蒙学字卡 22
import CORPUS from './corpus.js';
import { SHISHEN, GAN_A, ZHI_A } from '../logic/quiz.js';

const SHISHEN_DEF = {
  比肩:'同我者，同性。像站在你旁边的同辈，帮得上也有竞争。',
  劫财:'同我者，异性。来得快去得也快的一股力，讲义气也容易冲动。',
  食神:'我生者，同性。温和的表达，饭碗与才情的那一面。',
  伤官:'我生者，异性。锋利的表达，敢说敢做，也容易伤人。',
  偏财:'我克者，同性。流动的钱财与机会，来路活络。',
  正财:'我克者，异性。稳定的收入与经营，靠积累得来。',
  七杀:'克我者，同性。压力与管束，逼得紧，也磨得出人来。',
  正官:'克我者，异性。规矩与责任，条理分明的一股约束力。',
  偏印:'生我者，同性。偏门的学问与灵感，想得深也容易钻牛角尖。',
  正印:'生我者，异性。正统的教养与庇护，读书、靠山那一类。'
};

const GAN_CARD = {
  甲:'第一位·阳木。像种子破壳而出，《史记》谓「万物剖符甲而出」。', 乙:'第二位·阴木。像草木抽条，柔软而有韧性。',
  丙:'第三位·阳火。光明盛大，正午之日。', 丁:'第四位·阴火。灯火烛光，细而不断。',
  戊:'第五位·阳土。厚重大地，承载万物。', 己:'第六位·阴土。田园之土，可耕可种。',
  庚:'第七位·阳金。刀斧之金，主肃杀变革。', 辛:'第八位·阴金。珠玉之金，细致而锐利。',
  壬:'第九位·阳水。江河大水，奔流不息。', 癸:'第十位·阴水。雨露之水，润物无声。'
};

const ZHI_CARD = {
  子:'第一位·水，生肖鼠，配子时 23–1 点。', 丑:'第二位·土，生肖牛，配丑时 1–3 点。',
  寅:'第三位·木，生肖虎，配寅时 3–5 点，亦为正月。', 卯:'第四位·木，生肖兔，配卯时 5–7 点。',
  辰:'第五位·土，生肖龙，配辰时 7–9 点。', 巳:'第六位·火，生肖蛇，配巳时 9–11 点。',
  午:'第七位·火，生肖马，午时 11–13 点，日中最盛。', 未:'第八位·土，生肖羊，配未时 13–15 点。',
  申:'第九位·金，生肖猴，配申时 15–17 点。', 酉:'第十位·金，生肖鸡，配酉时 17–19 点。',
  戌:'第十一位·土，生肖狗，配戌时 19–21 点。', 亥:'第十二位·水，生肖猪，配亥时 21–23 点。'
};

const TREASURY = [
  { key:'nayin', n:'纳音谱', c:'#8a6a3a' },
  { key:'shen', n:'神煞 · 十神', c:'#5b7db1' },
  { key:'card', n:'蒙学字卡', c:'#6a9955' }
];

function jiaziList() {
  const out = [];
  GAN_A.forEach((g, i) => ZHI_A.forEach((z, j) => { if ((i % 2) === (j % 2)) out.push(g + z); }));
  return out;
}

const TRE_ITEMS = (function () {
  const out = { nayin: [], shen: [], card: [] };
  try {
    jiaziList().forEach(gz => out.nayin.push({ k:'N' + gz, n:gz, x:(CORPUS.nayin[gz] || '').slice(0, 60) || '李虚中命书评语', src:'《李虚中命书》' }));
    SHISHEN.forEach(s => out.shen.push({ k:'S' + s, n:s, x:SHISHEN_DEF[s], src:'《子平真诠》' }));
    Object.keys(CORPUS.shashen || {}).slice(0, 19).forEach(s => {
      const it = CORPUS.shashen[s];
      out.shen.push({ k:'H' + s, n:s, x:(it.bai || it.wen || '').slice(0, 60), src:it.src || '《三命通会》' });
    });
    GAN_A.forEach(g => out.card.push({ k:'C' + g, n:g, x:GAN_CARD[g] || '', src:'干支配五行' }));
    ZHI_A.forEach(z => out.card.push({ k:'C' + z, n:z, x:ZHI_CARD[z] || '', src:'地支配生肖时辰' }));
  } catch (e) {}
  return out;
})();

const TRE_TOTAL = TRE_ITEMS.nayin.length + TRE_ITEMS.shen.length + TRE_ITEMS.card.length;

export { TREASURY, TRE_ITEMS, TRE_TOTAL, SHISHEN_DEF, GAN_CARD, ZHI_CARD, jiaziList };
export default { TREASURY, TRE_ITEMS, TRE_TOTAL };
