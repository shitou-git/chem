import { describe, it, expect } from "vitest";
import {
  findReactiveSymbols,
  findCompoundReactiveSymbols,
  findReactions,
  searchReactions,
  getSymbolsFromReactions,
  REACTIONS,
  isChemicalFormula,
  searchReactionsBySubstance,
  findSubstanceMatches,
  resolveSubstanceFormulas,
} from "@/data/reactions";

describe("reaction phenomenon data", () => {
  it("每条反应都有非空实验现象", () => {
    expect(REACTIONS.length).toBe(590);
    for (const reaction of REACTIONS) {
      expect(reaction.phenomenon.trim().length, `${reaction.id} 缺少实验现象`).toBeGreaterThan(4);
    }
  });

  it("碳酸钙沉淀反应包含可观察表述", () => {
    const reaction = REACTIONS.find((r) => r.id === "double-na2co3-cacl2");
    expect(reaction?.phenomenon).toContain("白色沉淀");
    expect(reaction?.phenomenon).toContain("澄清变浑浊");
  });
});

describe("findReactiveSymbols", () => {
  it("should return empty array when no elements selected", () => {
    expect(findReactiveSymbols([])).toEqual([]);
  });

  it("should find elements that can react with hydrogen", () => {
    const result = findReactiveSymbols(["H"]);
    expect(result).toContain("O");
    expect(result).toContain("Cl");
    expect(result).toContain("N");
    expect(result).toContain("C");
    expect(result).toContain("S");
  });

  it("should find elements that can react with carbon and oxygen (forming compounds)", () => {
    const result = findReactiveSymbols(["C", "O"]);
    expect(result.length).toBeGreaterThan(0);
    expect(result).toContain("Ca");
    expect(result).toContain("Mg");
  });

  it("should find missing element for water formation", () => {
    const result = findReactiveSymbols(["H"]);
    expect(result).toContain("O");
  });
});

describe("findCompoundReactiveSymbols", () => {
  it("should behave like findReactiveSymbols when less than 2 elements selected", () => {
    const single = findCompoundReactiveSymbols(["H"]);
    const normal = findReactiveSymbols(["H"]);
    expect(single).toEqual(normal);
  });

  it("should find elements that can react with H-O compound", () => {
    const result = findCompoundReactiveSymbols(["H", "O"]);
    expect(result).toBeDefined();
  });
});

describe("findReactions", () => {
  it("should return empty array when no elements selected", () => {
    expect(findReactions([])).toEqual([]);
  });

  it("should find water formation reaction", () => {
    const result = findReactions(["H", "O"]);
    expect(result.length).toBeGreaterThan(0);
    const waterReaction = result.find((r) => r.productName === "水");
    expect(waterReaction).toBeDefined();
    expect(waterReaction?.equation).toBe("2H₂ + O₂ → 2H₂O");
  });

  it("should find carbon dioxide formation", () => {
    const result = findReactions(["C", "O"]);
    expect(result.length).toBeGreaterThan(0);
    expect(result.some((r) => r.productName === "二氧化碳")).toBe(true);
    expect(result.some((r) => r.productName === "一氧化碳")).toBe(true);
  });

  it("should not find reactions for unrelated elements", () => {
    const result = findReactions(["He", "Ne"]);
    expect(result).toEqual([]);
  });
});

describe("searchReactions", () => {
  it("should return empty array for empty query", () => {
    expect(searchReactions("")).toEqual([]);
    expect(searchReactions("   ")).toEqual([]);
  });

  it("should find reactions by product name", () => {
    const result = searchReactions("水");
    expect(result.length).toBeGreaterThan(0);
    expect(result.some((r) => r.productName.includes("水"))).toBe(true);
  });

  it("should find reactions by product formula", () => {
    const result = searchReactions("H₂O");
    expect(result.length).toBeGreaterThan(0);
    expect(result.some((r) => r.product.includes("H₂O"))).toBe(true);
  });

  it("should find reactions by equation", () => {
    const result = searchReactions("2H₂ + O₂");
    expect(result.length).toBeGreaterThan(0);
  });

  it("should be case insensitive", () => {
    const lower = searchReactions("h2o");
    const upper = searchReactions("H2O");
    expect(lower.length).toBe(upper.length);
  });

  it("should search by reaction type: 化合", () => {
    const result = searchReactions("化合");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((r) => (r.type ?? "化合") === "化合")).toBe(true);
  });

  it("should search by reaction type: 复分解", () => {
    const result = searchReactions("复分解");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((r) => r.type === "复分解")).toBe(true);
  });

  it("should search by reaction type: 氧化还原", () => {
    const result = searchReactions("氧化还原");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((r) => r.type === "氧化还原")).toBe(true);
  });

  it("should map 氧化/还原 to 氧化还原", () => {
    const result = searchReactions("氧化");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((r) => r.type === "氧化还原")).toBe(true);
  });
});

describe("getSymbolsFromReactions", () => {
  it("should return empty array for empty reactions", () => {
    expect(getSymbolsFromReactions([])).toEqual([]);
  });

  it("should extract unique symbols from reactions", () => {
    const mockReactions = [
      { reactants: ["H", "O"] },
      { reactants: ["H", "Cl"] },
      { reactants: ["O", "C"] },
    ] as { reactants: string[] }[];
    const result = getSymbolsFromReactions(mockReactions);
    expect(result.sort()).toEqual(["C", "Cl", "H", "O"].sort());
  });
});

describe("ionic equation support", () => {
  it("should have ionicEquation field on double replacement reactions", () => {
    const doubleRep = REACTIONS.filter((r) => r.type === "复分解");
    expect(doubleRep.length).toBeGreaterThan(0);
    const withIonic = doubleRep.filter((r) => r.ionicEquation);
    expect(withIonic.length).toBeGreaterThan(doubleRep.length * 0.8);
  });

  it("should have correct ionic equation for BaSO4 precipitation", () => {
    const reaction = REACTIONS.find((r) => r.id === "double-bacl2-na2so4");
    expect(reaction).toBeDefined();
    expect(reaction?.ionicEquation).toBe("Ba²⁺ + SO₄²⁻ → BaSO₄↓");
  });

  it("should have correct ionic equation for neutralization", () => {
    const reaction = REACTIONS.find((r) => r.id === "double-naoh-hcl");
    expect(reaction).toBeDefined();
    expect(reaction?.ionicEquation).toBe("H⁺ + OH⁻ → H₂O");
  });

  it("should have correct ionic equation for metal + acid displacement", () => {
    const reaction = REACTIONS.find((r) => r.id === "replace-zn-h");
    expect(reaction).toBeDefined();
    expect(reaction?.ionicEquation).toContain("Zn");
    expect(reaction?.ionicEquation).toContain("2H⁺");
    expect(reaction?.ionicEquation).toContain("Zn²⁺");
    expect(reaction?.ionicEquation).toContain("H₂");
  });

  it("should have correct ionic equation for metal + salt displacement", () => {
    const reaction = REACTIONS.find((r) => r.id === "replace-fe-cu");
    expect(reaction).toBeDefined();
    expect(reaction?.ionicEquation).toBe("Fe + Cu²⁺ → Fe²⁺ + Cu");
  });

  it("should have state symbols (↓↑) in ionic equations where appropriate", () => {
    const reactionsWithPrecipitate = REACTIONS.filter(
      (r) => r.ionicEquation && r.ionicEquation.includes("↓")
    );
    expect(reactionsWithPrecipitate.length).toBeGreaterThan(0);

    const reactionsWithGas = REACTIONS.filter(
      (r) => r.ionicEquation && r.ionicEquation.includes("↑")
    );
    expect(reactionsWithGas.length).toBeGreaterThan(0);
  });

  it("should not have ionicEquation on synthesis reactions (mostly gas/solid)", () => {
    const synthesisReactions = REACTIONS.filter((r) => r.type === "化合");
    const withIonic = synthesisReactions.filter((r) => r.ionicEquation);
    expect(withIonic.length).toBe(0);
  });
});

describe("isChemicalFormula", () => {
  it("should return true for compound formulas", () => {
    expect(isChemicalFormula("CaSO₄")).toBe(true);
    expect(isChemicalFormula("NaOH")).toBe(true);
    expect(isChemicalFormula("Cu(OH)₂")).toBe(true);
    expect(isChemicalFormula("H₂SO₄")).toBe(true);
    expect(isChemicalFormula("NaCl")).toBe(true);
  });

  it("should return false for single elements", () => {
    expect(isChemicalFormula("Fe")).toBe(false);
    expect(isChemicalFormula("O₂")).toBe(false);
    expect(isChemicalFormula("Cl₂")).toBe(false);
    expect(isChemicalFormula("H")).toBe(false);
  });

  it("should return false for non-chemical strings", () => {
    expect(isChemicalFormula("")).toBe(false);
    expect(isChemicalFormula("水")).toBe(false);
    expect(isChemicalFormula("氧化钙")).toBe(false);
    expect(isChemicalFormula("化合")).toBe(false);
  });
});

describe("searchReactionsBySubstance", () => {
  it("should find reactions where substance is a reactant or product", () => {
    const result = searchReactionsBySubstance("CaSO₄");
    expect(result.length).toBeGreaterThan(0);
  });

  it("should find reactions with NaOH as reactant or product", () => {
    const result = searchReactionsBySubstance("NaOH");
    expect(result.length).toBeGreaterThan(0);
  });

  it("should return empty array for unknown substance", () => {
    const result = searchReactionsBySubstance("XYZ₁₂₃");
    expect(result).toEqual([]);
  });

  it("should return empty array for empty query", () => {
    expect(searchReactionsBySubstance("")).toEqual([]);
    expect(searchReactionsBySubstance("   ")).toEqual([]);
  });
});

describe("description quality", () => {
  it("all descriptions should be non-empty and end with period", () => {
    const invalid = REACTIONS.filter(
      (r) => !r.description || !r.description.trim().endsWith("。")
    );
    expect(invalid).toEqual([]);
  });

  it("no description should exceed 120 characters (concise style)", () => {
    const tooLong = REACTIONS.filter(
      (r) => r.description.length > 120
    );
    expect(tooLong).toEqual([]);
  });
});

describe("extended fields", () => {
  it("should have safety field on reactions with hazardous substances", () => {
    const hazardousReactions = REACTIONS.filter(
      (r) =>
        r.equation.includes("Cl₂") ||
        r.equation.includes("SO₂") ||
        r.equation.includes("NO₂") ||
        r.equation.includes("CO") ||
        r.equation.includes("H₂S") ||
        r.equation.includes("Br₂")
    );
    const withSafety = hazardousReactions.filter((r) => r.safety);
    expect(withSafety.length).toBe(hazardousReactions.length);
  });

  it("should accept reactions with new optional fields", () => {
    const sample = REACTIONS[0];
    expect(typeof sample.description).toBe("string");
    // safety and relatedReactions are optional, so they may be undefined
    if (sample.safety) {
      expect(typeof sample.safety).toBe("string");
    }
    if (sample.relatedReactions) {
      expect(Array.isArray(sample.relatedReactions)).toBe(true);
    }
  });
});

describe("findSubstanceMatches (精准物质搜索)", () => {
  it("should resolve common substance names to formulas", () => {
    expect(resolveSubstanceFormulas("氯气")).toContain("cl2");
    expect(resolveSubstanceFormulas("氧气")).toContain("o2");
    expect(resolveSubstanceFormulas("生石灰")).toContain("cao");
    expect(resolveSubstanceFormulas("氯化钠")).toContain("nacl");
  });

  it("should only return reactions that truly contain 氯气 (Cl₂)", () => {
    const matches = findSubstanceMatches("氯气");
    expect(matches.length).toBeGreaterThan(0);
    // 每条命中的反应，方程式里必须真的出现 Cl₂（反应物或产物）
    for (const { reaction } of matches) {
      const hasCl2 = /Cl₂/.test(reaction.equation) || /Cl2/.test(reaction.equation);
      expect(hasCl2).toBe(true);
    }
    // 必须包含氯气作反应物的经典反应
    expect(
      matches.some(
        (m) => m.reaction.equation.includes("Cl₂") && m.role === "reactant"
      )
    ).toBe(true);
  });

  it("should match 氯气 identically whether by name or formula", () => {
    expect(findSubstanceMatches("氯气").length).toBe(
      findSubstanceMatches("Cl₂").length
    );
  });

  it("should not treat 含 n formulas as variables (NaCl / NH₃ / HNO₃)", () => {
    expect(resolveSubstanceFormulas("氯化钠")).toContain("nacl");
    expect(resolveSubstanceFormulas("氨")).toContain("nh3");
    expect(resolveSubstanceFormulas("硝酸")).toContain("hno3");
    expect(findSubstanceMatches("氯化钠").length).toBeGreaterThan(0);
  });

  it("should tag role correctly for a substance that is both reactant and product", () => {
    const matches = findSubstanceMatches("水");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.some((m) => m.role === "reactant")).toBe(true);
    expect(matches.some((m) => m.role === "product")).toBe(true);
  });

  it("should return empty array for unknown or empty query", () => {
    expect(findSubstanceMatches("")).toEqual([]);
    expect(findSubstanceMatches("不存在的物质xyz")).toEqual([]);
  });
});
