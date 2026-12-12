import {
  mgScene,
  burnJarScene,
  o2LiquidScene,
  o2SolidScene,
  metalAcidScene,
  coReductionScene,
  limewaterScene,
} from "./experimentScenes";

/**
 * 初中 10 个方程式的实验演示配置。
 *
 * 数据全部手写、可人工核对：每个实验 5 个操作步骤，hint 说明「怎么做 + 为什么」，
 * states 是舞台状态类，由 ExperimentDemo.css 驱动动画。
 * 场景只为这 10 个反应准备，其余反应仍走纯文字解释（不编造动画）。
 */

export interface DemoStage {
  /** 步骤名（≤ 12 字，显示在步骤条） */
  label: string;
  /** 该步做法与原因 */
  hint: string;
  /** 舞台状态类 */
  states: string[];
}

export interface DemoDef {
  key: string;
  /** 对应的反应 id（reactions.json） */
  reactionIds: string[];
  short: string;
  title: string;
  /** 方程式（HTML，含 <sub>） */
  eq: string;
  legend: { c: string; t: string }[];
  stages: DemoStage[];
  svg: () => string;
}

const DEMOS: DemoDef[] = [
  /* ---------------- 1. 镁条燃烧 ---------------- */
  {
    key: "mg",
    reactionIds: ["mg-o"],
    short: "镁条燃烧",
    title: "镁条在空气中燃烧",
    eq: "2Mg + O<sub>2</sub> —点燃→ 2MgO",
    legend: [
      { c: "#b8c4d4", t: "镁条（银白色）" },
      { c: "#fff6d8", t: "耀眼白光" },
      { c: "#eef3fa", t: "MgO（白色固体）" },
    ],
    stages: [
      { label: "打磨镁条", hint: "镁条表面有一层致密氧化膜，先用砂纸擦亮露出银白色光泽，否则不易点燃。", states: ["polish"] },
      { label: "点燃酒精灯", hint: "用坩埚钳夹住镁条一端，不能用手或镊子直接夹持——燃烧温度极高。", states: ["polish", "lit"] },
      { label: "移入外焰引燃", hint: "把镁条末端移到酒精灯外焰引燃，随后移开酒精灯，在蒸发皿上方燃烧。", states: ["polish", "lit", "burning"] },
      { label: "耀眼白光", hint: "镁与氧气剧烈反应，发出耀眼白光并放出大量热，此时切勿直视，须戴护目镜。", states: ["polish", "lit", "burning", "smoke"] },
      { label: "生成白色固体", hint: "白色 MgO 粉末落入蒸发皿，冷却后为白色疏松固体；质量比原镁条大，因为结合了空气中的氧。", states: ["polish", "product"] },
    ],
    svg: mgScene,
  },

  /* ---------------- 2. 红磷燃烧 ---------------- */
  {
    key: "p",
    reactionIds: ["p-o"],
    short: "红磷燃烧",
    title: "红磷在氧气中燃烧",
    eq: "4P + 5O<sub>2</sub> —点燃→ 2P<sub>2</sub>O<sub>5</sub>",
    legend: [
      { c: "#e8641e", t: "红磷（暗红色）" },
      { c: "#eef3fa", t: "P₂O₅ 白烟 / 白色固体" },
    ],
    stages: [
      { label: "取少量红磷", hint: "用燃烧匙取少量红磷，量不宜多，否则白烟过浓、不易观察。", states: [] },
      { label: "点燃酒精灯", hint: "点燃酒精灯，为引燃燃烧匙中的红磷做准备。", states: ["lit"] },
      { label: "伸入集气瓶", hint: "把燃烧匙从瓶口缓缓伸入盛有氧气的集气瓶中，不要碰到瓶壁。", states: ["lit", "insert"] },
      { label: "大量白烟", hint: "红磷剧烈燃烧，产生大量白烟（P₂O₅ 固体小颗粒），放出热量，瓶内壁附着一层白色固体。", states: ["lit", "insert", "burning"] },
      { label: "生成 P₂O₅", hint: "反应停止后白烟逐渐凝结为白色固体五氧化二磷，附着在燃烧匙和瓶壁上。", states: ["lit", "insert", "product"] },
    ],
    svg: () =>
      burnJarScene({
        p: "p",
        substance: "红磷",
        before: "#e8641e",
        after: "#eef3fa",
        product: "P₂O₅",
        flame: "#ffd15c",
        flameCore: "#fff6d8",
        halo: "#fff2c4",
        smoke: true,
        productKind: "solid",
      }),
  },

  /* ---------------- 3. 硫在氧气中燃烧 ---------------- */
  {
    key: "s",
    reactionIds: ["s-o"],
    short: "硫的燃烧",
    title: "硫在氧气中燃烧",
    eq: "S + O<sub>2</sub> —点燃→ SO<sub>2</sub>",
    legend: [
      { c: "#e8d24a", t: "硫粉（淡黄色）" },
      { c: "#a78bfa", t: "蓝紫色火焰" },
      { c: "#8fd0da", t: "瓶底水（吸收 SO₂）" },
    ],
    stages: [
      { label: "取少量硫粉", hint: "用燃烧匙取少量硫粉；集气瓶底预先留少量水，用于吸收生成的 SO₂。", states: ["water"] },
      { label: "点燃酒精灯", hint: "点燃酒精灯，准备引燃硫粉。", states: ["water", "lit"] },
      { label: "伸入氧气瓶", hint: "把燃烧匙伸入盛有氧气的集气瓶，动作要慢，不要碰到瓶壁。", states: ["water", "lit", "insert"] },
      { label: "蓝紫色火焰", hint: "硫在氧气中燃烧发出明亮的蓝紫色火焰（在空气中为淡蓝色），放出热量。", states: ["water", "lit", "insert", "burning"] },
      { label: "生成 SO₂", hint: "生成无色、有刺激性气味的气体二氧化硫；闻到特殊气味说明气体已扩散，应在通风处进行。", states: ["water", "lit", "insert", "product"] },
    ],
    svg: () =>
      burnJarScene({
        p: "s",
        substance: "硫粉",
        before: "#e8d24a",
        after: "#8fd0da",
        product: "SO₂",
        flame: "#8b5cf6",
        flameCore: "#ddd6fe",
        halo: "#a78bfa",
        water: true,
        productKind: "gas",
      }),
  },

  /* ---------------- 4. 铁丝在氧气中燃烧 ---------------- */
  {
    key: "fe",
    reactionIds: ["fe-o"],
    short: "铁丝燃烧",
    title: "铁丝在氧气中燃烧",
    eq: "3Fe + 2O<sub>2</sub> —点燃→ Fe<sub>3</sub>O<sub>4</sub>",
    legend: [
      { c: "#b8c4d4", t: "铁丝（银白色）" },
      { c: "#ffd98a", t: "火星四射" },
      { c: "#3a3a3a", t: "Fe₃O₄（黑色固体）" },
    ],
    stages: [
      { label: "铁丝绕成螺旋", hint: "把铁丝绕成螺旋状，增大受热面积、聚集热量，否则不易燃烧。", states: [] },
      { label: "瓶底加水", hint: "集气瓶底预先放少量水或铺一层细沙，防止高温熔融物溅落炸裂瓶底。", states: ["water"] },
      { label: "系火柴引燃", hint: "铁丝一端系一根火柴，点燃火柴，等火柴快燃尽时再伸入瓶中。", states: ["water", "lit"] },
      { label: "火星四射", hint: "铁丝在氧气中剧烈燃烧，火星四射，放出大量热。", states: ["water", "lit", "insert", "burning"] },
      { label: "生成黑色固体", hint: "反应停止后生成黑色的四氧化三铁，落在瓶底，能被磁铁吸引。", states: ["water", "lit", "insert", "product"] },
    ],
    svg: () =>
      burnJarScene({
        p: "fe",
        substance: "铁丝",
        before: "#b8c4d4",
        after: "#3a3a3a",
        product: "Fe₃O₄",
        flame: "#ffb445",
        flameCore: "#fff6d8",
        halo: "#ffb445",
        sparks: true,
        noFlame: true,
        water: true,
        productKind: "solid",
      }),
  },

  /* ---------------- 5. 木炭在氧气中燃烧 ---------------- */
  {
    key: "c",
    reactionIds: ["c-o"],
    short: "木炭燃烧",
    title: "木炭在氧气中燃烧",
    eq: "C + O<sub>2</sub> —点燃→ CO<sub>2</sub>",
    legend: [
      { c: "#3a3a3a", t: "木炭（黑色）" },
      { c: "#fff6d8", t: "发白光" },
      { c: "#cfe8f7", t: "CO₂（无色气体）" },
    ],
    stages: [
      { label: "木炭放燃烧匙", hint: "取一小块木炭放在燃烧匙中，块不宜大，否则燃烧不完全。", states: [] },
      { label: "点燃酒精灯", hint: "点燃酒精灯，把木炭加热到红热状态。", states: ["lit"] },
      { label: "伸入氧气瓶", hint: "把红热的木炭由上而下缓缓伸入集气瓶，让木炭与充足的氧气接触。", states: ["lit", "insert"] },
      { label: "剧烈燃烧发白光", hint: "木炭在氧气中剧烈燃烧，发出白光，放出热量；在空气中只是红热，不会发白光。", states: ["lit", "insert", "burning"] },
      { label: "生成 CO₂", hint: "生成无色无味的二氧化碳，倒入澄清石灰水会变浑浊——可用这一现象检验。", states: ["lit", "insert", "product"] },
    ],
    svg: () =>
      burnJarScene({
        p: "c",
        substance: "木炭",
        before: "#3a3a3a",
        after: "#cfe8f7",
        product: "CO₂",
        flame: "#ffd15c",
        flameCore: "#fff6d8",
        halo: "#fffdf2",
        glow: true,
        productKind: "gas",
      }),
  },

  /* ---------------- 6. 过氧化氢分解制氧气 ---------------- */
  {
    key: "h2o2",
    reactionIds: ["decomp-h2o2"],
    short: "过氧化氢制氧",
    title: "过氧化氢分解制氧气",
    eq: "2H<sub>2</sub>O<sub>2</sub> —MnO<sub>2</sub>→ 2H<sub>2</sub>O + O<sub>2</sub>↑",
    legend: [
      { c: "#9fd3e6", t: "H₂O₂ 溶液" },
      { c: "#2a1735", t: "MnO₂（黑色粉末，催化剂）" },
      { c: "#cfe8f7", t: "O₂（无色气体）" },
    ],
    stages: [
      { label: "检查气密性", hint: "连接装置，把导管口浸入水中，双手微热锥形瓶：管口冒气泡、松手后导管内形成水柱，说明不漏气。", states: [] },
      { label: "加入 MnO₂", hint: "先加入少量二氧化锰粉末，它只改变反应速率，本身质量和化学性质不变，是催化剂。", states: [] },
      { label: "加入 H₂O₂ 溶液", hint: "从分液漏斗中缓缓加入过氧化氢溶液，控制滴速，避免反应过快冲开塞子。", states: ["liquid"] },
      { label: "产生大量气泡", hint: "溶液中立即产生大量气泡，锥形瓶微微发热——过氧化氢分解放出氧气。", states: ["liquid", "bubbling"] },
      { label: "排水法收集", hint: "氧气不易溶于水，用排水法收集；集满后把带火星的木条伸入瓶口，木条复燃即证明是氧气。", states: ["liquid", "bubbling", "gas"] },
    ],
    svg: o2LiquidScene,
  },

  /* ---------------- 7. 高锰酸钾制氧气 ---------------- */
  {
    key: "kmno4",
    reactionIds: ["decomp-kmno4"],
    short: "高锰酸钾制氧",
    title: "加热高锰酸钾制氧气",
    eq: "2KMnO<sub>4</sub> —Δ→ K<sub>2</sub>MnO<sub>4</sub> + MnO<sub>2</sub> + O<sub>2</sub>↑",
    legend: [
      { c: "#2a1735", t: "KMnO₄（紫黑色固体）" },
      { c: "#e6dfd0", t: "棉花（防止粉末进导管）" },
      { c: "#cfe8f7", t: "O₂（无色气体）" },
    ],
    stages: [
      { label: "检查气密性", hint: "先检查装置气密性：导管口浸水、微热试管，有气泡冒出且松手后形成水柱，才可以装药品。", states: [] },
      { label: "装药塞棉花", hint: "把高锰酸钾装入大试管，管口塞一团棉花，防止粉末随气流进入导管、堵塞或污染水槽。", states: [] },
      { label: "固定试管加热", hint: "试管口要略向下倾斜，防止冷凝水回流到管底使试管炸裂；先用外焰来回预热，再集中加热药品。", states: ["lit"] },
      { label: "导管口连续冒泡", hint: "刚开始的气泡是装置内的空气，不宜立即收集；等气泡连续均匀冒出时再收集。紫黑色固体受热后逐渐变黑。", states: ["lit", "bubbling", "product"] },
      { label: "排水集气后移导管", hint: "集满后先把导管移出水面，再熄灭酒精灯，防止水倒吸入热试管使其炸裂。", states: ["gas", "product"] },
    ],
    svg: o2SolidScene,
  },

  /* ---------------- 8. 锌与稀硫酸 ---------------- */
  {
    key: "zn",
    reactionIds: ["replace-zn-h2so4", "replace-zn-h"],
    short: "锌与稀硫酸",
    title: "锌与稀硫酸反应制氢气",
    eq: "Zn + H<sub>2</sub>SO<sub>4</sub> → ZnSO<sub>4</sub> + H<sub>2</sub>↑",
    legend: [
      { c: "#8d9aab", t: "锌粒（银白色）" },
      { c: "#7fc0dc", t: "稀硫酸" },
      { c: "#8fd0ff", t: "H₂ 淡蓝色火焰" },
    ],
    stages: [
      { label: "加入锌粒", hint: "把锌粒放入试管底部，先加固体后加液体，避免液体飞溅。", states: [] },
      { label: "加入稀硫酸", hint: "缓缓加入稀硫酸，液面不超过试管容积的三分之一，便于收集气体。", states: ["liquid"] },
      { label: "锌粒表面冒气泡", hint: "锌粒表面产生大量气泡，锌粒逐渐溶解，试管外壁微微发热——锌置换了酸中的氢。", states: ["liquid", "bubbling"] },
      { label: "收集并验纯", hint: "用向下排空气法或排水法收集氢气；点燃前必须验纯，否则氢气与空气混合遇火会爆炸。", states: ["liquid", "bubbling"] },
      { label: "点燃淡蓝色火焰", hint: "验纯合格后点燃，氢气在空气中安静燃烧，发出淡蓝色火焰，管壁有水雾生成。", states: ["liquid", "bubbling", "flame"] },
    ],
    svg: metalAcidScene,
  },

  /* ---------------- 9. 一氧化碳还原氧化铁 ---------------- */
  {
    key: "co",
    reactionIds: ["redox-co-fe2o3"],
    short: "CO 还原 Fe₂O₃",
    title: "一氧化碳还原氧化铁",
    eq: "3CO + Fe<sub>2</sub>O<sub>3</sub> —高温→ 2Fe + 3CO<sub>2</sub>",
    legend: [
      { c: "#b85a30", t: "Fe₂O₃（红棕色）" },
      { c: "#2b333d", t: "Fe（黑色）" },
      { c: "#8fd0ff", t: "CO 气流 / 尾气火焰" },
    ],
    stages: [
      { label: "装药连接装置", hint: "把氧化铁粉末平铺在硬质玻璃管中，连接 CO 气源和尾气导管，先检查气密性。", states: [] },
      { label: "先通 CO 排空气", hint: "先通一段时间一氧化碳，把装置内的空气排尽，否则加热时 CO 与空气混合可能爆炸。", states: ["flowing"] },
      { label: "点燃酒精灯加热", hint: "排尽空气后再点燃酒精灯，用外焰集中加热装氧化铁的部位。", states: ["flowing", "lit"] },
      { label: "红棕色变黑", hint: "红棕色粉末逐渐变成黑色：氧化铁被 CO 夺去氧，还原成铁，CO 被氧化成 CO₂。", states: ["flowing", "lit", "reduced"] },
      { label: "尾气点燃处理", hint: "尾气中含有未反应的 CO，有毒，必须点燃或收集处理，不能直接排入空气；实验后继续通 CO 至冷却，防止铁被重新氧化。", states: ["flowing", "lit", "reduced", "tail"] },
    ],
    svg: coReductionScene,
  },

  /* ---------------- 10. 二氧化碳通入石灰水 ---------------- */
  {
    key: "co2",
    reactionIds: ["edu-co2-caoh2"],
    short: "CO₂ 通石灰水",
    title: "二氧化碳通入澄清石灰水",
    eq: "CO<sub>2</sub> + Ca(OH)<sub>2</sub> → CaCO<sub>3</sub>↓ + H<sub>2</sub>O",
    legend: [
      { c: "#7fc4cf", t: "澄清石灰水（无色）" },
      { c: "#ffffff", t: "CaCO₃（白色沉淀）" },
    ],
    stages: [
      { label: "装好导管", hint: "取澄清石灰水，把导管口伸到液面以下、接近杯底，让 CO₂ 与溶液充分接触。", states: [] },
      { label: "缓缓通入 CO₂", hint: "缓缓通入二氧化碳，气泡从导管口逸出并上升。", states: ["bubbling"] },
      { label: "石灰水变浑浊", hint: "溶液由澄清变浑浊：生成难溶的碳酸钙，这是检验二氧化碳的经典现象。", states: ["bubbling", "cloudy"] },
      { label: "静置沉淀下沉", hint: "静置后碳酸钙颗粒聚集下沉，杯底出现白色固体，上层液体变清。", states: ["bubbling", "cloudy", "settling"] },
      { label: "过量 CO₂ 又澄清", hint: "继续通入过量 CO₂，沉淀溶解生成可溶的碳酸氢钙，溶液重新澄清——所以检验 CO₂ 不能长时间通气。", states: ["bubbling", "clearing"] },
    ],
    svg: limewaterScene,
  },
];

/** reactionId → 演示配置 */
const BY_REACTION = new Map<string, DemoDef>();
for (const d of DEMOS) {
  for (const id of d.reactionIds) BY_REACTION.set(id, d);
}

export function getDemoForReaction(reactionId?: string): DemoDef | null {
  if (!reactionId) return null;
  return BY_REACTION.get(reactionId) ?? null;
}

export function getDemo(key: string): DemoDef | null {
  return DEMOS.find((d) => d.key === key) ?? null;
}

export const DEMO_LIST = DEMOS;
