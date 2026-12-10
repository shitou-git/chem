/**
 * AI 解释服务 - 调用 Agnes 模型 API
 * 用于解释化学反应的原理、应用和注意事项
 * 支持流式输出，提升用户体验
 *
 * 当上游限流（429 / Cloudflare 1015）或服务不可用时，自动回退到本地反应库，
 * 保证「AI 解释」入口始终能给出有价值的内容，而不是直接报错。
 */

import { REACTIONS, type ChemicalReaction } from "../data/reactions";

const API_BASE_URL = import.meta.env.VITE_AGNES_API_URL || "https://api.chatlz.dpdns.org";
const DIRECT_API_URL =
  import.meta.env.VITE_AGNES_DIRECT_API_URL || "https://apihub.agnes-ai.com";
const MODEL = import.meta.env.VITE_AGNES_MODEL || "agnes-3.0-flash";

/** 用户自带 Key 只保存在本机浏览器，不进入仓库、不发送到我们的代理 */
const LOCAL_KEY_STORAGE = "chem-lab:user-agnes-api-key";

export function getLocalApiKey(): string {
  try {
    return localStorage.getItem(LOCAL_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

export function setLocalApiKey(key: string): void {
  try {
    if (key) localStorage.setItem(LOCAL_KEY_STORAGE, key);
    else localStorage.removeItem(LOCAL_KEY_STORAGE);
  } catch {
    // 隐私模式下 localStorage 可能不可用，忽略即可
  }
}

export function clearLocalApiKey(): void {
  setLocalApiKey("");
}

export interface AIExplanation {
  principle: string;
  application: string;
  safety: string;
  extension: string;
}

export type ExplanationKey = keyof AIExplanation;

/** 本地资料兜底的原因，用于 UI 提示 */
export interface FallbackInfo {
  reason: string;
  retryAfterSeconds?: number;
}

export interface StreamCallbacks {
  onUpdate: (partial: Partial<AIExplanation>, currentKey: ExplanationKey | null) => void;
  onDone: (result: AIExplanation) => void;
  onError: (error: Error) => void;
  /** 命中本地资料兜底时触发（可选） */
  onFallback?: (info: FallbackInfo) => void;
}

/** 上游限流错误，携带 Retry-After 便于 UI 展示等待时间 */
export class RateLimitError extends Error {
  readonly retryAfterSeconds?: number;

  constructor(message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "RateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseRetryAfter(response: Response, errorText?: string): number | undefined {
  // 优先读响应头
  const raw = response.headers.get("Retry-After");
  if (raw) {
    const seconds = Number(raw);
    if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
  }
  // 代理把等待秒数放在响应体 JSON 里（如 {"retryAfter": 530}），兼容读取
  if (errorText) {
    try {
      const data = JSON.parse(errorText) as { retryAfter?: unknown };
      const seconds = Number(data.retryAfter);
      if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
    } catch {
      // 非 JSON 响应体，忽略
    }
  }
  return undefined;
}

function describeHttpError(status: number, errorText: string, retryAfter?: number): Error {
  if (status === 429) {
    const hint = retryAfter ? `，约 ${retryAfter} 秒后可重试` : "，请稍后再试";
    return new RateLimitError(`AI 服务当前请求过多${hint}`, retryAfter);
  }
  if (status === 401 || status === 403) {
    return new Error("API Key 无效或已过期，请检查本地填写的密钥");
  }
  if (status >= 500) {
    return new Error(`AI 服务暂时不可用（${status}）`);
  }
  return new Error(`API 请求失败: ${status} - ${errorText.slice(0, 120)}`);
}

const SECTION_MARKERS: Record<string, ExplanationKey> = {
  "【反应原理】": "principle",
  "【工业应用】": "application",
  "【安全提示】": "safety",
  "【延伸知识】": "extension",
};

export const SYSTEM_PROMPT = `你是一位专业的化学教师，擅长用通俗易懂的语言解释化学反应。
请从以下四个方面解释给定的化学反应，每个部分用简短的段落回答（50-100字）：

请严格按照以下格式输出，使用中文方括号标记每个部分：
【反应原理】为什么这些物质能发生反应？从化学键、电子转移、能量变化等角度简要说明。
【工业应用】这个反应在工业生产或日常生活中有什么实际用途？
【绝对禁止】：禁止将“消耗某物质的反应”说成是“制备该物质的方法”。例如：严禁说“氢气燃烧是制取氢气的方法”，严禁说“碳燃烧是制取碳的方法”。如果是燃烧反应，只能写其作为能源（如燃料、电池）或焊接等应用。
【安全提示】进行这个反应时需要注意哪些安全问题？
【延伸知识】有哪些相关的化学反应或知识点值得了解？

【化学事实硬约束，必须遵守】
1. 氧化还原方向绝不能说反：氧化数升高 = 被氧化 = 失去电子 = 还原剂；氧化数降低 = 被还原 = 得到电子 = 氧化剂。
2. 醛基（—CHO）被氧化成羧基/羧酸盐（—COOH / —COO⁻）时，碳的氧化数由 +1 升到 +3，失去 2 个电子，醛基是还原剂；银氨络离子中的 Ag⁺ 得到电子生成 Ag(0)，是氧化剂。不得把醛基说成“处于最高氧化态”或“被还原为羧基”。
3. 判断氧化态只依据给出的方程式，不要臆造电子数或氧化态；不确定时只陈述教材结论。
4. 方程式中的 ↑ / ↓ 只表示气体或沉淀，不代表电子得失方向；⇌ 表示可逆。
5. 表述要与给定方程式一致：若产物写成羧酸盐，就说生成羧酸盐；若写成羧酸，则说明碱性体系中没有游离羧酸大量存在。
6. 不要把“氧化”和“还原”混用在同一句话里描述同一个物质；写完后自查一遍主谓宾是否自洽。
7. 不要杜撰人名反应、专业术语或工业名称；不确定时使用教材通用说法（如银镜反应用于制镜、保温瓶镀银）。
8. 断言某物质“既是氧化剂又是还原剂”前，必须确认该物质中有至少两种元素的氧化数发生相反方向的变化（歧化）。若该物质中只有一种元素被还原或只被氧化，不得这样表述。例如 Na₂O₂ + SO₂ → Na₂SO₄ 中过氧键的氧只被还原，过氧化钠只作氧化剂；SO₂ 中的硫被氧化。
9. 反应条件必须与方程式中的产物自洽：还原产物为 MnO₂ / KOH 时是中性或碱性条件，酸性高锰酸钾的还原产物为 Mn²⁺；酸性条件下不会生成 KOH，也不会有大量游离羧酸盐；氮气与氧气放电只生成 NO，不会直接生成 N₂O 或 N₂O₅。
10. 不要把无关反应的现象套到当前反应上（例如把氯水使石蕊先红后褪色写成 HClO + H₂O₂ 的现象）；描述的颜色、气体、沉淀必须与给定方程式的产物一致。
11. 严格区分反应物与产物，不得把消耗某物质的反应说成制取该物质，也不得把以该物质为反应物的其他反应说成本反应的用途。例如 2H₂ + O₂ → 2H₂O 消耗氢气生成水，用途是氢氧燃料电池、火箭推进、氢氧焰切割等，不是工业制氢方法；合成氨（N₂ + H₂）和合成盐酸（H₂ + Cl₂）是氢气的其他反应，不是本反应的用途。工业应用和日常生活用途必须属于本反应本身，不得套用其他反应的用途：氧炔焰是乙炔燃烧，家用燃气灶主要是甲烷燃烧，都不是氢氧反应的用途。

格式注意事项：
1. 每个标记独占一行
2. 内容紧跟在标记后面
3. 不要使用 JSON 格式
4. 不要添加额外的引言或结语
5. 按顺序输出四个部分
6. 【绝对禁止】这一段是给你内部遵守的规则，绝对不要作为输出章节原样打印出来`;

function buildUserPrompt(
  equation: string,
  productName: string,
  condition: string,
  type: string,
  ionicEquation?: string
): string {
  let prompt = `请解释以下化学反应：
- 方程式：${equation}
- 产物：${productName}
- 反应条件：${condition}
- 反应类型：${type}`;
  if (ionicEquation) {
    prompt += `\n- 离子方程式：${ionicEquation}`;
  }
  prompt += "\n- 请严格依据上述方程式判断氧化还原方向与电子得失，不要引入与方程式矛盾的结论。";
  return prompt;
}

/** 模型偶尔会把【绝对禁止】当成输出章节原样打印，这里在解析前剔除，避免污染展示内容 */
export function stripLeakedBanSection(text: string): string {
  const marker = "【绝对禁止】";
  const start = text.indexOf(marker);
  if (start === -1) return text;
  let end = text.length;
  for (const known of Object.keys(SECTION_MARKERS)) {
    const idx = text.indexOf(known, start + marker.length);
    if (idx !== -1 && idx < end) end = idx;
  }
  return text.slice(0, start) + text.slice(end);
}

function parseStreamContent(
  fullText: string
): { partial: Partial<AIExplanation>; currentKey: ExplanationKey | null } {
  const result: Partial<AIExplanation> = {};
  const content = stripLeakedBanSection(fullText);

  // 找到所有标记的位置
  const foundMarkers: { key: ExplanationKey; start: number; end: number }[] = [];
  for (const [marker, key] of Object.entries(SECTION_MARKERS)) {
    const idx = content.indexOf(marker);
    if (idx !== -1) {
      foundMarkers.push({ key, start: idx, end: idx + marker.length });
    }
  }

  if (foundMarkers.length === 0) {
    return { partial: result, currentKey: null };
  }

  foundMarkers.sort((a, b) => a.start - b.start);

  // 提取每个标记的内容
  for (let i = 0; i < foundMarkers.length; i++) {
    const current = foundMarkers[i];
    const next = foundMarkers[i + 1];
    const contentEnd = next ? next.start : content.length;
    result[current.key] = content.slice(current.end, contentEnd).trim();
  }

  // 当前正在生成的段落是最后一个找到的标记
  const currentKey = foundMarkers[foundMarkers.length - 1].key;
  return { partial: result, currentKey };
}

/** 方程式归一化：忽略空格、系数、上下标和箭头写法差异 */
function normalizeEquation(equation: string): string {
  return equation
    .replace(/\s+/g, "")
    .replace(/[₀-₉]/g, (ch) => "₀₁₂₃₄₅₆₇₈₉".indexOf(ch).toString())
    .replace(/→|⇌|=/g, "→")
    .replace(/[↑↓]/g, "")
    .toLowerCase();
}

function findReaction(
  equation: string,
  productName: string
): ChemicalReaction | undefined {
  const target = normalizeEquation(equation);
  return (
    REACTIONS.find((r) => normalizeEquation(r.equation) === target) ||
    REACTIONS.find((r) => r.productName === productName) ||
    REACTIONS.find((r) => r.productName.includes(productName) && productName.length > 0)
  );
}

/**
 * 用内置反应库构造兜底解释。
 * 不依赖网络，覆盖全部 561 条反应，且包含现象/用途/安全/相关反应等字段。
 */
export function buildFallbackExplanation(
  equation: string,
  productName: string,
  condition: string,
  type: string,
  ionicEquation?: string
): AIExplanation | undefined {
  const reaction = findReaction(equation, productName);
  if (!reaction) return undefined;

  const principleParts = [reaction.description];
  if (condition) principleParts.push(`反应条件：${condition}。`);
  if (reaction.phenomenon) principleParts.push(`实验现象：${reaction.phenomenon}`);

  const applicationParts: string[] = [];
  if (reaction.industrialUse) applicationParts.push(`工业用途：${reaction.industrialUse}`);
  if (reaction.dailyLife) applicationParts.push(`生活应用：${reaction.dailyLife}`);
  if (!applicationParts.length) {
    applicationParts.push(
      `${reaction.productName}是重要的化工原料或实验试剂，其用途由本身的酸碱性、氧化还原性等性质决定。`
    );
  }

  const safety =
    reaction.safety ||
    "常规实验室安全操作：佩戴护目镜和实验服，在通风良好的环境中进行，远离明火并遵守教师指导。";

  const extensionParts: string[] = [];
  if (ionicEquation) extensionParts.push(`离子方程式：${ionicEquation}。`);
  if (reaction.enthalpy) extensionParts.push(`能量变化：${reaction.enthalpy}。`);
  const related = (reaction.relatedReactions || [])
    .map((id) => REACTIONS.find((r) => r.id === id)?.equation)
    .filter((eq): eq is string => Boolean(eq))
    .slice(0, 3);
  if (related.length) extensionParts.push(`可对比的相关反应：${related.join("；")}。`);
  if (!extensionParts.length) {
    extensionParts.push(
      `本反应属于${reaction.type || type}反应，可结合反应物的类别和条件去理解同类反应的规律。`
    );
  }

  return {
    principle: principleParts.join(" "),
    application: applicationParts.join(" "),
    safety,
    extension: extensionParts.join(" "),
  };
}

export async function streamExplanation(
  equation: string,
  productName: string,
  condition: string,
  type: string,
  callbacks: StreamCallbacks,
  ionicEquation?: string,
  signal?: AbortSignal
): Promise<void> {
  const { onUpdate, onDone, onError, onFallback } = callbacks;

  try {
    // 如果用户在本机填写了自己的 Key，则直连上游，绕开共享代理的限流
    const localKey = getLocalApiKey().trim();
    const endpoint = localKey
      ? `${DIRECT_API_URL}/v1/chat/completions`
      : `${API_BASE_URL}/v1/chat/completions`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (localKey) {
      headers["Authorization"] = `Bearer ${localKey}`;
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(equation, productName, condition, type, ionicEquation) },
        ],
        temperature: 0.4,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API 错误响应:", response.status, errorText);
      throw describeHttpError(response.status, errorText, parseRetryAfter(response, errorText));
    }

    if (!response.body) {
      throw new Error("响应体为空，无法进行流式读取");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let fullContent = "";
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (!trimmed.startsWith("data:")) continue;

        const dataStr = trimmed.slice(5).trim();
        if (dataStr === "[DONE]") continue;

        try {
          const data = JSON.parse(dataStr);
          const delta = data.choices?.[0]?.delta;
          const content = delta?.content || "";
          const reasoningContent = delta?.reasoning_content || "";

          if (content) {
            fullContent += content;
            const { partial, currentKey } = parseStreamContent(fullContent);
            onUpdate(partial, currentKey);
          }

          if (reasoningContent) {
            // 忽略思考过程
          }
        } catch {
          // 解析失败跳过这一行
          console.warn("流式数据解析失败:", dataStr);
        }
      }
    }

    if (buffer) {
      const trimmed = buffer.trim();
      if (trimmed.startsWith("data:")) {
        const dataStr = trimmed.slice(5).trim();
        if (dataStr !== "[DONE]") {
          try {
            const data = JSON.parse(dataStr);
            const delta = data.choices?.[0]?.delta;
            const content = delta?.content || "";
            if (content) {
              fullContent += content;
            }
          } catch {
            // 忽略
          }
        }
      }
    }

    const { partial } = parseStreamContent(fullContent);
    const finalResult: AIExplanation = {
      principle: partial.principle || "",
      application: partial.application || "",
      safety: partial.safety || "",
      extension: partial.extension || "",
    };

    if (!Object.values(finalResult).some((v) => v.length > 0)) {
      throw new Error("AI 返回内容为空");
    }

    onDone(finalResult);
  } catch (error) {
    if (signal?.aborted) return;

    const err = error instanceof Error ? error : new Error(String(error));
    console.error("AI 流式解释失败，准备使用本地资料兜底:", err);

    const fallback = buildFallbackExplanation(
      equation,
      productName,
      condition,
      type,
      ionicEquation
    );

    if (fallback) {
      onFallback?.({
        reason: err.message,
        retryAfterSeconds: err instanceof RateLimitError ? err.retryAfterSeconds : undefined,
      });
      onUpdate(fallback, null);
      onDone(fallback);
      return;
    }

    onError(err);
  }
}

// AI 解释持久化缓存（localStorage）
// 刷新页面后仍可保留，避免重复调用 API
// v2：提示词加入氧化还原硬约束后，旧缓存中的错误解释必须失效
const CACHE_STORAGE_KEY = "chem-lab:ai-explanations-v2";
const explanationCache = new Map<string, AIExplanation>();

// 初始化时从 localStorage 加载历史缓存
function loadCacheFromStorage(): void {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, AIExplanation>;
    for (const [key, value] of Object.entries(parsed)) {
      explanationCache.set(key, value);
    }
  } catch (e) {
    console.warn("加载 AI 解释缓存失败:", e);
  }
}

function saveCacheToStorage(): void {
  try {
    const obj: Record<string, AIExplanation> = {};
    explanationCache.forEach((value, key) => {
      obj[key] = value;
    });
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {
    // localStorage 容量不足时，清理一半最旧的数据后重试
    console.warn("保存 AI 解释缓存失败，尝试清理后重试:", e);
    try {
      const keys = Array.from(explanationCache.keys());
      if (keys.length > 10) {
        // 删除前一半（较旧）的缓存
        const toRemove = keys.slice(0, Math.floor(keys.length / 2));
        toRemove.forEach((k) => explanationCache.delete(k));
        const obj: Record<string, AIExplanation> = {};
        explanationCache.forEach((value, key) => {
          obj[key] = value;
        });
        localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
      }
    } catch (e2) {
      console.warn("清理后仍保存失败，放弃持久化:", e2);
    }
  }
}

// 启动时加载历史缓存
if (typeof window !== "undefined" && window.localStorage) {
  loadCacheFromStorage();
}

export function getCachedExplanation(
  equation: string,
  productName: string
): AIExplanation | undefined {
  const cacheKey = `${equation}|${productName}`;
  return explanationCache.get(cacheKey);
}

export function cacheExplanation(
  equation: string,
  productName: string,
  explanation: AIExplanation
): void {
  const cacheKey = `${equation}|${productName}`;
  explanationCache.set(cacheKey, explanation);
  saveCacheToStorage();
}

/**
 * 回放已缓存的 AI 解释，模拟流式输出效果
 * 按 principle → application → safety → extension 顺序逐段、逐字块推送
 * 让用户从历史缓存加载时也有"正在生成"的视觉体验
 *
 * @param explanation 已缓存的完整解释
 * @param callbacks 同 streamExplanation 的回调
 * @param signal 可选的 AbortSignal，用于中止回放
 */
export function replayCachedExplanation(
  explanation: AIExplanation,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): void {
  const { onUpdate, onDone } = callbacks;

  // 段落顺序与字符块大小、间隔（兼顾流畅与快速）
  const SECTIONS: { key: ExplanationKey; text: string }[] = [
    { key: "principle", text: explanation.principle || "" },
    { key: "application", text: explanation.application || "" },
    { key: "safety", text: explanation.safety || "" },
    { key: "extension", text: explanation.extension || "" },
  ];

  const CHUNK_SIZE = 4; // 每次推进 4 个字符
  const INTERVAL_MS = 16; // 每 16ms 推进一次（约 250 字/秒）
  const SECTION_GAP_MS = 280; // 段落切换间停顿

  const timers: ReturnType<typeof setTimeout>[] = [];
  const currentPartial: Partial<AIExplanation> = {};
  let currentKey: ExplanationKey | null = null;
  let totalScheduled = 0;

  const schedule = (fn: () => void, delay: number) => {
    totalScheduled += delay;
    const t = setTimeout(fn, totalScheduled);
    timers.push(t);
  };

  const checkAborted = (): boolean => {
    if (signal?.aborted) {
      timers.forEach(clearTimeout);
      return true;
    }
    return false;
  };

  SECTIONS.forEach((section, sIdx) => {
    if (!section.text) return;

    // 进入该段落：设置 currentKey
    schedule(() => {
      if (checkAborted()) return;
      currentKey = section.key;
      if (!currentPartial[section.key]) {
        currentPartial[section.key] = "";
      }
      onUpdate({ ...currentPartial }, currentKey);
    }, sIdx === 0 ? 0 : SECTION_GAP_MS);

    // 逐字符块推进
    const text = section.text;
    let pos = 0;
    while (pos < text.length) {
      const next = Math.min(pos + CHUNK_SIZE, text.length);
      const slice = text.slice(pos, next);
      schedule(() => {
        if (checkAborted()) return;
        currentPartial[section.key] = (currentPartial[section.key] || "") + slice;
        onUpdate({ ...currentPartial }, currentKey);
      }, INTERVAL_MS);
      pos = next;
    }
  });

  // 全部完成
  schedule(() => {
    if (checkAborted()) return;
    onDone(explanation);
  }, SECTION_GAP_MS);
}
