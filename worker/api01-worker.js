/**
 * AI 解释代理 Worker（ES module / Workers AI binding 版）
 *
 * 双通道：
 * 1. 主通道：Agnes（API_KEY secret），质量好
 * 2. 兜底通道：Cloudflare Workers AI（env.AI 原生绑定，免 token / 免账号 ID）
 *
 * 当 Agnes 返回 429（限流）或网络失败时，自动切换到 Workers AI，
 * 前端无感知。所有请求/响应仍是 OpenAI 兼容的 SSE 格式。
 *
 * 绑定（Cloudflare Dashboard → Worker → 设置 → 绑定/变量）：
 * - API_KEY（机密）：Agnes 上游 API Key，必填（主通道）
 * - AI（Workers AI 绑定）：兜底通道，免密，绑定名必须为 AI
 * - AI_CACHE（可选 KV）：缓存成功结果，减少上游调用
 * - UPSTREAM_API（可选变量）：自定义上游地址
 *
 * 部署：ES module 格式，需通过 Dashboard 粘贴或 wrangler deploy 部署。
 */

const DEFAULT_UPSTREAM_API = "https://apihub.agnes-ai.com/v1/chat/completions";
const WORKERS_AI_MODEL = "@cf/zai-org/glm-4.7-flash";
const RATE_LIMIT = 30;
const RATE_LIMIT_WINDOW = 60;
const CACHE_TTL_SECONDS = 60 * 60 * 24;

const rateLimitStore = new Map();

function getUpstreamApi(env) {
  return env.UPSTREAM_API || DEFAULT_UPSTREAM_API;
}

function getClientKey(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown-ip";
  const origin = request.headers.get("Origin") || request.headers.get("Referer") || "unknown-origin";
  return `${ip}:${origin}`;
}

function checkRateLimit(clientKey) {
  const now = Date.now();
  const windowMs = RATE_LIMIT_WINDOW * 1000;
  const entry = rateLimitStore.get(clientKey) || { count: 0, windowStart: now };

  if (now - entry.windowStart >= windowMs) {
    entry.count = 0;
    entry.windowStart = now;
  }

  if (entry.count >= RATE_LIMIT) {
    const retryAfter = Math.max(1, Math.ceil((entry.windowStart + windowMs - now) / 1000));
    return { allowed: false, remaining: 0, retryAfter };
  }

  entry.count++;
  rateLimitStore.set(clientKey, entry);
  return { allowed: true, remaining: RATE_LIMIT - entry.count, retryAfter: 0 };
}

function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function addCorsHeaders(headers) {
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  headers.set("Access-Control-Max-Age", "86400");
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  const headers = new Headers();
  headers.set("Content-Type", "application/json; charset=utf-8");
  addCorsHeaders(headers);
  for (const [key, value] of Object.entries(extraHeaders)) {
    headers.set(key, String(value));
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function decorateResponse(contentType, rateLimit, extra = {}) {
  const headers = new Headers();
  addCorsHeaders(headers);
  headers.set("Content-Type", contentType || "text/event-stream; charset=utf-8");
  headers.set("X-Accel-Buffering", "no");
  headers.set("Cache-Control", "no-cache");
  headers.set("X-RateLimit-Limit", String(RATE_LIMIT));
  headers.set("X-RateLimit-Remaining", String(rateLimit.remaining));
  for (const [key, value] of Object.entries(extra)) {
    headers.set(key, String(value));
  }
  return headers;
}

/** 透传上游流，同时后台写 KV 缓存 */
function streamWithCache(ctx, upstreamResponse, rateLimit, cacheKey, cache, extra) {
  const headers = decorateResponse(upstreamResponse.headers.get("Content-Type"), rateLimit, extra);
  if (cache && upstreamResponse.body) {
    const [toClient, toCache] = upstreamResponse.body.tee();
    ctx.waitUntil(
      (async () => {
        try {
          const text = await new Response(toCache).text();
          if (text.length > 0 && text.length < 1024 * 1024) {
            await cache.put(cacheKey, text, { expirationTtl: CACHE_TTL_SECONDS });
          }
        } catch (e) {
          console.warn("写入 AI 缓存失败:", e);
        }
      })()
    );
    return new Response(toClient, { status: 200, headers });
  }
  return new Response(upstreamResponse.body, { status: 200, headers });
}

/**
 * 从 Workers AI 原生流的单个数据块里提取增量文本。
 * 兼容三种格式：OpenAI choices / 原生 response / 裸文本。
 */
function extractDelta(data) {
  if (typeof data === "string") return data;
  if (!data || typeof data !== "object") return "";
  const openai = data.choices?.[0]?.delta?.content;
  if (typeof openai === "string") return openai;
  if (typeof data.response === "string") return data.response;
  if (typeof data.text === "string") return data.text;
  return "";
}

/**
 * 调用 Workers AI 原生绑定（免 token / 免账号 ID）。
 * 返回 ReadableStream，或 null 表示不可用。
 */
async function callWorkersAIBinding(bodyText, env) {
  if (!env.AI) return null;

  let body;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return null;
  }

  const input = {
    messages: body.messages,
    stream: true,
  };
  if (typeof body.temperature === "number") input.temperature = body.temperature;

  // glm-4.7-flash 支持 reasoning；关闭思考可显著加快首字输出。
  // 若模型不接受该参数，则去掉后重试一次。
  try {
    return await env.AI.run(WORKERS_AI_MODEL, {
      ...input,
      chat_template_kwargs: { enable_thinking: false },
    });
  } catch (e) {
    console.warn("Workers AI 带思考参数调用失败，去掉后重试:", e);
  }

  try {
    return await env.AI.run(WORKERS_AI_MODEL, input);
  } catch (e) {
    console.warn("Workers AI binding 调用失败:", e);
    return null;
  }
}

/**
 * 把 Workers AI 原生流转换成前端期望的 OpenAI SSE 格式，
 * 同时把完整 SSE 写进 KV 缓存（缓存命中时前端能原样解析）。
 */
function streamWorkersAIWithCache(ctx, aiStream, rateLimit, cacheKey, cache) {
  const headers = decorateResponse("text/event-stream; charset=utf-8", rateLimit, {
    "X-AI-Provider": "workers-ai",
    "X-Cache": "MISS",
  });

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = aiStream.getReader();
  let buffer = "";
  let cacheText = "";

  function parseLine(line) {
    const trimmed = line.trim();
    if (!trimmed || trimmed === "[DONE]" || trimmed === "data: [DONE]") return "";
    const payload = trimmed.startsWith("data:") ? trimmed.slice(5).trim() : trimmed;
    if (!payload) return "";
    let parsed;
    try {
      parsed = JSON.parse(payload);
    } catch {
      parsed = payload;
    }
    return extractDelta(parsed);
  }

  function emit(delta, controller) {
    const chunk = {
      choices: [{ index: 0, delta: { content: delta }, finish_reason: null }],
      model: WORKERS_AI_MODEL,
    };
    const sse = `data: ${JSON.stringify(chunk)}\n\n`;
    controller.enqueue(encoder.encode(sse));
    return sse;
  }

  const output = new ReadableStream({
    async pull(controller) {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            if (buffer.trim()) {
              const delta = parseLine(buffer);
              if (delta) cacheText += emit(delta, controller);
            }
            cacheText += "data: [DONE]\n\n";
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            if (cache && cacheText.length > 0 && cacheText.length < 1024 * 1024) {
              ctx.waitUntil(
                cache.put(cacheKey, cacheText, { expirationTtl: CACHE_TTL_SECONDS })
                  .catch((e) => console.warn("写入 AI 缓存失败:", e))
              );
            }
            controller.close();
            return;
          }

          buffer += decoder.decode(value, { stream: true });
          let idx;
          let emitted = false;
          while ((idx = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, idx);
            buffer = buffer.slice(idx + 1);
            const delta = parseLine(line);
            if (delta) {
              cacheText += emit(delta, controller);
              emitted = true;
            }
          }
          // 每次 pull 至少消费一批数据后返回，避免单次拉取得过多
          if (emitted) return;
        }
      } catch (e) {
        console.error("Workers AI 流处理失败:", e);
        controller.error(e);
      }
    },
  });

  return new Response(output, { status: 200, headers });
}

async function handleRequest(request, env, ctx) {
  if (request.method === "OPTIONS") {
    const headers = new Headers();
    addCorsHeaders(headers);
    return new Response(null, { status: 204, headers });
  }

  const rateLimit = checkRateLimit(getClientKey(request));
  if (!rateLimit.allowed) {
    return jsonResponse(
      { error: "请求过于频繁，请稍后再试", retryAfter: rateLimit.retryAfter },
      429,
      { "Retry-After": String(rateLimit.retryAfter) }
    );
  }

  const bodyText = await request.text();
  const cache = env.AI_CACHE || null;
  const cacheKey = `ai:${hashText(bodyText)}`;

  if (cache) {
    try {
      const cached = await cache.get(cacheKey);
      if (cached) {
        const headers = new Headers({
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
          "X-Accel-Buffering": "no",
          "X-Cache": "HIT",
        });
        addCorsHeaders(headers);
        headers.set("X-RateLimit-Remaining", String(rateLimit.remaining));
        return new Response(cached, { status: 200, headers });
      }
    } catch (e) {
      console.warn("读取 AI 缓存失败:", e);
    }
  }

  const apiKey = env.API_KEY || "";
  let upstreamResponse = null;

  // 主通道：Agnes
  if (apiKey) {
    try {
      upstreamResponse = await fetch(getUpstreamApi(env), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: bodyText,
        cf: { cacheTtl: 0, cacheEverything: false },
      });
    } catch (e) {
      console.warn("Agnes 请求失败，尝试 Workers AI:", e);
      upstreamResponse = null;
    }
  }

  const agnesOk = upstreamResponse && upstreamResponse.ok;
  const agnesLimited = upstreamResponse && upstreamResponse.status === 429;

  if (agnesOk) {
    return streamWithCache(ctx, upstreamResponse, rateLimit, cacheKey, cache, {
      "X-AI-Provider": "agnes",
      "X-Cache": "MISS",
    });
  }

  // 兜底通道：Workers AI binding（Agnes 限流、失败或未配置时）
  const aiStream = await callWorkersAIBinding(bodyText, env);
  if (aiStream && typeof aiStream.getReader === "function") {
    return streamWorkersAIWithCache(ctx, aiStream, rateLimit, cacheKey, cache);
  }

  // 两条通道都不可用：返回结构化错误，前端走本地资料兜底
  if (agnesLimited) {
    const retryAfterRaw = upstreamResponse.headers.get("Retry-After");
    const retryAfter = Number(retryAfterRaw);
    const seconds = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.ceil(retryAfter) : undefined;
    return jsonResponse(
      {
        error: seconds
          ? `AI 服务限流，约 ${seconds} 秒后可重试`
          : "AI 服务限流，请稍后再试",
        retryAfter: seconds,
      },
      429,
      { "X-Upstream-Error": "rate-limited" }
    );
  }

  if (upstreamResponse && !upstreamResponse.ok) {
    const errorText = await upstreamResponse.text();
    return jsonResponse(
      { error: `AI 服务返回 ${upstreamResponse.status}`, detail: errorText.slice(0, 200) },
      upstreamResponse.status
    );
  }

  return jsonResponse({ error: "AI 服务暂时不可用，请稍后重试" }, 503);
}

export default {
  async fetch(request, env, ctx) {
    return handleRequest(request, env, ctx);
  },
};
