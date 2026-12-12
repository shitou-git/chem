import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Layers, GitBranch, FlaskConical, ArrowUpRight, ChevronDown } from "lucide-react";
import PeriodicTable from "@/components/PeriodicTable";
import ReactionStage from "@/components/ReactionStage";
import FavoritesDrawer from "@/components/FavoritesDrawer";
import VirtualLabModal from "@/components/VirtualLabModal";
import { useChemStore } from "@/store/chemStore";
import { ELEMENTS, GROUP_COLORS, GROUP_LABELS, type ElementGroup } from "@/data/elements";
import { findReactiveSymbols, findCompoundReactiveSymbols, findReactions, searchReactions, REACTION_TYPES, resolveChemicalAlias, type ReactionType, isChemicalFormula, searchReactionsBySubstance, findSubstanceMatches } from "@/data/reactions";
import { cn } from "@/lib/utils";

export default function Home() {
  const {
    selectedElements,
    toggleElement,
    setReactiveSymbols,
    setCurrentReactions,
    setMessage,
    reset,
    highlightMode,
    setHighlightMode,
    searchOverride,
    setSearchOverride,
  } = useChemStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState<string | null>(null);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  // 编排好的入场序列：挂载后统一触发，错峰显现
  useEffect(() => {
    const timer = window.setTimeout(() => {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
    }, 30);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedSymbols = useMemo(
    () => selectedElements.map((e) => e.symbol),
    [selectedElements]
  );

  const reactiveSymbols = useMemo(() => {
    if (selectedElements.length === 0) return [];
    if (highlightMode === "compound") {
      return findCompoundReactiveSymbols(selectedSymbols);
    }
    return findReactiveSymbols(selectedSymbols);
  }, [selectedSymbols, highlightMode]);

  const matchedReactions = useMemo(() => {
    if (selectedElements.length < 2) return [];
    const all = findReactions(selectedSymbols);
    if (highlightMode === "compound") {
      return all.filter((r) => r.reactants.length === selectedElements.length);
    }
    return all;
  }, [selectedSymbols, highlightMode]);

  useEffect(() => {
    setReactiveSymbols(reactiveSymbols);
  }, [reactiveSymbols, setReactiveSymbols]);

  useEffect(() => {
    if (searchOverride) return;
    setCurrentReactions(matchedReactions);
  }, [matchedReactions, setCurrentReactions, searchOverride]);

  useEffect(() => {
    if (searchOverride) return;
    if (selectedElements.length === 0) {
      setMessage(
        highlightMode === "compound"
          ? "【化合物链式】点击元素开始探索，选两个元素形成化合物后，高亮能与之继续反应的元素"
          : "点击元素周期表中的元素开始探索化学反应，支持二元和多元化合物"
      );
    } else if (selectedElements.length === 1) {
      const el = selectedElements[0];
      if (reactiveSymbols.length > 0) {
        setMessage(`已选择 ${el.name}，高亮的元素可与它发生化合反应`);
      } else {
        setMessage(`已选择 ${el.name}，暂无已知的化合反应`);
      }
    } else {
      const names = selectedElements.map((e) => e.name).join("、");
      if (matchedReactions.length > 0) {
        if (highlightMode === "compound") {
          setMessage(`已形成化合物（${names}），高亮的元素能与该化合物继续反应`);
        } else {
          setMessage(`已选择 ${names}，共找到 ${matchedReactions.length} 个反应`);
        }
      } else {
        setMessage(`所选元素（${names}）之间暂无已知的化合反应，试试添加更多元素`);
      }
    }
  }, [selectedElements, reactiveSymbols, matchedReactions, setMessage, highlightMode, searchOverride]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".type-picker")) {
        setShowTypeDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleElementClick = (symbol: string) => {
    if (searchOverride) {
      setSearchOverride(false);
    }
    const element = ELEMENTS.find((e) => e.symbol === symbol);
    if (!element) return;

    if (selectedElements.length > 0) {
      const isSelected = selectedSymbols.includes(symbol);
      if (!isSelected && !reactiveSymbols.includes(symbol)) {
        return;
      }
    }

    toggleElement(element);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResult(null);
      setSearchOverride(false);
      reset();
      return;
    }

    const q = query.trim().toLowerCase();

    const foundElement = ELEMENTS.find(
      (e) =>
        e.symbol.toLowerCase() === q ||
        e.name === query.trim() ||
        e.symbol.toLowerCase().startsWith(q) ||
        e.name.startsWith(query.trim())
    );

    if (foundElement) {
      setSearchResult(foundElement.symbol);
      setSearchOverride(false);
      setTimeout(() => {
        const el = document.getElementById(`element-${foundElement.symbol}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
        }
      }, 100);
      return;
    }

    const substanceMatches = findSubstanceMatches(query.trim());
    if (substanceMatches.length > 0) {
      setSearchResult(null);
      reset();
      setSearchOverride(true);
      setCurrentReactions(substanceMatches.map((m) => m.reaction));
      const asReactant = substanceMatches.filter(
        (m) => m.role === "reactant" || m.role === "both"
      ).length;
      const asProduct = substanceMatches.filter(
        (m) => m.role === "product" || m.role === "both"
      ).length;
      setMessage(
        `精准找到 ${substanceMatches.length} 个含「${query.trim()}」的反应（作反应物 ${asReactant} 个、作生成物 ${asProduct} 个）`
      );
      return;
    }

    const resolvedQuery = resolveChemicalAlias(query.trim());
    const isEquationSearch = query.includes("→") || query.includes("⇌") || query.includes("=");
    const isFormulaSearch = isChemicalFormula(resolvedQuery);

    if (isFormulaSearch && !isEquationSearch) {
      const substanceReactions = searchReactionsBySubstance(resolvedQuery);
      if (substanceReactions.length > 0) {
        setSearchResult(null);
        reset();
        setSearchOverride(true);
        setCurrentReactions(substanceReactions);
        setMessage(`搜索"${query.trim()}"相关反应，找到 ${substanceReactions.length} 个`);
        return;
      }
    }

    const exactProductReactions = searchReactions(resolvedQuery, true);
    if (exactProductReactions.length > 0 && !isEquationSearch) {
      setSearchResult(null);
      reset();
      setSearchOverride(true);
      setCurrentReactions(exactProductReactions);
      setMessage(`搜索产物"${query.trim()}"（${resolvedQuery}），找到 ${exactProductReactions.length} 个反应`);
      return;
    }

    const foundReactions = searchReactions(resolvedQuery);
    if (foundReactions.length > 0) {
      setSearchResult(null);

      const isTypeSearch = [...REACTION_TYPES, "氧化", "还原", "配位", "配合", "消除", "聚合"].includes(query.trim());
      if (isTypeSearch) {
        reset();
        setSearchOverride(true);
        setCurrentReactions(foundReactions);
        setMessage(`搜索"${query.trim()}"类反应，共找到 ${foundReactions.length} 个`);
        return;
      }

      if (isEquationSearch) {
        reset();
        setSearchOverride(true);
        setCurrentReactions(foundReactions);
        setMessage(`搜索方程式"${query.trim()}"，找到 ${foundReactions.length} 个反应`);
        return;
      }

      setSearchResult(null);
      reset();
      setSearchOverride(true);
      setCurrentReactions(foundReactions);
      setMessage(`搜索"${query.trim()}"，找到 ${foundReactions.length} 个相关反应`);
    } else {
      setSearchResult(null);
      setMessage(`未找到与"${query.trim()}"相关的物质或元素`);
    }
  };

  return (
    <div className="manual-shell">
      {/* 空间光晕：青 / 紫 / 品红，固定在背景层 */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-accent/10 blur-[100px]" />
        <div className="absolute -right-40 top-1/4 h-[26rem] w-[26rem] rounded-full bg-plum/10 blur-[110px]" />
        <div className="absolute -bottom-48 left-1/3 h-[26rem] w-[26rem] rounded-full bg-teal/[0.07] blur-[110px]" />
      </div>

      {/* 页眉：非对称双栏，左侧标题占据主导，右侧检索区退居次位 */}
      <header className="manual-header reveal">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="relative">
            <span className="manual-eyebrow">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              Interactive Chemistry · 课堂演示手册
            </span>
            <h1 className="manual-title mt-3">
              化学方程式
              <br />
              <span className="title-gradient">互动实验室</span>
            </h1>
            <p className="manual-subtitle mt-4 max-w-md leading-relaxed">
              点击元素，观察它们如何相遇。
              <br className="hidden sm:block" />
              从一次猜想，到一个配平的方程式。
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setLabOpen(true)} className="btn-primary">
                <FlaskConical className="h-4 w-4" />
                进入课本实验室
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <span className="tag">6 个探究实验 · 先猜后做</span>
            </div>
          </div>

          <div className="relative w-full shrink-0 lg:w-[420px]">
            <div className="chapter-mark pointer-events-none absolute -top-24 right-0 hidden sm:block" aria-hidden="true">
              01
            </div>
            <div className="relative z-10">
              <label className="field-label mb-2 block" htmlFor="chem-search">
                检索 / SEARCH
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  id="chem-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearch(searchQuery);
                  }}
                  placeholder="元素、物质或反应类型…"
                  className="field-input pl-10 pr-20"
                />
                <button
                  type="button"
                  onClick={() => handleSearch(searchQuery)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-sm bg-accent px-3 py-1.5 text-xs font-semibold text-darkroom-950 transition hover:bg-accent-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  搜索
                </button>
              </div>

              <div className="type-picker relative mt-3 flex items-center justify-end gap-2">
                <span className="field-label">按类型筛选</span>
                <button
                  type="button"
                  onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                  aria-expanded={showTypeDropdown}
                  className={cn(
                    "flex min-h-[36px] items-center gap-2 rounded-sm border border-rule bg-sheet px-3 text-xs font-medium text-ink-soft transition hover:border-accent hover:text-accent",
                    showTypeDropdown && "border-accent text-accent"
                  )}
                >
                  {searchQuery.trim() && REACTION_TYPES.includes(searchQuery as ReactionType)
                    ? searchQuery
                    : "选择类型"}
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showTypeDropdown && "rotate-180")} />
                </button>

                {showTypeDropdown && (
                  <div className="absolute right-0 top-full z-50 mt-1 w-32 paper-card overflow-hidden py-1 shadow-paper2">
                    {REACTION_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          handleSearch(t);
                          setShowTypeDropdown(false);
                        }}
                        className={cn(
                          "block w-full px-3 py-1.5 text-left text-xs transition",
                          searchQuery.trim() === t
                            ? "bg-accent-soft text-accent"
                            : "text-ink-soft hover:bg-sheet-alt hover:text-ink"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col gap-7 py-7">
        <section ref={tableRef} className="reveal">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="section-heading">元素周期表</h2>
              <p className="mt-1 pl-7 text-xs text-ink-faint">选择元素，寻找能与它发生反应的伙伴</p>
            </div>
            <span className="field-label hidden sm:block">PLATE I / 元素图谱</span>
          </div>

          <PeriodicTable
            highlightSymbol={searchResult}
            onElementClick={handleElementClick}
          />

          <div className="paper-card mt-3 flex flex-wrap items-center justify-between gap-3 p-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {(Object.keys(GROUP_COLORS) as ElementGroup[]).map((group) => (
                <div key={group} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-[1px]"
                    style={{ backgroundColor: GROUP_COLORS[group] }}
                  />
                  <span className="text-xs text-ink-soft">{GROUP_LABELS[group]}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-sm border border-rule bg-sheet-alt p-0.5">
              <button
                type="button"
                onClick={() => setHighlightMode("element")}
                className={cn(
                  "flex min-h-[36px] items-center gap-1.5 rounded-sm px-3 text-xs font-medium transition",
                  highlightMode === "element"
                    ? "bg-accent text-white shadow-paper1"
                    : "text-ink-soft hover:text-ink"
                )}
              >
                <Layers className="h-3.5 w-3.5" />
                元素高亮
              </button>
              <button
                type="button"
                onClick={() => setHighlightMode("compound")}
                className={cn(
                  "flex min-h-[36px] items-center gap-1.5 rounded-sm px-3 text-xs font-medium transition",
                  highlightMode === "compound"
                    ? "bg-accent text-white shadow-paper1"
                    : "text-ink-soft hover:text-ink"
                )}
              >
                <GitBranch className="h-3.5 w-3.5" />
                化合物链式
              </button>
            </div>
          </div>
        </section>

        <section className="reveal">
          <ReactionStage />
        </section>
      </main>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-rule py-5 text-xs text-ink-faint">
        <p>课堂演示模式 · 支持触摸操作 · 方程式自动保存到浏览器本地</p>
        <p className="font-mono">@Stone || v{__APP_VERSION__}</p>
      </footer>

      <FavoritesDrawer />

      {labOpen && (
        <VirtualLabModal isOpen={labOpen} onClose={() => setLabOpen(false)} />
      )}
    </div>
  );
}
