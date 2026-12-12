import { useEffect, useRef } from "react";
import { X, Lightbulb, Factory, Shield, BookOpen, Database, FlaskConical, Film } from "lucide-react";
import { cn } from "@/lib/utils";
import { getDemoForReaction } from "@/data/experimentDemos";
import ExperimentDemo from "./ExperimentDemo";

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
  /** 完整反应对象：用于匹配实验演示场景 */
  reaction?: import("@/data/reactions").ChemicalReaction;
}

/**
 * 反应解释弹窗。
 *
 * 结构：方程式 → 实验演示（仅初中 10 个方程式有）→ 四段静态解释。
 * 「猜一猜」「课本结论」两步已按需求移除，不再有步骤条；
 * 解释正文全部读取 reactions.json 的已核对文案，不由 AI 生成。
 */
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

  const demo = reaction ? getDemoForReaction(reaction.id) : null;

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
      if (e.key === "Escape") onClose();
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-darkroom-700 bg-darkroom-900 shadow-2xl"
        tabIndex={-1}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-darkroom-700 bg-darkroom-900 p-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-400" />
            <h3 id="ai-modal-title" className="text-lg font-bold text-darkroom-100">反应解释</h3>
            <span className="rounded bg-teal-500/20 px-2 py-0.5 text-xs text-teal-300">内置资料</span>
            {demo && (
              <span className="flex items-center gap-1 rounded bg-sky-500/15 px-2 py-0.5 text-xs text-sky-300">
                <Film className="h-3 w-3" /> 实验演示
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

        <div className="min-h-0 flex-1 overflow-y-auto">
          {demo && (
            <div className="border-b border-darkroom-800 p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-sky-400">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/5">
                  <Film className="h-3.5 w-3.5" />
                </span>
                {demo.title} · 实验演示
              </div>
              <ExperimentDemo demo={demo} />
            </div>
          )}

          <div className="p-4 sm:p-5">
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
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-darkroom-700 bg-darkroom-950/60 px-5 py-3">
          <span className="text-[11px] text-darkroom-500">
            {demo ? "装置示意动画 · 3 秒 / 步，可点任一步查看" : "解释为静态资料，无演示动画"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-teal-400 px-5 py-2 text-sm font-semibold text-darkroom-950 transition hover:bg-teal-300"
          >
            关闭
          </button>
        </div>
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
