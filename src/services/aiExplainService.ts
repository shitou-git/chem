/**
 * 反应解释服务（静态版）
 *
 * 输出面板的四段解释（反应原理 / 工业应用 / 安全提示 / 延伸知识）
 * 已人工逐条核对并写入 reactions.json 的 explanation 字段。
 * 本服务只做本地读取，不发起任何网络请求、不使用 API Key、不做缓存，
 * 以保证内容可控、可排查、无 AI 幻觉。
 */
import { REACTIONS, type ChemicalReaction } from "../data/reactions";

export interface AIExplanation {
  principle: string;
  application: string;
  safety: string;
  extension: string;
}

export type ExplanationKey = keyof AIExplanation;

/** 直接从反应对象读取静态解释（推荐：调用方已持有 reaction 时用） */
export function getExplanation(reaction: ChemicalReaction): AIExplanation {
  return {
    principle: reaction.explanation.principle,
    application: reaction.explanation.application,
    safety: reaction.explanation.safety,
    extension: reaction.explanation.extension,
  };
}

/** 按反应 id 读取静态解释（网络图边只携带 reactionId 时用） */
export function getExplanationById(id: string): AIExplanation | undefined {
  const reaction = REACTIONS.find((r) => r.id === id);
  return reaction ? getExplanation(reaction) : undefined;
}
