/**
 * 初中 10 个方程式的实验演示 SVG 场景。
 *
 * 由独立原型《实验演示-精修版.html》移植并扩充：每个场景 440×300 画布，
 * 共用「玻璃渐变 / 酒精灯 / 台面」等基础件，状态由 ExperimentDemo.css 按
 * class 驱动（lit / burning / bubbling / cloudy / reduced ...）。
 *
 * 所有坐标手工排布：改元素位置前先看 .tmp 下的状态网格截图，不要凭感觉动。
 */

const BENCH = `<path d="M14 272 H426" stroke="#22314a" stroke-width="2" stroke-linecap="round"/>`;

const LBL = (x: number, y: number, text: string, cls = "ed-lbl") =>
  `<text class="${cls}" x="${x}" y="${y}">${text}</text>`;

function defs(p: string, extra = "") {
  return `<defs>
  <linearGradient id="${p}-glass" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#cfe2f5" stop-opacity=".24"/>
    <stop offset=".42" stop-color="#cfe2f5" stop-opacity=".05"/>
    <stop offset=".55" stop-color="#ffffff" stop-opacity=".02"/>
    <stop offset="1" stop-color="#cfe2f5" stop-opacity=".16"/>
  </linearGradient>
  <linearGradient id="${p}-metal" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#dbe6f3"/>
    <stop offset=".55" stop-color="#aebdd0"/>
    <stop offset="1" stop-color="#8496ab"/>
  </linearGradient>
  <radialGradient id="${p}-fl" cx=".5" cy=".75" r=".75">
    <stop offset="0" stop-color="#fff3cf" stop-opacity=".94"/>
    <stop offset=".4" stop-color="#ffb43f" stop-opacity=".64"/>
    <stop offset="1" stop-color="#ff8a1e" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${p}-glow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#ffffff"/>
    <stop offset=".28" stop-color="#fffdf2" stop-opacity=".94"/>
    <stop offset=".6" stop-color="#ffeaa6" stop-opacity=".44"/>
    <stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="${p}-red" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c9663a"/>
    <stop offset="1" stop-color="#9c4626"/>
  </linearGradient>
  ${extra}
</defs>`;
}

/** 火焰光晕渐变，颜色随燃烧物变化（硫为紫、木炭为白） */
function flameHalo(p: string, color: string) {
  return `<radialGradient id="${p}-halo" cx=".5" cy=".7" r=".7">
    <stop offset="0" stop-color="${color}" stop-opacity=".55"/>
    <stop offset=".55" stop-color="${color}" stop-opacity=".18"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/>
  </radialGradient>`;
}

/** 酒精灯（灯芯 + 可点亮火焰），cx 为灯体中心 */
function lamp(p: string, cx: number, cls = "ed-lamp-flame") {
  return `
  <path d="M${cx - 22} 270 L${cx - 18} 236 H${cx + 18} L${cx + 22} 270 Z" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M${cx - 17} 252 L${cx - 19} 268 H${cx + 19} L${cx + 17} 252 Z" fill="#8fc0d8" opacity=".3"/>
  <ellipse cx="${cx}" cy="252" rx="12" ry="2.2" fill="#a8d4e6" opacity=".28"/>
  <rect x="${cx - 8}" y="226" width="16" height="10" rx="2" fill="#22303f" stroke="#7f96b0" stroke-width="1.2"/>
  <path d="M${cx} 226 V218" stroke="#c8b483" stroke-width="2.4" stroke-linecap="round"/>
  <g class="${cls}">
    <circle cx="${cx}" cy="203" r="23" fill="url(#${p}-fl)"/>
    <path d="M${cx} 218 C${cx - 10} 207 ${cx - 8} 195 ${cx} 188 C${cx + 8} 195 ${cx + 10} 207 ${cx} 218 Z" fill="#ffb445"/>
    <path d="M${cx} 216 C${cx - 5} 207 ${cx - 4} 199 ${cx} 192 C${cx + 4} 199 ${cx + 5} 207 ${cx} 216 Z" fill="#fff4c9"/>
  </g>`;
}

/* ============================================================
 * 1. 镁条燃烧（坩埚钳 + 蒸发皿）
 * ============================================================ */
export function mgScene(): string {
  return `<svg viewBox="0 0 440 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="mg-fl" cx=".5" cy=".75" r=".75">
      <stop offset="0" stop-color="#fff3cf" stop-opacity=".95"/>
      <stop offset=".4" stop-color="#ffb43f" stop-opacity=".7"/>
      <stop offset="1" stop-color="#ff8a1e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="mg-white" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset=".28" stop-color="#fffdf2" stop-opacity=".96"/>
      <stop offset=".58" stop-color="#ffeaa6" stop-opacity=".5"/>
      <stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mg-rod" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e4edf8"/>
      <stop offset=".55" stop-color="#aebdd0"/>
      <stop offset="1" stop-color="#8395ab"/>
    </linearGradient>
    <linearGradient id="mg-dish" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9fb2c7" stop-opacity=".22"/>
      <stop offset="1" stop-color="#9fb2c7" stop-opacity=".06"/>
    </linearGradient>
    <linearGradient id="mg-lamp" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#c3d3e6" stop-opacity=".26"/>
      <stop offset=".5" stop-color="#c3d3e6" stop-opacity=".1"/>
      <stop offset="1" stop-color="#c3d3e6" stop-opacity=".22"/>
    </linearGradient>
  </defs>

  <path d="M16 274 H424" stroke="#22314a" stroke-width="2" stroke-linecap="round"/>

  <!-- 蒸发皿 -->
  <path d="M96 246 Q150 282 204 246 Z" fill="url(#mg-dish)" stroke="#6f8299" stroke-width="1.4"/>
  <path d="M94 246 H206" stroke="#8ea3ba" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M104 251 Q150 272 196 251" stroke="#9fb2c7" stroke-width=".8" opacity=".35" fill="none"/>
  <g class="mg-product">
    <path d="M120 250 Q150 272 180 250 Z" fill="#eef4fb" stroke="#cfdae8" stroke-width="1"/>
    <ellipse cx="150" cy="251" rx="30" ry="3.6" fill="#f7fbff" opacity=".9"/>
  </g>
  ${LBL(150, 288, "蒸发皿")}

  <!-- 酒精灯 -->
  <path d="M284 272 L288 234 H316 L320 272 Z" fill="url(#mg-lamp)" stroke="#7f96b0" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M289 252 L287 270 H318 L316 252 Z" fill="#8fc0d8" opacity=".32"/>
  <ellipse cx="302" cy="252" rx="13" ry="2.4" fill="#a8d4e6" opacity=".3"/>
  <rect x="294" y="226" width="16" height="10" rx="2" fill="#22303f" stroke="#7f96b0" stroke-width="1.2"/>
  <path d="M300 226 V217" stroke="#c8b483" stroke-width="2.4" stroke-linecap="round"/>
  <g class="mg-flame">
    <circle cx="300" cy="203" r="23" fill="url(#mg-fl)"/>
    <path d="M300 217 C290 207 292 196 300 189 C308 196 310 207 300 217 Z" fill="#ffb445"/>
    <path d="M300 215 C295 207 296 199 300 193 C304 199 305 207 300 215 Z" fill="#fff4c9"/>
  </g>
  ${LBL(302, 288, "酒精灯")}

  <!-- 坩埚钳 + 镁条 -->
  <g class="mg-tools">
    <path d="M356 76 L252 176" stroke="#68788d" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M356 94 L252 188" stroke="#68788d" stroke-width="4.6" stroke-linecap="round"/>
    <circle cx="356" cy="85" r="4.6" fill="#5a6a7f"/>
    ${LBL(392, 74, "坩埚钳")}

    <rect x="248" y="183" width="58" height="9" rx="2" fill="url(#mg-rod)" stroke="#7d8ea4" stroke-width="1"/>
    ${LBL(262, 176, "镁条")}

    <g class="mg-shine" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0">
      <path d="M268 179 L274 172"/>
      <path d="M282 180 L289 173"/>
      <path d="M296 179 L302 172"/>
    </g>

    <g class="mg-tip">
      <path d="M306 186 C300 179 302 171 307 166 C313 171 310 179 306 186 Z" fill="#ffcd6b"/>
    </g>

    <g class="mg-spark" stroke="#ffe08a" stroke-width="1.7" stroke-linecap="round">
      <path d="M302 188 L266 166"/>
      <path d="M302 188 L278 152"/>
      <path d="M302 188 L318 150"/>
      <path d="M302 188 L330 172"/>
      <path d="M302 188 L272 204"/>
    </g>
  </g>

  <g class="mg-glow">
    <circle cx="152" cy="189" r="62" fill="url(#mg-white)"/>
    <circle cx="152" cy="189" r="25" fill="none" stroke="#ffffff" stroke-width="1.8" opacity=".6"/>
    <circle cx="152" cy="189" r="13" fill="#ffffff"/>
  </g>

  <g class="mg-smoke">
    <circle cx="146" cy="176" r="4.5" fill="#e8eef7" opacity=".7"/>
    <circle cx="158" cy="170" r="3.4" fill="#e8eef7" opacity=".55"/>
  </g>
</svg>`;
}

/* ============================================================
 * 2. 燃烧匙伸入集气瓶（红磷 / 硫 / 铁丝 / 木炭）
 * ============================================================ */
export interface BurnJarOpts {
  p: string;
  substance: string;
  before: string;
  after: string;
  product: string;
  /** 主火焰色 */
  flame: string;
  /** 焰心色 */
  flameCore: string;
  /** 火焰外围光晕色 */
  halo: string;
  /** 是否画耀眼白光（木炭） */
  glow?: boolean;
  /** 是否画火星四射（铁丝） */
  sparks?: boolean;
  /** 不画火焰，只表现红热（铁丝燃烧） */
  noFlame?: boolean;
  /** 是否画白烟（红磷） */
  smoke?: boolean;
  /** 瓶底是否预先放水 */
  water?: boolean;
  /** 产物形态：固体沉降 / 气体扩散 */
  productKind: "solid" | "gas";
}

export function burnJarScene(o: BurnJarOpts): string {
  const p = o.p;
  const water = o.water
    ? `<g class="ed-water">
       <path d="M172 230 H296 V238 Q296 248 286 248 H182 Q172 248 172 238 Z" fill="#3d7fa1" opacity=".45"/>
       <ellipse cx="234" cy="230" rx="62" ry="4" fill="#7fc0dc" opacity=".3"/></g>`
    : "";

  // 固体产物：瓶底薄层；气体产物：瓶内极淡雾状，避免画成实心色块
  const product =
    o.productKind === "solid"
      ? `<g class="ed-product">
         <path d="M180 240 Q234 228 288 240 V246 Q234 250 180 246 Z" fill="${o.after}" opacity=".9"/>
         <ellipse cx="234" cy="240" rx="54" ry="3.4" fill="${o.after}" opacity=".5"/></g>`
      : `<g class="ed-product" fill="${o.after}">
         <circle cx="204" cy="176" r="5" opacity=".16"/>
         <circle cx="232" cy="166" r="4" opacity=".14"/>
         <circle cx="258" cy="180" r="4.6" opacity=".15"/>
         <circle cx="218" cy="196" r="3.6" opacity=".13"/>
         <circle cx="248" cy="200" r="3" opacity=".12"/>
       </g>`;

  const smoke = o.smoke
    ? `<g class="ed-smoke">
      <circle cx="234" cy="172" r="30" fill="#dfe8f5" opacity=".1"/>
      <circle cx="212" cy="158" r="20" fill="#eef3fb" opacity=".12"/>
      <circle cx="254" cy="150" r="18" fill="#eef3fb" opacity=".1"/>
      <circle cx="232" cy="136" r="14" fill="#f4f8ff" opacity=".12"/>
      <circle cx="222" cy="180" r="7" fill="#f7faff" opacity=".18"/>
      <circle cx="248" cy="176" r="5.4" fill="#f7faff" opacity=".16"/>
    </g>`
    : "";

  const sparks = o.sparks
    ? `<g class="ed-spark" stroke="#ffd98a" stroke-width="1.5" stroke-linecap="round">
      <path d="M234 158 L210 140"/>
      <path d="M234 158 L220 126"/>
      <path d="M234 158 L248 124"/>
      <path d="M234 158 L260 140"/>
      <path d="M234 158 L204 160"/>
      <path d="M234 158 L264 162"/>
    </g>`
    : "";

  return `<svg viewBox="0 0 440 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${defs(p, flameHalo(p, o.halo))}
  ${BENCH}

  <!-- 集气瓶 -->
  <path d="M170 110 Q170 100 180 100 H288 Q298 100 298 110 V238 Q298 250 286 250 H182 Q170 250 170 238 Z"
        fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.6"/>
  <path d="M182 113 V236" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".07"/>
  <path d="M291 113 V232" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity=".05"/>
  <rect x="212" y="86" width="44" height="16" rx="3" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.5"/>
  ${water}
  ${product}
  ${LBL(234, 288, "集气瓶（氧气）")}

  <!-- 燃烧匙 -->
  <g class="ed-spoon">
    <rect x="232" y="28" width="4" height="128" rx="2" fill="url(#${p}-metal)" stroke="#7d8ea4" stroke-width=".7"/>
    <circle cx="234" cy="28" r="4.4" fill="none" stroke="#8ea3ba" stroke-width="1.8"/>
    <path d="M208 156 Q234 186 260 156 Z" fill="url(#${p}-metal)" stroke="#8ea3ba" stroke-width="1.2"/>
    <path d="M210 158 Q234 160 258 158" stroke="#ffffff" stroke-width="1" opacity=".22"/>
    <path class="ed-powder" d="M216 159 Q234 180 252 159 Z"
          style="--ed-before:${o.before};--ed-after:${o.after}"/>

    ${
      o.noFlame
        ? `<circle class="ed-hot" cx="234" cy="158" r="8" fill="${o.flame}"/>`
        : `<g class="ed-flame">
      <circle cx="234" cy="148" r="25" fill="url(#${p}-halo)"/>
      <path d="M234 158 C225 146 226 132 234 122 C242 132 243 146 234 158 Z" fill="${o.flame}"/>
      <path d="M234 156 C230 147 230 138 234 132 C238 138 238 147 234 156 Z" fill="${o.flameCore}"/>
    </g>`
    }
    ${sparks}
  </g>

  ${o.glow ? `<circle class="ed-glow" cx="234" cy="216" r="62" fill="url(#${p}-glow)"/>` : ""}
  ${smoke}

  ${lamp(p, 96)}
  ${LBL(96, 288, "酒精灯")}
  <text class="ed-lbl ed-tag-before" x="302" y="172">${o.substance}</text>
  <text class="ed-lbl ed-tag-after" x="302" y="172">${o.product}</text>
</svg>`;
}

/* ============================================================
 * 3. 过氧化氢分解制氧气（锥形瓶 + 分液漏斗 + 排水集气）
 * ============================================================ */
export function o2LiquidScene(): string {
  const p = "hl";
  const extra = `<linearGradient id="${p}-liq" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9fd3e6" stop-opacity=".3"/>
    <stop offset="1" stop-color="#5f9cba" stop-opacity=".45"/>
  </linearGradient>`;
  return `<svg viewBox="0 0 440 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${defs(p, extra)}
  ${BENCH}

  <!-- 锥形瓶 -->
  <path d="M92 214 L60 258 Q56 268 68 268 H142 Q154 268 150 258 L118 214 Z"
        fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.5" stroke-linejoin="round"/>
  <rect x="92" y="192" width="26" height="24" rx="2" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.5"/>
  <g class="ed-liquid">
    <path d="M70 234 L58 258 Q54 266 68 266 H142 Q152 266 148 258 L136 234 Z" fill="url(#${p}-liq)"/>
    <ellipse cx="103" cy="234" rx="33" ry="3.4" fill="#a6d3e8" opacity=".5"/>
  </g>
  ${LBL(103, 288, "锥形瓶：MnO₂ + H₂O₂")}

  <!-- 双孔塞 -->
  <rect x="86" y="182" width="38" height="12" rx="2.5" fill="#8797ab" opacity=".7"/>

  <!-- 分液漏斗 -->
  <ellipse cx="98" cy="156" rx="17" ry="16" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.4"/>
  <path d="M98 172 V182" stroke="#7f96b0" stroke-width="2.4"/>
  <rect x="89" y="174" width="18" height="6" rx="2" fill="#8ea3ba"/>
  <g class="ed-liquid">
    <path d="M83 157 Q98 176 113 157 V168 Q98 180 83 168 Z" fill="url(#${p}-liq)" opacity=".85"/>
  </g>
  ${LBL(98, 124, "H₂O₂")}

  <!-- 导管：从塞子右侧引出，绕到瓶口下方伸入集气瓶 -->
  <path d="M118 188 H344 Q352 188 352 196 V252 H326 V214"
        stroke="#7f96b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- 水槽 -->
  <rect x="262" y="218" width="156" height="54" rx="5" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.5"/>
  <path d="M264 226 H416 V268 Q416 270 412 270 H268 Q264 270 264 268 Z" fill="#3d7fa1" opacity=".32"/>

  <!-- 倒置集气瓶（瓶口朝下，插在水槽里） -->
  <rect x="296" y="184" width="60" height="52" rx="4" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.5"/>
  <path d="M299 188 V232 Q299 234 302 234 H350 Q353 234 353 232 V188 Z" fill="#3d7fa1" opacity=".28"/>
  <path d="M310 234 L316 246 H336 L342 234 Z" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.3"/>
  <g class="ed-gas">
    <path d="M299 188 V214 Q299 216 302 216 H350 Q353 216 353 214 V188 Z" fill="#cfe8f7" opacity=".14"/>
  </g>
  ${LBL(326, 288, "排水集气")}

  <!-- 瓶内气泡 -->
  <g class="ed-bub"><circle cx="312" cy="228" r="2.8" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:.35s"><circle cx="328" cy="230" r="3.4" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:.7s"><circle cx="340" cy="226" r="2.4" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:1.05s"><circle cx="320" cy="224" r="2" fill="#ffffff" opacity=".85"/></g>

  <!-- 瓶内反应气泡 -->
  <g class="ed-bub"><circle cx="88" cy="256" r="1.8" fill="#ffffff" opacity=".7"/></g>
  <g class="ed-bub" style="animation-delay:.5s"><circle cx="110" cy="258" r="2.2" fill="#ffffff" opacity=".7"/></g>
  <g class="ed-bub" style="animation-delay:1s"><circle cx="128" cy="254" r="1.6" fill="#ffffff" opacity=".7"/></g>
</svg>`;
}

/* ============================================================
 * 4. 高锰酸钾受热分解（大试管 + 铁架台 + 排水集气）
 * ============================================================ */
export function o2SolidScene(): string {
  const p = "hs";
  const extra = `<linearGradient id="${p}-liq" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9fd3e6" stop-opacity=".28"/>
    <stop offset="1" stop-color="#5f9cba" stop-opacity=".42"/>
  </linearGradient>`;
  return `<svg viewBox="0 0 440 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${defs(p, extra)}
  ${BENCH}

  <!-- 铁架台 -->
  <path d="M124 112 V266" stroke="#5d6d82" stroke-width="3" stroke-linecap="round"/>
  <rect x="100" y="262" width="50" height="9" rx="2.5" fill="#4a586b" stroke="#5d6d82" stroke-width="1"/>
  ${LBL(126, 292, "铁架台")}

  <!-- 大试管：管底圆头朝左，管口朝右 -->
  <g transform="rotate(5 250 168)">
    <path d="M152 147 H334 V189 H152 Q132 189 132 168 Q132 147 152 147 Z"
          fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.6"/>
    <path d="M160 151 H312" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".08"/>
    <path class="ed-powder" d="M140 186 H230 Q234 178 232 170 H140 Z"
          style="--ed-before:#2a1735;--ed-after:#1c1c22"/>
    <ellipse cx="316" cy="168" rx="6" ry="13" fill="#e6dfd0" opacity=".7"/>
    <rect x="326" y="150" width="14" height="36" rx="2.5" fill="#8797ab" opacity=".75"/>
  </g>

  <!-- 铁夹 -->
  <path d="M124 168 H160" stroke="#5d6d82" stroke-width="3" stroke-linecap="round"/>
  <rect x="158" y="161" width="20" height="14" rx="3" fill="#6b7a8f" stroke="#7d8ea4" stroke-width=".8"/>
  <circle cx="124" cy="168" r="3.4" fill="#6b7a8f"/>

  ${lamp(p, 245)}
  ${LBL(245, 288, "酒精灯")}

  <!-- 导管：管口引出 → 右侧下行 → 从瓶口下方进入集气瓶 -->
  <path d="M340 176 H390 Q398 176 398 184 V252 H346 V228"
        stroke="#7f96b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- 水槽 -->
  <rect x="288" y="234" width="136" height="36" rx="5" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.5"/>
  <path d="M290 246 H422 V264 Q422 266 418 266 H294 Q290 266 290 264 Z" fill="#3d7fa1" opacity=".3"/>

  <!-- 倒置集气瓶 -->
  <rect x="318" y="192" width="58" height="48" rx="4" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.5"/>
  <path d="M321 196 V236 Q321 238 324 238 H370 Q373 238 373 236 V196 Z" fill="url(#${p}-liq)"/>
  <rect x="335" y="240" width="24" height="8" rx="2" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.3"/>
  <g class="ed-gas">
    <path d="M321 196 V220 Q321 222 324 222 H370 Q373 222 373 220 V196 Z" fill="#cfe8f7" opacity=".16"/>
  </g>
  ${LBL(346, 288, "排水集气")}

  <g class="ed-bub"><circle cx="330" cy="232" r="2.8" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:.35s"><circle cx="346" cy="234" r="3.4" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:.7s"><circle cx="358" cy="230" r="2.4" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:1.05s"><circle cx="338" cy="228" r="2" fill="#ffffff" opacity=".85"/></g>
</svg>`;
}

/* ============================================================
 * 5. 锌与稀硫酸（试管制氢 + 尖嘴点燃）
 * ============================================================ */
export function metalAcidScene(): string {
  const p = "zn";
  const extra = `<linearGradient id="${p}-acid" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#7fc0dc" stop-opacity=".26"/>
    <stop offset="1" stop-color="#4e8caa" stop-opacity=".42"/>
  </linearGradient>
  <radialGradient id="${p}-h2" cx=".5" cy=".8" r=".7">
    <stop offset="0" stop-color="#cfeaff" stop-opacity=".8"/>
    <stop offset=".45" stop-color="#8fd0ff" stop-opacity=".3"/>
    <stop offset="1" stop-color="#8fd0ff" stop-opacity="0"/>
  </radialGradient>`;
  return `<svg viewBox="0 0 440 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${defs(p, extra)}
  ${BENCH}

  <!-- 试管 -->
  <path d="M152 100 H206 V224 Q206 240 179 240 Q152 240 152 224 Z"
        fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.6"/>
  <path d="M152 100 H206" stroke="#8ea3ba" stroke-width="1.6" stroke-linecap="round"/>
  <g class="ed-liquid">
    <path d="M155 182 V224 Q155 236 179 236 Q203 236 203 224 V182 Z" fill="url(#${p}-acid)"/>
    <ellipse cx="179" cy="182" rx="24" ry="3.4" fill="#8fc0dc" opacity=".35"/>
  </g>
  ${LBL(179, 288, "稀硫酸 + 锌粒")}

  <!-- 锌粒 -->
  <rect x="160" y="222" width="10" height="8" rx="2" fill="#8d9aab" stroke="#6d7c8f" stroke-width=".8"/>
  <rect x="174" y="224" width="12" height="9" rx="2" fill="#9aa7b7" stroke="#6d7c8f" stroke-width=".8"/>
  <rect x="190" y="221" width="9" height="8" rx="2" fill="#828f9f" stroke="#6d7c8f" stroke-width=".8"/>

  <!-- 气泡 -->
  <g class="ed-bub"><circle cx="166" cy="214" r="2.4" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:.4s"><circle cx="182" cy="216" r="3" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:.8s"><circle cx="194" cy="212" r="2" fill="#ffffff" opacity=".85"/></g>
  <g class="ed-bub" style="animation-delay:1.2s"><circle cx="174" cy="210" r="1.8" fill="#ffffff" opacity=".85"/></g>

  <!-- 塞子 + 导管（导气，末端尖嘴朝上） -->
  <rect x="158" y="88" width="42" height="14" rx="2.5" fill="#8797ab" opacity=".75"/>
  <path d="M179 88 V66 Q179 56 189 56 H262 Q272 56 272 46 V38"
        stroke="#7f96b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M272 46 V38" stroke="#9fb3c9" stroke-width="3.4" stroke-linecap="round"/>
  ${LBL(271, 26, "尖嘴（验纯后点燃）")}

  <!-- 氢焰 -->
  <g class="ed-flame">
    <circle cx="272" cy="26" r="20" fill="url(#${p}-h2)"/>
    <path d="M272 38 C264 30 266 18 272 10 C278 18 280 30 272 38 Z" fill="#9fd8ff" opacity=".9"/>
    <path d="M272 36 C267 30 268 22 272 16 C276 22 277 30 272 36 Z" fill="#eaf7ff"/>
  </g>
</svg>`;
}

/* ============================================================
 * 6. 一氧化碳还原氧化铁（硬质玻璃管 + 尾气点燃）
 * ============================================================ */
export function coReductionScene(): string {
  const p = "co";
  const extra = `<linearGradient id="${p}-tank" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#93a7bd" stop-opacity=".34"/>
    <stop offset=".45" stop-color="#93a7bd" stop-opacity=".14"/>
    <stop offset="1" stop-color="#93a7bd" stop-opacity=".3"/>
  </linearGradient>
  <radialGradient id="${p}-heat" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#ff9a4d" stop-opacity=".5"/>
    <stop offset=".55" stop-color="#ff7d2e" stop-opacity=".18"/>
    <stop offset="1" stop-color="#ff7d2e" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${p}-tail" cx=".5" cy=".8" r=".7">
    <stop offset="0" stop-color="#cfeaff" stop-opacity=".75"/>
    <stop offset=".5" stop-color="#8fd0ff" stop-opacity=".26"/>
    <stop offset="1" stop-color="#8fd0ff" stop-opacity="0"/>
  </radialGradient>`;
  return `<svg viewBox="0 0 440 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${defs(p, extra)}
  ${BENCH}

  <!-- CO 储气瓶 -->
  <rect x="52" y="182" width="40" height="66" rx="7" fill="url(#${p}-tank)" stroke="#7f96b0" stroke-width="1.5"/>
  <rect x="64" y="172" width="16" height="12" rx="2" fill="#8797ab" opacity=".75"/>
  <path d="M72 172 V168 Q72 158 82 158 H118"
        stroke="#7f96b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M72 60 V136" stroke="#3a4d63" stroke-width="1" stroke-dasharray="2 4" opacity="0"/>
  ${LBL(72, 288, "CO 气源")}

  <!-- 铁架台 -->
  <path d="M136 276 V146" stroke="#5d6d82" stroke-width="3" stroke-linecap="round"/>
  <rect x="126" y="268" width="28" height="7" rx="2.5" fill="#4a586b" stroke="#5d6d82" stroke-width="1"/>
  <path d="M136 178 H154" stroke="#5d6d82" stroke-width="3" stroke-linecap="round"/>
  <circle cx="136" cy="178" r="3.2" fill="#6b7a8f"/>
  ${LBL(130, 292, "铁架台")}

  <!-- 硬质玻璃管 -->
  <rect x="152" y="150" width="200" height="38" rx="9" fill="url(#${p}-glass)" stroke="#7f96b0" stroke-width="1.6"/>
  <path d="M236 152 H304" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".1"/>

  <!-- 气流 -->
  <g class="ed-flow">
    <path d="M118 168 H152" stroke="#8fd0ff" stroke-width="1.6"
          stroke-dasharray="5 9" stroke-linecap="round" opacity=".85"/>
    <path d="M356 168 H374" stroke="#8fd0ff" stroke-width="1.6"
          stroke-dasharray="5 9" stroke-linecap="round" opacity=".85"/>
    <text class="ed-lbl" x="126" y="126" fill="#8fd0ff">CO</text>
  </g>

  <!-- Fe2O3 粉末 -->
  <g class="ed-glow">
    <ellipse cx="255" cy="180" rx="54" ry="17" fill="url(#${p}-heat)"/>
  </g>
  <rect class="ed-powder" x="222" y="170" width="66" height="11" rx="3"
        style="--ed-before:#b85a30;--ed-after:#2b333d" fill="#b85a30" stroke="#7d3a20" stroke-width=".8"/>
  <path d="M230 173 H280" stroke="#ffffff" stroke-width="1" stroke-linecap="round" opacity=".18"/>
  <text class="ed-lbl ed-tag-before" x="255" y="162">Fe₂O₃</text>
  <text class="ed-lbl ed-tag-after" x="255" y="162" fill="#a9bfd4">Fe</text>
  ${LBL(196, 144, "硬质玻璃管")}

  ${lamp(p, 247)}
  ${LBL(247, 288, "酒精灯（集中加热）")}

  <!-- 尾气导管 + 点燃 -->
  <path d="M352 168 H366 Q374 168 374 176 V186"
        stroke="#7f96b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="374" cy="186" rx="3.2" ry="1.6" fill="#9fb3c9"/>
  <g class="ed-tail">
    <circle cx="374" cy="200" r="17" fill="url(#${p}-tail)"/>
    <path d="M374 212 C367 205 369 195 374 188 C379 195 381 205 374 212 Z" fill="#9fd8ff" opacity=".92"/>
    <path d="M374 210 C371 204 372 197 374 192 C376 197 377 204 374 210 Z" fill="#eaf7ff" opacity=".9"/>
  </g>
  ${LBL(384, 232, "尾气点燃")}
</svg>`;
}

/* ============================================================
 * 7. 二氧化碳通入澄清石灰水
 * ============================================================ */
export function limewaterScene(): string {
  return `<svg viewBox="0 0 440 300" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="c-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#cfe2f5" stop-opacity=".24"/>
      <stop offset=".42" stop-color="#cfe2f5" stop-opacity=".05"/>
      <stop offset=".55" stop-color="#ffffff" stop-opacity=".02"/>
      <stop offset="1" stop-color="#cfe2f5" stop-opacity=".16"/>
    </linearGradient>
    <linearGradient id="c-liq" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7fc4cf" stop-opacity=".28"/>
      <stop offset="1" stop-color="#4e93a4" stop-opacity=".45"/>
    </linearGradient>
    <linearGradient id="c-sedg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".98"/>
      <stop offset="1" stop-color="#e2ebf5"/>
    </linearGradient>
    <linearGradient id="c-cloudg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".18"/>
      <stop offset=".55" stop-color="#ffffff" stop-opacity=".5"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity=".78"/>
    </linearGradient>
  </defs>

  <path d="M16 274 H424" stroke="#22314a" stroke-width="2" stroke-linecap="round"/>

  <!-- 烧杯 -->
  <path d="M156 148 V258 Q156 268 168 268 H292 Q304 268 304 258 V148"
        fill="url(#c-glass)" stroke="#7f96b0" stroke-width="1.6"/>
  <path d="M156 148 H304" stroke="#8ea3ba" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M159 192 V258 Q159 265 168 265 H292 Q301 265 301 258 V192 Z" fill="url(#c-liq)"/>
  <ellipse cx="230" cy="192" rx="70" ry="5.5" fill="#8fd0da" opacity=".28"/>

  <path class="ed-cloud" d="M159 194 V258 Q159 265 168 265 H292 Q301 265 301 258 V194 Z" fill="url(#c-cloudg)" opacity="0"/>

  <path class="ed-sed" d="M159 240 V258 Q159 265 168 265 H292 Q301 265 301 258 V240 Z"
        fill="url(#c-sedg)" stroke="#c3d0de" stroke-width="1.1"/>
  <ellipse class="ed-sed" cx="230" cy="240" rx="70" ry="3.8" fill="#fbfdff" stroke="#c3d0de" stroke-width="1"/>

  <g class="ed-bub"><circle cx="206" cy="252" r="3" fill="#fff" opacity=".75"/></g>
  <g class="ed-bub" style="animation-delay:.3s"><circle cx="222" cy="254" r="3.8" fill="#fff" opacity=".75"/></g>
  <g class="ed-bub" style="animation-delay:.6s"><circle cx="238" cy="250" r="2.6" fill="#fff" opacity=".75"/></g>
  <g class="ed-bub" style="animation-delay:.9s"><circle cx="252" cy="253" r="3.4" fill="#fff" opacity=".75"/></g>
  <g class="ed-bub" style="animation-delay:1.2s"><circle cx="196" cy="249" r="2.2" fill="#fff" opacity=".75"/></g>
  <g class="ed-bub" style="animation-delay:1.5s"><circle cx="266" cy="251" r="2.8" fill="#fff" opacity=".75"/></g>

  ${LBL(230, 288, "澄清石灰水 Ca(OH)₂")}

  <path d="M84 38 H190 Q198 38 198 46 V248"
        stroke="#7f96b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  ${LBL(108, 28, "CO₂ 气体")}

  <text class="ed-clear-tag ed-lbl" x="318" y="168" fill="#8fd0da" style="text-anchor:start">过量 CO₂</text>
  <text class="ed-clear-tag ed-lbl" x="318" y="182" fill="#7fa8bd" style="text-anchor:start">沉淀溶解，重新澄清</text>
</svg>`;
}
