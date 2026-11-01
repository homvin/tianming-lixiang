// 天命长安 · 云服务 LLM 客户端封装
// 只封装「小观」真大模型对话所需的初始化与流式调用。
// 设计要点：
//  - 小程序端不加载 SDK（轻趣专区仅 H5 暴露），用 UNI_PLATFORM 守卫；
//  - 动态 import 以便构建期不被强制打进小程序包；
//  - 初始化失败/不可用时返回 null，由调用方降级（绝不静默伪造）。
import { CLOUD_PUBLIC } from '../data/cloud-public.js';

let cloud = null;
let initPromise = null;

function platformIsH5() {
  // uni-app 构建期会把 process.env.UNI_PLATFORM 替换成当前平台串
  if (typeof process === 'undefined' || !process.env || !process.env.UNI_PLATFORM) return true;
  return process.env.UNI_PLATFORM === 'h5';
}

/**
 * 初始化云客户端（幂等）。非 H5 端返回 null。
 * 失败时把 initPromise 置空，允许后续重试。
 */
export function ensureCloud() {
  if (cloud) return Promise.resolve(cloud);
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (!platformIsH5()) { cloud = null; return null; }
    try {
      const mod = await import('@tencent-ai/workbuddy-cloud-sdk');
      const factory = mod.createWorkBuddyCloud || (mod.default && mod.default.createWorkBuddyCloud);
      if (!factory) throw new Error('sdk-factory-missing');
      cloud = factory({
        endpoint: CLOUD_PUBLIC.endpoint,
        oauthRelayBaseUrl: CLOUD_PUBLIC.oauthRelayBaseUrl,
        publishableKey: CLOUD_PUBLIC.publishableKey,
      });
      return cloud;
    } catch (e) {
      console.error('[cloud] init 失败:', e);
      cloud = null;
      initPromise = null; // 允许重试
      return null;
    }
  })();
  return initPromise;
}

export function cloudReady() { return !!cloud; }

/** 取第一个可用模型；空列表返回 null */
export async function pickModel() {
  const c = await ensureCloud();
  if (!c) return null;
  try {
    const models = await c.llm.models.list();
    const list = Array.isArray(models) ? models : [];
    const m = list.find((x) => x && x.disabled !== true);
    return m || null;
  } catch (e) {
    console.error('[cloud] 模型列表获取失败:', e);
    return null;
  }
}

/**
 * 流式对话。逐块 yield 文本片段。
 * @param {object} opt
 * @param {object} opt.model  由 pickModel 选中的模型对象
 * @param {Array}  opt.messages OpenAI 风格消息数组（含 system 首条）
 * @param {string} [opt.conversationId] 应用侧会话 ID（同一对话复用）
 * @param {AbortSignal} [opt.signal] 中止信号
 */
export async function* streamChat({ model, messages, conversationId, signal }) {
  const c = await ensureCloud();
  if (!c) throw new Error('cloud-unavailable');
  for await (const chunk of c.llm.chat.completions.create({
    model: model.id,
    messages,
    stream: true,
    stream_options: { include_usage: true },
    temperature: 0.9,
    signal,
  })) {
    const choice = chunk && chunk.choices && chunk.choices[0];
    const delta = choice && choice.delta;
    if (delta && delta.content) yield delta.content;
  }
}
