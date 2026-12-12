import { VIRTUAL_LABS, type VirtualLabExperiment } from "./virtualLab";
import type { ChemicalReaction, GradeLevel } from "./reactions";

/**
 * 探究式反应解释的数据层。
 *
 * 设计目标：把原本锁在 3D 课本实验室里的"猜想 → 现象 → 课本结论"探究内核，
 * 抽出来接到所有反应的"反应解释"弹窗上。
 *
 * 分级策略：
 *  - 课本必做实验（VIRTUAL_LABS 中的 6 条）→ 完整四步，含"猜一猜"
 *  - 其余反应 → 三步简版，跳过"猜一猜"，直接进入现象观察
 *
 * 所有探究文本均来自真实数据（virtualLab.ts / reactions.json），不编造课本页码。
 */

export type InquiryTier = "课本必做" | "拓展反应";

export interface InquiryPredict {
  hint: string;
  question: string;
  options: string[];
  answer: number;
  correct: string;
}

export interface InquiryTextbook {
  /** 教材出处（人教版 + 页 + 章节） */
  src: string;
  /** 课本原文引用 */
  quote: string;
  /** 文字表达式 */
  expr: string;
  /** 结论解读（可含 <b>/<br>） */
  why: string;
  /** 是否来自真实课本原文（false 时为根据内置资料整理的结论解读） */
  fromTextbook: boolean;
}

export interface InquiryConfig {
  reactionId: string;
  tier: InquiryTier;
  hasPredict: boolean;
  predict: InquiryPredict | null;
  textbook: InquiryTextbook;
  /** SVG 场景 key */
  visual: string;
}

/** 课本必做 + 经典实验对应的专属写实时序场景 */
const DEDICATED_SCENES: Record<string, string> = {
  "mg-o": "mg",
  "s-o": "s",
  "fe-o": "fe",
  "p-o": "p",
  "cu-o": "cu",
  "h-o": "h",
  "nacl-agno3-agcl": "agcl",
  // 经典实验：与写实原型 6 实验对齐
  "edu-co2-caoh2": "co2",
  "double-naoh-hcl": "acid",
  "decomp-kmno4": "o2",
  // 固体受热分解放气（碳酸盐等）：用「加热+导管+石灰水」场景，避免被"浑浊"误判为沉淀
  "decomp-mgco3": "heat",
};

/**
 * 拓展反应的通用场景：按反应类型 + 关键词选择最贴近的动画。
 *
 * 判定顺序很关键：
 *  1. 先判"受热分解放气"——分解反应且带 ↑ 且有加热/受热条件，
 *     即便现象里出现"石灰水变浑浊"，也必须用加热场景，不能当沉淀。
 *  2. 再判沉淀、气体、变色、燃烧。
 */
function pickGenericScene(reaction: ChemicalReaction): string {
  const text = (reaction.equation || "") + (reaction.phenomenon || "");
  const condition = reaction.condition || "";
  const gasOut = /↑|气体|放出|生成气/.test(text);

  // 1. 受热分解产生气体 -> 加热分解放气装置（优先级最高）
  if (
    reaction.type === "分解" &&
    gasOut &&
    /加热|受热|高温|煅烧|△|灼烧/.test(condition + (reaction.phenomenon || ""))
  ) {
    return "heat";
  }

  // 2. 沉淀：注意"变浑浊"若来自气体检验（含 ↑）已由上面拦下
  if (/↓|沉淀|析出|凝乳/.test(text)) return "precip";
  if (/浑浊/.test(text) && !gasOut) return "precip";
  if (gasOut) return "gas";
  if (/变(蓝|红|紫|黄|黑|色)|褪色|颜色|由.*变/.test(reaction.phenomenon || "")) return "color";
  if (/燃烧|火焰|白光|火星|点燃|耀眼/.test(text)) return "burn";
  return "generic";
}

/** 把 virtualLab 的实验数据转成探究配置 */
function fromVirtualLab(lab: VirtualLabExperiment): InquiryConfig {
  return {
    reactionId: lab.reactionId,
    tier: "课本必做",
    hasPredict: true,
    predict: {
      hint: lab.predict.hint,
      question: lab.predict.question,
      options: lab.predict.options,
      answer: lab.predict.answer,
      correct: lab.predict.correct,
    },
    textbook: {
      src: `人教版九年级化学 · ${lab.textbook.page} · ${lab.textbook.chapter}`,
      quote: lab.textbook.quote,
      expr: lab.textbook.expression,
      why: lab.textbook.why,
      fromTextbook: true,
    },
    visual: DEDICATED_SCENES[lab.reactionId] || "generic",
  };
}

/** 没有课本探究数据的反应：生成诚实的简版配置（不编造课本页码/原文） */

/**
 * 各学段对应的教材体系。
 * 仅用于标注"参考资料体系"，不声称是课本原文，也不编造页码与章节。
 */
const TEXTBOOK_SYSTEM: Record<GradeLevel, string> = {
  初中: "人教版九年级化学",
  高中: "人教版高中化学（必修 · 选择性必修）",
  大学: "大学《无机化学》《分析化学》教材",
};

/** 按反应的学段标签拼出资料体系，例如「高中 + 大学」→ 两套教材并列 */
function textbookRefFor(grades?: GradeLevel[]): string {
  const list: GradeLevel[] = grades && grades.length > 0 ? grades : ["高中"];
  return list.map((g) => TEXTBOOK_SYSTEM[g]).join(" / ");
}

function fromReaction(reaction: ChemicalReaction): InquiryConfig {
  const refs = textbookRefFor(reaction.grades);
  return {
    reactionId: reaction.id,
    tier: "拓展反应",
    hasPredict: false,
    predict: null,
    textbook: {
      src: `${refs}（拓展反应，内置资料整理）`,
      quote: reaction.description || reaction.phenomenon || "",
      expr: reaction.equation,
      why: reaction.explanation?.principle || reaction.description || "",
      fromTextbook: false,
    },
    visual: DEDICATED_SCENES[reaction.id] || pickGenericScene(reaction),
  };
}

/** 按 reactionId 查探究配置；所有反应都能拿到（必做走完整版，其余走简版） */
export function getInquiryForReaction(reaction: ChemicalReaction): InquiryConfig {
  const lab = VIRTUAL_LABS.find((l) => l.reactionId === reaction.id);
  return lab ? fromVirtualLab(lab) : fromReaction(reaction);
}
