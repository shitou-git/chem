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

  it("约束“既是氧化剂又是还原剂”的判断", () => {
    expect(SYSTEM_PROMPT).toContain("既是氧化剂又是还原剂");
    expect(SYSTEM_PROMPT).toContain("过氧化钠只作氧化剂");
  });

  it("要求反应条件与产物自洽", () => {
    expect(SYSTEM_PROMPT).toContain("酸性高锰酸钾的还原产物为 Mn²⁺");
    expect(SYSTEM_PROMPT).toContain("放电只生成 NO");
  });

  it("禁止套用无关反应的现象", () => {
    expect(SYSTEM_PROMPT).toContain("不要把无关反应的现象套到当前反应上");
  });

  it("禁止把消耗某物质的反应说成制取该物质", () => {
    expect(SYSTEM_PROMPT).toContain("不得把消耗某物质的反应说成制取该物质");
    expect(SYSTEM_PROMPT).toContain("不是工业制氢方法");
    expect(SYSTEM_PROMPT).toContain("氧炔焰是乙炔燃烧");
  });
});
