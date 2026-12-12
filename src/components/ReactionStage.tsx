import { useState } from "react";
import { RotateCcw, Bookmark, Check, Beaker, FlaskConical, X, Sparkles, Network } from "lucide-react";
import { useChemStore } from "@/store/chemStore";
import { cn } from "@/lib/utils";
import type { ChemicalReaction, GradeLevel } from "@/data/reactions";
import { REACTIONS, getReactionsByGrade } from "@/data/reactions";
import AIExplainModal from "./AIExplainModal";
import ReactionNetworkGraph from "./ReactionNetworkGraph";

type GradeFilter = GradeLevel | "全部";
const GRADE_FILTERS: GradeFilter[] = ["全部", "初中", "高中", "大学"];
/** 每批渲染的卡片数，避免一次性挂载上千 DOM 节点 + 逐字动画导致卡顿 */
const PAGE_SIZE = 24;

export default function ReactionStage() {
  const {
    selectedElements,
    currentReactions,
    message,
    savedReactions,
    reset,
    saveReaction,
    toggleElement,
    openNetworkForReaction,
    networkViewOpen,
    networkReactionId,
    closeNetwork,
  } = useChemStore();

  const [savedFlashId, setSavedFlashId] = useState<string | null>(null);
  const [aiModalReaction, setAiModalReaction] = useState<ChemicalReaction | null>(null);
  const [gradeFilter, setGradeFilter] = useState<GradeFilter | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // 年级浏览模式：独立于元素选择，从全库按学段筛选
  const isGradeMode = gradeFilter !== null;
  const displayedReactions = gradeFilter === null
    ? currentReactions
    : gradeFilter === "全部"
    ? REACTIONS
    : getReactionsByGrade(gradeFilter);

  // 只渲染前 visibleCount 条，其余按需追加，避免上万 DOM 节点同时挂载
  const visibleReactions = displayedReactions.slice(0, visibleCount);
  const hasMore = visibleCount < displayedReactions.length;

  const handleGradeClick = (g: GradeFilter) => {
    setGradeFilter((prev) => (prev === g ? null : g));
    setVisibleCount(PAGE_SIZE); // 切换学段后从头展示
  };

  const handleReset = () => {
    setGradeFilter(null);
    setVisibleCount(PAGE_SIZE);
    reset();
  };

  const handleSave = (reaction: ChemicalReaction) => {
    saveReaction(reaction);
    setSavedFlashId(reaction.id);
    setTimeout(() => setSavedFlashId(null), 1200);
  };

  const handleAIExplain = (reaction: ChemicalReaction) => {
    setAiModalReaction(reaction);
  };

  const messageTone =
    displayedReactions.length > 0
      ? "is-found"
      : selectedElements.length > 0
      ? "is-selecting"
      : "";

  const displayMessage = isGradeMode
    ? `按学段浏览：${gradeFilter} · 共 ${displayedReactions.length} 条反应`
    : message;

  return (
    <>
      <div className="paper-card flex h-full flex-col p-5 md:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
          <div className="flex items-baseline gap-3">
            <span className="chapter-mark !text-4xl" aria-hidden="true">02</span>
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-ink md:text-2xl">
                <FlaskConical className="h-5 w-5 text-accent" />
                反应舞台
              </h2>
              <p className="mt-0.5 pl-7 text-xs text-ink-faint">观察反应条件与配平结果</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {selectedElements.length > 0 && (
              <span className="tag tag-accent">已选 {selectedElements.length} 个</span>
            )}
            <button type="button" onClick={handleReset} className="btn-ghost">
              <RotateCcw className="h-4 w-4" />
              重置
            </button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2 paper-card-inset p-3">
          <span className="field-label">按学段浏览</span>
          {GRADE_FILTERS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => handleGradeClick(g)}
              className={cn(
                "min-h-[34px] rounded-sm border px-3 text-xs font-semibold transition",
                gradeFilter === g
                  ? "border-accent bg-accent text-white"
                  : "border-rule bg-sheet text-ink-soft hover:border-accent hover:text-accent"
              )}
              aria-pressed={gradeFilter === g}
            >
              {g}
            </button>
          ))}
          {isGradeMode && (
            <span className="ml-auto text-xs text-ink-faint">再次点击可退出浏览</span>
          )}
        </div>

        {selectedElements.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 paper-card-inset p-3">
            {selectedElements.map((el, idx) => (
              <div key={el.symbol} className="relative flex items-center gap-2 px-1">
                <div className="flex items-center gap-1.5 rounded-sm border border-rule bg-sheet px-2.5 py-1.5">
                  <span className="font-mono font-bold text-accent">{el.symbol}</span>
                  <span className="text-xs text-ink-soft">{el.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleElement(el)}
                    className="ml-0.5 rounded-sm p-0.5 text-ink-faint transition hover:bg-accent-soft hover:text-accent"
                    aria-label={`移除 ${el.name}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {idx < selectedElements.length - 1 && (
                  <span className="font-mono text-ink-faint">+</span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className={cn("status-note mb-5", messageTone)} role="status" aria-live="polite">
          {displayMessage}
        </div>

        {displayedReactions.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleReactions.map((reaction, index) => {
              const isSaved = savedReactions.some((r) => r.id === reaction.id);
              return (
                <article
                  key={reaction.id}
                  className={cn(
                    "paper-card-inset flex w-full flex-col p-4 transition-shadow hover:shadow-paper2",
                    index % 2 !== 0 && "md:border-l-2 md:border-accent/20"
                  )}
                >
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Beaker className="h-4 w-4 text-plum" />
                    <span className="field-label">反应条件</span>
                    <span className="tag !border-gold/40 !bg-gold-soft !text-gold">
                      {reaction.condition}
                    </span>
                    <span className="tag tag-accent">{reaction.type ?? "化合"}</span>
                  </div>

                  <div className="field-label mb-2">配平方程式</div>
                  <div className="equation mb-4" aria-label={reaction.equation}>
                    {reaction.equation.split("").map((char, i) => {
                      const isSub = "₀₁₂₃₄₅₆₇₈₉".includes(char);
                      const isArrow = "→⇌".includes(char);
                      const isNumber = /[0-9]/.test(char);
                      const isGas = char === "↑";
                      const isPrecipitate = char === "↓";
                      return (
                        <span
                          key={i}
                          className={cn(
                            "inline-block",
                            isSub && "eq-sub",
                            isArrow && "eq-arrow",
                            isNumber && !isSub && "eq-coef",
                            isGas && "eq-gas align-super text-sm",
                            isPrecipitate && "eq-precipitate align-super text-sm"
                          )}
                        >
                          {char}
                        </span>
                      );
                    })}
                  </div>

                  {reaction.ionicEquation && (
                    <>
                      <div className="field-label mb-2">离子方程式</div>
                      <div className="mb-3 font-mono text-sm leading-relaxed text-teal md:text-base">
                        {reaction.ionicEquation.split("").map((char, i) => {
                          const isSup = "⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹".includes(char);
                          const isArrow = "→⇌".includes(char);
                          const isNumber = /[0-9]/.test(char);
                          const isGas = char === "↑";
                          const isPrecipitate = char === "↓";
                          return (
                            <span
                              key={`ion-${i}`}
                              className={cn(
                                "inline-block",
                                isSup && "text-accent align-super text-xs",
                                isArrow && "eq-arrow",
                                isNumber && !isSup && "eq-coef",
                                isGas && "eq-gas align-super text-xs",
                                isPrecipitate && "eq-precipitate align-super text-xs"
                              )}
                            >
                              {char}
                            </span>
                          );
                        })}
                      </div>
                    </>
                  )}

                  <p className="mb-3 text-sm text-ink-soft">
                    {(reaction.type ?? "化合") === "分解" ? "分解为" : "生成"}{" "}
                    <span className="font-semibold text-teal">{reaction.productName}</span>
                  </p>

                  {reaction.description && (
                    <p className="mb-4 text-xs leading-relaxed text-ink-faint">
                      {reaction.description.replace(/。$/, "")}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSave(reaction)}
                      disabled={isSaved}
                      className={cn(
                        "flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-sm border px-2 text-xs font-semibold transition sm:text-sm",
                        isSaved
                          ? "cursor-default border-teal/40 bg-teal-soft text-teal"
                          : "border-rule bg-sheet text-ink-soft hover:border-teal hover:bg-teal-soft hover:text-teal"
                      )}
                    >
                      {isSaved ? <><Check className="h-4 w-4" />已收藏</> : <><Bookmark className="h-4 w-4" />保存</>}
                    </button>
                    <button
                      type="button"
                      onClick={() => openNetworkForReaction(reaction.id)}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-sm border border-rule bg-sheet px-2 text-xs font-semibold text-ink-soft transition hover:border-plum hover:bg-plum/10 hover:text-plum sm:text-sm"
                    >
                      <Network className="h-4 w-4" />
                      网络图
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAIExplain(reaction)}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-sm border border-accent/40 bg-accent-soft px-2 text-xs font-semibold text-accent transition hover:bg-accent hover:text-white sm:text-sm"
                    >
                      <Sparkles className="h-4 w-4" />
                      反应解释
                    </button>
                  </div>

                  {savedFlashId === reaction.id && (
                    <div className="mt-2 text-center text-xs text-teal animate-fade-up">
                      已保存到本地收藏夹
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          selectedElements.length > 0 && (
            <div className="flex flex-1 items-center justify-center rounded-sm border border-dashed border-rule-strong bg-sheet-alt/50 p-10 text-center">
              <div>
                <p className="font-display text-lg text-ink-soft">继续选择更多元素</p>
                <p className="mt-1 text-xs text-ink-faint">高亮的元素可与已选元素发生反应</p>
              </div>
            </div>
          )
        )}

        {hasMore && (
          <div className="mt-5 flex flex-col items-center gap-2">
            <span className="text-xs text-ink-faint">
              已显示 {visibleReactions.length} / {displayedReactions.length} 条
            </span>
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="min-h-[44px] rounded-sm border border-accent/40 bg-accent-soft px-6 text-sm font-semibold text-accent transition hover:bg-accent hover:text-white"
            >
              加载更多
            </button>
          </div>
        )}
      </div>

      {aiModalReaction && (
        <AIExplainModal
          isOpen={true}
          onClose={() => setAiModalReaction(null)}
          equation={aiModalReaction.equation}
          productName={aiModalReaction.productName}
          condition={aiModalReaction.condition}
          type={aiModalReaction.type ?? "化合"}
          ionicEquation={aiModalReaction.ionicEquation}
          phenomenon={aiModalReaction.phenomenon}
          explanation={aiModalReaction.explanation}
          reaction={aiModalReaction}
        />
      )}

      {networkViewOpen && networkReactionId && (
        <ReactionNetworkGraph
          isOpen={networkViewOpen}
          onClose={closeNetwork}
          reactionId={networkReactionId}
        />
      )}
    </>
  );
}
