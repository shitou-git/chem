import { useEffect, useRef, useState } from "react";
import { X, Lightbulb, Factory, Shield, BookOpen, Database, FlaskConical, HelpCircle, Eye, ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { getInquiryForReaction, type InquiryConfig } from "@/data/inquiryLab";
import LottieScene from "./LottieScene";

interface AIExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  equation: string;
  productName: string;
  condition: string;
  type: string;
  ionicEquation?: string;
  /** 实验现象（来自 reaction.phenomenon） */
  phenomenon?: string;
  /** 已人工核对的静态四段解释 */
  explanation?: {
    principle: string;
    application: string;
    safety: string;
    extension: string;
  };
  /** 完整反应对象，用于查探究流程（猜一猜 / 课本结论） */
  reaction?: import("@/data/reactions").ChemicalReaction;
}

export default function AIExplainModal({
  isOpen,
  onClose,
  equation,
  productName,
  condition,
  type,
  ionicEquation,
  phenomenon,
  explanation,
  reaction,
}: AIExplainModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const inquiry: InquiryConfig | null = reaction ? getInquiryForReaction(reaction) : null;

  // 探究步骤状态
  const [step, setStep] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  const totalSteps = inquiry ? (inquiry.hasPredict ? 4 : 3) : 0;
  const steps = inquiry
    ? inquiry.hasPredict
      ? ["先猜一猜", "动手看现象", "课本结论", "反应解释"]
      : ["动手看现象", "课本结论", "反应解释"]
    : [];

  // 每次打开重置探究状态
  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setAnswered(false);
      setHintOpen(false);
    }
  }, [isOpen, reaction?.id]);

  useEffect(() => {
    if (!isOpen) {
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
        if (hintOpen) setHintOpen(false);
        else onClose();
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
    const focusTimer = setTimeout(() => closeButtonRef.current?.focus(), 50);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("focus", handleFocusTrap, true);
    };
  }, [isOpen, onClose, hintOpen]);

  if (!isOpen) return null;

  const goStep = (s: number) => setStep(Math.max(0, Math.min(totalSteps - 1, s)));

  const handlePick = (i: number) => {
    if (answered || !inquiry?.predict) return;
    if (i === inquiry.predict.answer) setAnswered(true);
    else setHintOpen(true); // 答错：不标红、不公布答案，只弹提示
  };

  const nextDisabled = inquiry?.hasPredict && step === 0 && !answered;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-modal-title"
        className="relative z-10 flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-darkroom-700 bg-darkroom-900 shadow-2xl"
        tabIndex={-1}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-darkroom-700 bg-darkroom-900 p-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-400" />
            <h3 id="ai-modal-title" className="text-lg font-bold text-darkroom-100">反应解释</h3>
            <span className="rounded bg-teal-500/20 px-2 py-0.5 text-xs text-teal-300">内置资料</span>
            {inquiry?.hasPredict && (
              <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300 flex items-center gap-1">
                <FlaskConical className="h-3 w-3" /> 探究模式
              </span>
            )}
          </div>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            className="rounded-lg p-2 text-darkroom-400 transition hover:bg-darkroom-800 hover:text-darkroom-200"
            aria-label="关闭反应解释"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 border-b border-darkroom-800 bg-darkroom-950/50 px-4 py-3">
          <div className="mb-1 text-xs text-darkroom-500">化学方程式</div>
          <div className="font-mono text-xl text-teal-400">{equation}</div>
          {ionicEquation && (
            <>
              <div className="mb-1 mt-2 text-xs text-darkroom-500">离子方程式</div>
              <div className="font-mono text-lg text-gold-300">{ionicEquation}</div>
            </>
          )}
          <div className="mt-2 text-sm text-darkroom-400">
            {type} · {condition} · 生成 {productName}
          </div>
        </div>

        {inquiry ? (
          <>
            {/* 步骤条 */}
            <div className="flex shrink-0 border-b border-darkroom-700 px-3">
              {steps.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (inquiry.hasPredict && i === 0 && !answered) return;
                    goStep(i);
                  }}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-2 border-b-2 px-1 py-3 text-xs transition sm:text-sm",
                    step === i
                      ? "border-teal-400 font-semibold text-darkroom-100"
                      : "border-transparent text-darkroom-500 hover:text-darkroom-300"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs",
                      step === i
                        ? "border-teal-400 bg-teal-400 font-bold text-darkroom-950"
                        : step > i
                          ? "border-teal-500/50 bg-teal-500/15 text-teal-300"
                          : "border-darkroom-600"
                    )}
                  >
                    {step > i ? "✓" : i + 1}
                  </span>
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {/* 第 0 步（含猜题）：猜一猜 */}
              {inquiry.hasPredict && step === 0 && (
                <div className="animate-fade-in">
                  <PaneHead icon={<HelpCircle className="h-4 w-4" />} title="先猜一猜" color="text-gold-400" />
                  <div className="mb-4 inline-block rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                    课本线索：{inquiry.predict!.hint}
                  </div>
                  <p className="mb-5 text-base leading-relaxed text-darkroom-100" dangerouslySetInnerHTML={{ __html: inquiry.predict!.question }} />
                  <div className="flex flex-col gap-2.5">
                    {inquiry.predict!.options.map((opt, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handlePick(i)}
                        disabled={answered}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                          answered && i === inquiry.predict!.answer
                            ? "border-emerald-400/60 bg-emerald-400/10 text-darkroom-100"
                            : "border-darkroom-600 bg-darkroom-950/60 text-darkroom-300",
                          !answered && "hover:border-teal-400 hover:bg-teal-400/5 hover:text-darkroom-100"
                        )}
                      >
                        <span className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs",
                          answered && i === inquiry.predict!.answer
                            ? "border-emerald-400 bg-emerald-400 font-bold text-darkroom-950"
                            : "border-darkroom-600 text-darkroom-500"
                        )}>
                          {answered && i === inquiry.predict!.answer ? "✓" : String.fromCharCode(65 + i)}
                        </span>
                        <span dangerouslySetInnerHTML={{ __html: opt }} />
                      </button>
                    ))}
                  </div>
                  {answered && (
                    <div className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm leading-relaxed text-emerald-300">
                      ✓ {inquiry.predict!.correct}
                    </div>
                  )}
                </div>
              )}

              {/* 观察现象步 */}
              {step === (inquiry.hasPredict ? 1 : 0) && (
                <div className="animate-fade-in">
                  <PaneHead icon={<Eye className="h-4 w-4" />} title="动手做 · 观察现象" color="text-sky-400" />
                  <div className="grid gap-5 md:grid-cols-[minmax(0,340px)_1fr]">
                    <LottieScene visual={inquiry.visual} />
                    <div>
                      <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-sky-400">◈ 实验现象</h4>
                      <p className="rounded-lg border border-darkroom-700 border-l-2 border-l-sky-400 bg-darkroom-950/60 p-3 text-sm leading-loose text-darkroom-100">
                        {phenomenon || inquiry.textbook.quote}
                      </p>
                      <span className="mt-3 inline-block rounded-md bg-sky-500/10 px-2 py-1 text-[11px] text-sky-300">
                        Lottie 写实时序动画 · 可点阶段 / 自动播放 · 矢量渲染
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 课本结论步 */}
              {step === (inquiry.hasPredict ? 2 : 1) && (
                <div className="animate-fade-in">
                  <PaneHead icon={<BookOpen className="h-4 w-4" />} title="课本结论 · 对照" color="text-plum-400" />
                  <div className="relative mb-5 rounded-xl border border-darkroom-700 border-l-2 border-l-amber-400 bg-darkroom-950/60 p-4">
                    <span className="absolute left-2 top-1 font-serif text-2xl text-amber-400/25">"</span>
                    <p className="text-sm leading-loose text-darkroom-300">{inquiry.textbook.quote}</p>
                    <div className="mt-3 text-xs leading-relaxed text-amber-300">—— {inquiry.textbook.src}</div>
                    <div className="mt-2 border-l-2 border-darkroom-700 pl-3 text-[11px] text-darkroom-500">
                      {inquiry.textbook.fromTextbook
                        ? "页码按人教版教材标注；不同版本 / 印次页码可能不同，请以手头教材为准。"
                        : "本条为拓展反应，结论根据内置反应资料整理，非课本原文；以教材和教师讲解为准。"}
                    </div>
                  </div>
                  <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-teal-500/25 bg-teal-400/5 px-4 py-3">
                    <span className="text-[11px] text-teal-400">文字表达式</span>
                    <span className="font-mono text-sm text-darkroom-100">{inquiry.textbook.expr}</span>
                  </div>
                  <h4 className="mb-2 text-sm font-semibold text-plum-400">▸ 结论解读</h4>
                  <p className="text-sm leading-loose text-darkroom-300" dangerouslySetInnerHTML={{ __html: inquiry.textbook.why }} />
                </div>
              )}

              {/* 反应解释步 */}
              {step === totalSteps - 1 && (
                <div className="animate-fade-in">
                  <PaneHead icon={<Database className="h-4 w-4" />} title="反应解释 · 完整资料" color="text-teal-400" />
                  {explanation ? (
                    <div>
                      {phenomenon && (
                        <>
                          <ExplanationSection icon={<FlaskConical className="h-4 w-4" />} title="实验现象" content={phenomenon} color="sky" />
                          <div className="border-t border-darkroom-700" />
                        </>
                      )}
                      <ExplanationSection icon={<Lightbulb className="h-4 w-4" />} title="反应原理" content={explanation.principle} color="cyan" />
                      <div className="border-t border-darkroom-700" />
                      <ExplanationSection icon={<Factory className="h-4 w-4" />} title="工业应用" content={explanation.application} color="emerald" />
                      <div className="border-t border-darkroom-700" />
                      <ExplanationSection icon={<Shield className="h-4 w-4" />} title="安全提示" content={explanation.safety} color="orange" />
                      <div className="border-t border-darkroom-700" />
                      <ExplanationSection icon={<BookOpen className="h-4 w-4" />} title="延伸知识" content={explanation.extension} color="purple" />
                      <div className="mt-6 flex items-start gap-2 rounded-lg border border-teal-500/30 bg-teal-500/10 p-3 text-xs text-teal-300">
                        <Database className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>以上内容来自内置反应资料库，已人工核对。仅供学习参考，请以教材和教师讲解为准。</span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 text-center text-sm text-darkroom-500">暂无该反应的解释资料。</div>
                  )}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-darkroom-700 bg-darkroom-950/60 px-5 py-3">
              <button
                type="button"
                onClick={() => { setStep(0); setAnswered(false); setHintOpen(false); }}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-darkroom-400 transition hover:bg-darkroom-800 hover:text-darkroom-200"
              >
                <RotateCcw className="h-3.5 w-3.5" /> 重来
              </button>
              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => goStep(step - 1)}
                    className="rounded-lg border border-darkroom-600 px-4 py-2 text-xs text-darkroom-300 transition hover:border-teal-400 hover:text-teal-300"
                  >
                    上一步
                  </button>
                )}
                <button
                  type="button"
                  disabled={!!nextDisabled || step === totalSteps - 1}
                  onClick={() => goStep(step + 1)}
                  className="flex items-center gap-1.5 rounded-lg bg-teal-400 px-4 py-2 text-sm font-semibold text-darkroom-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {step === totalSteps - 1 ? "已完成" : "下一步"}
                  {step < totalSteps - 1 && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </>
        ) : (
          /* 无探究数据：回退为原来的纯展示 */
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {explanation ? (
              <div>
                {phenomenon && (
                  <>
                    <ExplanationSection icon={<FlaskConical className="h-4 w-4" />} title="实验现象" content={phenomenon} color="sky" />
                    <div className="border-t border-darkroom-700" />
                  </>
                )}
                <ExplanationSection icon={<Lightbulb className="h-4 w-4" />} title="反应原理" content={explanation.principle} color="cyan" />
                <div className="border-t border-darkroom-700" />
                <ExplanationSection icon={<Factory className="h-4 w-4" />} title="工业应用" content={explanation.application} color="emerald" />
                <div className="border-t border-darkroom-700" />
                <ExplanationSection icon={<Shield className="h-4 w-4" />} title="安全提示" content={explanation.safety} color="orange" />
                <div className="border-t border-darkroom-700" />
                <ExplanationSection icon={<BookOpen className="h-4 w-4" />} title="延伸知识" content={explanation.extension} color="purple" />
                <div className="mt-6 flex items-start gap-2 rounded-lg border border-teal-500/30 bg-teal-500/10 p-3 text-xs text-teal-300">
                  <Database className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>以上内容来自内置反应资料库，已人工核对。仅供学习参考，请以教材和教师讲解为准。</span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-darkroom-500">暂无该反应的解释资料。</div>
            )}
          </div>
        )}

        {/* 答错提示浮层 */}
        {hintOpen && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-darkroom-950/85 p-6 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-amber-400/60 bg-darkroom-900 p-6 text-center shadow-2xl">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15 text-2xl text-amber-300">↩</div>
              <h4 className="mb-2 text-base font-semibold text-darkroom-100">先想一想</h4>
              <p className="mb-5 text-sm leading-loose text-darkroom-300">建议你回顾一下对应方程式的内容。</p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button type="button" onClick={() => setHintOpen(false)} className="btn-ghost">再想想</button>
                <button type="button" onClick={() => { setHintOpen(false); setAnswered(true); goStep(inquiry!.hasPredict ? 2 : 1); }} className="inline-flex items-center gap-1.5 rounded-sm bg-teal-400 px-4 py-2 text-sm font-semibold text-darkroom-950 transition hover:bg-teal-300">
                  直接看课本结论 <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const sectionColorMap = {
  sky: "text-sky-400",
  cyan: "text-gold-400",
  emerald: "text-teal-400",
  orange: "text-orange-400",
  purple: "text-plum-400",
};

function PaneHead({ icon, title, color }: { icon: React.ReactNode; title: string; color: string }) {
  return (
    <div className={cn("mb-4 flex items-center gap-2 text-sm font-semibold", color)}>
      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/5">{icon}</span>
      {title}
    </div>
  );
}

function ExplanationSection({
  icon,
  title,
  content,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  content: string;
  color: "sky" | "cyan" | "emerald" | "orange" | "purple";
}) {
  return (
    <div className="py-4">
      <div className={cn("flex items-center gap-2 font-semibold", sectionColorMap[color])}>
        {icon}
        {title}
      </div>
      <p className="mt-2 text-justify text-sm leading-relaxed text-darkroom-300 whitespace-pre-wrap">
        {content}
      </p>
    </div>
  );
}
