import { describe, expect, it } from "vitest";
import { DEMO_LIST, getDemo, getDemoForReaction } from "./experimentDemos";
import reactionsData from "./reactions.json";

/**
 * 实验演示数据的静态校验：
 * 只做结构核对，不判断化学对错（化学结论已在 reactions.json 人工核对）。
 * 目的是防止演示挂到不存在的反应上、或某个实验少了一步。
 */
const ALL_IDS = new Set(reactionsData.map((r) => r.id));

describe("实验演示数据", () => {
  it("每个演示都指向 reactions.json 中真实存在的反应", () => {
    for (const demo of DEMO_LIST) {
      expect(demo.reactionIds.length).toBeGreaterThan(0);
      for (const id of demo.reactionIds) {
        expect(ALL_IDS.has(id), `${demo.key} 指向不存在的反应 ${id}`).toBe(true);
      }
    }
  });

  it("reactionId 不重复注册到两个演示", () => {
    const seen = new Set<string>();
    for (const demo of DEMO_LIST) {
      for (const id of demo.reactionIds) {
        expect(seen.has(id), `${id} 被重复注册`).toBe(false);
        seen.add(id);
      }
    }
  });

  it("每个演示都是 5 个操作步骤，且都有说明文字", () => {
    for (const demo of DEMO_LIST) {
      expect(demo.stages.length, `${demo.key} 步骤数不为 5`).toBe(5);
      for (const s of demo.stages) {
        expect(s.label.length).toBeGreaterThan(0);
        expect(s.hint.length).toBeGreaterThan(8);
      }
    }
  });

  it("场景 SVG 可生成，且包含画布", () => {
    for (const demo of DEMO_LIST) {
      const svg = demo.svg();
      expect(svg.startsWith("<svg"), `${demo.key} 未生成 svg`).toBe(true);
      expect(svg).toContain('viewBox="0 0 440 300"');
      expect(svg.trimEnd().endsWith("</svg>"), `${demo.key} svg 未闭合`).toBe(true);
    }
  });

  it("初中 10 个演示覆盖九年级核心反应", () => {
    const ids = DEMO_LIST.flatMap((d) => d.reactionIds);
    expect(ids).toEqual(
      expect.arrayContaining([
        "mg-o",
        "p-o",
        "s-o",
        "fe-o",
        "c-o",
        "decomp-h2o2",
        "decomp-kmno4",
        "replace-zn-h2so4",
        "redox-co-fe2o3",
        "edu-co2-caoh2",
      ])
    );
  });

  it("按反应 id 能取回演示，未知 id 返回 null", () => {
    expect(getDemoForReaction("mg-o")?.key).toBe("mg");
    expect(getDemoForReaction("no-such-id")).toBeNull();
    expect(getDemoForReaction(undefined)).toBeNull();
    expect(getDemo("co2")?.reactionIds).toContain("edu-co2-caoh2");
  });
});
