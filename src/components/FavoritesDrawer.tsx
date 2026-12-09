import { useState, useEffect, useRef } from "react";
import { Bookmark, X, Trash2, ChevronUp } from "lucide-react";
import { useChemStore, type SavedReaction } from "@/store/chemStore";
import { cn } from "@/lib/utils";

export default function FavoritesDrawer() {
  const { savedReactions, removeSavedReaction, loadSavedReaction, networkViewOpen } = useChemStore();
  const [isOpen, setIsOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current = document.activeElement as HTMLElement;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    const handleFocusTrap = (e: FocusEvent) => {
      if (!drawerRef.current) return;
      if (!drawerRef.current.contains(e.target as Node)) {
        e.stopPropagation();
        closeButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("focus", handleFocusTrap, true);

    setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("focus", handleFocusTrap, true);
    };
  }, [isOpen]);

  const handleLoadReaction = (saved: SavedReaction) => {
    loadSavedReaction(saved);
    setIsOpen(false);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      {!networkViewOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-sm border border-accent bg-sheet text-accent shadow-paper2 transition hover:-translate-y-0.5 hover:bg-accent hover:text-white md:bottom-8 md:right-8"
          aria-label="打开收藏夹"
        >
          <Bookmark className="h-5 w-5" />
          {savedReactions.length > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
              {savedReactions.length}
            </span>
          )}
        </button>
      )}

      <div
        className={cn(
          "fixed inset-0 z-50 bg-darkroom-950/70 backdrop-blur-sm transition-opacity",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={handleClose}
      />

      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="favorites-drawer-title"
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 rounded-t-lg border-t-2 border-accent bg-sheet p-5 shadow-paper3 transition-transform duration-300 md:left-auto md:right-0 md:top-0 md:h-full md:w-[360px] md:rounded-none md:border-l-2 md:border-t-0 md:px-6 md:py-8",
          isOpen ? "translate-y-0" : "translate-y-full md:translate-x-full md:translate-y-0"
        )}
        tabIndex={-1}
      >
        <div className="mb-5 flex items-center justify-between border-b border-rule pb-4">
          <div>
            <span className="field-label">COLLECTION</span>
            <h3 id="favorites-drawer-title" className="mt-1 flex items-center gap-2 text-xl font-bold text-ink">
              <Bookmark className="h-5 w-5 text-accent" />
              我的收藏夹
            </h3>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            className="rounded-sm p-2 text-ink-soft transition hover:bg-sheet-alt hover:text-accent"
            aria-label="关闭收藏夹"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {savedReactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Bookmark className="mb-3 h-10 w-10 text-ink-faint opacity-40" />
            <p className="font-display text-lg text-ink-soft">还没有收藏</p>
            <p className="mt-1 text-xs text-ink-faint">生成反应后点击保存即可收藏</p>
          </div>
        ) : (
          <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1 md:max-h-[80vh]">
            {savedReactions.map((saved) => (
              <div
                key={saved.id}
                className="group rounded-sm border border-rule bg-sheet-alt p-3 transition hover:border-accent"
              >
                <button type="button" onClick={() => handleLoadReaction(saved)} className="w-full text-left">
                  <div className="font-mono text-sm font-semibold leading-relaxed text-ink">
                    {saved.equation}
                  </div>
                  <div className="mt-1 text-sm text-ink-soft">{saved.productName}</div>
                  <div className="mt-1 font-mono text-[10px] text-ink-faint">
                    {new Date(saved.savedAt).toLocaleString()}
                  </div>
                </button>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeSavedReaction(saved.id)}
                    className="flex min-h-[36px] items-center gap-1 rounded-sm px-2 text-xs text-ink-faint transition hover:bg-accent-soft hover:text-accent"
                    aria-label={`删除 ${saved.productName}`}
                  >
                    <Trash2 className="h-3 w-3" />
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex justify-center md:hidden">
          <ChevronUp className="h-5 w-5 text-ink-faint" />
        </div>
      </div>
    </>
  );
}
