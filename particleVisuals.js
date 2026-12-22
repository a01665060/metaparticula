/**
 * Ilustraciones científicas vectoriales (SVG) para cada una de las 65 partículas
 * y 18 categorías taxonómicas de MetaPartícula. Sin dependencias externas.
 */

const W = 240;
const H = 124;

function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapSvg(body, caption, gradId, c1, c2) {
  return `
    <figure class="visual-card">
      <svg class="visual-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(caption)}">
        <defs>
          <radialGradient id="${gradId}" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stop-color="${c1}" stop-opacity="0.28" />
            <stop offset="100%" stop-color="${c2}" stop-opacity="0" />
          </radialGradient>
        </defs>
        <circle cx="120" cy="62" r="56" fill="url(#${gradId})" />
        ${body}
      </svg>
      <figcaption>${esc(caption)}</figcaption>
    </figure>
  `;
}

function wavePath(x0, x1, cy, amp, cycles, samples = 48) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = x0 + (x1 - x0) * t;
    const y = cy - Math.sin(t * Math.PI * 2 * cycles) * amp;
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

function coilPath(x1, y1, x2, y2, loops = 5, amp = 5.5) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const steps = loops * 10;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * loops * Math.PI * 2;
    const sx = x1 + dx * t + ux * Math.sin(angle) * 2.5 + nx * Math.cos(angle) * amp * Math.sin(Math.PI * t + 0.15);
    const sy = y1 + dy * t + uy * Math.sin(angle) * 2.5 + ny * Math.cos(angle) * amp * Math.sin(Math.PI * t + 0.15);
    pts.push(`${i === 0 ? "M" : "L"} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
  }
  return pts.join(" ");
}

function quarkOrb(cx, cy, r, fill, label, stroke = "#ffffff") {
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" fill-opacity="0.92" stroke="${stroke}" stroke-opacity="0.7" stroke-width="1.5" />
    <text x="${cx}" y="${cy + 4.5}" text-anchor="middle" fill="#ffffff" font-size="${r >= 14 ? 13 : 11}" font-weight="700" font-family="ui-monospace, monospace">${esc(label)}</text>
  `;
}

// ---------- Constructores específicos ----------

function renderQuark(cfg) {
  const { sym, r, color, gen, charge, caption } = cfg;
  const rings = Array.from({ length: gen }, (_, i) => {
    const rr = r + 10 + i * 9;
    return `<circle cx="120" cy="60" r="${rr}" fill="none" stroke="${color}" stroke-opacity="${(0.55 - i * 0.14).toFixed(2)}" stroke-width="1.4" stroke-dasharray="${i === 1 ? "4 3" : "none"}" />`;
  }).join("");
  const body = `
    ${rings}
    <circle cx="${120 - r - 12}" cy="60" r="3" fill="#f87171" />
    <circle cx="${120 + r + 12}" cy="60" r="3" fill="#34d399" />
    <circle cx="120" cy="${60 - r - 12}" r="3" fill="#60a5fa" />
    ${quarkOrb(120, 60, r, color, sym)}
    <text x="18" y="24" fill="#94a3b8" font-size="10" font-family="ui-monospace, monospace">Q = ${esc(charge)}</text>
    <text x="222" y="24" text-anchor="end" fill="#94a3b8" font-size="10" font-family="ui-monospace, monospace">Gen. ${gen}</text>
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">carga de color: R / G / B</text>
  `;
  return wrapSvg(body, caption, `q_${sym}`, color, color);
}

function renderChargedLepton(cfg) {
  const { sym, r, color, gen, sign, caption } = cfg;
  const outward = sign > 0;
  const arrows = [0, 60, 120, 180, 240, 300].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const r1 = r + 10;
    const r2 = r + 26;
    const x1 = 120 + Math.cos(rad) * (outward ? r1 : r2);
    const y1 = 62 + Math.sin(rad) * (outward ? r1 : r2);
    const x2 = 120 + Math.cos(rad) * (outward ? r2 : r1);
    const y2 = 62 + Math.sin(rad) * (outward ? r2 : r1);
    const tx = x2 - Math.cos(rad) * (outward ? 4 : -4);
    const ty = y2 - Math.sin(rad) * (outward ? 4 : -4);
    const px = -Math.sin(rad) * 3;
    const py = Math.cos(rad) * 3;
    return `
      <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-opacity="0.7" stroke-width="1.5" />
      <polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${(tx + px).toFixed(1)},${(ty + py).toFixed(1)} ${(tx - px).toFixed(1)},${(ty - py).toFixed(1)}" fill="${color}" fill-opacity="0.8" />
    `;
  }).join("");
  const genRings = Array.from({ length: gen }, (_, i) =>
    `<circle cx="120" cy="62" r="${r + 5 + i * 5}" fill="none" stroke="${color}" stroke-opacity="0.25" stroke-width="1" />`
  ).join("");
  const body = `
    ${genRings}
    ${arrows}
    ${quarkOrb(120, 62, r, color, sym)}
    <text x="18" y="24" fill="#94a3b8" font-size="10" font-family="ui-monospace, monospace">Espín 1/2</text>
    <text x="222" y="24" text-anchor="end" fill="#94a3b8" font-size="10" font-family="ui-monospace, monospace">Gen. ${gen}</text>
  `;
  return wrapSvg(body, caption, `l_${gen}_${sign}`, color, color);
}

function renderNeutrino(cfg) {
  const { sym, color, caption } = cfg;
  const lattice = [48, 84, 120, 156, 192].map((x) =>
    [34, 62, 90].map((y) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#64748b" fill-opacity="0.4" />`).join("")
  ).join("");
  const body = `
    ${lattice}
    <path d="${wavePath(20, 220, 62, 16, 3.5)}" fill="none" stroke="${color}" stroke-opacity="0.3" stroke-width="6" />
    <path d="${wavePath(20, 220, 62, 16, 3.5)}" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="6 4" />
    <circle cx="120" cy="62" r="14" fill="#0f172a" fill-opacity="0.7" stroke="${color}" stroke-width="2" />
    <text x="120" y="66.5" text-anchor="middle" fill="${color}" font-size="12" font-weight="700" font-family="ui-monospace, monospace">${esc(sym)}</text>
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">atraviesa la materia casi sin interactuar</text>
  `;
  return wrapSvg(body, caption, `nu_${sym}`, color, color);
}

function renderBaryon(cfg) {
  const { labels, colors, halo, caption, isAnti = false } = cfg;
  const p = [[120, 36], [94, 80], [146, 80]];
  const body = `
    <circle cx="120" cy="64" r="46" fill="${halo}" fill-opacity="0.1" stroke="${halo}" stroke-opacity="0.55" stroke-width="1.8" stroke-dasharray="${isAnti ? "5 3" : "none"}" />
    <path d="${coilPath(p[0][0], p[0][1], p[1][0], p[1][1], 4, 4.5)}" fill="none" stroke="#94a3b8" stroke-opacity="0.8" stroke-width="1.6" />
    <path d="${coilPath(p[1][0], p[1][1], p[2][0], p[2][1], 4, 4.5)}" fill="none" stroke="#94a3b8" stroke-opacity="0.8" stroke-width="1.6" />
    <path d="${coilPath(p[2][0], p[2][1], p[0][0], p[0][1], 4, 4.5)}" fill="none" stroke="#94a3b8" stroke-opacity="0.8" stroke-width="1.6" />
    ${quarkOrb(p[0][0], p[0][1], 14, colors[0], labels[0])}
    ${quarkOrb(p[1][0], p[1][1], 14, colors[1], labels[1])}
    ${quarkOrb(p[2][0], p[2][1], 14, colors[2], labels[2])}
  `;
  return wrapSvg(body, caption, `bar_${labels.join("")}`, halo, halo);
}

function renderMeson(cfg) {
  const { q1, q2, c1, c2, tubeColor, caption } = cfg;
  const body = `
    <ellipse cx="120" cy="62" rx="74" ry="30" fill="${tubeColor}" fill-opacity="0.09" stroke="${tubeColor}" stroke-opacity="0.45" stroke-width="1.6" />
    <rect x="76" y="54" width="88" height="16" rx="8" fill="${tubeColor}" fill-opacity="0.18" />
    <path d="${coilPath(76, 62, 164, 62, 5, 6)}" fill="none" stroke="${tubeColor}" stroke-width="2" />
    ${quarkOrb(72, 62, 17, c1, q1)}
    ${quarkOrb(168, 62, 17, c2, q2)}
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">tubo de flujo gluónico (q + q̄)</text>
  `;
  return wrapSvg(body, caption, `mes_${q1}_${q2}`, tubeColor, tubeColor);
}

function renderNucleus(cfg) {
  const { items, caption } = cfg;
  const body = `
    <circle cx="120" cy="62" r="46" fill="#38bdf8" fill-opacity="0.07" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="4 3" />
    ${items.map((it) => quarkOrb(it.x, it.y, 16, it.p ? "#ef4444" : "#64748b", it.p ? "p⁺" : "n⁰")).join("")}
  `;
  return wrapSvg(body, caption, `nuc_${items.length}_${items[0].x}`, "#ef4444", "#38bdf8");
}

function renderExoticAtom(cfg) {
  const { center, centerColor, orbit, orbitColor, caption } = cfg;
  const body = `
    <ellipse cx="120" cy="62" rx="76" ry="26" fill="none" stroke="${orbitColor}" stroke-opacity="0.6" stroke-width="1.6" transform="rotate(-14 120 62)" />
    <ellipse cx="120" cy="62" rx="76" ry="26" fill="none" stroke="${centerColor}" stroke-opacity="0.28" stroke-width="1.2" transform="rotate(14 120 62)" />
    ${quarkOrb(120, 62, 16, centerColor, center)}
    ${quarkOrb(184, 48, 12, orbitColor, orbit)}
  `;
  return wrapSvg(body, caption, `ea_${center}_${orbit}`, orbitColor, centerColor);
}

const SPECIFIC_RENDERERS = {
  // Quarks
  quark_up: () => renderQuark({ sym: "u", r: 14, color: "#ef4444", gen: 1, charge: "+2/3", caption: "Quark Up — el más ligero (1.ª gen.)" }),
  quark_down: () => renderQuark({ sym: "d", r: 15, color: "#3b82f6", gen: 1, charge: "-1/3", caption: "Quark Down — par ligero del up (1.ª gen.)" }),
  quark_charm: () => renderQuark({ sym: "c", r: 19, color: "#f59e0b", gen: 2, charge: "+2/3", caption: "Quark Charm — 2.ª generación (~1.27 GeV)" }),
  quark_strange: () => renderQuark({ sym: "s", r: 17, color: "#10b981", gen: 2, charge: "-1/3", caption: "Quark Strange — porta extrañeza (2.ª gen.)" }),
  quark_top: () => renderQuark({ sym: "t", r: 26, color: "#ec4899", gen: 3, charge: "+2/3", caption: "Quark Top — la elemental más masiva (~173 GeV)" }),
  quark_bottom: () => renderQuark({ sym: "b", r: 22, color: "#8b5cf6", gen: 3, charge: "-1/3", caption: "Quark Bottom — clave en violación CP (3.ª gen.)" }),

  // Leptones cargados
  electron: () => renderChargedLepton({ sym: "e⁻", r: 15, color: "#38bdf8", gen: 1, sign: -1, caption: "Electrón — campo eléctrico hacia adentro" }),
  muon: () => renderChargedLepton({ sym: "μ⁻", r: 18, color: "#6366f1", gen: 2, sign: -1, caption: "Muón — hermano pesado del electrón (2.ª gen.)" }),
  tau: () => renderChargedLepton({ sym: "τ⁻", r: 21, color: "#a855f7", gen: 3, sign: -1, caption: "Tau — el leptón más masivo (3.ª gen.)" }),
  positron: () => renderChargedLepton({ sym: "e⁺", r: 15, color: "#34d399", gen: 1, sign: 1, caption: "Positrón — antipartícula de carga positiva" }),

  // Neutrinos
  neutrino_electronico: () => renderNeutrino({ sym: "νₑ", color: "#38bdf8", caption: "Neutrino Electrónico — fusión solar y beta" }),
  neutrino_muonico: () => renderNeutrino({ sym: "νμ", color: "#818cf8", caption: "Neutrino Muónico — producido por piones" }),
  neutrino_tauonico: () => renderNeutrino({ sym: "ντ", color: "#c084fc", caption: "Neutrino Tauónico — último fermión observado" }),

  // Bosones
  foton: () => wrapSvg(`
    <path d="${wavePath(22, 218, 62, 22, 4)}" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" />
    <path d="${wavePath(22, 218, 62, 10, 4)}" fill="none" stroke="#fef08a" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="4 4" />
    <polygon points="222,62 212,56 212,68" fill="#fbbf24" />
    <text x="120" y="24" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700" font-family="ui-monospace, monospace">γ · c = 299 792 km/s</text>
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">onda electromagnética cuantizada</text>
  `, "Fotón — mediador de la fuerza electromagnética", "g_foton", "#fbbf24", "#fbbf24"),

  gluon: () => wrapSvg(`
    <path d="${coilPath(28, 62, 212, 62, 8, 15)}" fill="none" stroke="#ef4444" stroke-opacity="0.65" stroke-width="4" />
    <path d="${coilPath(28, 62, 212, 62, 8, 15)}" fill="none" stroke="#34d399" stroke-opacity="0.7" stroke-width="2" />
    <text x="120" y="24" text-anchor="middle" fill="#fca5a5" font-size="11" font-weight="700" font-family="ui-monospace, monospace">g · fuerza nuclear fuerte</text>
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">porta carga de color y anticolor</text>
  `, "Gluón — el pegamento de la cromodinámica cuántica", "g_gluon", "#ef4444", "#34d399"),

  boson_w: () => wrapSvg(`
    <line x1="28" y1="90" x2="96" y2="62" stroke="#94a3b8" stroke-width="2.5" />
    <line x1="96" y1="62" x2="28" y2="34" stroke="#38bdf8" stroke-width="2.5" />
    <path d="${wavePath(96, 178, 62, 7, 3)}" fill="none" stroke="#f59e0b" stroke-width="2.8" stroke-dasharray="5 3" />
    <circle cx="96" cy="62" r="5" fill="#f59e0b" />
    <line x1="178" y1="62" x2="216" y2="36" stroke="#34d399" stroke-width="2" />
    <line x1="178" y1="62" x2="216" y2="88" stroke="#94a3b8" stroke-width="2" />
    <text x="26" y="103" fill="#cbd5e1" font-size="10" font-family="ui-monospace, monospace">d</text>
    <text x="26" y="28" fill="#7dd3fc" font-size="10" font-family="ui-monospace, monospace">u</text>
    <text x="137" y="45" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700" font-family="ui-monospace, monospace">W±</text>
    <text x="218" y="32" text-anchor="end" fill="#6ee7b7" font-size="10" font-family="ui-monospace, monospace">e⁻</text>
    <text x="218" y="99" text-anchor="end" fill="#cbd5e1" font-size="10" font-family="ui-monospace, monospace">ν̄ₑ</text>
  `, "Bosón W± — desintegración beta y cambio de sabor", "g_w", "#f59e0b", "#38bdf8"),

  boson_z: () => wrapSvg(`
    <line x1="28" y1="30" x2="88" y2="62" stroke="#38bdf8" stroke-width="2.4" />
    <line x1="88" y1="62" x2="28" y2="94" stroke="#38bdf8" stroke-width="2.4" />
    <path d="${wavePath(88, 152, 62, 7, 2.5)}" fill="none" stroke="#a78bfa" stroke-width="3" />
    <line x1="152" y1="62" x2="212" y2="30" stroke="#94a3b8" stroke-width="2.4" />
    <line x1="152" y1="62" x2="212" y2="94" stroke="#94a3b8" stroke-width="2.4" />
    <circle cx="88" cy="62" r="4.5" fill="#a78bfa" />
    <circle cx="152" cy="62" r="4.5" fill="#a78bfa" />
    <text x="120" y="44" text-anchor="middle" fill="#ddd6fe" font-size="12" font-weight="700" font-family="ui-monospace, monospace">Z⁰</text>
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">corriente neutra débil</text>
  `, "Bosón Z⁰ — mediador neutro de la fuerza débil", "g_z", "#a78bfa", "#38bdf8"),

  boson_higgs: () => wrapSvg(`
    <path d="M 32 28 Q 50 96 76 92 Q 96 88 120 56 Q 144 88 164 92 Q 190 96 208 28" fill="none" stroke="#34d399" stroke-width="2.8" />
    <line x1="24" y1="96" x2="216" y2="96" stroke="#475569" stroke-width="1" stroke-dasharray="3 3" />
    <circle cx="164" cy="82" r="10" fill="#fbbf24" stroke="#ffffff" stroke-width="1.5" />
    <text x="164" y="85.5" text-anchor="middle" fill="#0f172a" font-size="9" font-weight="800" font-family="ui-monospace, monospace">H⁰</text>
    <text x="120" y="24" text-anchor="middle" fill="#6ee7b7" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">Potencial de Higgs V(φ)</text>
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">espín 0 · otorga masa elemental</text>
  `, "Bosón de Higgs — potencial de 'sombrero mexicano'", "g_higgs", "#fbbf24", "#34d399"),

  // Bariones
  proton: () => renderBaryon({ labels: ["u", "u", "d"], colors: ["#ef4444", "#22c55e", "#3b82f6"], halo: "#f87171", caption: "Protón — dos quarks up y uno down (uud)" }),
  neutron: () => renderBaryon({ labels: ["u", "d", "d"], colors: ["#ef4444", "#22c55e", "#3b82f6"], halo: "#94a3b8", caption: "Neutrón — un quark up y dos down (udd)" }),
  antiproton: () => renderBaryon({ labels: ["ū", "ū", "d̄"], colors: ["#06b6d4", "#d946ef", "#eab308"], halo: "#38bdf8", isAnti: true, caption: "Antiprotón — antimateria del protón (ūūd̄)" }),
  particula_lambda: () => renderBaryon({ labels: ["u", "d", "s"], colors: ["#ef4444", "#3b82f6", "#10b981"], halo: "#10b981", caption: "Partícula Lambda — hiperón neutro (uds)" }),
  particula_omega: () => renderBaryon({ labels: ["s", "s", "s"], colors: ["#10b981", "#059669", "#14b8a6"], halo: "#14b8a6", caption: "Partícula Omega — tres quarks strange (sss)" }),
  particula_delta: () => renderBaryon({ labels: ["u", "u", "u"], colors: ["#ef4444", "#22c55e", "#3b82f6"], halo: "#f97316", caption: "Barión Delta — estado resonante Δ⁺⁺ (uuu)" }),
  particula_sigma: () => renderBaryon({ labels: ["u", "u", "s"], colors: ["#ef4444", "#22c55e", "#10b981"], halo: "#22c55e", caption: "Barión Sigma — hiperón con un quark strange" }),
  particula_xi: () => renderBaryon({ labels: ["u", "s", "s"], colors: ["#ef4444", "#10b981", "#06b6d4"], halo: "#06b6d4", caption: "Barión Xi — 'cascada' con dos quarks strange" }),

  // Mesones
  pion: () => renderMeson({ q1: "u", q2: "d̄", c1: "#ef4444", c2: "#3b82f6", tubeColor: "#f59e0b", caption: "Pión — el mesón más ligero (mediador nuclear)" }),
  kaon: () => renderMeson({ q1: "u", q2: "s̄", c1: "#ef4444", c2: "#10b981", tubeColor: "#10b981", caption: "Kaón — contiene un quark o antiquark strange" }),
  meson_j_psi: () => renderMeson({ q1: "c", q2: "c̄", c1: "#f59e0b", c2: "#ea580c", tubeColor: "#fbbf24", caption: "Mesón J/ψ — charmonio (par charm–anticharm)" }),
  meson_eta: () => renderMeson({ q1: "q", q2: "q̄", c1: "#a855f7", c2: "#6366f1", tubeColor: "#a855f7", caption: "Mesón Eta — superposición de uū, dd̄ y ss̄" }),
  meson_b: () => renderMeson({ q1: "u", q2: "b̄", c1: "#ef4444", c2: "#8b5cf6", tubeColor: "#8b5cf6", caption: "Mesón B — contiene un quark/antiquark bottom" }),
  meson_upsilon: () => renderMeson({ q1: "b", q2: "b̄", c1: "#8b5cf6", c2: "#6d28d9", tubeColor: "#a78bfa", caption: "Mesón Upsilon — bottomonio (b + b̄)" }),
  meson_d: () => renderMeson({ q1: "c", q2: "d̄", c1: "#f59e0b", c2: "#3b82f6", tubeColor: "#38bdf8", caption: "Mesón D — mesón más ligero con quark charm" }),
  meson_rho: () => renderMeson({ q1: "u", q2: "d̄", c1: "#ef4444", c2: "#f43f5e", tubeColor: "#fb7185", caption: "Mesón Rho — mesón vectorial de vida ultracorta" }),

  // Hadrones exóticos
  tetraquark: () => wrapSvg(`
    <rect x="52" y="20" width="136" height="84" rx="40" fill="#ec4899" fill-opacity="0.09" stroke="#ec4899" stroke-opacity="0.55" stroke-width="1.8" />
    <path d="${coilPath(88, 42, 152, 42, 3, 4)}" fill="none" stroke="#94a3b8" stroke-width="1.5" />
    <path d="${coilPath(88, 82, 152, 82, 3, 4)}" fill="none" stroke="#94a3b8" stroke-width="1.5" />
    <path d="${coilPath(88, 42, 88, 82, 3, 4)}" fill="none" stroke="#94a3b8" stroke-width="1.5" />
    <path d="${coilPath(152, 42, 152, 82, 3, 4)}" fill="none" stroke="#94a3b8" stroke-width="1.5" />
    ${quarkOrb(88, 42, 13, "#f59e0b", "c")}
    ${quarkOrb(152, 42, 13, "#ea580c", "c̄")}
    ${quarkOrb(88, 82, 13, "#ef4444", "u")}
    ${quarkOrb(152, 82, 13, "#3b82f6", "d̄")}
  `, "Tetraquark — estado ligado de 4 quarks", "g_tetra", "#ec4899", "#f59e0b"),

  pentaquark: () => wrapSvg(`
    <circle cx="120" cy="62" r="46" fill="#f97316" fill-opacity="0.09" stroke="#f97316" stroke-opacity="0.55" stroke-width="1.8" />
    <polygon points="120,28 156,54 142,92 98,92 84,54" fill="none" stroke="#94a3b8" stroke-opacity="0.7" stroke-width="1.5" />
    ${quarkOrb(120, 28, 12, "#ef4444", "u")}
    ${quarkOrb(156, 54, 12, "#22c55e", "u")}
    ${quarkOrb(142, 92, 12, "#3b82f6", "d")}
    ${quarkOrb(98, 92, 12, "#f59e0b", "c")}
    ${quarkOrb(84, 54, 12, "#ea580c", "c̄")}
  `, "Pentaquark — estado ligado de 5 quarks", "g_penta", "#f97316", "#ef4444"),

  // Núcleos y Átomos Exóticos
  particula_alfa: () => renderNucleus({
    items: [{ x: 105, y: 47, p: true }, { x: 135, y: 47, p: false }, { x: 105, y: 77, p: false }, { x: 135, y: 77, p: true }],
    caption: "Partícula Alfa — núcleo de Helio-4 (2p⁺ + 2n⁰)",
  }),
  deuteron: () => renderNucleus({
    items: [{ x: 104, y: 62, p: true }, { x: 136, y: 62, p: false }],
    caption: "Deuterón — un protón unido a un neutrón",
  }),
  triton: () => renderNucleus({
    items: [{ x: 120, y: 45, p: true }, { x: 102, y: 76, p: false }, { x: 138, y: 76, p: false }],
    caption: "Tritón — núcleo de tritio (1p⁺ + 2n⁰)",
  }),
  helion: () => renderNucleus({
    items: [{ x: 102, y: 74, p: true }, { x: 138, y: 74, p: true }, { x: 120, y: 44, p: false }],
    caption: "Helión — núcleo de Helio-3 (2p⁺ + 1n⁰)",
  }),
  positronio: () => wrapSvg(`
    <circle cx="120" cy="62" r="36" fill="none" stroke="#94a3b8" stroke-opacity="0.5" stroke-width="1.5" stroke-dasharray="5 3" />
    ${quarkOrb(84, 62, 15, "#38bdf8", "e⁻")}
    ${quarkOrb(156, 62, 15, "#34d399", "e⁺")}
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">orbitan un centro común sin núcleo</text>
  `, "Positronio — átomo efímero de electrón y positrón", "g_ps", "#38bdf8", "#34d399"),
  muonio: () => renderExoticAtom({ center: "μ⁺", centerColor: "#6366f1", orbit: "e⁻", orbitColor: "#38bdf8", caption: "Muonio — antimuón orbitado por un electrón" }),
  antihidrogeno: () => renderExoticAtom({ center: "p̄", centerColor: "#06b6d4", orbit: "e⁺", orbitColor: "#34d399", caption: "Antihidrógeno — átomo simple de antimateria" }),
  pionio: () => wrapSvg(`
    <circle cx="120" cy="62" r="36" fill="none" stroke="#fbbf24" stroke-opacity="0.5" stroke-width="1.5" stroke-dasharray="5 3" />
    ${quarkOrb(84, 62, 15, "#f59e0b", "π⁺")}
    ${quarkOrb(156, 62, 15, "#ec4899", "π⁻")}
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">átomo exótico de dos piones opuestos</text>
  `, "Pionio — sistema ligado π⁺π⁻", "g_pi", "#f59e0b", "#ec4899"),

  // Cuasipartículas
  fonon: () => wrapSvg(`
    <path d="${wavePath(24, 216, 62, 16, 2)}" fill="none" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 3" />
    ${Array.from({ length: 7 }, (_, i) => {
      const x = 36 + i * 28;
      const y = 62 - Math.sin((i / 6) * Math.PI * 2 * 2) * 16;
      return `<circle cx="${x}" cy="${y.toFixed(1)}" r="7.5" fill="#38bdf8" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.2" />`;
    }).join("")}
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">vibración colectiva en una red cristalina</text>
  `, "Fonón — cuanto de sonido en un cristal", "g_fon", "#38bdf8", "#38bdf8"),

  exciton: () => wrapSvg(`
    <ellipse cx="120" cy="62" rx="64" ry="26" fill="#34d399" fill-opacity="0.08" stroke="#34d399" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="5 3" />
    ${quarkOrb(84, 62, 14, "#38bdf8", "e⁻")}
    ${quarkOrb(156, 62, 14, "#0f172a", "h⁺", "#fbbf24")}
    <text x="120" y="110" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">par ligado electrón–hueco</text>
  `, "Excitón — transporta energía sin carga neta", "g_exc", "#38bdf8", "#fbbf24"),

  plasmon: () => wrapSvg(`
    <rect x="26" y="34" width="188" height="56" rx="10" fill="#fbbf24" fill-opacity="0.08" stroke="#fbbf24" stroke-opacity="0.4" stroke-width="1.5" />
    <path d="${wavePath(32, 208, 62, 12, 3)}" fill="none" stroke="#fbbf24" stroke-width="2.4" />
    ${[46, 78, 110, 142, 174, 198].map((x, i) => `<circle cx="${x}" cy="${62 + (i % 2 === 0 ? -12 : 12)}" r="4.5" fill="#38bdf8" />`).join("")}
    <text x="120" y="110" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">oscilación del gas de electrones libres</text>
  `, "Plasmón — vibración colectiva de plasma electrónico", "g_pla", "#fbbf24", "#38bdf8"),

  magnon: () => wrapSvg(`
    <line x1="28" y1="84" x2="212" y2="84" stroke="#475569" stroke-width="1.5" />
    ${Array.from({ length: 7 }, (_, i) => {
      const x = 38 + i * 27;
      const tilt = Math.sin((i / 6) * Math.PI * 2) * 14;
      return `
        <line x1="${x}" y1="84" x2="${(x + tilt).toFixed(1)}" y2="38" stroke="#f43f5e" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="${(x + tilt).toFixed(1)}" cy="38" r="3.5" fill="#fb7185" />
      `;
    }).join("")}
    <path d="${wavePath(38, 200, 38, 5, 1)}" fill="none" stroke="#fda4af" stroke-opacity="0.6" stroke-width="1.5" stroke-dasharray="3 3" />
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">onda de espín en un material magnético</text>
  `, "Magnón — excitación colectiva de espines", "g_mag", "#f43f5e", "#f43f5e"),

  hueco_electron: () => wrapSvg(`
    <line x1="30" y1="32" x2="210" y2="32" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2" />
    <line x1="30" y1="84" x2="210" y2="84" stroke="#64748b" stroke-width="2" />
    <text x="34" y="25" fill="#7dd3fc" font-size="9" font-family="ui-monospace, monospace">banda de conducción</text>
    <text x="34" y="102" fill="#94a3b8" font-size="9" font-family="ui-monospace, monospace">banda de valencia</text>
    ${[62, 92, 148, 178].map((x) => `<circle cx="${x}" cy="84" r="7.5" fill="#38bdf8" />`).join("")}
    <circle cx="120" cy="84" r="9" fill="#0f172a" stroke="#fbbf24" stroke-width="2" stroke-dasharray="3 2" />
    <text x="120" y="87.5" text-anchor="middle" fill="#fbbf24" font-size="9" font-weight="700" font-family="ui-monospace, monospace">h⁺</text>
    <path d="M 120 72 L 120 42" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 2" />
    <circle cx="120" cy="32" r="6.5" fill="#38bdf8" />
  `, "Hueco de Electrón — ausencia con carga efectiva +1", "g_hue", "#fbbf24", "#38bdf8"),

  polaron: () => wrapSvg(`
    <circle cx="120" cy="62" r="34" fill="#a855f7" fill-opacity="0.14" stroke="#a855f7" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="4 3" />
    ${[0, 60, 120, 180, 240, 300].map((d) => {
      const a = (d * Math.PI) / 180;
      return `<circle cx="${(120 + Math.cos(a) * 32).toFixed(1)}" cy="${(62 + Math.sin(a) * 32).toFixed(1)}" r="4.5" fill="#94a3b8" />`;
    }).join("")}
    ${quarkOrb(120, 62, 13, "#38bdf8", "e⁻")}
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">electrón + nube de distorsión de red</text>
  `, "Polarón — electrón arrastrando fonones locales", "g_pol", "#a855f7", "#38bdf8"),

  par_cooper: () => wrapSvg(`
    <path d="${wavePath(76, 164, 62, 8, 3)}" fill="none" stroke="#34d399" stroke-width="2.4" />
    ${quarkOrb(72, 62, 15, "#38bdf8", "e⁻")}
    ${quarkOrb(168, 62, 15, "#38bdf8", "e⁻")}
    <text x="72" y="39" text-anchor="middle" fill="#6ee7b7" font-size="11" font-weight="700">↑</text>
    <text x="168" y="39" text-anchor="middle" fill="#6ee7b7" font-size="11" font-weight="700">↓</text>
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">acoplados vía fonón (superconductividad)</text>
  `, "Par de Cooper — base de la superconductividad BCS", "g_coo", "#34d399", "#38bdf8"),

  anyon: () => wrapSvg(`
    <path d="M 38 36 C 85 36, 95 88, 120 88 C 145 88, 155 36, 202 36" fill="none" stroke="#ec4899" stroke-width="3" stroke-linecap="round" />
    <path d="M 38 88 C 85 88, 95 36, 120 36 C 145 36, 155 88, 202 88" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" />
    <circle cx="120" cy="36" r="5" fill="#38bdf8" />
    <circle cx="120" cy="88" r="5" fill="#ec4899" />
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">trenzado topológico en 2 dimensiones</text>
  `, "Anyón — estadística fraccionaria en sistemas 2D", "g_any", "#ec4899", "#38bdf8"),

  roton: () => wrapSvg(`
    <ellipse cx="120" cy="60" rx="52" ry="22" fill="none" stroke="#06b6d4" stroke-width="4" stroke-opacity="0.85" />
    <ellipse cx="120" cy="60" rx="34" ry="13" fill="none" stroke="#67e8f9" stroke-width="2" stroke-dasharray="6 4" />
    <path d="M 70 46 Q 90 22 120 28" fill="none" stroke="#38bdf8" stroke-width="1.8" />
    <path d="M 170 74 Q 150 98 120 92" fill="none" stroke="#38bdf8" stroke-width="1.8" />
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">vórtice elemental en He-4 superfluido</text>
  `, "Rotón — excitación del helio superfluido", "g_rot", "#06b6d4", "#38bdf8"),

  polariton: () => wrapSvg(`
    <path d="${wavePath(26, 118, 62, 16, 2.5)}" fill="none" stroke="#fbbf24" stroke-width="2.8" />
    <ellipse cx="164" cy="62" rx="44" ry="22" fill="#38bdf8" fill-opacity="0.12" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3" />
    ${quarkOrb(142, 62, 11, "#38bdf8", "e⁻")}
    ${quarkOrb(186, 62, 11, "#0f172a", "h⁺", "#fbbf24")}
    <text x="120" y="110" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">híbrido cuántico luz (γ) + materia (X)</text>
  `, "Polaritón — acoplamiento fuerte fotón–excitón", "g_ptn", "#fbbf24", "#38bdf8"),

  // Hipotéticas
  graviton: () => wrapSvg(`
    ${[34, 54, 74, 94].map((y, i) => `<path d="M 24 ${y} Q 120 ${y + (i - 1) * 9 + 12} 216 ${y}" fill="none" stroke="#60a5fa" stroke-opacity="0.45" stroke-width="1.3" />`).join("")}
    ${[48, 84, 120, 156, 192].map((x) => `<path d="M ${x} 24 Q ${120 + (x - 120) * 0.65} 62 ${x} 100" fill="none" stroke="#60a5fa" stroke-opacity="0.45" stroke-width="1.3" />`).join("")}
    ${quarkOrb(120, 62, 15, "#6366f1", "G")}
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">bosón hipotético de espín 2 (gravedad)</text>
  `, "Gravitón — cuanto teórico del espacio-tiempo", "g_grav", "#6366f1", "#38bdf8"),

  taquion: () => wrapSvg(`
    <polygon points="120,62 66,18 174,18" fill="#38bdf8" fill-opacity="0.1" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1.4" />
    <polygon points="120,62 66,106 174,106" fill="#38bdf8" fill-opacity="0.06" stroke="#38bdf8" stroke-opacity="0.3" stroke-width="1.2" />
    <line x1="28" y1="74" x2="212" y2="50" stroke="#f43f5e" stroke-width="2.6" stroke-dasharray="5 3" />
    <circle cx="120" cy="62" r="5" fill="#f43f5e" />
    <text x="184" y="42" fill="#fda4af" font-size="10" font-weight="700" font-family="ui-monospace, monospace">v &gt; c</text>
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">fuera del cono de luz relativista</text>
  `, "Taquión — masa imaginaria hipotética (v > c)", "g_taq", "#f43f5e", "#38bdf8"),

  axion: () => wrapSvg(`
    <circle cx="120" cy="62" r="40" fill="#8b5cf6" fill-opacity="0.1" stroke="#8b5cf6" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="5 4" />
    <path d="${wavePath(26, 118, 62, 10, 3)}" fill="none" stroke="#a78bfa" stroke-width="2.4" stroke-dasharray="4 3" />
    <path d="${wavePath(122, 214, 62, 14, 3)}" fill="none" stroke="#fbbf24" stroke-width="2.4" />
    <circle cx="120" cy="62" r="10" fill="#8b5cf6" stroke="#ffffff" stroke-width="1.2" />
    <text x="120" y="65.5" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700" font-family="ui-monospace, monospace">a</text>
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">candidato ligero a materia oscura</text>
  `, "Axión — posible conversión a fotón en campo B", "g_axi", "#8b5cf6", "#fbbf24"),

  monopolo_magnetico: () => wrapSvg(`
    ${[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((d) => {
      const a = (d * Math.PI) / 180;
      const x1 = 120 + Math.cos(a) * 18;
      const y1 = 62 + Math.sin(a) * 18;
      const x2 = 120 + Math.cos(a) * 44;
      const y2 = 62 + Math.sin(a) * 44;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#ef4444" stroke-opacity="0.75" stroke-width="1.8" />`;
    }).join("")}
    ${quarkOrb(120, 62, 16, "#ef4444", "N")}
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">polo magnético aislado (sin polo sur)</text>
  `, "Monopolo Magnético — carga magnética puntual", "g_mon", "#ef4444", "#ef4444"),

  neutrino_esteril: () => wrapSvg(`
    <path d="${wavePath(26, 214, 62, 18, 3)}" fill="none" stroke="#94a3b8" stroke-opacity="0.4" stroke-width="2.5" stroke-dasharray="3 6" />
    <circle cx="120" cy="62" r="18" fill="none" stroke="#cbd5e1" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 4" />
    <text x="120" y="66.5" text-anchor="middle" fill="#cbd5e1" font-size="12" font-weight="700" font-family="ui-monospace, monospace">νₛ</text>
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">sin interacción débil · solo gravedad</text>
  `, "Neutrino Estéril — invisible incluso a la fuerza débil", "g_nues", "#94a3b8", "#64748b"),

  neutralino: () => wrapSvg(`
    <line x1="120" y1="22" x2="120" y2="100" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 3" />
    ${quarkOrb(76, 62, 16, "#64748b", "γ/Z")}
    ${quarkOrb(164, 62, 16, "#a855f7", "χ⁰")}
    <text x="76" y="34" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="ui-monospace, monospace">SM</text>
    <text x="164" y="34" text-anchor="middle" fill="#d8b4fe" font-size="9" font-family="ui-monospace, monospace">SUSY</text>
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">supercompañero WIMP (materia oscura)</text>
  `, "Neutralino — mezcla supersimétrica neutra", "g_neu", "#a855f7", "#64748b"),

  gravitino: () => wrapSvg(`
    <line x1="120" y1="22" x2="120" y2="100" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 3" />
    ${quarkOrb(76, 62, 16, "#38bdf8", "G")}
    ${quarkOrb(164, 62, 16, "#818cf8", "G̃")}
    <text x="76" y="34" text-anchor="middle" fill="#7dd3fc" font-size="9" font-family="ui-monospace, monospace">espín 2</text>
    <text x="164" y="34" text-anchor="middle" fill="#c7d2fe" font-size="9" font-family="ui-monospace, monospace">espín 3/2</text>
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">pareja supersimétrica del gravitón</text>
  `, "Gravitino — predicho por la supergravedad", "g_gravitino", "#818cf8", "#38bdf8"),

  preon: () => wrapSvg(`
    <circle cx="120" cy="62" r="38" fill="none" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1.8" stroke-dasharray="5 3" />
    <circle cx="120" cy="45" r="9" fill="#f43f5e" />
    <circle cx="104" cy="73" r="9" fill="#fbbf24" />
    <circle cx="136" cy="73" r="9" fill="#34d399" />
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">hipotética subestructura de q y l</text>
  `, "Preón — subconstituyente teórico de quarks/leptones", "g_pre", "#f43f5e", "#fbbf24"),

  selectron: () => wrapSvg(`
    <line x1="120" y1="22" x2="120" y2="100" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 3" />
    ${quarkOrb(76, 62, 15, "#38bdf8", "e⁻")}
    ${quarkOrb(164, 62, 15, "#06b6d4", "ẽ")}
    <text x="76" y="34" text-anchor="middle" fill="#7dd3fc" font-size="9" font-family="ui-monospace, monospace">espín 1/2</text>
    <text x="164" y="34" text-anchor="middle" fill="#67e8f9" font-size="9" font-family="ui-monospace, monospace">espín 0</text>
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">supercompañero bosónico del electrón</text>
  `, "Selectrón — sfermión de carga −1", "g_sel", "#06b6d4", "#38bdf8"),

  inflaton: () => wrapSvg(`
    <path d="M 30 92 Q 70 90 96 68 T 208 24" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" />
    <circle cx="96" cy="68" r="7" fill="#fbbf24" stroke="#ffffff" stroke-width="1.2" />
    <line x1="30" y1="96" x2="210" y2="96" stroke="#475569" stroke-width="1.2" />
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">expansión exponencial del universo</text>
  `, "Inflatón — campo escalar de la inflación cósmica", "g_inf", "#f59e0b", "#fbbf24"),

  glueball: () => wrapSvg(`
    <circle cx="120" cy="62" r="28" fill="none" stroke="#ef4444" stroke-opacity="0.35" stroke-width="8" />
    <path d="${coilPath(120, 32, 148, 78, 4, 4)}" fill="none" stroke="#34d399" stroke-width="2" />
    <path d="${coilPath(148, 78, 92, 78, 4, 4)}" fill="none" stroke="#38bdf8" stroke-width="2" />
    <path d="${coilPath(92, 78, 120, 32, 4, 4)}" fill="none" stroke="#fbbf24" stroke-width="2" />
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">puros gluones unidos (0 quarks)</text>
  `, "Bola de Gluones — estado ligado exclusivo de gluones", "g_gb", "#34d399", "#fbbf24"),

  // 15 nuevas partículas (catálogo ampliado a 80 hojas)
  antineutron: () => renderBaryon({ labels: ["ū", "d̄", "d̄"], colors: ["#06b6d4", "#d946ef", "#eab308"], halo: "#94a3b8", isAnti: true, caption: "Antineutrón — antimateria del neutrón (ūd̄d̄)" }),
  lambda_c: () => renderBaryon({ labels: ["u", "d", "c"], colors: ["#ef4444", "#3b82f6", "#f59e0b"], halo: "#f59e0b", caption: "Barión Lambda Encantado — (udc)" }),
  meson_phi: () => renderMeson({ q1: "s", q2: "s̄", c1: "#10b981", c2: "#0d9488", tubeColor: "#14b8a6", caption: "Mesón Phi — strangeonio (s + s̄)" }),
  meson_omega: () => renderMeson({ q1: "q", q2: "q̄", c1: "#ef4444", c2: "#3b82f6", tubeColor: "#60a5fa", caption: "Mesón Omega — vectorial neutro (uū+dd̄)/√2" }),

  skyrmion: () => wrapSvg(`
    <circle cx="120" cy="62" r="42" fill="#06b6d4" fill-opacity="0.1" stroke="#06b6d4" stroke-opacity="0.5" stroke-width="1.6" />
    <circle cx="120" cy="62" r="24" fill="none" stroke="#38bdf8" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="6 4" />
    <path d="M 120 24 A 38 38 0 0 1 158 62" fill="none" stroke="#22d3ee" stroke-width="2.2" />
    <path d="M 158 62 A 38 38 0 0 1 120 100" fill="none" stroke="#38bdf8" stroke-width="2.2" />
    <path d="M 120 100 A 38 38 0 0 1 82 62" fill="none" stroke="#0284c7" stroke-width="2.2" />
    <path d="M 82 62 A 38 38 0 0 1 120 24" fill="none" stroke="#22d3ee" stroke-width="2.2" />
    <circle cx="120" cy="62" r="8" fill="#f43f5e" />
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">remolino magnético topológico</text>
  `, "Skyrmión — textura estable de espines", "g_sky", "#06b6d4", "#f43f5e"),

  fermion_majorana: () => wrapSvg(`
    <rect x="52" y="54" width="136" height="16" rx="8" fill="#334155" stroke="#38bdf8" stroke-opacity="0.55" stroke-width="1.4" />
    ${quarkOrb(52, 62, 16, "#a855f7", "γM")}
    ${quarkOrb(188, 62, 16, "#a855f7", "γM")}
    <text x="120" y="42" text-anchor="middle" fill="#d8b4fe" font-size="11" font-weight="700" font-family="ui-monospace, monospace">γ = γ† (propia antipartícula)</text>
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">modos cero en superconductor topológico</text>
  `, "Fermión de Majorana — modo topológico", "g_maj", "#a855f7", "#38bdf8"),

  fermion_weyl: () => wrapSvg(`
    <polygon points="80,22 160,22 120,62" fill="#38bdf8" fill-opacity="0.18" stroke="#38bdf8" stroke-width="1.6" />
    <polygon points="80,102 160,102 120,62" fill="#ec4899" fill-opacity="0.18" stroke="#ec4899" stroke-width="1.6" />
    <circle cx="120" cy="62" r="5" fill="#fbbf24" />
    <line x1="168" y1="36" x2="196" y2="36" stroke="#34d399" stroke-width="2.2" />
    <polygon points="200,36 192,31 192,41" fill="#34d399" />
    <text x="120" y="115" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">cono de Weyl · fermión quiral sin masa</text>
  `, "Fermión de Weyl — cruce lineal de bandas", "g_weyl", "#38bdf8", "#ec4899"),

  trion: () => wrapSvg(`
    <circle cx="120" cy="62" r="42" fill="#f59e0b" fill-opacity="0.09" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="5 3" />
    <polygon points="120,34 90,82 150,82" fill="none" stroke="#94a3b8" stroke-width="1.5" />
    ${quarkOrb(120, 34, 13, "#0f172a", "h⁺", "#fbbf24")}
    ${quarkOrb(90, 82, 13, "#38bdf8", "e⁻")}
    ${quarkOrb(150, 82, 13, "#38bdf8", "e⁻")}
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">excitón cargado (2e⁻ + h⁺ o e⁻ + 2h⁺)</text>
  `, "Trión — complejo ligado de 3 portadores", "g_tri", "#fbbf24", "#38bdf8"),

  biexciton: () => wrapSvg(`
    <rect x="64" y="28" width="112" height="68" rx="34" fill="#34d399" fill-opacity="0.09" stroke="#34d399" stroke-opacity="0.5" stroke-width="1.5" stroke-dasharray="5 3" />
    ${quarkOrb(92, 48, 12, "#38bdf8", "e⁻")}
    ${quarkOrb(148, 48, 12, "#0f172a", "h⁺", "#fbbf24")}
    ${quarkOrb(92, 78, 12, "#0f172a", "h⁺", "#fbbf24")}
    ${quarkOrb(148, 78, 12, "#38bdf8", "e⁻")}
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">molécula de dos excitones ligados</text>
  `, "Biexcitón — estado ligado XX (2e⁻ + 2h⁺)", "g_biex", "#34d399", "#fbbf24"),

  boson_x: () => wrapSvg(`
    <line x1="28" y1="30" x2="88" y2="62" stroke="#ef4444" stroke-width="2.4" />
    <line x1="88" y1="62" x2="28" y2="94" stroke="#3b82f6" stroke-width="2.4" />
    <path d="${wavePath(88, 152, 62, 7, 3)}" fill="none" stroke="#f59e0b" stroke-width="3" />
    <line x1="152" y1="62" x2="212" y2="30" stroke="#34d399" stroke-width="2.4" />
    <line x1="152" y1="62" x2="212" y2="94" stroke="#38bdf8" stroke-width="2.4" />
    <text x="120" y="44" text-anchor="middle" fill="#fcd34d" font-size="11" font-weight="700" font-family="ui-monospace, monospace">X_GUT</text>
    <text x="120" y="110" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">Gran Unificación · q ↔ leptón</text>
  `, "Bosón X — hipotética desintegración del protón", "g_bx", "#f59e0b", "#ef4444"),

  squark: () => wrapSvg(`
    <line x1="120" y1="22" x2="120" y2="100" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 3" />
    ${quarkOrb(76, 62, 16, "#ef4444", "q")}
    ${quarkOrb(164, 62, 16, "#f97316", "q̃")}
    <text x="76" y="34" text-anchor="middle" fill="#fca5a5" font-size="9" font-family="ui-monospace, monospace">espín 1/2</text>
    <text x="164" y="34" text-anchor="middle" fill="#fdba74" font-size="9" font-family="ui-monospace, monospace">espín 0</text>
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">supercompañero escalar del quark</text>
  `, "Squark — predicción supersimétrica (SUSY)", "g_sq", "#f97316", "#ef4444"),

  fotino: () => wrapSvg(`
    <line x1="120" y1="22" x2="120" y2="100" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 3" />
    ${quarkOrb(76, 62, 16, "#fbbf24", "γ")}
    ${quarkOrb(164, 62, 16, "#eab308", "γ̃")}
    <text x="76" y="34" text-anchor="middle" fill="#fde68a" font-size="9" font-family="ui-monospace, monospace">espín 1</text>
    <text x="164" y="34" text-anchor="middle" fill="#fef08a" font-size="9" font-family="ui-monospace, monospace">espín 1/2</text>
    <text x="120" y="113" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">supercompañero fermiónico del fotón</text>
  `, "Fotino — componente neutro de SUSY", "g_fot", "#fbbf24", "#eab308"),

  boson_goldstone: () => wrapSvg(`
    <ellipse cx="120" cy="64" rx="68" ry="22" fill="none" stroke="#34d399" stroke-width="3" stroke-opacity="0.7" />
    <ellipse cx="120" cy="52" rx="22" ry="8" fill="#64748b" fill-opacity="0.25" stroke="#94a3b8" stroke-width="1.4" />
    <circle cx="182" cy="70" r="9" fill="#34d399" stroke="#ffffff" stroke-width="1.4" />
    <text x="120" y="24" text-anchor="middle" fill="#6ee7b7" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">modo sin masa (valle circular)</text>
    <text x="120" y="112" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">ruptura espontánea de simetría global</text>
  `, "Bosón de Goldstone — excitación angular de vacío", "g_gold", "#34d399", "#38bdf8"),

  dilaton: () => wrapSvg(`
    <circle cx="120" cy="62" r="46" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="5 4" />
    <circle cx="120" cy="62" r="32" fill="none" stroke="#818cf8" stroke-opacity="0.55" stroke-width="1.8" />
    <circle cx="120" cy="62" r="18" fill="#6366f1" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.4" />
    <text x="120" y="66.5" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700" font-family="ui-monospace, monospace">ΦD</text>
    <text x="120" y="114" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">escala del acoplamiento en cuerdas</text>
  `, "Dilatón — campo escalar de dimensiones extra", "g_dil", "#6366f1", "#38bdf8"),

  leptoquark: () => wrapSvg(`
    <rect x="64" y="48" width="112" height="28" rx="14" fill="#a855f7" fill-opacity="0.16" stroke="#a855f7" stroke-width="1.8" />
    ${quarkOrb(64, 62, 16, "#ef4444", "q")}
    <text x="120" y="66" text-anchor="middle" fill="#e9d5ff" font-size="11" font-weight="700" font-family="ui-monospace, monospace">LQ</text>
    ${quarkOrb(176, 62, 16, "#38bdf8", "l")}
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">puente directo entre quarks y leptones</text>
  `, "Leptoquark — acopla color y número leptónico", "g_lq", "#a855f7", "#ef4444"),

  // Categorías taxonómicas (18)
  root: () => wrapSvg(`
    <ellipse cx="120" cy="62" rx="46" ry="18" fill="none" stroke="#38bdf8" stroke-width="2" />
    <ellipse cx="120" cy="62" rx="46" ry="18" fill="none" stroke="#38bdf8" stroke-width="2" transform="rotate(60 120 62)" />
    <ellipse cx="120" cy="62" rx="46" ry="18" fill="none" stroke="#38bdf8" stroke-width="2" transform="rotate(120 120 62)" />
    <circle cx="120" cy="62" r="10" fill="#34d399" />
  `, "Taxonomía completa de partículas y materia", "cat_root", "#38bdf8", "#34d399"),

  elementales: () => wrapSvg(`
    ${[
      [76, 44, "#ef4444", "q"], [105, 44, "#f59e0b", "q"], [135, 44, "#8b5cf6", "q"], [164, 44, "#fbbf24", "γ"],
      [76, 80, "#38bdf8", "l"], [105, 80, "#6366f1", "ν"], [135, 80, "#a78bfa", "W/Z"], [164, 80, "#34d399", "H"],
    ].map(([x, y, c, l]) => `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" rx="6" fill="${c}" fill-opacity="0.88" /><text x="${x}" y="${y + 4}" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace">${l}</text>`).join("")}
  `, "Bloques fundamentales sin subestructura conocida", "cat_elem", "#38bdf8", "#a855f7"),

  fermiones: () => wrapSvg(`
    ${quarkOrb(84, 62, 20, "#ef4444", "u/d")}
    ${quarkOrb(156, 62, 20, "#38bdf8", "e/ν")}
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">espín semientero (1/2) · materia</text>
  `, "Fermiones — quarks y leptones", "cat_ferm", "#ef4444", "#38bdf8"),

  quarks: () => wrapSvg(`
    ${quarkOrb(72, 46, 13, "#ef4444", "u")}${quarkOrb(120, 46, 13, "#f59e0b", "c")}${quarkOrb(168, 46, 13, "#ec4899", "t")}
    ${quarkOrb(72, 82, 13, "#3b82f6", "d")}${quarkOrb(120, 82, 13, "#10b981", "s")}${quarkOrb(168, 82, 13, "#8b5cf6", "b")}
  `, "Las tres generaciones de quarks", "cat_q", "#ef4444", "#8b5cf6"),

  leptones: () => wrapSvg(`
    ${quarkOrb(72, 46, 13, "#38bdf8", "e⁻")}${quarkOrb(120, 46, 13, "#6366f1", "μ⁻")}${quarkOrb(168, 46, 13, "#a855f7", "τ⁻")}
    ${quarkOrb(72, 82, 12, "#0284c7", "νₑ")}${quarkOrb(120, 82, 12, "#4f46e5", "νμ")}${quarkOrb(168, 82, 12, "#9333ea", "ντ")}
  `, "Leptones cargados y neutrinos", "cat_lep", "#38bdf8", "#a855f7"),

  leptones_cargados: () => wrapSvg(`
    ${quarkOrb(66, 62, 14, "#38bdf8", "e⁻")}${quarkOrb(106, 62, 16, "#6366f1", "μ⁻")}${quarkOrb(150, 62, 18, "#a855f7", "τ⁻")}${quarkOrb(188, 62, 13, "#34d399", "e⁺")}
  `, "Leptones con carga eléctrica ±1", "cat_lc", "#38bdf8", "#34d399"),

  neutrinos: () => wrapSvg(`
    <path d="${wavePath(26, 214, 46, 8, 3)}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3" />
    <path d="${wavePath(26, 214, 64, 8, 4)}" fill="none" stroke="#818cf8" stroke-width="2" stroke-dasharray="5 3" />
    <path d="${wavePath(26, 214, 82, 8, 5)}" fill="none" stroke="#c084fc" stroke-width="2" stroke-dasharray="5 3" />
  `, "Familia de neutrinos (oscilación de sabor)", "cat_nu", "#818cf8", "#38bdf8"),

  bosones: () => wrapSvg(`
    <path d="${wavePath(28, 120, 62, 14, 2.5)}" fill="none" stroke="#fbbf24" stroke-width="2.5" />
    ${quarkOrb(164, 62, 20, "#34d399", "H⁰")}
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">espín entero (0, 1) · mediadores</text>
  `, "Bosones — portadores de fuerza y campo de Higgs", "cat_bos", "#fbbf24", "#34d399"),

  bosones_gauge: () => wrapSvg(`
    ${quarkOrb(62, 62, 15, "#fbbf24", "γ")}${quarkOrb(102, 62, 15, "#ef4444", "g")}${quarkOrb(142, 62, 15, "#f59e0b", "W")}${quarkOrb(182, 62, 15, "#a78bfa", "Z")}
  `, "Bosones vectoriales de gauge (espín 1)", "cat_bg", "#fbbf24", "#a78bfa"),

  bosones_escalares: () => SPECIFIC_RENDERERS.boson_higgs(),

  compuestas: () => wrapSvg(`
    ${quarkOrb(72, 62, 18, "#f87171", "p⁺")}${quarkOrb(120, 62, 18, "#64748b", "n⁰")}${quarkOrb(168, 62, 16, "#f59e0b", "π")}
    <text x="120" y="109" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="ui-monospace, monospace">sistemas ligados de partículas</text>
  `, "Partículas formadas por constituyentes más pequeños", "cat_comp", "#f87171", "#f59e0b"),

  hadrones: () => wrapSvg(`
    <circle cx="84" cy="62" r="28" fill="#f87171" fill-opacity="0.14" stroke="#f87171" stroke-width="1.6" />
    ${quarkOrb(84, 48, 8, "#ef4444", "q")}${quarkOrb(72, 70, 8, "#22c55e", "q")}${quarkOrb(96, 70, 8, "#3b82f6", "q")}
    <circle cx="158" cy="62" r="24" fill="#f59e0b" fill-opacity="0.14" stroke="#f59e0b" stroke-width="1.6" />
    ${quarkOrb(146, 62, 8, "#ef4444", "q")}${quarkOrb(170, 62, 8, "#3b82f6", "q̄")}
  `, "Hadrones — bariones (3q) y mesones (qq̄)", "cat_had", "#f87171", "#f59e0b"),

  bariones: () => renderBaryon({ labels: ["q", "q", "q"], colors: ["#ef4444", "#22c55e", "#3b82f6"], halo: "#f87171", caption: "Bariones — tres quarks unidos por gluones" }),
  mesones: () => renderMeson({ q1: "q", q2: "q̄", c1: "#ef4444", c2: "#3b82f6", tubeColor: "#f59e0b", caption: "Mesones — un quark y un antiquark ligados" }),
  hadrones_exoticos: () => SPECIFIC_RENDERERS.tetraquark(),
  nucleos_exoticos: () => SPECIFIC_RENDERERS.particula_alfa(),
  cuasiparticulas: () => SPECIFIC_RENDERERS.fonon(),
  hipoteticas: () => wrapSvg(`
    <circle cx="120" cy="62" r="34" fill="#8b5cf6" fill-opacity="0.12" stroke="#8b5cf6" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="6 4" />
    <text x="120" y="70" text-anchor="middle" fill="#c4b5fd" font-size="30" font-weight="700" font-family="ui-monospace, monospace">?</text>
  `, "Extensiones teóricas más allá del Modelo Estándar", "cat_hip", "#8b5cf6", "#38bdf8"),
};

export function renderParticleIllustration(node) {
  if (!node) return "";
  const fn = SPECIFIC_RENDERERS[node.id];
  if (fn) return fn();
  return SPECIFIC_RENDERERS.root();
}
