import { useState, useEffect, useRef } from "react";
import { X, Loader2, AlertCircle, Lightbulb, Factory, Shield, BookOpen, KeyRound } from "lucide-react";
import {
  streamExplanation,
  replayCachedExplanation,
  getCachedExplanation,
  cacheExplanation,
  getLocalApiKey,
  setLocalApiKey,
  clearLocalApiKey,
  type AIExplanation,
  type ExplanationKey,
  type FallbackInfo,
} from "@/services/aiExplainService";
import { cn } from "@/lib/utils";

interface AIExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  equation: string;
  productName: string;
  condition: string;
  type: string;
  ionicEquation?: string;
}

export default function AIExplainModal({
  isOpen,
  onClose,
  equation,
  productName,
  condition,
  type,
  ionicEquation,
}: AIExplainModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fallbackInfo, setFallbackInfo] = useState<FallbackInfo | null>(null);
  const [localApiKey, setLocalApiKeyState] = useState(() => getLocalApiKey());
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [keyDraft, setKeyDraft] = useState(() => getLocalApiKey());
  const [explanation, setExplanation] = useState<Partial<AIExplanation>>({});
  const [currentKey, setCurrentKey] = useState<ExplanationKey | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setLoading(false);
      setError(null);
      setFallbackInfo(null);
      setExplanation({});
      setCurrentKey(null);
      setIsComplete(false);
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current = document.activeElement as HTMLElement;

    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const handleFocusTrap = (e: FocusEvent) => {
      if (!modalRef.current) return;
      if (!modalRef.current.contains(e.target as Node)) {
        e.stopPropagation();
        closeButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("focus", handleFocusTrap, true);

    const focusTimer = setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    const cached = getCachedExplanation(equation, productName);
    if (cached) {
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);
      setFallbackInfo(null);
      setExplanation({});
      setCurrentKey(null);
      setIsComplete(false);

      replayCachedExplanation(
        cached,
        {
          onUpdate: (partial, key) => {
            setExplanation(partial);
            setCurrentKey(key);
            setLoading(false);
          },
          onDone: (result) => {
            setExplanation(result);
            setIsComplete(true);
            setCurrentKey(null);
            setLoading(false);
          },
          onError: () => {
            setExplanation(cached);
            setIsComplete(true);
            setLoading(false);
          },
        },
        controller.signal
      );

      return () => {
        clearTimeout(focusTimer);
        controller.abort();
        document.body.style.overflow = originalOverflow;
        document.body.style.touchAction = originalTouchAction;
        document.removeEventListener("keydown", handleEscape);
        document.removeEventListener("focus", handleFocusTrap, true);
      };
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setFallbackInfo(null);
    setExplanation({});
    setCurrentKey(null);
    setIsComplete(false);

    let usedFallback = false;
    streamExplanation(equation, productName, condition, type, {
      onUpdate: (partial, key) => {
        setExplanation(partial);
        setCurrentKey(key);
        setLoading(false);
      },
      onDone: (result) => {
        setExplanation(result);
        setIsComplete(true);
        setCurrentKey(null);
        setLoading(false);
        // 本地资料不写入 AI 缓存，下一次打开仍会尝试真正的 AI 服务
        if (!usedFallback) cacheExplanation(equation, productName, result);
      },
      onError: (err) => {
        if (controller.signal.aborted) return;
        setError(err.message || "AI 解释请求失败");
        setLoading(false);
      },
      onFallback: (info) => {
        if (controller.signal.aborted) return;
        usedFallback = true;
        setFallbackInfo(info);
        setError(null);
      },
    }, ionicEquation, controller.signal);

    return () => {
      clearTimeout(focusTimer);
      controller.abort();
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("focus", handleFocusTrap, true);
    };
  }, [isOpen, equation, productName, condition, type, ionicEquation]);

  const startStream = (controller: AbortController) => {
    setLoading(true);
    setError(null);
    setFallbackInfo(null);
    setExplanation({});
    setCurrentKey(null);
    setIsComplete(false);

    let usedFallback = false;
    streamExplanation(equation, productName, condition, type, {
      onUpdate: (partial, key) => {
        setExplanation(partial);
        setCurrentKey(key);
        setLoading(false);
      },
      onDone: (result) => {
        setExplanation(result);
        setIsComplete(true);
        setCurrentKey(null);
        setLoading(false);
        if (!usedFallback) cacheExplanation(equation, productName, result);
      },
      onError: (err) => {
        if (controller.signal.aborted) return;
        setError(err.message || "AI 解释请求失败");
        setLoading(false);
      },
      onFallback: (info) => {
        if (controller.signal.aborted) return;
        usedFallback = true;
        setFallbackInfo(info);
        setError(null);
      },
    }, ionicEquation, controller.signal);
  };

  const handleRetry = () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    startStream(controller);
  };

  if (!isOpen) return null;

  const hasAnyContent = Object.values(explanation).some((v) => v && v.length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-modal-title"
        className="relative z-10 w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-2xl border border-darkroom-700 bg-darkroom-900 shadow-2xl"
        tabIndex={-1}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-darkroom-700 bg-darkroom-900 p-4 z-20">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-400" />
            <h3 id="ai-modal-title" className="text-lg font-bold text-darkroom-100">AI 反应解释</h3>
            <span
              className={cn(
                "rounded px-2 py-0.5 text-xs",
                fallbackInfo
                  ? "bg-gold-500/20 text-gold-300"
                  : "bg-amber-500/20 text-amber-400"
              )}
            >
              {fallbackInfo ? "本地资料" : "AI生成"}
            </span>
            {localApiKey && (
              <span className="rounded bg-teal-500/20 px-2 py-0.5 text-xs text-teal-300">
                直连模式
              </span>
            )}
            {!isComplete && hasAnyContent && (
              <span className="flex items-center gap-1 rounded bg-gold-500/20 px-2 py-0.5 text-xs text-gold-400">
                <span className="h-1.5 w-1.5 rounded-full bg-gold-400 animate-pulse" />
                生成中
              </span>
            )}
          </div>
          <button
            onClick={() => setShowKeyPanel((v) => !v)}
            className={cn(
              "rounded-lg p-2 transition",
              localApiKey
                ? "text-teal-400 hover:bg-darkroom-800"
                : "text-darkroom-400 hover:bg-darkroom-800 hover:text-darkroom-200"
            )}
            aria-label={showKeyPanel ? "收起 API Key 设置" : "设置 API Key"}
            title="设置本地 API Key"
          >
            <KeyRound className="h-5 w-5" />
          </button>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            className="rounded-lg p-2 text-darkroom-400 transition hover:bg-darkroom-800 hover:text-darkroom-200"
            aria-label="关闭 AI 解释"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {showKeyPanel && (
          <div className="border-b border-darkroom-800 bg-darkroom-950/80 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-darkroom-200">
              <KeyRound className="h-4 w-4 text-teal-400" />
              自带 API Key（直连模式）
            </div>
            <p className="mb-3 text-xs leading-relaxed text-darkroom-500">
              密钥只保存在当前浏览器，不会写入代码或上传到服务器。填写后将直连上游接口，可避开共享代理的限流。请仅在可信设备上使用。
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="粘贴你的 API Key（sk-...）"
                className="min-w-0 flex-1 rounded-lg border border-darkroom-700 bg-darkroom-900 px-3 py-2 text-sm text-darkroom-200 outline-none placeholder:text-darkroom-600 focus:border-teal-500"
              />
              <button
                onClick={() => {
                  const next = keyDraft.trim();
                  setLocalApiKey(next);
                  setLocalApiKeyState(next);
                  setShowKeyPanel(false);
                  if (next) handleRetry();
                }}
                className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-darkroom-900 transition hover:bg-teal-400"
              >
                保存并重试
              </button>
              {localApiKey && (
                <button
                  onClick={() => {
                    clearLocalApiKey();
                    setLocalApiKeyState("");
                    setKeyDraft("");
                  }}
                  className="rounded-lg border border-darkroom-700 px-3 py-2 text-sm text-darkroom-400 transition hover:text-darkroom-200"
                >
                  清除
                </button>
              )}
            </div>
          </div>
        )}

        <div className="border-b border-darkroom-800 bg-darkroom-950/50 p-4">
          <div className="mb-2 text-xs text-darkroom-500">化学方程式</div>
          <div className="font-mono text-xl text-teal-400">{equation}</div>
          {ionicEquation && (
            <>
              <div className="mt-3 mb-1 text-xs text-darkroom-500">离子方程式</div>
              <div className="font-mono text-lg text-gold-300">{ionicEquation}</div>
            </>
          )}
          <div className="mt-2 text-sm text-darkroom-400">
            {type} · {condition} · 生成 {productName}
          </div>
        </div>

        <div className="p-4">
          {loading && !hasAnyContent && (
            <div className="flex flex-col items-center justify-center py-12 text-darkroom-400">
              <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
              <p className="mt-4">AI 正在分析反应原理...</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center py-12 text-red-400">
              <AlertCircle className="h-8 w-8" />
              <p className="mt-4">{error}</p>
              <button
                onClick={handleRetry}
                className="mt-4 rounded-lg bg-darkroom-700 px-4 py-2 text-sm text-darkroom-300 transition hover:bg-darkroom-600"
              >
                重试
              </button>
            </div>
          )}

          {fallbackInfo && (
            <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-gold-500/30 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                {fallbackInfo.retryAfterSeconds
                  ? `AI 服务繁忙，约 ${fallbackInfo.retryAfterSeconds} 秒后可重试，当前已切换为内置资料。`
                  : "AI 服务暂时不可用，当前已切换为内置资料。"}
              </span>
              <button
                onClick={handleRetry}
                className="ml-auto rounded bg-gold-500/20 px-2 py-0.5 text-gold-200 transition hover:bg-gold-500/30"
              >
                重试 AI
              </button>
            </div>
          )}

          {hasAnyContent && !error && (
            <div className="space-y-0">
              <ExplanationSection
                icon={<Lightbulb className="h-4 w-4" />}
                title="反应原理"
                content={explanation.principle || ""}
                color="cyan"
                isStreaming={currentKey === "principle"}
              />

              <div className="border-t border-darkroom-700" />

              <ExplanationSection
                icon={<Factory className="h-4 w-4" />}
                title="工业应用"
                content={explanation.application || ""}
                color="emerald"
                isStreaming={currentKey === "application"}
              />

              <div className="border-t border-darkroom-700" />

              <ExplanationSection
                icon={<Shield className="h-4 w-4" />}
                title="安全提示"
                content={explanation.safety || ""}
                color="orange"
                isStreaming={currentKey === "safety"}
              />

              <div className="border-t border-darkroom-700" />

              {(explanation.extension || currentKey === "extension") && (
                <ExplanationSection
                  icon={<BookOpen className="h-4 w-4" />}
                  title="延伸知识"
                  content={explanation.extension || ""}
                  color="purple"
                  isStreaming={currentKey === "extension"}
                />
              )}

              {isComplete && (
                <div className="mt-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-400">
                  ⚠️ {fallbackInfo ? "以上内容来自内置反应资料库" : "以上内容由 AI 自动生成"}，仅供学习参考。请以教材和教师讲解为准。
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const sectionColorMap = {
  cyan: "text-gold-400",
  emerald: "text-teal-400",
  orange: "text-orange-400",
  purple: "text-plum-400",
};

function ExplanationSection({
  icon,
  title,
  content,
  color,
  isStreaming,
}: {
  icon: React.ReactNode;
  title: string;
  content: string;
  color: "cyan" | "emerald" | "orange" | "purple";
  isStreaming?: boolean;
}) {
  const isEmpty = content.trim().length === 0;

  if (isEmpty && !isStreaming) {
    return (
      <div className="py-4">
        <div className={cn("flex items-center gap-2 font-semibold opacity-40", sectionColorMap[color])}>
          {icon}
          {title}
        </div>
        <p className="mt-2 text-sm text-darkroom-500 italic">等待生成中...</p>
      </div>
    );
  }

  return (
    <div className="py-4">
      <div className={cn("flex items-center gap-2 font-semibold", sectionColorMap[color])}>
        {icon}
        {title}
        {isStreaming && (
          <span className="ml-1 inline-block h-3 w-0.5 bg-current animate-pulse" />
        )}
      </div>
      <p className="mt-2 text-sm text-darkroom-300 leading-relaxed whitespace-pre-wrap text-justify">
        {content}
        {isStreaming && <span className="inline-block w-0.5 h-4 bg-current ml-0.5 align-middle animate-pulse" />}
      </p>
    </div>
  );
}
