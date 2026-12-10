import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT, stripLeakedBanSection } from "./aiExplainService";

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

  it("在工业应用段落前设置绝对禁止指令", () => {
    expect(SYSTEM_PROMPT).toContain("【绝对禁止】：禁止将“消耗某物质的反应”说成是“制备该物质的方法”");
    expect(SYSTEM_PROMPT).toContain("严禁说“氢气燃烧是制取氢气的方法”");
    expect(SYSTEM_PROMPT).toContain("严禁说“碳燃烧是制取碳的方法”");
    expect(SYSTEM_PROMPT).toContain("只能写其作为能源（如燃料、电池）或焊接等应用");
    // 必须紧跟在工业应用标记之后，确保模型在生成该段落时看到
    const appIdx = SYSTEM_PROMPT.indexOf("【工业应用】");
    const banIdx = SYSTEM_PROMPT.indexOf("【绝对禁止】");
    const safetyIdx = SYSTEM_PROMPT.indexOf("【安全提示】");
    expect(banIdx).toBeGreaterThan(appIdx);
    expect(banIdx).toBeLessThan(safetyIdx);
    expect(SYSTEM_PROMPT).toContain("绝对不要作为输出章节原样打印出来");
  });
});

describe("流式解析时剔除误输出的禁止指令", () => {
  it("把夹在工业应用与安全提示之间的【绝对禁止】段落删掉", () => {
    const raw =
      "【工业应用】氢氧燃料电池发电。\n【绝对禁止】严禁说氢气燃烧是制取氢气的方法。\n【安全提示】注意防爆。";
    const cleaned = stripLeakedBanSection(raw);
    expect(cleaned).toBe("【工业应用】氢氧燃料电池发电。\n【安全提示】注意防爆。");
  });

  it("没有误输出时保持原文不变", () => {
    const raw = "【工业应用】火箭推进。\n【安全提示】通风。";
    expect(stripLeakedBanSection(raw)).toBe(raw);
  });
});
