import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT } from "./aiExplainService";

describe("AI 解释提示词的化学事实约束", () => {
  it("明确氧化还原方向与电子得失", () => {
    expect(SYSTEM_PROMPT).toContain("氧化数升高 = 被氧化 = 失去电子");
    expect(SYSTEM_PROMPT).toContain("氧化数降低 = 被还原 = 得到电子");
  });

  it("禁止把醛基说成最高氧化态或被还原为羧基", () => {
    expect(SYSTEM_PROMPT).toContain("处于最高氧化态");
    expect(SYSTEM_PROMPT).toContain("不得把醛基说成");
    expect(SYSTEM_PROMPT).toContain("失去 2 个电子");
  });

  it("要求银镜反应中 Ag⁺ 得电子被还原", () => {
    expect(SYSTEM_PROMPT).toContain("Ag⁺ 得到电子");
    expect(SYSTEM_PROMPT).toContain("Ag(0)");
  });

  it("禁止杜撰反应名称和术语", () => {
    expect(SYSTEM_PROMPT).toContain("不要杜撰人名反应");
    expect(SYSTEM_PROMPT).toContain("制镜、保温瓶镀银");
  });
});
