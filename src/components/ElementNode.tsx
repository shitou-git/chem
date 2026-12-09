import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { Info } from "lucide-react";
import type { NodeData } from "@/data/reactionGraph";

type ElementNodeType = Node<NodeData, "element">;

function extractShortInfo(fullInfo: string): string {
  const idx = fullInfo.indexOf("生成");
  if (idx !== -1) {
    return fullInfo.slice(idx + 2).trim().replace(/^[，,]?\s*/, "").replace(/。$/, "");
  }
  return fullInfo.replace(/。$/, "");
}

const colorMap: Record<string, string> = {
  黄: "#f59e0b",
  金: "#f59e0b",
  蓝: "#3b82f6",
  红: "#ef4444",
  白: "#e2e8f0",
  黑: "#334155",
  绿: "#22c55e",
  棕: "#a0522d",
  褐: "#a0522d",
};

const DEFAULT_PRECIPITATE_COLOR = "#9ca3af";

function extractPrecipitateColor(info: string): string {
  for (const [key, value] of Object.entries(colorMap)) {
    if (info.includes(key)) {
      return value;
    }
  }
  return DEFAULT_PRECIPITATE_COLOR;
}

function ElementNodeComponent({ data, selected }: NodeProps<ElementNodeType>) {
  const { label, color, element, precipitateInfo } = data;
  const [showInfo, setShowInfo] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const hasPrecipitate = label.endsWith("↓");
  const shortInfo = precipitateInfo ? extractShortInfo(precipitateInfo) : "";
  const dotColor = precipitateInfo ? extractPrecipitateColor(precipitateInfo) : DEFAULT_PRECIPITATE_COLOR;

  const handlePrecipitateClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowInfo((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!showInfo) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as globalThis.Node)) {
        setShowInfo(false);
      }
    };

    document.addEventListener("click", handleClickOutside, true);
    return () => {
      document.removeEventListener("click", handleClickOutside, true);
    };
  }, [showInfo]);

  return (
    <div className="relative" ref={containerRef}>
      <div
        className={`
          relative flex h-10 min-w-[40px] items-center justify-center
          rounded-lg border-2 bg-darkroom-900/95 font-bold text-base
          px-2 transition-all duration-200 whitespace-nowrap
          ${selected ? "border-gold-400 ring-2 ring-gold-400/50 scale-110" : "border-darkroom-700"}
        `}
        style={{
          color: color || "#806b4c",
          boxShadow: selected ? `0 0 20px ${color || "#806b4c"}40` : `0 0 10px ${color || "#806b4c"}20`,
        }}
      >
        {hasPrecipitate && (
          <div
            className="absolute -right-1.5 -top-1.5 z-20 flex h-4 w-4 items-center justify-center rounded-full text-white cursor-pointer hover:opacity-80 transition-opacity shadow-lg"
            style={{ backgroundColor: dotColor }}
            onClick={handlePrecipitateClick}
            title="查看沉淀信息"
          >
            <Info className="h-2.5 w-2.5" />
          </div>
        )}
        <Handle
          type="target"
          position={Position.Left}
          className="!h-2 !w-2 !border-darkroom-700 !bg-darkroom-800"
          isConnectable={false}
        />
        <span className="z-10">{label}</span>
        {element && (
          <span className="absolute -bottom-4 text-[10px] font-normal text-darkroom-500">
            {element.name}
          </span>
        )}
        <Handle
          type="source"
          position={Position.Right}
          className="!h-2 !w-2 !border-darkroom-700 !bg-darkroom-800"
          isConnectable={false}
        />
      </div>

      {showInfo && shortInfo && (
        <div
          className="absolute left-1/2 -translate-x-1/2 -top-7 z-30 rounded-md border border-darkroom-600 bg-darkroom-800/95 px-1.5 py-0.5 text-xs text-darkroom-200 whitespace-nowrap shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {shortInfo}
        </div>
      )}
    </div>
  );
}

export const ElementNode = memo(ElementNodeComponent);
