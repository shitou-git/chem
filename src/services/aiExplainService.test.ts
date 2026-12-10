import { describe, expect, it } from "vitest";
import { REACTIONS } from "../data/reactions";
import { getExplanation, getExplanationById } from "./aiExplainService";

describe("静态四段解释的完整性", () => {
  it("全部反应都带齐四段解释，且每段非空", () => {
    expect(REACTIONS.length).toBeGreaterThan(0);
    for (const reaction of REACTIONS) {
      const ex = reaction.explanation;
      expect(ex, `缺少 explanation: ${reaction.id}`).toBeDefined();
      for (const key of ["principle", "application", "safety", "extension"] as const) {
        expect(ex[key]?.trim().length, `${reaction.id}.${key} 为空`).toBeGreaterThan(0);
      }
    }
  });

  it("getExplanation 按 reaction 对象读取四段", () => {
    const reaction = REACTIONS.find((r) => r.id === "h-o");
    expect(reaction).toBeDefined();
    const ex = getExplanation(reaction!);
    expect(ex).toEqual(reaction!.explanation);
  });

  it("getExplanationById 按 id 读取，未知 id 返回 undefined", () => {
    const ex = getExplanationById("organic-glucose-silver-mirror");
    expect(ex).toBeDefined();
    expect(ex!.principle).toContain("葡萄糖");
    expect(getExplanationById("__not_exist__")).toBeUndefined();
  });
});

describe("关键解释的化学正确性（回归）", () => {
  it("葡萄糖银镜反应：醛基被氧化、Ag⁺ 被还原，方向不说反", () => {
    const ex = getExplanationById("organic-glucose-silver-mirror")!;
    expect(ex.principle).toContain("氧化");
    expect(ex.principle).not.toContain("醛基处于最高氧化态");
    expect(ex.principle).not.toContain("被还原为羧基");
  });

  it("氢氧燃烧：工业应用不把消耗氢气说成制取氢气", () => {
    const ex = getExplanationById("h-o")!;
    expect(ex.application).not.toContain("制取氢气");
    expect(ex.application).not.toContain("工业制氢");
  });

  it("高锰酸钾分解：延伸知识写明残留物为锰酸钾与二氧化锰", () => {
    const ex = getExplanationById("decomp-kmno4")!;
    expect(ex.extension).toContain("锰酸钾");
    expect(ex.extension).toContain("二氧化锰");
  });

  it("浓硝酸分解：原理写明浓硝酸不稳定", () => {
    const ex = getExplanationById("decomp-hno3")!;
    expect(ex.principle).toContain("浓硝酸不稳定");
  });

  it("碳还原氧化铁：不把高炉炼铁说成碳直接还原", () => {
    const ex = getExplanationById("replace-c-fe2o3")!;
    expect(JSON.stringify(ex)).toContain("一氧化碳");
  });
});
