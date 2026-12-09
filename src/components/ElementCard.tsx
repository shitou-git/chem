import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { GROUP_COLORS, type ChemicalElement } from "@/data/elements";

interface ElementCardProps {
  element: ChemicalElement;
  isSelected: boolean;
  isReactive: boolean;
  isDimmed: boolean;
  disabled?: boolean;
  onClick: () => void;
  size?: "sm" | "md";
}

const ElementCard = forwardRef<HTMLButtonElement, ElementCardProps>(
  ({ element, isSelected, isReactive, isDimmed, disabled = false, onClick, size = "md" }, ref) => {
    const accent = GROUP_COLORS[element.group];

    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={cn(
          "element-tile",
          isSelected && "is-selected",
          isReactive && !isSelected && "is-reactive animate-pulse-glow",
          isDimmed && "is-dimmed",
          size === "sm" && "min-w-[36px] min-h-[36px] p-0.5"
        )}
        style={{
          borderColor: isSelected || isReactive ? accent : `${accent}55`,
          backgroundColor: isSelected ? `${accent}1f` : "var(--color-sheet)",
          color: accent,
        }}
        aria-label={`${element.name} ${element.symbol}`}
        id={`element-${element.symbol}`}
      >
        <span
          className={cn(
            "absolute left-1 top-0.5 font-mono text-ink-faint",
            size === "md" ? "text-[9px]" : "text-[8px]"
          )}
        >
          {element.atomicNumber}
        </span>
        <span
          className={cn(
            "font-mono font-bold leading-none mt-2",
            size === "md" ? "text-sm" : "text-xs"
          )}
        >
          {element.symbol}
        </span>
        <span
          className={cn(
            "mt-0.5 text-ink-soft",
            size === "md" ? "text-[10px]" : "text-[9px]"
          )}
        >
          {element.name}
        </span>
      </button>
    );
  }
);

ElementCard.displayName = "ElementCard";

export default ElementCard;
