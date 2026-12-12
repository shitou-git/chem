/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * 程序化 Lottie 动画生成器（bodymovin 兼容 JSON）。
 *
 * 设计目标：
 *  - 用代码构造确定性的 AnimationData，数据可人工核对，不依赖外部 AE 资源。
 *  - 每个场景 400x300、30fps、150 帧；5 个阶段严格对应 0/30/60/90/120 帧。
 *  - 器材写实：玻璃多层高光、液面弯月面、实验台投影、统一光源。
 *  - 过程有时序：火焰分层抖动、胶帽挤压+滴管下压、液滴同轴下落、
 *    气泡摇摆上浮、沉淀摇摆下沉并在末阶段定格堆积。
 *  - 场景必须与反应类型一致：受热分解放气用「试管加热+导管+石灰水」装置，
 *    绝不再把 MgCO₃ 分解画成滴管沉淀。
 *
 * 图层绘制顺序：数组 index 0 在最上层。因此场景函数按「背景→前景」书写，
 * comp() 统一 reverse 后重排 ind。
 */

export const LOTTIE_FPS = 30;
export const LOTTIE_FRAMES = 150;
export const PHASE_FRAMES = LOTTIE_FRAMES / 5; // 30

/* ---------------- 基础属性 ---------------- */
const S = (k: any) => ({ a: 0 as const, k });
const anim = (stops: { t: number; v: number[] }[]) => ({
  a: 1 as const,
  k: stops.map((st, i) => {
    if (i === stops.length - 1) return { t: st.t, s: st.v };
    const d = st.v.length;
    return {
      i: { x: Array(d).fill(0.7), y: Array(d).fill(1) },
      o: { x: Array(d).fill(0.3), y: Array(d).fill(0) },
      t: st.t,
      s: st.v,
    };
  }),
});

const hex = (h: string): number[] => {
  const c = h.replace("#", "");
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
    1,
  ];
};

/* ---------------- 形状 ---------------- */
const rect = (w: number, h: number, x = 0, y = 0, r = 0) => ({
  ty: "rc",
  d: 1,
  s: S([w, h]),
  p: S([x, y]),
  r: S(r),
  nm: "rect",
});
const ellipse = (w: number, h: number, x = 0, y = 0) => ({
  ty: "el",
  d: 1,
  s: S([w, h]),
  p: S([x, y]),
  nm: "ellipse",
});
const shapePath = (v: number[][], closed = false) => ({
  ty: "sh",
  d: 1,
  ks: S({ i: v.map(() => [0, 0]), o: v.map(() => [0, 0]), v, c: closed }),
  nm: "path",
});
const fill = (color: string, o = 100) => ({
  ty: "fl",
  c: S(hex(color)),
  o: S(o),
  r: 1,
  nm: "fill",
});
const stroke = (color: string, w = 1, o = 100) => ({
  ty: "st",
  c: S(hex(color)),
  o: S(o),
  w: S(w),
  lc: 2,
  lj: 2,
  nm: "stroke",
});
const fillA = (stops: { t: number; v: number[] }[]) => ({
  ty: "fl",
  c: anim(stops.map((s) => ({ t: s.t, v: s.v }))),
  o: S(100),
  r: 1,
  nm: "fill-anim",
});
/** bodymovin 规范要求每个 shape group 的 it 数组以 tr(变换) 结尾，否则 lottie-web 不渲染 */
const group = (nm: string, it: any[]) => ({
  ty: "gr",
  it: [
    ...it,
    {
      ty: "tr",
      p: S([0, 0]),
      a: S([0, 0]),
      s: S([100, 100]),
      r: S(0),
      o: S(100),
      sk: S(0),
      sa: S(0),
      nm: "transform",
    },
  ],
  nm,
});

/** 生成 shape layer；形状用相对坐标时通过 ks.p 定位，scale 绕形状中心(0,0)缩放 */
function layer(
  nm: string,
  shapes: any[],
  ks: any = {},
  op = LOTTIE_FRAMES
) {
  return {
    ddd: 0,
    ind: 0,
    ty: 4,
    nm,
    sr: 1,
    ks: {
      o: ks.o ?? S(100),
      r: ks.r ?? S(0),
      p: ks.p ?? S([0, 0, 0]),
      a: ks.a ?? S([0, 0, 0]),
      s: ks.s ?? S([100, 100, 100]),
    },
    ao: 0,
    shapes,
    ip: 0,
    op,
    st: 0,
    bm: 0,
  };
}

function comp(nm: string, layers: any[]) {
  const ordered = [...layers].reverse(); // 背景→前景 书写，反转后 index0=前景
  ordered.forEach((l, i) => (l.ind = i + 1));
  return {
    v: "5.9.6",
    fr: LOTTIE_FPS,
    ip: 0,
    op: LOTTIE_FRAMES,
    w: 400,
    h: 300,
    nm,
    ddd: 0,
    assets: [],
    layers: ordered,
    markers: [],
  };
}

/* ---------------- 通用装置 ---------------- */
function wallDesk() {
  return layer("环境", [
    group("墙面", [rect(400, 262, 200, 131), fill("#0d1523")]),
    group("桌面", [rect(400, 68, 200, 296), fill("#151d2b")]),
    group("桌沿高光", [rect(400, 2, 200, 262), fill("#3a4a63", 80)]),
  ]);
}
const benchShadow = (cx: number, rx = 46) =>
  layer("投影", [
    group("s", [ellipse(rx * 2, 16, cx, 266), fill("#000000", 55)]),
  ]);

/** 竖直试管（绝对坐标）。solutionTop 为空表示空管 */
function tubeV(
  cx: number,
  top: number,
  bottom: number,
  w: number,
  solutionTop?: number,
  solutionColor = "#7fd4e8",
  turbid = false
) {
  const h = bottom - top;
  const cy = (top + bottom) / 2;
  const items: any[] = [
    group("管体", [
      rect(w, h, cx, cy, w / 2),
      fill("#8fa6c4", 12),
      stroke("#9fb6d4", 1.4, 85),
    ]),
    group("内腔", [
      rect(w - 8, h - 8, cx, cy, (w - 8) / 2),
      fill("#07101c", 45),
    ]),
  ];
  if (solutionTop !== undefined) {
    const sh = bottom - 6 - solutionTop;
    items.push(
      group("溶液", [
        rect(w - 9, sh, cx, solutionTop + sh / 2, (w - 9) / 2),
        fill(solutionColor, turbid ? 42 : 30),
      ])
    );
    items.push(
      group("弯月面", [
        ellipse(w - 11, 5, cx, solutionTop + 1),
        fill("#dff2fb", 40),
      ])
    );
  }
  items.push(
    group("左侧高光", [rect(3, h * 0.62, cx - w / 2 + 5, cy - 6, 2), fill("#ffffff", 34)]),
    group("右侧高光", [rect(2, h * 0.42, cx + w / 2 - 5, cy + 8, 2), fill("#dbeafe", 20)])
  );
  return layer("试管", items);
}

/** 烧杯 + 石灰水（绝对坐标） */
function beaker(cx: number, cy: number, w: number, h: number, liquid = "#bfeaf5") {
  return layer("烧杯", [
    group("杯体", [
      rect(w, h, cx, cy, 6),
      fill("#8fa6c4", 10),
      stroke("#9fb6d4", 1.4, 85),
    ]),
    group("液体", [rect(w - 6, h * 0.6, cx, cy + h * 0.18, 5), fill(liquid, 32)]),
    group("液面", [rect(w - 6, 2, cx, cy - h * 0.12, 1), fill("#dff2fb", 45)]),
    group("高光", [rect(3, h * 0.55, cx - w / 2 + 5, cy, 2), fill("#ffffff", 30)]),
  ]);
}

/** 酒精灯（含灯体，火焰另由 flame() 生成） */
function lamp(cx: number, baseY: number) {
  return layer("酒精灯", [
    group("灯体", [
      shapePath([
        [cx - 13, baseY],
        [cx + 13, baseY],
        [cx + 10, baseY - 20],
        [cx - 10, baseY - 20],
      ], true),
      fill("#7c8ba0", 70),
      stroke("#aab8cc", 1, 70),
    ]),
    group("灯芯管", [rect(8, 7, cx, baseY - 23, 2), fill("#4b5563", 95)]),
  ]);
}

/** 火焰三层，形状居中(0,0)，用 ks.p 定位；start 帧点燃、end 帧熄灭 */
function flame(
  x: number,
  centerY: number,
  opt: { outer?: string; inner?: string; glow?: string; s?: number; start?: number; end?: number } = {}
) {
  const s = opt.s ?? 1;
  const start = opt.start ?? 30;
  const end = opt.end ?? 120;
  const outer = opt.outer ?? "#3b82f6";
  const inner = opt.inner ?? "#dbeafe";
  const glow = opt.glow ?? "#ff8a3d";
  const show = anim([{ t: 0, v: [0] }, { t: start, v: [100] }, { t: end, v: [0] }]);
  return [
    layer("光晕", [group("g", [ellipse(48 * s, 62 * s), fill(glow, 24)])], {
      p: S([x, centerY - 6, 0]),
      o: show,
      s: anim([
        { t: start, v: [100, 100, 100] },
        { t: (start + end) / 2, v: [110, 94, 100] },
        { t: end, v: [102, 104, 100] },
      ]),
    }),
    layer("外焰", [group("g", [ellipse(22 * s, 40 * s), fill(outer, 88)])], {
      p: S([x, centerY - 8, 0]),
      o: show,
      s: anim([
        { t: start, v: [100, 100, 100] },
        { t: start + 15, v: [94, 108, 100] },
        { t: start + 30, v: [106, 96, 100] },
        { t: end, v: [98, 104, 100] },
      ]),
    }),
    layer("内焰", [group("g", [ellipse(12 * s, 23 * s), fill(inner, 95)])], {
      p: S([x, centerY - 4, 0]),
      o: show,
      s: anim([
        { t: start, v: [100, 100, 100] },
        { t: start + 12, v: [108, 94, 100] },
        { t: start + 26, v: [92, 108, 100] },
        { t: end, v: [100, 100, 100] },
      ]),
    }),
  ];
}

/** 上浮气泡 */
function bubble(x: number, y0: number, y1: number, r: number, start: number, dur = 46) {
  const end = Math.min(start + dur, LOTTIE_FRAMES);
  return layer("气泡", [
    group("g", [ellipse(r * 2, r * 2), stroke("#dff2fb", 1.2, 92)]),
  ], {
    p: anim([
      { t: start, v: [x, y0, 0] },
      { t: end, v: [x + 3, y1, 0] },
    ]),
    o: anim([
      { t: start, v: [0] },
      { t: start + 4, v: [92] },
      { t: Math.max(start + 4, end - 6), v: [92] },
      { t: end, v: [0] },
    ]),
  });
}

/** 沉淀颗粒：摇摆下沉，末阶段定格堆积（末关键帧后保持终点） */
function grain(x: number, yTop: number, yBottom: number, r: number, color: string, start: number) {
  const end = Math.min(start + 40, LOTTIE_FRAMES);
  return layer("沉淀", [
    group("g", [ellipse(r * 2, r * 2), fill(color, 94)]),
  ], {
    p: anim([
      { t: start, v: [x, yTop, 0] },
      { t: start + 16, v: [x + 4, yTop + (yBottom - yTop) * 0.5, 0] },
      { t: end, v: [x + 2, yBottom, 0] },
    ]),
    o: anim([
      { t: start, v: [0] },
      { t: start + 3, v: [96] },
      { t: LOTTIE_FRAMES, v: [96] },
    ]),
  });
}

/** 胶头滴管：胶帽挤压 + 管体下压 + 液滴同轴下落 */
function dropper(cx: number, tipY: number, dropColor = "#7fc9e0") {
  const capTop = tipY - 74;
  const press = anim([
    { t: 0, v: [100, 100, 100] },
    { t: 30, v: [100, 100, 100] },
    { t: 40, v: [100, 58, 100] },
    { t: 50, v: [100, 100, 100] },
    { t: 72, v: [100, 58, 100] },
    { t: 82, v: [100, 100, 100] },
  ]);
  const cap = layer("胶帽", [
    group("g", [
      shapePath([[-11, 0], [0, -17], [11, 0], [7, 13], [-7, 13]], true),
      fill("#c65b6e"),
      stroke("#93404f", 1, 90),
    ]),
  ], { p: S([cx, capTop + 8, 0]), s: press });
  const tube = layer("滴管", [
    group("玻璃", [rect(10, 52, 0, 0, 3), fill("#8fa6c4", 22), stroke("#9fb6d4", 1, 85)]),
    group("液柱", [rect(5, 34, 0, 6, 2), fill(dropColor, 55)]),
    group("尖嘴", [shapePath([[-5, 26], [5, 26], [0, 36]], true), fill("#a9c4dd")]),
  ], {
    p: anim([
      { t: 0, v: [cx, tipY - 18, 0] },
      { t: 30, v: [cx, tipY - 18, 0] },
      { t: 40, v: [cx, tipY - 13, 0] },
      { t: 82, v: [cx, tipY - 13, 0] },
      { t: 90, v: [cx, tipY - 18, 0] },
    ]),
  });
  const drops = [0, 1, 2].map((i) => {
    const st = 40 + i * 12;
    const en = Math.min(st + 16, LOTTIE_FRAMES);
    return layer("液滴", [group("g", [ellipse(6, 8), fill(dropColor, 92)])], {
      p: anim([
        { t: st, v: [cx, tipY + 16, 0] },
        { t: en, v: [cx, tipY + 48, 0] },
      ]),
      o: anim([
        { t: st, v: [0] },
        { t: st + 2, v: [100] },
        { t: en, v: [0] },
      ]),
    });
  });
  return [cap, tube, ...drops];
}

/** 浑浊扩散 */
function turbidity(cx: number, cy: number, start: number) {
  return layer("浑浊", [
    group("g", [ellipse(56, 34), fill("#e8f4f8", 46)]),
  ], {
    p: S([cx, cy, 0]),
    o: anim([
      { t: 0, v: [0] },
      { t: start, v: [0] },
      { t: start + 24, v: [70] },
      { t: LOTTIE_FRAMES, v: [78] },
    ]),
    s: anim([
      { t: start, v: [40, 40, 100] },
      { t: start + 24, v: [100, 100, 100] },
    ]),
  });
}

/** 白烟上升 */
function smoke(x: number, y: number, dx: number) {
  return layer("白烟", [group("g", [ellipse(16, 16), fill("#e8eef7", 40)])], {
    p: anim([
      { t: 70, v: [x, y, 0] },
      { t: 120, v: [x + dx, y - 70, 0] },
      { t: 150, v: [x + dx * 1.6, y - 100, 0] },
    ]),
    o: anim([
      { t: 70, v: [0] },
      { t: 88, v: [55] },
      { t: 150, v: [0] },
    ]),
    s: anim([
      { t: 70, v: [50, 50, 100] },
      { t: 150, v: [180, 180, 100] },
    ]),
  });
}

/** 火星四射 */
function sparks(x: number, y: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    const tx = Math.cos(a) * (34 + (i % 3) * 8);
    const ty = Math.sin(a) * (30 + (i % 2) * 10) - 8;
    const st = 62 + (i % 5) * 6;
    return layer("火星", [group("g", [ellipse(4, 4), fill("#fbbf24", 95)])], {
      p: anim([
        { t: st, v: [x, y, 0] },
        { t: Math.min(st + 34, 150), v: [x + tx, y + ty, 0] },
      ]),
      o: anim([
        { t: st, v: [0] },
        { t: st + 4, v: [100] },
        { t: Math.min(st + 34, 150), v: [0] },
      ]),
    });
  });
}

/** 通用粒子（慢速漂浮） */
function motes(cx: number, cy: number, color = "#7fd4e8") {
  return [0, 1, 2, 3].map((i) => {
    const x = cx - 18 + i * 12;
    return layer("粒子", [group("g", [ellipse(5, 5), fill(color, 75)])], {
      p: anim([
        { t: 55, v: [x, cy + 8, 0] },
        { t: 150, v: [x + 5, cy - 22 - (i % 2) * 10, 0] },
      ]),
      o: anim([
        { t: 55, v: [0] },
        { t: 80, v: [80] },
        { t: 150, v: [30] },
      ]),
    });
  });
}

/* ---------------- 场景配方 ---------------- */

/** 受热分解放气（MgCO₃ / CaCO₃ 等）：横放大试管 + 酒精灯 + 导管 + 石灰水 */
function sceneHeat() {
  const layers: any[] = [];
  layers.push(wallDesk());
  layers.push(benchShadow(150, 78), benchShadow(320, 54));
  // 石灰水烧杯
  layers.push(beaker(320, 228, 72, 74, "#bfeaf5"));
  layers.push(turbidity(320, 236, 68));
  // 导管（试管口 → 烧杯）
  layers.push(layer("导管", [
    group("g", [
      shapePath([[196, 150], [250, 150], [286, 170], [286, 214], [308, 214]], false),
      stroke("#9fb6d4", 3, 90),
    ]),
  ]));
  // 横放大试管（略倾斜）
  layers.push(layer("大试管", [
    group("管体", [rect(150, 34, 122, 150, 17), fill("#8fa6c4", 12), stroke("#9fb6d4", 1.5, 88)]),
    group("内腔", [rect(142, 26, 122, 150, 13), fill("#07101c", 42)]),
    group("固体", [ellipse(46, 20, 88, 152), fill("#e8eef7", 82)]),
    group("受热颜色", [ellipse(40, 16, 88, 152), fillA([
      { t: 0, v: hex("#e8eef7") },
      { t: 60, v: hex("#f2e2c4") },
      { t: 120, v: hex("#fbf3e0") },
    ])]),
    group("高光", [rect(90, 3, 112, 143, 2), fill("#ffffff", 30)]),
  ]));
  layers.push(lamp(88, 258));
  layers.push(...flame(88, 236, { s: 1.05 }));
  layers.push(...[0, 1, 2, 3, 4].map((i) => bubble(308 + (i % 2) * 6, 250 - i * 4, 208, 3, 62 + i * 10)));
  return comp("受热分解放气", layers);
}

/** 加热高锰酸钾制氧 */
function sceneO2() {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(140, 74));
  layers.push(layer("集气瓶", [
    group("瓶体", [rect(66, 96, 322, 216, 8), fill("#8fa6c4", 10), stroke("#9fb6d4", 1.4, 85)]),
    group("高光", [rect(3, 60, 298, 212, 2), fill("#ffffff", 28)]),
  ]));
  layers.push(layer("导管", [group("g", [
    shapePath([[196, 150], [250, 150], [300, 176], [300, 208]], false),
    stroke("#9fb6d4", 3, 90),
  ])]));
  layers.push(layer("大试管", [
    group("管体", [rect(150, 34, 122, 150, 17), fill("#8fa6c4", 12), stroke("#9fb6d4", 1.5, 88)]),
    group("内腔", [rect(142, 26, 122, 150, 13), fill("#07101c", 42)]),
    group("粉末", [ellipse(44, 18, 88, 152), fill("#6d28d9", 88)]),
    group("高光", [rect(90, 3, 112, 143, 2), fill("#ffffff", 28)]),
  ]));
  layers.push(lamp(88, 258));
  layers.push(...flame(88, 236, { s: 1.05 }));
  // 带火星木条复燃
  layers.push(layer("木条", [group("g", [rect(4, 56, 322, 190, 2), fill("#8b5a2b", 95)])]));
  layers.push(...flame(322, 168, { outer: "#fb923c", inner: "#fef3c7", glow: "#f59e0b", s: 0.8, start: 116, end: 150 }));
  return comp("加热制氧", layers);
}

/** CO₂ 通入澄清石灰水 */
function sceneCO2() {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(300, 60));
  layers.push(beaker(300, 224, 84, 84, "#bfeaf5"));
  layers.push(turbidity(300, 232, 62));
  layers.push(layer("导气管", [group("g", [
    shapePath([[70, 120], [250, 120], [286, 160], [286, 226]], false),
    stroke("#9fb6d4", 3.5, 92),
  ])]));
  layers.push(...[0, 1, 2, 3, 4, 5].map((i) => bubble(284 + (i % 3) * 6, 246 - (i % 2) * 6, 208, 3, 50 + i * 8)));
  return comp("二氧化碳检验", layers);
}

/** AgNO₃ + NaCl 沉淀 */
function sceneAgCl() {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(212, 44));
  layers.push(tubeV(212, 118, 268, 52, 176, "#bfeaf5"));
  const rnd = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
  const grains = Array.from({ length: 26 }, (_, i) => {
    const x = 190 + rnd() * 44;
    const yTop = 176 + rnd() * 12;
    const base = 256 - Math.floor(i / 7) * 5;
    return grain(x, yTop, base, 2 + rnd() * 1.6, i % 3 === 0 ? "#fde68a" : "#e8eef7", 88 + (i % 6) * 3);
  });
  layers.push(...grains);
  layers.push(...dropper(212, 150));
  return comp("硝酸银与氯化钠", layers);
}

/** 通用沉淀 */
function scenePrecip() {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(212, 44));
  layers.push(tubeV(212, 118, 268, 52, 178, "#bfeaf5"));
  const rnd = (() => { let a = 11; return () => ((a = (a * 48271) % 2147483647) / 2147483647); })();
  layers.push(...Array.from({ length: 24 }, (_, i) => {
    const x = 192 + rnd() * 40;
    return grain(x, 180 + rnd() * 10, 256 - Math.floor(i / 7) * 5, 2 + rnd() * 1.5, i % 4 === 0 ? "#fbbf24" : "#e8eef7", 86 + (i % 6) * 3);
  }));
  layers.push(...dropper(212, 150));
  return comp("沉淀生成", layers);
}

/** 酸碱中和滴定（酚酞褪色） */
function sceneAcid() {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(216, 52));
  layers.push(layer("锥形瓶", [
    group("瓶体", [shapePath([[190, 156], [242, 156], [252, 258], [180, 258]], true), fill("#8fa6c4", 10), stroke("#9fb6d4", 1.4, 85)]),
    group("瓶颈", [rect(52, 12, 216, 156, 2), fill("#8fa6c4", 8), stroke("#9fb6d4", 1, 70)]),
    group("酚酞溶液", [shapePath([[196, 200], [236, 200], [246, 252], [186, 252]], true), fillA([
      { t: 0, v: hex("#f472b6") },
      { t: 60, v: hex("#f472b6") },
      { t: 108, v: hex("#bfeaf5") },
      { t: 150, v: hex("#bfeaf5") },
    ])]),
    group("高光", [rect(3, 46, 194, 216, 2), fill("#ffffff", 26)]),
  ]));
  layers.push(...dropper(216, 150, "#7fc9e0"));
  return comp("酸碱滴定", layers);
}

/** 镁条燃烧 */
function sceneMg() {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(212, 52));
  layers.push(layer("镁条", [group("g", [rect(6, 66, 212, 196, 3), fill("#e8eef7", 90)])], {
    o: anim([{ t: 0, v: [100] }, { t: 70, v: [100] }, { t: 96, v: [20] }]),
  }));
  layers.push(layer("白色固体", [group("g", [ellipse(34, 14, 212, 244), fill("#fbf3e0", 95)])], {
    o: anim([{ t: 0, v: [0] }, { t: 104, v: [0] }, { t: 132, v: [100] }]),
  }));
  layers.push(...flame(212, 176, { outer: "#ffffff", inner: "#fff7cf", glow: "#fff1b8", s: 1.2, start: 32, end: 112 }));
  layers.push(...sparks(212, 176).slice(0, 6));
  layers.push(...[0, 1, 2].map((i) => smoke(212 - 8 + i * 8, 150, i === 1 ? 12 : -10)));
  return comp("镁条燃烧", layers);
}

/** 铁丝在氧气中燃烧 */
function sceneFe() {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(212, 56));
  layers.push(layer("集气瓶", [
    group("瓶体", [rect(96, 150, 212, 188, 10), fill("#8fa6c4", 8), stroke("#9fb6d4", 1.4, 85)]),
    group("瓶底水", [rect(90, 16, 212, 254, 4), fill("#7fd4e8", 26)]),
  ]));
  layers.push(layer("螺旋铁丝", [
    group("g", [shapePath([[212, 108], [226, 128], [200, 148], [226, 168], [206, 190]], false), stroke("#5c6b7c", 3, 95)]),
  ]));
  layers.push(...flame(212, 150, { outer: "#fb923c", inner: "#fef3c7", glow: "#f59e0b", s: 1, start: 34, end: 118 }));
  layers.push(...sparks(212, 150));
  return comp("铁丝燃烧", layers);
}

/** 硫 / 红磷 / 铜片 / 氢气（参数化燃烧与加热） */
function sceneBurn(kind: "s" | "p" | "cu" | "h") {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(212, 50));
  const conf = {
    s: { outer: "#7b2ff7", inner: "#a855f7", title: "硫燃烧", gas: true },
    p: { outer: "#fb923c", inner: "#fef3c7", title: "红磷燃烧", gas: true },
    cu: { outer: "#f59e0b", inner: "#fde68a", title: "铜片加热", gas: false },
    h: { outer: "#38bdf8", inner: "#e0f2fe", title: "氢气燃烧", gas: false },
  }[kind];
  if (conf.gas) {
    layers.push(layer("集气瓶", [group("瓶体", [rect(104, 150, 212, 188, 10), fill("#8fa6c4", 8), stroke("#9fb6d4", 1.4, 85)])]));
    layers.push(layer("燃烧匙", [group("g", [shapePath([[212, 108], [212, 196]], false), stroke("#5c6b7c", 3, 90), ellipse(18, 8, 212, 200), fill("#475569", 90)])]));
  } else if (kind === "cu") {
    layers.push(tubeV(212, 130, 258, 44));
    layers.push(layer("铜片", [group("g", [rect(30, 16, 212, 200, 3), fillA([
      { t: 0, v: hex("#c8703c") }, { t: 60, v: hex("#c8703c") }, { t: 110, v: hex("#161616") }, { t: 150, v: hex("#161616") },
    ])])]));
    layers.push(lamp(212, 268));
  } else {
    layers.push(layer("导管", [group("g", [shapePath([[120, 150], [200, 150]], false), stroke("#9fb6d4", 3, 90)])]));
    layers.push(layer("烧杯罩", [group("g", [ellipse(64, 26, 212, 172), fill("#8fa6c4", 8), stroke("#9fb6d4", 1.2, 80)])]));
    layers.push(...[0, 1, 2].map((i) => layer("水雾", [group("g", [ellipse(10, 6), fill("#dff2fb", 55)])], {
      p: anim([{ t: 70, v: [200 + i * 12, 168, 0] }, { t: 140, v: [204 + i * 12, 142, 0] }]),
      o: anim([{ t: 70, v: [0] }, { t: 96, v: [70] }, { t: 140, v: [30] }]),
    })));
  }
  layers.push(...flame(kind === "h" ? 212 : 212, kind === "cu" ? 246 : 176, {
    outer: conf.outer, inner: conf.inner, s: kind === "h" ? 0.85 : 1,
  }));
  if (kind === "p") layers.push(...[0, 1, 2].map((i) => smoke(212 - 10 + i * 10, 150, i % 2 ? 12 : -12)));
  return comp(conf.title, layers);
}

/** 通用放气 / 变色 / 通用 */
function sceneGeneric(kind: "gas" | "color" | "generic") {
  const layers: any[] = [];
  layers.push(wallDesk(), benchShadow(212, 44));
  const color = kind === "color" ? "#a855f7" : "#7fd4e8";
  layers.push(tubeV(212, 118, 268, 52, 180, kind === "color" ? "#7fd4e8" : "#bfeaf5"));
  if (kind === "color") {
    layers.push(layer("变色", [group("g", [rect(42, 78, 212, 224, 20), fillA([
      { t: 0, v: hex("#7fd4e8") }, { t: 55, v: hex("#7fd4e8") }, { t: 96, v: hex("#a855f7") }, { t: 150, v: hex("#a855f7") },
    ])])]));
  }
  if (kind === "gas") {
    layers.push(...[0, 1, 2, 3, 4].map((i) => bubble(212 - 10 + (i % 3) * 10, 250, 196, 3, 56 + i * 9)));
  }
  layers.push(...motes(212, 200, color));
  layers.push(...dropper(212, 150));
  return comp(kind === "gas" ? "放出气体" : kind === "color" ? "溶液变色" : "化学反应", layers);
}

/* ---------------- 注册表 ---------------- */
const BUILDERS: Record<string, () => any> = {
  heat: sceneHeat,       // 受热分解放气（MgCO₃ 分解专属）
  o2: sceneO2,
  co2: sceneCO2,
  agcl: sceneAgCl,
  precip: scenePrecip,
  acid: sceneAcid,
  mg: sceneMg,
  fe: sceneFe,
  s: () => sceneBurn("s"),
  p: () => sceneBurn("p"),
  cu: () => sceneBurn("cu"),
  h: () => sceneBurn("h"),
  burn: () => sceneBurn("s"),
  gas: () => sceneGeneric("gas"),
  color: () => sceneGeneric("color"),
  generic: () => sceneGeneric("generic"),
};

const cache = new Map<string, any>();

/** 按 visual key 取动画数据（惰性构建 + 缓存） */
export function getLottie(visual: string): any {
  if (!cache.has(visual)) {
    const build = BUILDERS[visual] ?? BUILDERS.generic;
    cache.set(visual, build());
  }
  return cache.get(visual);
}

/** 供核对：支持的场景 key 列表 */
export const LOTTIE_SCENE_KEYS = Object.keys(BUILDERS);
