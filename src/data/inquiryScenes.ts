/**
 * 探究式"观察现象"环节的写实时序 SVG 场景数据。
 *
 * 由独立写实原型（实验动画写实原型.html v2）移植而来，改为数据驱动：
 *  - 每个实验分 5 个阶段，按真实实验顺序推进（准备→操作→现象→结论）
 *  - 玻璃多层渐变高光、液面弯月面、实验台投影、统一光源
 *  - 火焰三层不同频率抖动、强光爆发+八向星芒、白烟上升
 *  - 胶头滴管挤压胶帽 + 整体下压，液滴从管口正下方落下
 *  - 沉淀颗粒边摇摆边下沉，末阶段定格堆积（不再下落即消失）
 *  - 气泡摇摆上浮
 *
 * 粒子位置用确定性伪随机（mulberry32 种子），避免每次渲染抖动。
 * 所有场景共用一套 defs（id 唯一，页面同时只渲染一个场景）。
 */

export interface ScenePhase {
  label: string;
  desc: string; // 可含 <b> 标签
}

export interface SceneDef {
  id: string;
  title: string;
  tag: string;
  equation: string;
  cap: string;
  phases: ScenePhase[];
  svg: () => string;
}

/** 确定性伪随机，保证同一场景每次渲染粒子位置一致 */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = (r: () => number, a: number, b: number) => a + r() * (b - a);

/** 共用 defs */
const DEFS = `<defs>
  <linearGradient id="iq-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1523"/><stop offset="1" stop-color="#070b12"/></linearGradient>
  <linearGradient id="iq-desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20293a"/><stop offset=".12" stop-color="#141b28"/><stop offset="1" stop-color="#0a0f18"/></linearGradient>
  <linearGradient id="iq-glass" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#8fa6c4" stop-opacity=".30"/><stop offset=".14" stop-color="#dbe8f8" stop-opacity=".46"/>
    <stop offset=".42" stop-color="#6b819f" stop-opacity=".08"/><stop offset=".8" stop-color="#cfe0f5" stop-opacity=".28"/><stop offset="1" stop-color="#7f95b3" stop-opacity=".24"/>
  </linearGradient>
  <linearGradient id="iq-sol" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fd4e8" stop-opacity=".30"/><stop offset=".5" stop-color="#bfeaf5" stop-opacity=".16"/><stop offset="1" stop-color="#6fc4dc" stop-opacity=".28"/></linearGradient>
  <linearGradient id="iq-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5c6b7c"/><stop offset=".32" stop-color="#e4ecf5"/><stop offset=".58" stop-color="#aebbc9"/><stop offset="1" stop-color="#47566a"/></linearGradient>
  <radialGradient id="iq-halo" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#ffffff"/><stop offset="14%" stop-color="#ffffff" stop-opacity=".98"/>
    <stop offset="34%" stop-color="#fff7cf" stop-opacity=".72"/><stop offset="62%" stop-color="#ffe9a0" stop-opacity=".22"/><stop offset="100%" stop-color="#ffe9a0" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="iq-orangeGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb347" stop-opacity=".9"/><stop offset="100%" stop-color="#ff6a00" stop-opacity="0"/></radialGradient>
  <linearGradient id="iq-flameOut" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3b82f6"/><stop offset=".5" stop-color="#60a5fa" stop-opacity=".8"/><stop offset="1" stop-color="#93c5fd" stop-opacity="0"/></linearGradient>
  <linearGradient id="iq-flameIn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#bfdbfe"/><stop offset=".6" stop-color="#dbeafe" stop-opacity=".9"/><stop offset="1" stop-color="#eff6ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="iq-flamePurple" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7b2ff7"/><stop offset=".5" stop-color="#a855f7" stop-opacity=".85"/><stop offset="1" stop-color="#d8b4fe" stop-opacity="0"/></linearGradient>
  <radialGradient id="iq-dropG" cx="40%" cy="30%" r="60%"><stop offset="0" stop-color="#eaf7ff"/><stop offset="1" stop-color="#8ecbe0"/></radialGradient>
  <filter id="iq-bigBlur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="iq-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="iq-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="iq-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>`;

const ENV = `<rect x="0" y="0" width="400" height="262" fill="url(#iq-wall)"/>
  <rect x="0" y="262" width="400" height="68" fill="url(#iq-desk)"/>
  <line x1="0" y1="262" x2="400" y2="262" stroke="#3a4a63" stroke-width="1.4" opacity=".8"/>`;
const shadow = (cx: number, rx: number) => `<ellipse cx="${cx}" cy="266" rx="${rx}" ry="8" fill="#000" opacity=".55" filter="url(#iq-shadow)"/>`;
const hiLeft = (x: number, y1: number, y2: number) => `<path d="M${x} ${y1} L${x} ${y2}" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".38"/>`;

/** 胶头滴管：尖端对准 (cx, tipY)，胶帽可被挤压、整体下压 */
function dropper(cx: number, tipY: number, capColor = "#c65b6e") {
  const capEdge = capColor === "#c65b6e" ? "#93404f" : "#7a3f4c";
  const top = tipY - 72;
  return `<g class="iq-dropper">
    <g transform="rotate(-6 ${cx} ${tipY})">
      <g class="iq-squeeze" style="--ox:${cx}px;--oy:${top + 8}px">
        <path d="M${cx - 11} ${top + 2} q11 -17 22 0 q0 12 -11 15 q-11 -3 -11 -15 z" fill="${capColor}" stroke="${capEdge}" stroke-width="1"/>
        <path d="M${cx - 8} ${top} q8 -10 16 0" fill="none" stroke="#ffffff" stroke-width="1.5" opacity=".35"/>
      </g>
      <rect x="${cx - 5}" y="${top + 17}" width="10" height="${tipY - top - 19}" rx="2" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1"/>
      <rect x="${cx - 3}" y="${top + 30}" width="6" height="${tipY - top - 34}" rx="2" fill="#7fc9e0" opacity=".4"/>
      <path d="M${cx - 5} ${tipY - 2} L${cx + 5} ${tipY - 2} L${cx} ${tipY + 7} Z" fill="#a9c4dd"/>
    </g>
  </g>`;
}
function drops(cx: number, tipY: number, n: number) {
  return Array.from({ length: n }, (_, i) => `<path class="iq-drop" style="--dl:${(i * 0.33).toFixed(2)}s" d="M${cx} ${tipY + 9} q4 6 4 9 a4 4 0 0 1 -8 0 q0 -3 4 -9 z" fill="url(#iq-dropG)"/>`).join("");
}

/** 生成沉淀颗粒：摇摆下沉 + 末阶段定格堆积（ forwards 后停在终点 ） */
function precipGroup(r: () => number, opts: { n: number; cx: number; cw: number; top: number; fall: [number, number]; fill: (i: number) => string }) {
  return Array.from({ length: opts.n }, (_, i) => {
    const cxp = (opts.cx + rnd(r, 0, opts.cw)).toFixed(1);
    const cyp = rnd(r, opts.top, opts.top + 14).toFixed(1);
    const rad = rnd(r, 1.6, 3).toFixed(1);
    const fall = rnd(r, opts.fall[0], opts.fall[1]).toFixed(0);
    const sway = rnd(r, -6, 6).toFixed(0);
    const dur = rnd(r, 1.8, 2.8).toFixed(2);
    return `<circle class="iq-precip" cx="${cxp}" cy="${cyp}" r="${rad}" fill="${opts.fill(i)}" style="--fall:${fall}px;--sway:${sway}px;--dur:${dur}s;--dl:${(i * 0.09).toFixed(2)}s"/>`;
  }).join("");
}

/** 生成上浮气泡：左右摇摆 */
function bubbleGroup(r: () => number, opts: { n: number; cx: number; cw: number; top: number; bottom: number }) {
  return Array.from({ length: opts.n }, (_, i) => {
    const cxp = (opts.cx + rnd(r, 0, opts.cw)).toFixed(1);
    const cyp = rnd(r, opts.top, opts.bottom).toFixed(1);
    const rad = rnd(r, 2, 3.6).toFixed(1);
    const bx = rnd(r, -5, 5).toFixed(0);
    const dur = rnd(r, 1.4, 2.2).toFixed(2);
    return `<circle class="iq-bubble" cx="${cxp}" cy="${cyp}" r="${rad}" fill="none" stroke="#dff2fb" stroke-width="1.2" style="--bx:${bx}px;--dl:${(i * 0.18).toFixed(2)}s;--dur:${dur}s"/>`;
  }).join("");
}

/** 生成上升烟雾 */
function smokeGroup(r: () => number, opts: { n: number; cx: number; cw: number; cy: number; fill: string }) {
  return Array.from({ length: opts.n }, (_, i) => {
    const cxp = (opts.cx + rnd(r, 0, opts.cw)).toFixed(1);
    const cyp = (opts.cy + rnd(r, -6, 10)).toFixed(1);
    const rad = rnd(r, 3, 6).toFixed(1);
    const dx = rnd(r, -30, 30).toFixed(0);
    return `<circle class="iq-smoke" cx="${cxp}" cy="${cyp}" r="${rad}" fill="${opts.fill}" filter="url(#iq-blur)" style="--dx:${dx}px;--dl:${(i * 0.22).toFixed(2)}s"/>`;
  }).join("");
}

/** 生成四射火星 */
function sparkGroup(r: () => number, cx: number, cy: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const ang = (i / n) * Math.PI * 2;
    const tx = (Math.cos(ang) * rnd(r, 40, 76)).toFixed(0);
    const ty = (Math.sin(ang) * rnd(r, 40, 76) - 10).toFixed(0);
    const dur = rnd(r, 1, 1.7).toFixed(2);
    return `<circle class="iq-spark" cx="${cx}" cy="${cy}" r="${rnd(r, 1.8, 3).toFixed(1)}" fill="${i % 3 === 0 ? "#fff3c4" : "#fbbf24"}" style="--tx:${tx}px;--ty:${ty}px;--dl:${(i % 7 * 0.17).toFixed(2)}s;--dur:${dur}s"/>`;
  }).join("");
}

export const SCENES: Record<string, SceneDef> = {
  /* ========== ① 镁条燃烧 ========== */
  mg: {
    id: "mg", title: "镁条在氧气中燃烧", tag: "课本必做", equation: "2Mg + O₂ → 2MgO",
    cap: "坩埚钳 · 酒精灯 · 镁条",
    phases: [
      { label: "准备", desc: "器材就位：坩埚钳夹持镁条，酒精灯放在下方，尚未点燃。" },
      { label: "点燃", desc: "点燃酒精灯，火焰分三层——外焰、内焰、焰心，其中<b>外焰温度最高</b>。" },
      { label: "加热", desc: "把镁条移到外焰加热，镁条下端逐渐<b>发红、变热</b>，达到着火点。" },
      { label: "强光", desc: "镁条剧烈燃烧，发出<b>耀眼白光</b>，放热，生成白色氧化镁并伴有白烟。" },
      { label: "白色固体", desc: "燃烧结束，留下的<b>白色固体</b>就是氧化镁（MgO）。" },
    ],
    svg: () => {
      const r = seeded(1101);
      return `${ENV}${shadow(160, 74)}
        <path d="M133 258 Q127 224 141 203 L149 194 L171 194 L179 203 Q193 224 187 258 Z" fill="url(#iq-glass)" stroke="#93a9c6" stroke-width="1.6"/>
        <path d="M136 246 Q160 241 184 246 L184 256 Q160 259 136 256 Z" fill="#5aa7d6" opacity=".28"/>
        <ellipse cx="160" cy="246" rx="24" ry="3" fill="#a9d8f2" opacity=".35"/>
        ${hiLeft(138, 210, 250)}
        <rect x="153" y="186" width="14" height="11" rx="2" fill="url(#iq-metal)" stroke="#4a5a70" stroke-width=".8"/>
        <path d="M160 184 L160 177" stroke="#2f2a20" stroke-width="2.4" stroke-linecap="round"/>
        <path class="iq-flame" d="M160 178 C147 162 151 136 160 116 C169 136 173 162 160 178 Z" fill="url(#iq-flameOut)"/>
        <path class="iq-flame2" d="M160 176 C153 163 155 145 160 132 C165 145 167 163 160 176 Z" fill="url(#iq-flameIn)"/>
        <path class="iq-flame3" d="M160 173 C157 164 158 153 160 147 C162 153 163 164 160 173 Z" fill="#fff7d6" opacity=".85"/>
        <path d="M356 48 L172 96" stroke="#7d8ea5" stroke-width="5" stroke-linecap="round"/>
        <path d="M358 58 L176 104" stroke="#5b6b81" stroke-width="5" stroke-linecap="round"/>
        <rect class="iq-mgbar" x="158" y="96" width="7" height="58" rx="1" fill="url(#iq-metal)" stroke="#5a6879" stroke-width=".5"/>
        <ellipse class="iq-heatGlow" cx="161.5" cy="150" rx="9" ry="13" fill="url(#iq-orangeGlow)"/>
        <g class="iq-burst"><circle cx="161" cy="128" r="86" fill="url(#iq-halo)"/><circle cx="161" cy="128" r="30" fill="#fff" filter="url(#iq-bigBlur)" opacity=".9"/></g>
        <g class="iq-ray"><circle cx="161" cy="128" r="16" fill="#fff"/>
          <g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85" filter="url(#iq-blur)">
            <line x1="161" y1="128" x2="161" y2="40"/><line x1="161" y1="128" x2="161" y2="216"/>
            <line x1="161" y1="128" x2="73" y2="128"/><line x1="161" y1="128" x2="249" y2="128"/>
            <line x1="161" y1="128" x2="99" y2="66"/><line x1="161" y1="128" x2="223" y2="190"/>
            <line x1="161" y1="128" x2="99" y2="190"/><line x1="161" y1="128" x2="223" y2="66"/></g></g>
        <g>${smokeGroup(r, { n: 10, cx: 150, cw: 24, cy: 120, fill: "#fff" })}</g>
        <g class="iq-ash" style="opacity:0"><path d="M156 132 q6 -8 12 0 q3 12 -2 22 q-5 6 -10 0 q-4 -12 0 -22 z" fill="#eef2f7" opacity=".92"/></g>`;
    },
  },

  /* ========== ② 铁丝在氧气中燃烧 ========== */
  fe: {
    id: "fe", title: "铁丝在氧气中燃烧", tag: "课本必做", equation: "3Fe + 2O₂ → Fe₃O₄",
    cap: "集气瓶 · 瓶底放水 · 螺旋铁丝",
    phases: [
      { label: "准备", desc: "螺旋状铁丝下端系一根火柴，集气瓶底部预先放少量水或细沙。" },
      { label: "点火柴", desc: "点燃火柴，利用火柴燃烧放热把铁丝预热到着火点。" },
      { label: "伸入瓶中", desc: "待火柴快燃尽时，把铁丝<b>由上而下缓慢伸入</b>盛有氧气的集气瓶。" },
      { label: "火星四射", desc: "铁丝剧烈燃烧，<b>火星四射</b>、放出大量热，生成黑色固体。" },
      { label: "黑色固体", desc: "瓶底生成<b>黑色固体</b>（Fe₃O₄）；瓶底放水防止熔融物溅落炸裂瓶底。" },
    ],
    svg: () => {
      const r = seeded(2202);
      return `${ENV}${shadow(210, 72)}
        <path d="M172 78 h76 v8 q7 5 7 16 v118 q0 12 -12 12 H177 q-12 0 -12 -12 V102 q0 -11 7 -16 z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
        <rect x="168" y="72" width="84" height="8" rx="2" fill="#93a9c6" opacity=".6"/>
        <path d="M180 198 q30 -9 60 0 v18 q-30 7 -60 0 z" fill="#4a7fb5" opacity=".4"/>
        ${hiLeft(180, 108, 205)}
        <path d="M210 60 L210 118" stroke="#9aa3b2" stroke-width="2.6"/>
        <path d="M198 118 q0 -12 12 -12 q12 0 12 12 q0 12 -12 12 q-12 0 -12 -12 m4 0 q0 -8 8 -8 q8 0 8 8 q0 8 -8 8 q-8 0 -8 -8" fill="none" stroke="#8b95a5" stroke-width="3"/>
        <ellipse class="iq-heatGlow" cx="210" cy="120" r="26" fill="url(#iq-orangeGlow)" style="opacity:0"/>
        <g class="iq-ray" style="opacity:0"><circle cx="210" cy="120" r="20" fill="url(#iq-halo)"/></g>
        <g>${sparkGroup(r, 210, 120, 18)}</g>
        <path class="iq-sparkHot" d="M200 200 q10 -6 20 0 l-3 10 q-7 4 -14 0 z" fill="#1c1c1c"/>`;
    },
  },

  /* ========== ③ CO₂ 通入石灰水 ========== */
  co2: {
    id: "co2", title: "CO₂ 使石灰水变浑浊", tag: "经典检验", equation: "CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O",
    cap: "导气管 · 澄清石灰水",
    phases: [
      { label: "准备", desc: "试管中装有<b>澄清石灰水</b>，导气管伸入液面以下。" },
      { label: "通入 CO₂", desc: "把生成的 CO₂ 气体<b>持续通入</b>石灰水中。" },
      { label: "冒气泡", desc: "导管口<b>不断冒出气泡</b>，气体与石灰水充分接触。" },
      { label: "变浑浊", desc: "溶液<b>逐渐变浑浊</b>，生成不溶于水的白色碳酸钙。" },
      { label: "白色沉淀", desc: "静置后白色沉淀沉降——这是<b>检验 CO₂ 的特征反应</b>。" },
    ],
    svg: () => {
      const r = seeded(3303);
      return `${ENV}${shadow(230, 66)}
        <path d="M202 96 L202 232 A27 27 0 0 0 256 232 L256 96 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
        <path d="M204 148 L204 230 A25 25 0 0 0 254 230 L254 148 Z" fill="url(#iq-sol)"/>
        <ellipse cx="229" cy="148" rx="25" ry="4.2" fill="#d8f2fb" opacity=".4"/>
        ${hiLeft(206, 104, 222)}
        <ellipse cx="229" cy="96" rx="27" ry="5.5" fill="none" stroke="#c3d6ec" stroke-width="2" opacity=".85"/>
        <g class="iq-turbid"><path d="M205 152 L205 228 A24 24 0 0 0 253 228 L253 152 Z" fill="#eef4f8" opacity=".5" filter="url(#iq-soft)"/></g>
        <g class="iq-cloud">${Array.from({ length: 4 }, (_, i) => `<circle class="iq-cloudP" cx="${(222 + rnd(r, 0, 14)).toFixed(1)}" cy="${rnd(r, 170, 195).toFixed(1)}" r="${rnd(r, 7, 11).toFixed(1)}" fill="#eef4f8" filter="url(#iq-soft)" style="--dl:${(i * 0.35).toFixed(2)}s"/>`).join("")}</g>
        <g>${precipGroup(r, { n: 20, cx: 210, cw: 38, top: 160, fall: [42, 60], fill: () => "#f6f9fc" })}</g>
        <path d="M100 40 h150 q10 0 10 12 v96" fill="none" stroke="#7f93ad" stroke-width="6" stroke-linecap="round"/>
        <path d="M100 40 h150 q10 0 10 12 v96" fill="none" stroke="#c3d3e6" stroke-width="2" stroke-linecap="round" opacity=".7"/>
        <g>${bubbleGroup(r, { n: 12, cx: 222, cw: 14, top: 150, bottom: 205 })}</g>`;
    },
  },

  /* ========== ④ 酸碱中和滴定 ========== */
  acid: {
    id: "acid", title: "酸碱中和滴定（酚酞）", tag: "高频实验", equation: "HCl + NaOH → NaCl + H₂O",
    cap: "锥形瓶 · 胶头滴管 · 酚酞",
    phases: [
      { label: "准备", desc: "锥形瓶中装有滴了<b>酚酞的 NaOH 溶液</b>，呈红色；滴管吸取稀盐酸悬于瓶口上方。" },
      { label: "滴加", desc: "挤压胶帽，<b>逐滴滴加</b>稀盐酸，滴管竖直、不伸入瓶内。" },
      { label: "逐滴反应", desc: "每滴一滴都振荡锥形瓶，局部红色不断变浅。" },
      { label: "红色褪去", desc: "最后一滴时，溶液红色<b>恰好褪去且半分钟内不恢复</b>。" },
      { label: "滴定终点", desc: "达到<b>滴定终点</b>，酸碱恰好完全中和。" },
    ],
    svg: () => `${ENV}${shadow(205, 72)}
      <path d="M182 120 L172 238 q-2 18 18 18 h36 q20 0 18 -18 L234 120 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
      <path class="iq-indicator" d="M176 158 L178 236 q-2 16 16 16 h34 q18 0 16 -16 L242 158 Z" fill="#e8577a" opacity=".55"/>
      <path d="M180 160 L205 248 L231 160 Z" fill="url(#iq-sol)"/>
      <ellipse cx="205" cy="158" rx="25" ry="4" fill="#e8a7bd" opacity=".35"/>
      ${hiLeft(184, 130, 225)}
      <ellipse cx="205" cy="120" rx="26" ry="5" fill="none" stroke="#c3d6ec" stroke-width="2" opacity=".85"/>
      ${dropper(205, 88)}
      ${drops(205, 88, 3)}
      <text x="252" y="150" font-size="10" fill="#94a3b8">酚酞 + NaOH（红）</text>`,
  },

  /* ========== ⑤ 硝酸银沉淀 ========== */
  agcl: {
    id: "agcl", title: "硝酸银与氯化钠", tag: "沉淀反应", equation: "AgNO₃ + NaCl → AgCl↓ + NaNO₃",
    cap: "试管 · 胶头滴管 · 铁架台",
    phases: [
      { label: "准备", desc: "试管装澄清 NaCl 溶液，胶头滴管吸 AgNO₃ 溶液，竖直悬在试管口上方。" },
      { label: "滴加", desc: "挤压胶帽，AgNO₃ 溶液<b>逐滴</b>落入试管——滴管不能伸入试管内。" },
      { label: "出现浑浊", desc: "液滴进入处<b>局部变浑浊</b>，白色浑浊向四周扩散。" },
      { label: "生成沉淀", desc: "白色 AgCl <b>沉淀颗粒</b>边摇摆边缓缓下沉，溶液整体变浑。" },
      { label: "沉降分层", desc: "沉淀逐渐<b>堆积在试管底部</b>，上层液体重新变得澄清。" },
    ],
    svg: () => {
      const r = seeded(5505);
      return `${ENV}${shadow(212, 58)}
        <rect x="96" y="254" width="70" height="9" rx="2" fill="#3a4759" stroke="#5c6b80" stroke-width=".8"/>
        <rect x="126" y="96" width="5" height="160" rx="2" fill="url(#iq-metal)"/>
        <rect x="129" y="150" width="46" height="6" rx="3" fill="#5b6b80"/>
        <rect x="172" y="146" width="12" height="14" rx="3" fill="#6c7c92" stroke="#37445a" stroke-width=".6"/>
        <path d="M186 100 L186 232 A26 26 0 0 0 238 232 L238 100 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
        <path d="M188 156 L188 230 A24 24 0 0 0 236 230 L236 156 Z" fill="url(#iq-sol)"/>
        <ellipse cx="212" cy="156" rx="24" ry="4.2" fill="#d8f2fb" opacity=".4"/>
        ${hiLeft(190, 108, 220)}
        <ellipse cx="212" cy="100" rx="26" ry="5.5" fill="none" stroke="#c3d6ec" stroke-width="2" opacity=".85"/>
        <g class="iq-turbid"><path d="M189 160 L189 228 A23 23 0 0 0 235 228 L235 160 Z" fill="#eef4f8" opacity=".55" filter="url(#iq-soft)"/></g>
        <g class="iq-cloud">${Array.from({ length: 4 }, (_, i) => `<circle class="iq-cloudP" cx="${(205 + rnd(r, 0, 14)).toFixed(1)}" cy="${rnd(r, 172, 186).toFixed(1)}" r="${rnd(r, 7, 12).toFixed(1)}" fill="#eef4f8" filter="url(#iq-soft)" style="--dl:${(i * 0.35).toFixed(2)}s"/>`).join("")}</g>
        <g>${precipGroup(r, { n: 26, cx: 194, cw: 36, top: 162, fall: [46, 64], fill: (i) => (i % 5 === 0 ? "#e8eef5" : "#f6f9fc") })}</g>
        ${dropper(212, 78)}
        ${drops(212, 78, 3)}`;
    },
  },

  /* ========== ⑥ 加热高锰酸钾制氧气 ========== */
  o2: {
    id: "o2", title: "加热高锰酸钾制氧气", tag: "气体制备", equation: "2KMnO₄ → K₂MnO₄ + MnO₂ + O₂↑",
    cap: "大试管 · 酒精灯 · 带火星木条",
    phases: [
      { label: "装药品", desc: "试管口<b>略向下倾斜</b>，装入高锰酸钾，管口放一团棉花，防止粉末进入导管。" },
      { label: "点燃", desc: "点燃酒精灯，先<b>均匀预热</b>，再用外焰对准药品部位加热。" },
      { label: "加热分解", desc: "高锰酸钾受热分解，<b>持续产生氧气</b>，经导管导出。" },
      { label: "收集氧气", desc: "用<b>排水法收集</b>氧气，集气瓶中气泡连续冒出。" },
      { label: "木条复燃", desc: "把<b>带火星的木条</b>伸入瓶中，木条<b>复燃</b>——证明是氧气。" },
    ],
    svg: () => {
      const r = seeded(6606);
      return `${ENV}${shadow(150, 80)}${shadow(320, 52)}
        <g transform="rotate(-8 160 150)">
          <path d="M96 132 L96 236 a14 14 0 0 0 28 0 L124 132 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
          <path d="M99 196 L121 196 L121 234 a11 11 0 0 1 -22 0 Z" fill="#6d3a7a" opacity=".7"/>
          <ellipse cx="110" cy="132" rx="14" ry="3.5" fill="none" stroke="#c3d6ec" stroke-width="2"/>
          <path d="M101 138 L101 230" stroke="#fff" stroke-width="2.5" opacity=".32" stroke-linecap="round"/>
          <rect x="106" y="140" width="8" height="12" rx="2" fill="#e8e2d0" opacity=".6"/>
          <ellipse class="iq-heatGlow" cx="110" cy="220" rx="14" ry="20" fill="url(#iq-orangeGlow)" style="opacity:0"/>
          <path d="M124 132 h6" stroke="#7f93ad" stroke-width="4"/>
          <path d="M130 132 q40 0 40 34 q0 26 26 26 h114" fill="none" stroke="#7f93ad" stroke-width="5" stroke-linecap="round"/>
          <path d="M130 132 q40 0 40 34 q0 26 26 26 h114" fill="none" stroke="#c3d3e6" stroke-width="2" stroke-linecap="round" opacity=".7"/>
        </g>
        <path d="M96 258 Q90 230 102 214 L108 208 L122 208 L128 214 Q140 230 134 258 Z" fill="url(#iq-glass)" stroke="#93a9c6" stroke-width="1.4"/>
        <rect x="110" y="202" width="10" height="8" rx="2" fill="url(#iq-metal)"/>
        <path class="iq-flame" d="M115 204 C106 192 109 176 115 164 C121 176 124 192 115 204 Z" fill="url(#iq-flameOut)"/>
        <path class="iq-flame2" d="M115 202 C110 192 111 180 115 172 C119 180 120 192 115 202 Z" fill="url(#iq-flameIn)"/>
        <path d="M292 148 L292 232 A24 24 0 0 0 340 232 L340 148 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.6"/>
        <path d="M294 158 L294 230 A22 22 0 0 0 338 230 L338 158 Z" fill="#4a7fb5" opacity=".28"/>
        <ellipse cx="316" cy="158" rx="22" ry="4" fill="#cfe9ff" opacity=".3"/>
        ${hiLeft(296, 166, 222)}
        <g>${bubbleGroup(r, { n: 10, cx: 300, cw: 30, top: 170, bottom: 222 })}</g>
        <path d="M316 60 L316 132" stroke="#a8895c" stroke-width="4" stroke-linecap="round"/>
        <path d="M316 60 q-4 -6 0 -12" fill="none" stroke="#6b5537" stroke-width="2"/>
        <g class="iq-relight"><circle cx="316" cy="52" r="20" fill="url(#iq-halo)"/><path d="M316 56 q-8 -10 0 -22 q8 12 0 22 z" fill="#ffd166"/></g>`;
    },
  },
};

/** 通用场景的工厂：按现象类型生成 5 步写实时序场景（用于非专属反应） */
function makeGeneric(id: string, title: string, eq: string, cap: string, phases: ScenePhase[], build: () => string): SceneDef {
  return { id, title, tag: "通用场景", equation: eq, cap, phases, svg: build };
}

/** 通用：沉淀生成（沉淀堆积定格） */
SCENES.precip = makeGeneric("precip", "沉淀生成", "生成不溶性固体", "试管 · 溶液", [
  { label: "准备", desc: "试管中装有澄清溶液。" },
  { label: "滴加试剂", desc: "用滴管逐滴加入试剂，滴管竖直悬于管口上方。" },
  { label: "局部浑浊", desc: "接触处<b>局部变浑浊</b>，白色浑浊向四周扩散。" },
  { label: "生成沉淀", desc: "不溶性固体颗粒<b>边摇摆边下沉</b>。" },
  { label: "沉降分层", desc: "沉淀<b>堆积在管底</b>，上层液体变澄清。" },
], () => {
  const r = seeded(7707);
  return `${ENV}${shadow(212, 58)}
    <path d="M186 100 L186 232 A26 26 0 0 0 238 232 L238 100 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
    <path d="M188 156 L188 230 A24 24 0 0 0 236 230 L236 156 Z" fill="url(#iq-sol)"/>
    <ellipse cx="212" cy="156" rx="24" ry="4.2" fill="#d8f2fb" opacity=".4"/>
    ${hiLeft(190, 108, 220)}
    <ellipse cx="212" cy="100" rx="26" ry="5.5" fill="none" stroke="#c3d6ec" stroke-width="2" opacity=".85"/>
    <g class="iq-turbid"><path d="M189 160 L189 228 A23 23 0 0 0 235 228 L235 160 Z" fill="#eef4f8" opacity=".55" filter="url(#iq-soft)"/></g>
    <g class="iq-cloud">${Array.from({ length: 4 }, (_, i) => `<circle class="iq-cloudP" cx="${(205 + rnd(r, 0, 14)).toFixed(1)}" cy="${rnd(r, 172, 186).toFixed(1)}" r="${rnd(r, 7, 12).toFixed(1)}" fill="#eef4f8" filter="url(#iq-soft)" style="--dl:${(i * 0.35).toFixed(2)}s"/>`).join("")}</g>
    <g>${precipGroup(r, { n: 22, cx: 194, cw: 36, top: 162, fall: [46, 62], fill: (i) => (i % 4 === 0 ? "#fcd34d" : "#f6f9fc") })}</g>
    ${dropper(212, 78)}${drops(212, 78, 3)}`;
});

/** 通用：气体放出（气泡摇摆上浮） */
SCENES.gas = makeGeneric("gas", "放出气体", "生成气体", "试管 · 溶液", [
  { label: "准备", desc: "试管中装有反应溶液。" },
  { label: "开始反应", desc: "加入试剂，反应开始。" },
  { label: "气泡产生", desc: "溶液中<b>不断冒出气泡</b>，气体上升逸出。" },
  { label: "持续放出", desc: "气泡<b>摇摆上浮</b>，反应持续进行。" },
  { label: "反应完成", desc: "气泡逐渐减少，反应趋于结束。" },
], () => {
  const r = seeded(8808);
  return `${ENV}${shadow(212, 58)}
    <path d="M186 96 L186 232 A26 26 0 0 0 238 232 L238 96 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
    <path d="M188 152 L188 230 A24 24 0 0 0 236 230 L236 152 Z" fill="url(#iq-sol)"/>
    <ellipse cx="212" cy="152" rx="24" ry="4.2" fill="#d8f2fb" opacity=".4"/>
    ${hiLeft(190, 104, 220)}
    <ellipse cx="212" cy="96" rx="26" ry="5.5" fill="none" stroke="#c3d6ec" stroke-width="2" opacity=".85"/>
    <g>${bubbleGroup(r, { n: 14, cx: 194, cw: 36, top: 160, bottom: 220 })}</g>`;
});

/** 通用：溶液变色 / 燃烧 的轻量写实景（沿用酒精灯与火焰分层） */
SCENES.color = makeGeneric("color", "溶液变色", "发生颜色变化", "试管 · 溶液", [
  { label: "准备", desc: "试管中装有溶液，颜色尚未改变。" },
  { label: "滴加试剂", desc: "逐滴加入试剂，滴管竖直悬于管口上方。" },
  { label: "局部变化", desc: "接触处颜色<b>开始变化</b>并扩散。" },
  { label: "逐渐变色", desc: "溶液颜色<b>逐渐改变</b>，蔓延至整体。" },
  { label: "颜色稳定", desc: "反应完成，溶液呈现最终颜色。" },
], () => `${ENV}${shadow(212, 58)}
    <path d="M186 96 L186 232 A26 26 0 0 0 238 232 L238 96 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
    <path class="iq-colorFill" d="M188 152 L188 230 A24 24 0 0 0 236 230 L236 152 Z" fill="#7fd4e8" opacity=".55"/>
    <ellipse cx="212" cy="152" rx="24" ry="4.2" fill="#d8f2fb" opacity=".4"/>
    ${hiLeft(190, 104, 220)}
    <ellipse cx="212" cy="96" rx="26" ry="5.5" fill="none" stroke="#c3d6ec" stroke-width="2" opacity=".85"/>
    ${dropper(212, 74)}${drops(212, 74, 3)}`);

SCENES.burn = makeGeneric("burn", "燃烧反应", "与氧气反应放热", "坩埚钳 · 酒精灯", [
  { label: "准备", desc: "用坩埚钳夹持物质，酒精灯置于下方。" },
  { label: "点燃", desc: "点燃酒精灯，火焰分三层，<b>外焰温度最高</b>。" },
  { label: "加热", desc: "把物质移到外焰加热，逐渐达到着火点。" },
  { label: "燃烧", desc: "物质<b>剧烈燃烧</b>，发光放热。" },
  { label: "生成物", desc: "燃烧结束，留下生成物。" },
], () => {
  const r = seeded(9909);
  return `${ENV}${shadow(160, 70)}
    <path d="M133 258 Q127 224 141 203 L149 194 L171 194 L179 203 Q193 224 187 258 Z" fill="url(#iq-glass)" stroke="#93a9c6" stroke-width="1.6"/>
    <path d="M136 246 Q160 241 184 246 L184 256 Q160 259 136 256 Z" fill="#5aa7d6" opacity=".28"/>
    ${hiLeft(138, 210, 250)}
    <rect x="153" y="186" width="14" height="11" rx="2" fill="url(#iq-metal)" stroke="#4a5a70" stroke-width=".8"/>
    <path d="M160 184 L160 177" stroke="#2f2a20" stroke-width="2.4" stroke-linecap="round"/>
    <path class="iq-flame" d="M160 178 C147 162 151 136 160 116 C169 136 173 162 160 178 Z" fill="url(#iq-flameOut)"/>
    <path class="iq-flame2" d="M160 176 C153 163 155 145 160 132 C165 145 167 163 160 176 Z" fill="url(#iq-flameIn)"/>
    <path class="iq-flame3" d="M160 173 C157 164 158 153 160 147 C162 153 163 164 160 173 Z" fill="#fff7d6" opacity=".85"/>
    <rect x="158" y="96" width="7" height="58" rx="1" fill="url(#iq-metal)"/>
    <ellipse class="iq-heatGlow" cx="161.5" cy="130" rx="10" ry="14" fill="url(#iq-orangeGlow)" style="opacity:0"/>
    <g class="iq-burst"><circle cx="161" cy="128" r="70" fill="url(#iq-halo)"/></g>
    <g>${sparkGroup(r, 161, 128, 12)}</g>`;
});

/** 通用兜底：反应容器 + 粒子运动 */
SCENES.generic = makeGeneric("generic", "化学反应", "反应进行中", "试管 · 反应容器", [
  { label: "准备", desc: "反应物就位，准备开始反应。" },
  { label: "加入试剂", desc: "加入试剂，反应开始。" },
  { label: "反应进行", desc: "溶液中粒子<b>活跃运动</b>，反应进行中。" },
  { label: "持续反应", desc: "反应持续，粒子运动加快。" },
  { label: "反应完成", desc: "反应趋于完成，体系逐渐稳定。" },
], () => {
  const r = seeded(1010);
  const motes = Array.from({ length: 14 }, (_, i) => {
    const cx = (192 + rnd(r, 0, 40)).toFixed(1);
    const cy = (160 + rnd(r, 0, 62)).toFixed(1);
    return `<circle class="iq-mote" cx="${cx}" cy="${cy}" r="${rnd(r, 2, 3).toFixed(1)}" fill="#7dd3fc" style="--dl:${(i * 0.18).toFixed(2)}s"/>`;
  }).join("");
  return `${ENV}${shadow(212, 58)}
    <path d="M186 96 L186 232 A26 26 0 0 0 238 232 L238 96 Z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
    <path d="M188 152 L188 230 A24 24 0 0 0 236 230 L236 152 Z" fill="url(#iq-sol)"/>
    <ellipse cx="212" cy="152" rx="24" ry="4.2" fill="#d8f2fb" opacity=".4"/>
    ${hiLeft(190, 104, 220)}
    <ellipse cx="212" cy="96" rx="26" ry="5.5" fill="none" stroke="#c3d6ec" stroke-width="2" opacity=".85"/>
    <g>${motes}</g>`;
});

/* ========== 硫在氧气中燃烧：蓝紫色火焰 ========== */
SCENES.s = makeGeneric("s", "硫在氧气中燃烧", "S + O₂ → SO₂", "集气瓶 · 燃烧匙", [
  { label: "准备", desc: "燃烧匙中放入硫粉，集气瓶中盛有氧气。" },
  { label: "点燃硫", desc: "在空气中点燃硫，发出淡蓝色火焰。" },
  { label: "伸入氧气", desc: "把燃烧匙<b>伸入盛有氧气的集气瓶</b>。" },
  { label: "蓝紫火焰", desc: "硫在氧气中燃烧更旺，发出明亮的<b>蓝紫色火焰</b>，放热。" },
  { label: "生成 SO₂", desc: "生成有刺激性气味的气体<b>二氧化硫</b>（SO₂）。" },
], () => {
  const r = seeded(1212);
  return `${ENV}${shadow(160, 66)}
    <path d="M126 78 h68 v8 q7 5 7 16 v104 q0 12 -12 12 H131 q-12 0 -12 -12 V102 q0 -11 7 -16 z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
    <rect x="122" y="72" width="76" height="8" rx="2" fill="#93a9c6" opacity=".6"/>
    ${hiLeft(130, 108, 200)}
    <path d="M160 58 L160 128" stroke="#9aa3b2" stroke-width="2.6"/>
    <ellipse cx="160" cy="130" rx="13" ry="4" fill="#5c6b80" stroke="#c3d0e0" stroke-width="1"/>
    <path class="iq-flame iq-flame-purple" d="M160 128 q-17 -24 0 -56 q17 32 0 56 z" fill="url(#iq-flamePurple)"/>
    <path class="iq-flame2" d="M160 126 q-9 -16 0 -34 q9 18 0 34 z" fill="#c9a7f5" opacity=".85"/>
    <g>${smokeGroup(r, { n: 7, cx: 148, cw: 24, cy: 88, fill: "#b9a0e8" })}</g>`;
});

/* ========== 红磷燃烧：大量白烟 ========== */
SCENES.p = makeGeneric("p", "红磷燃烧", "4P + 5O₂ → 2P₂O₅", "集气瓶 · 燃烧匙", [
  { label: "准备", desc: "燃烧匙中放入红磷，集气瓶中盛有氧气。" },
  { label: "点燃红磷", desc: "点燃红磷，放出热量。" },
  { label: "伸入瓶中", desc: "把燃烧匙伸入盛有氧气的集气瓶。" },
  { label: "剧烈燃烧", desc: "红磷剧烈燃烧，发出黄白色火焰，<b>放出大量热</b>。" },
  { label: "大量白烟", desc: "产生<b>大量白烟</b>，生成白色固体五氧化二磷。" },
], () => {
  const r = seeded(1313);
  return `${ENV}${shadow(160, 66)}
    <path d="M126 78 h68 v8 q7 5 7 16 v104 q0 12 -12 12 H131 q-12 0 -12 -12 V102 q0 -11 7 -16 z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
    <rect x="122" y="72" width="76" height="8" rx="2" fill="#93a9c6" opacity=".6"/>
    ${hiLeft(130, 108, 200)}
    <path d="M160 58 L160 128" stroke="#9aa3b2" stroke-width="2.6"/>
    <ellipse cx="160" cy="130" rx="13" ry="4" fill="#5c6b80" stroke="#c3d0e0" stroke-width="1"/>
    <path class="iq-flame" d="M160 128 q-14 -20 0 -44 q14 24 0 44 z" fill="url(#iq-flameOut)"/>
    <path class="iq-flame2" d="M160 126 q-8 -14 0 -28 q8 16 0 28 z" fill="#fff3c4" opacity=".9"/>
    <g>${smokeGroup(r, { n: 10, cx: 146, cw: 28, cy: 92, fill: "#ffffff" })}</g>`;
});

/* ========== 铜片加热：由红变黑 ========== */
SCENES.cu = makeGeneric("cu", "铜片在空气中加热", "2Cu + O₂ → 2CuO", "试管 · 酒精灯", [
  { label: "准备", desc: "把光亮的红色铜片放入试管。" },
  { label: "点燃酒精灯", desc: "点燃酒精灯，火焰分三层，外焰温度最高。" },
  { label: "加热铜片", desc: "用酒精灯外焰加热铜片。" },
  { label: "逐渐变黑", desc: "铜片表面<b>逐渐由红色变成黑色</b>。" },
  { label: "生成 CuO", desc: "生成黑色固体<b>氧化铜</b>（CuO）。" },
], () => `${ENV}${shadow(160, 70)}
    <path d="M140 62 h40 v150 q0 18 -20 18 q-20 0 -20 -18 z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.7"/>
    <ellipse cx="160" cy="62" rx="20" ry="4" fill="none" stroke="#c3d0e0" stroke-width="1.4"/>
    ${hiLeft(146, 70, 200)}
    <rect class="iq-cu" x="149" y="86" width="22" height="26" rx="3" fill="#c8703c"/>
    <path d="M146 216 q14 -30 28 0 z" fill="url(#iq-flameOut)" class="iq-flame"/>
    <path d="M152 218 q8 -18 16 0 z" fill="#ffe9a8" class="iq-flame2" opacity=".8"/>`);

/* ========== 氢气燃烧：淡蓝火焰 + 烧杯水雾 ========== */
SCENES.h = makeGeneric("h", "氢气在空气中燃烧", "2H₂ + O₂ → 2H₂O", "导管 · 烧杯", [
  { label: "准备", desc: "导管口准备点燃氢气，上方罩一个干冷烧杯。" },
  { label: "验纯", desc: "点燃前先<b>检验氢气纯度</b>，防止爆炸。" },
  { label: "点燃", desc: "点燃氢气，发出<b>淡蓝色火焰</b>。" },
  { label: "燃烧", desc: "氢气安静燃烧，放出大量热。" },
  { label: "烧杯水雾", desc: "干冷烧杯内壁出现<b>水雾</b>，证明生成水。" },
], () => `${ENV}${shadow(160, 60)}
    <path d="M156 176 h8 v78 h-8 z" fill="#9fb6d4" opacity=".6"/>
    <ellipse cx="160" cy="176" rx="10" ry="3" fill="none" stroke="#c3d6ec" stroke-width="1.6"/>
    <path class="iq-flame iq-flame-h" d="M160 176 q-13 -18 0 -40 q13 22 0 40 z" fill="url(#iq-flameOut)"/>
    <path class="iq-flame2" d="M160 174 q-7 -10 0 -22 q7 12 0 22 z" fill="#eaf8ff" opacity=".8"/>
    <path d="M112 76 h96 v14 q0 6 -12 6 H124 q-12 0 -12 -6 z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.4"/>
    <path d="M116 92 q44 12 88 0 v22 q0 16 -44 16 q-44 0 -44 -16 z" fill="url(#iq-glass)" stroke="#9fb6d4" stroke-width="1.2"/>
    ${Array.from({ length: 12 }, (_, i) => `<circle class="iq-droplet" cx="${126 + (i % 6) * 12}" cy="${100 + Math.floor(i / 6) * 12}" r="2.4" fill="#cfefff" style="--dl:${(i * 0.25).toFixed(2)}s"/>`).join("")}`);

/** 受热分解放气（如 MgCO₃ 受热分解）：大试管 + 酒精灯 + 导管 + 石灰水 */
SCENES.heat = makeGeneric("heat", "固体受热分解", "受热分解 → 气体", "大试管 · 酒精灯 · 导管 · 石灰水", [
  { label: "准备", desc: "把白色固体装入大试管，连接<b>导气管</b>，末端伸入澄清石灰水。" },
  { label: "加热", desc: "用酒精灯<b>外焰</b>加热试管底部的固体。" },
  { label: "固体变化", desc: "白色固体受热分解，生成<b>新的固体粉末</b>。" },
  { label: "气体检验", desc: "产生的气体通入石灰水，试管内出现<b>气泡</b>。" },
  { label: "结论", desc: "石灰水<b>变浑浊</b>，证明生成了二氧化碳。" },
], () => `${ENV}${shadow(150, 70)}`);

/** 完整 SVG（含 defs + 场景），供 InquiryScene 注入 */
export function sceneSvg(scene: SceneDef): string {
  return `${DEFS}${scene.svg()}`;
}

export function getScene(visual: string): SceneDef {
  return SCENES[visual] ?? SCENES.generic;
}
