import { useMemo } from "react";

/**
 * 探究式"观察现象"环节的 2D SVG 场景。
 *
 * 每个场景是精细 SVG 图形 + CSS 短动画（矢量、零 3D 依赖、加载快）。
 * 6 个课本必做实验用专属场景；其余反应按现象类型匹配通用场景。
 */

const DEFS = `<defs>
  <radialGradient id="inq-flare" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#ffffff"/><stop offset="22%" stop-color="#fff9e0"/>
    <stop offset="52%" stop-color="#fff3b0" stop-opacity=".5"/><stop offset="100%" stop-color="#fff3b0" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="inq-smokeg" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#ffffff" stop-opacity=".85"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="inq-glass" x1="0" x2="1">
    <stop offset="0%" stop-color="#8fa4bf" stop-opacity=".16"/><stop offset="18%" stop-color="#dfe9f7" stop-opacity=".3"/>
    <stop offset="52%" stop-color="#6b7f9c" stop-opacity=".06"/><stop offset="86%" stop-color="#dfe9f7" stop-opacity=".22"/>
    <stop offset="100%" stop-color="#8fa4bf" stop-opacity=".14"/>
  </linearGradient>
  <linearGradient id="inq-flameBlue" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0%" stop-color="#6a1fb5"/><stop offset="45%" stop-color="#7b2ff7"/><stop offset="100%" stop-color="#d7b3ff" stop-opacity=".25"/>
  </linearGradient>
  <linearGradient id="inq-flameOrange" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0%" stop-color="#ff6d00"/><stop offset="50%" stop-color="#ffc233"/><stop offset="100%" stop-color="#fff3c4" stop-opacity=".35"/>
  </linearGradient>
  <linearGradient id="inq-flamePale" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0%" stop-color="#8fd6ff"/><stop offset="55%" stop-color="#cfefff"/><stop offset="100%" stop-color="#eaf8ff" stop-opacity=".3"/>
  </linearGradient>
  <linearGradient id="inq-sol" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#bfe6ff" stop-opacity=".28"/><stop offset="100%" stop-color="#8fc7f0" stop-opacity=".12"/>
  </linearGradient>
  <filter id="inq-soft"><feGaussianBlur stdDeviation="3.2"/></filter>
  <filter id="inq-soft2"><feGaussianBlur stdDeviation="1.4"/></filter>
</defs>`;

const SCENES: Record<string, string> = {
  // 镁条燃烧：耀眼白光 + 白色粉末飞散
  mg: `${DEFS}
    <ellipse cx="110" cy="216" rx="72" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M74 176 h72 l-9 34 h-54 z" fill="#2b3445" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="176" rx="36" ry="6" fill="#1b2230" stroke="#9fb2cb" stroke-width="1"/>
    <rect x="106" y="86" width="7" height="92" rx="3" fill="#d8dde6" transform="rotate(9 110 132)"/>
    <circle class="inq-flare" cx="110" cy="86" r="62" fill="url(#inq-flare)"/>
    <circle class="inq-core" cx="110" cy="86" r="13" fill="#ffffff" filter="url(#inq-soft2)"/>
    ${Array.from({ length: 10 }, (_, i) => `<circle class="inq-powder" cx="${92 + (i * 4) % 38}" cy="92" r="2.1" fill="#fff" style="--dl:${(i * 0.18).toFixed(2)}s;--dur:1.7s"/>`).join("")}
    <text x="176" y="120" fill="#94a3b8" font-size="10">耀眼白光</text>
    <path d="M168 124 l-14 -2" stroke="#64748b" stroke-width=".8"/>`,

  // 硫在氧气中燃烧：蓝紫色火焰 + 紫色烟
  s: `${DEFS}
    <ellipse cx="110" cy="216" rx="70" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M76 60 h68 v8 q7 5 7 16 v104 q0 12 -12 12 H81 q-12 0 -12 -12 V84 q0 -11 7 -16 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <rect x="72" y="54" width="76" height="8" rx="2" fill="#9fb2cb" opacity=".6"/>
    <rect x="82" y="80" width="5" height="100" rx="2.5" fill="#ffffff" opacity=".1"/>
    <line x1="110" y1="56" x2="110" y2="150" stroke="#aab8cc" stroke-width="3"/>
    <ellipse cx="110" cy="150" rx="15" ry="5" fill="#5c6b80" stroke="#c3d0e0" stroke-width="1"/>
    <path class="inq-flame" d="M110 150 q-17 -24 0 -56 q17 32 0 56 z" fill="url(#inq-flameBlue)"/>
    <path class="inq-flame2" d="M110 148 q-9 -16 0 -34 q9 18 0 34 z" fill="#c9a7f5" opacity=".85"/>
    <circle class="inq-smoke" cx="110" cy="92" r="13" fill="#b9a0e8" opacity=".5" filter="url(#inq-soft)"/>
    <circle class="inq-smoke" cx="110" cy="92" r="13" fill="#b9a0e8" opacity=".4" filter="url(#inq-soft)" style="animation-delay:1.2s"/>
    <text x="176" y="100" fill="#94a3b8" font-size="10">蓝紫色火焰</text>`,

  // 铁丝在氧气中燃烧：火星四射 + 瓶底放水
  fe: `${DEFS}
    <ellipse cx="110" cy="216" rx="70" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M76 60 h68 v8 q7 5 7 16 v104 q0 12 -12 12 H81 q-12 0 -12 -12 V84 q0 -11 7 -16 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <rect x="72" y="54" width="76" height="8" rx="2" fill="#9fb2cb" opacity=".6"/>
    <path d="M84 190 q26 -8 52 0 v8 q-26 6 -52 0 z" fill="#4a7fb5" opacity=".35"/>
    <rect x="82" y="80" width="5" height="100" rx="2.5" fill="#ffffff" opacity=".1"/>
    <line x1="110" y1="54" x2="110" y2="132" stroke="#aab8cc" stroke-width="2.5"/>
    <path d="M96 132 q0 -14 14 -14 q14 0 14 14 q0 14 -14 14 q-14 0 -14 -14 m4 0 q0 -9 10 -9 q10 0 10 9 q0 9 -10 9 q-10 0 -10 -9" fill="none" stroke="#9aa3b2" stroke-width="3"/>
    <circle class="inq-flare" cx="110" cy="132" r="26" fill="url(#inq-flare)" opacity=".7"/>
    ${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const tx = (Math.cos(a) * 58).toFixed(1); const ty = (Math.sin(a) * 58 - 6).toFixed(1); return `<circle class="inq-spark" cx="110" cy="132" r="2.4" fill="#fbbf24" style="--tx:${tx}px;--ty:${ty}px;--dl:${(i % 6 * 0.18).toFixed(2)}s;--dur:${(1 + (i % 3) * 0.25).toFixed(2)}s"/>`; }).join("")}
    <text x="176" y="118" fill="#94a3b8" font-size="10">火星四射</text>
    <text x="176" y="196" fill="#94a3b8" font-size="10">瓶底放水/细沙</text>`,

  // 红磷燃烧：大量白烟
  p: `${DEFS}
    <ellipse cx="110" cy="216" rx="66" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M76 62 h68 v6 q7 5 7 16 v100 q0 12 -12 12 H81 q-12 0 -12 -12 V84 q0 -11 7 -16 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <rect x="72" y="56" width="76" height="8" rx="2" fill="#9fb2cb" opacity=".6"/>
    <line x1="110" y1="58" x2="110" y2="150" stroke="#aab8cc" stroke-width="3"/>
    <ellipse cx="110" cy="150" rx="14" ry="5" fill="#5c6b80" stroke="#c3d0e0" stroke-width="1"/>
    <path class="inq-flame" d="M110 150 q-14 -20 0 -44 q14 24 0 44 z" fill="url(#inq-flameOrange)"/>
    ${Array.from({ length: 8 }, (_, i) => `<circle class="inq-smoke" cx="${96 + (i % 4) * 9}" cy="104" r="${12 + (i % 3) * 4}" fill="url(#inq-smokeg)" style="animation-delay:${(i * 0.35).toFixed(2)}s"/>`).join("")}
    <text x="176" y="104" fill="#94a3b8" font-size="10">大量白烟</text>`,

  // 铜片加热：由红变黑
  cu: `${DEFS}
    <ellipse cx="110" cy="216" rx="66" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M92 46 h36 v150 q0 18 -18 18 q-18 0 -18 -18 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="46" rx="18" ry="4" fill="none" stroke="#c3d0e0" stroke-width="1.4"/>
    <rect x="96" y="54" width="4" height="130" rx="2" fill="#ffffff" opacity=".12"/>
    <rect class="inq-cu" x="99" y="70" width="22" height="26" rx="3"/>
    <path d="M96 196 q14 -30 28 0 z" fill="url(#inq-flameOrange)" class="inq-flame"/>
    <path d="M102 198 q8 -18 16 0 z" fill="#ffe9a8" class="inq-flame2" opacity=".8"/>
    <rect x="96" y="200" width="28" height="12" rx="3" fill="#3a4354" stroke="#9fb2cb" stroke-width="1"/>
    <text x="166" y="86" fill="#94a3b8" font-size="10">由红变黑</text>
    <text x="166" y="204" fill="#94a3b8" font-size="10">酒精灯加热</text>`,

  // 氢气燃烧：淡蓝火焰 + 烧杯内壁水雾
  h: `${DEFS}
    <ellipse cx="110" cy="216" rx="66" ry="6" fill="#3f4e63" opacity=".5"/>
    <rect x="106" y="140" width="8" height="76" rx="4" fill="#9fb2cb" opacity=".5"/>
    <path class="inq-flame" d="M110 140 q-13 -18 0 -40 q13 22 0 40 z" fill="url(#inq-flamePale)"/>
    <path class="inq-flame2" d="M110 138 q-7 -10 0 -22 q7 12 0 22 z" fill="#eaf8ff" opacity=".8"/>
    <path d="M70 70 h80 v14 q0 6 -10 6 H80 q-10 0 -10 -6 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.4"/>
    <path d="M74 90 q36 12 72 0 v20 q0 16 -36 16 q-36 0 -36 -16 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.2"/>
    ${Array.from({ length: 12 }, (_, i) => `<circle class="inq-droplet" cx="${80 + (i % 6) * 11}" cy="${100 + Math.floor(i / 6) * 12}" r="2.4" fill="#cfefff" style="animation-delay:${(i * 0.25).toFixed(2)}s"/>`).join("")}
    <text x="164" y="96" fill="#94a3b8" font-size="10">淡蓝火焰</text>
    <text x="164" y="128" fill="#94a3b8" font-size="10">烧杯内壁水雾</text>`,

  // AgCl 白色沉淀（拓展）
  agcl: `${DEFS}
    <ellipse cx="110" cy="216" rx="62" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M90 52 h40 v142 q0 18 -20 18 q-20 0 -20 -18 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="52" rx="20" ry="4" fill="none" stroke="#c3d0e0" stroke-width="1.4"/>
    <path d="M92 120 q18 -6 36 0 v56 q0 14 -18 14 q-18 0 -18 -14 z" fill="url(#inq-sol)"/>
    <ellipse cx="110" cy="120" rx="18" ry="4" fill="#cfe9ff" opacity=".3"/>
    ${Array.from({ length: 16 }, (_, i) => `<circle class="inq-precip" cx="${98 + (i % 5) * 6}" cy="${126 + Math.floor(i / 5) * 8}" r="2.6" fill="#f4f7fb" style="--dl:${(i * 0.13).toFixed(2)}s"/>`).join("")}
    <rect x="94" y="60" width="4" height="140" rx="2" fill="#ffffff" opacity=".1"/>
    <text x="160" y="120" fill="#94a3b8" font-size="10">白色沉淀</text>`,

  // 通用：沉淀生成
  precip: `${DEFS}
    <ellipse cx="110" cy="216" rx="62" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M90 52 h40 v142 q0 18 -20 18 q-20 0 -20 -18 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="52" rx="20" ry="4" fill="none" stroke="#c3d0e0" stroke-width="1.4"/>
    <path d="M92 112 q18 -6 36 0 v64 q0 14 -18 14 q-18 0 -18 -14 z" fill="url(#inq-sol)"/>
    <ellipse cx="110" cy="112" rx="18" ry="4" fill="#cfe9ff" opacity=".3"/>
    ${Array.from({ length: 18 }, (_, i) => `<circle class="inq-precip" cx="${96 + (i % 6) * 6}" cy="${120 + Math.floor(i / 6) * 9}" r="2.7" fill="${i % 4 === 0 ? "#fcd34d" : "#f4f7fb"}" style="--dl:${(i * 0.12).toFixed(2)}s"/>`).join("")}
    <rect x="94" y="60" width="4" height="140" rx="2" fill="#ffffff" opacity=".1"/>
    <text x="160" y="116" fill="#94a3b8" font-size="10">生成沉淀</text>`,

  // 通用：气体放出
  gas: `${DEFS}
    <ellipse cx="110" cy="216" rx="62" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M88 62 h44 v132 q0 18 -22 18 q-22 0 -22 -18 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="62" rx="22" ry="4" fill="none" stroke="#c3d0e0" stroke-width="1.4"/>
    <path d="M90 128 q20 -6 40 0 v50 q0 16 -20 16 q-20 0 -20 -16 z" fill="url(#inq-sol)"/>
    <ellipse cx="110" cy="128" rx="20" ry="4" fill="#cfe9ff" opacity=".3"/>
    ${Array.from({ length: 14 }, (_, i) => `<circle class="inq-bubble" cx="${96 + (i % 5) * 7}" cy="${168 - (i % 3) * 8}" r="${2.5 + (i % 3)}" fill="none" stroke="#cfe9ff" stroke-width="1.1" style="--dl:${(i * 0.22).toFixed(2)}s;--dur:${(1.4 + (i % 3) * 0.3).toFixed(2)}s"/>`).join("")}
    <rect x="94" y="70" width="4" height="140" rx="2" fill="#ffffff" opacity=".1"/>
    <text x="158" y="116" fill="#94a3b8" font-size="10">放出气体</text>`,

  // 通用：溶液变色
  color: `${DEFS}
    <ellipse cx="110" cy="216" rx="62" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M86 58 h48 v138 q0 18 -24 18 q-24 0 -24 -18 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="58" rx="24" ry="4" fill="none" stroke="#c3d0e0" stroke-width="1.4"/>
    <path class="inq-color" d="M88 116 q22 -6 44 0 v60 q0 16 -22 16 q-22 0 -22 -16 z"/>
    <ellipse cx="110" cy="116" rx="22" ry="4" fill="#ffffff" opacity=".18"/>
    <rect x="94" y="66" width="4" height="140" rx="2" fill="#ffffff" opacity=".1"/>
    <text x="158" y="116" fill="#94a3b8" font-size="10">溶液变色</text>`,

  // 通用：燃烧
  burn: `${DEFS}
    <ellipse cx="110" cy="216" rx="68" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M74 176 h72 l-9 34 h-54 z" fill="#2b3445" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="176" rx="36" ry="6" fill="#1b2230" stroke="#9fb2cb" stroke-width="1"/>
    <rect x="106" y="96" width="7" height="82" rx="3" fill="#d8dde6" transform="rotate(9 110 137)"/>
    <circle class="inq-flare" cx="110" cy="96" r="48" fill="url(#inq-flare)"/>
    <path class="inq-flame" d="M110 96 q-16 -20 0 -48 q16 26 0 48 z" fill="url(#inq-flameOrange)"/>
    ${Array.from({ length: 8 }, (_, i) => `<circle class="inq-spark" cx="110" cy="96" r="2" fill="#fbbf24" style="--tx:${(Math.cos(i / 8 * 6.28) * 40).toFixed(1)}px;--ty:${(Math.sin(i / 8 * 6.28) * 40 - 4).toFixed(1)}px;--dl:${(i * 0.16).toFixed(2)}s;--dur:1.2s"/>`).join("")}
    <text x="166" y="104" fill="#94a3b8" font-size="10">燃烧放热</text>`,

  // 通用兜底：反应容器 + 粒子运动
  generic: `${DEFS}
    <ellipse cx="110" cy="216" rx="62" ry="6" fill="#3f4e63" opacity=".5"/>
    <path d="M84 66 h52 v130 q0 18 -26 18 q-26 0 -26 -18 z" fill="url(#inq-glass)" stroke="#9fb2cb" stroke-width="1.5"/>
    <ellipse cx="110" cy="66" rx="26" ry="4" fill="none" stroke="#c3d0e0" stroke-width="1.4"/>
    <path d="M86 130 q24 -6 48 0 v50 q0 16 -24 16 q-24 0 -24 -16 z" fill="url(#inq-sol)"/>
    <ellipse cx="110" cy="130" rx="24" ry="4" fill="#cfe9ff" opacity=".28"/>
    ${Array.from({ length: 12 }, (_, i) => `<circle class="inq-mote" cx="${92 + (i % 5) * 9}" cy="${140 + Math.floor(i / 5) * 14}" r="2.2" fill="#7dd3fc" style="--dl:${(i * 0.2).toFixed(2)}s"/>`).join("")}
    <rect x="92" y="74" width="4" height="140" rx="2" fill="#ffffff" opacity=".1"/>
    <text x="158" y="118" fill="#94a3b8" font-size="10">反应进行中</text>`,
};

export default function InquiryScene({ visual }: { visual: string }) {
  const svg = useMemo(() => SCENES[visual] ?? SCENES.generic, [visual]);
  return (
    <div className="inq-scene">
      <style>{SCENE_CSS}</style>
      <svg viewBox="0 0 220 230" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}

const SCENE_CSS = `
.inq-scene{height:230px;width:100%;border-radius:12px;border:1px solid var(--rule,rgba(148,163,184,.2));
  background:radial-gradient(ellipse at 50% 88%,#16203a 0%,#0a0e17 70%);overflow:hidden;position:relative}
.inq-scene svg{display:block;width:100%;height:100%}
.inq-flare{animation:inqFlare .9s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes inqFlare{from{opacity:.55;transform:scale(.82)}to{opacity:1;transform:scale(1.12)}}
.inq-core{animation:inqCore .35s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes inqCore{from{opacity:.7;transform:scale(.8)}to{opacity:1;transform:scale(1.15)}}
.inq-flame{animation:inqFlick .42s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:bottom center}
@keyframes inqFlick{from{transform:scaleY(.92) skewX(-3deg)}to{transform:scaleY(1.08) skewX(3deg)}}
.inq-flame2{animation:inqFlick2 .33s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:bottom center}
@keyframes inqFlick2{from{transform:scaleY(1.05) translateX(-1px)}to{transform:scaleY(.9) translateX(1px)}}
.inq-smoke{animation:inqSmoke 2.8s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes inqSmoke{0%{transform:translateY(0) scale(.6);opacity:.55}100%{transform:translateY(-70px) scale(1.9);opacity:0}}
.inq-spark{animation:inqSpark var(--dur,1.2s) ease-out infinite;animation-delay:var(--dl,0s);transform-box:fill-box;transform-origin:center}
@keyframes inqSpark{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--tx),var(--ty)) scale(.2);opacity:0}}
.inq-powder{animation:inqPowder var(--dur,1.8s) linear infinite;animation-delay:var(--dl,0s)}
@keyframes inqPowder{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(90px);opacity:0}}
.inq-droplet{animation:inqDrop 2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes inqDrop{from{opacity:.35;transform:scale(.8)}to{opacity:.9;transform:scale(1.25)}}
.inq-cu{animation:inqCu 3s ease-in-out infinite alternate}
@keyframes inqCu{0%{fill:#c8703c}100%{fill:#161616}}
.inq-precip{animation:inqPrecip 2.4s ease-in infinite;animation-delay:var(--dl,0s)}
@keyframes inqPrecip{0%{transform:translateY(0);opacity:0}12%{opacity:.9}100%{transform:translateY(78px);opacity:.85}}
.inq-bubble{animation:inqBubble var(--dur,1.6s) ease-in infinite;animation-delay:var(--dl,0s)}
@keyframes inqBubble{0%{transform:translateY(0);opacity:.2}20%{opacity:.9}100%{transform:translateY(-64px);opacity:0}}
.inq-color{animation:inqColor 3.5s ease-in-out infinite alternate;fill:#7b2ff7}
@keyframes inqColor{0%{fill:#bae6fd}50%{fill:#818cf8}100%{fill:#c084fc}}
.inq-mote{animation:inqMote 2.2s ease-in-out infinite alternate;animation-delay:var(--dl,0s);transform-box:fill-box;transform-origin:center}
@keyframes inqMote{from{opacity:.3;transform:translateY(0) scale(.8)}to{opacity:.95;transform:translateY(-12px) scale(1.2)}}
@media(prefers-reduced-motion:reduce){.inq-scene *{animation:none!important}}
`;
