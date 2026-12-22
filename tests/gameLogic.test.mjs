import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  MAX_ATTEMPTS,
  buildNodeMap,
  normalizeText,
  evaluateGuess,
  searchParticles,
  buildDiscoveredTree,
  countDescendantLeaves,
  encodeChallengeId,
  decodeChallengeId,
  getDefaultStats,
  isConsecutiveDate,
  recordDailyResult,
  generateShareText,
  generateChallengeShareText,
  exportProgressCode,
  importProgressCode,
} from "../gameLogic.js";
import { renderParticleIllustration } from "../particleVisuals.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");
const nodes = JSON.parse(fs.readFileSync(path.join(rootDir, "particles.json"), "utf8"));
const nodeMap = buildNodeMap(nodes);
const leaves = nodes.filter((n) => n.isLeaf);

test("particles.json integridad completa (98 nodos, 80 hojas)", () => {
  assert.equal(nodes.length, 98);
  assert.equal(leaves.length, 80);
  assert.equal(nodes.filter((n) => !n.isLeaf).length, 18);

  const ids = new Set();
  const symbols = new Set();
  const requiredMeta = [
    "symbol",
    "charge",
    "spin",
    "mass",
    "year",
    "hint",
    "composition",
    "interactions",
    "stability",
  ];

  for (const n of nodes) {
    assert.ok(!ids.has(n.id), `ID duplicado: ${n.id}`);
    ids.add(n.id);
    if (n.parentId !== null) {
      assert.ok(nodeMap[n.parentId], `parentId roto: ${n.id} -> ${n.parentId}`);
    }
    if (n.isLeaf) {
      assert.ok(Array.isArray(n.synonyms) && n.synonyms.length > 0, `Sin sinónimos: ${n.id}`);
      for (const field of requiredMeta) {
        assert.ok(
          n.meta?.[field] !== undefined && String(n.meta[field]).trim() !== "",
          `Falta meta.${field} en ${n.id}`
        );
      }
      assert.ok(!symbols.has(n.meta.symbol), `Símbolo exacto duplicado: ${n.meta.symbol}`);
      symbols.add(n.meta.symbol);
    }
  }
});

test("particleVisuals genera SVG válido para los 98 nodos", () => {
  for (const node of nodes) {
    const html = renderParticleIllustration(node);
    assert.match(html, /<figure class="visual-card">/, `Falta figure en ${node.id}`);
    assert.match(html, /<svg[\s\S]*<\/svg>/, `Falta SVG en ${node.id}`);
    assert.match(html, /<figcaption>[\s\S]*<\/figcaption>/, `Falta figcaption en ${node.id}`);
  }
});

test("Todos los getElementById de app.js existen en index.html", () => {
  const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(rootDir, "app.js"), "utf8");
  const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  for (const match of app.matchAll(/getElementById\("([^"]+)"\)/g)) {
    assert.ok(htmlIds.has(match[1]), `Falta id="${match[1]}" en index.html`);
  }
});

test("normalizeText y searchParticles desambiguan símbolos latinos y griegos", () => {
  assert.equal(normalizeText("Electrón"), "electron");
  assert.equal(normalizeText("p̄"), "pbar");
  assert.equal(normalizeText("n̄"), "nbar");
  assert.equal(normalizeText("ẽ"), "etilde");
  assert.equal(normalizeText("q̃"), "qtilde");
  assert.equal(normalizeText("γ̃"), "γtilde");
  assert.equal(normalizeText("año"), "ano");

  assert.equal(searchParticles("d", nodes, new Set())[0].id, "quark_down");
  assert.equal(searchParticles("D", nodes, new Set())[0].id, "meson_d");
  assert.equal(searchParticles("b", nodes, new Set())[0].id, "quark_bottom");
  assert.equal(searchParticles("B", nodes, new Set())[0].id, "meson_b");
  assert.equal(searchParticles("g", nodes, new Set())[0].id, "gluon");
  assert.equal(searchParticles("G", nodes, new Set())[0].id, "graviton");
  assert.equal(searchParticles("Mu", nodes, new Set())[0].id, "muonio");
  assert.equal(searchParticles("γ", nodes, new Set())[0].id, "foton");
  assert.equal(searchParticles("γ̃", nodes, new Set())[0].id, "fotino");
});

test("countDescendantLeaves devuelve conteos correctos por categoría", () => {
  assert.equal(countDescendantLeaves("root", nodes), 80);
  assert.equal(countDescendantLeaves("bariones", nodes), 10);
  assert.equal(countDescendantLeaves("mesones", nodes), 10);
  assert.equal(countDescendantLeaves("cuasiparticulas", nodes), 15);
  assert.equal(countDescendantLeaves("hipoteticas", nodes), 17);
});

test("buildDiscoveredTree comprime por LCA y expande ruta al finalizar", () => {
  const gProton = evaluateGuess("proton", "quark_top", nodeMap);
  const gNeutron = evaluateGuess("neutron", "quark_top", nodeMap);
  const gElectron = evaluateGuess("electron", "quark_top", nodeMap);

  const t1 = buildDiscoveredTree([gProton], "quark_top", nodeMap, false);
  assert.deepEqual(t1.childrenMap.root, ["proton"]);
  assert.equal(t1.nodeHeat.proton, "far");

  const t2 = buildDiscoveredTree([gProton, gNeutron], "quark_top", nodeMap, false);
  assert.deepEqual(t2.childrenMap.root, ["bariones"]);
  assert.deepEqual(t2.childrenMap.bariones, ["neutron", "proton"]);

  const t3 = buildDiscoveredTree([gElectron], "quark_top", nodeMap, false);
  assert.equal(t3.bestLcaId, "fermiones");
  assert.deepEqual(t3.childrenMap.root, ["fermiones"]);
  assert.deepEqual(t3.childrenMap.fermiones, ["electron"]);

  const tEnd = buildDiscoveredTree([gProton], "quark_top", nodeMap, true, {
    expandTargetPath: true,
  });
  assert.ok(tEnd.childrenMap.elementales);
  assert.ok(tEnd.childrenMap.fermiones);
  assert.ok(tEnd.childrenMap.quarks);
  assert.equal(tEnd.nodeHeat.quark_top, "target");
});

test("encodeChallengeId y decodeChallengeId hacen ida/vuelta en las 80 hojas", () => {
  for (const leaf of leaves) {
    const code = encodeChallengeId(leaf.id);
    assert.ok(!/[+/=]/.test(code), `No URL-safe para ${leaf.id}: ${code}`);
    assert.equal(decodeChallengeId(code), leaf.id);
  }
  assert.equal(decodeChallengeId(null), null);
});

test("recordDailyResult gestiona rachas, cruce de mes e idempotencia", () => {
  assert.equal(isConsecutiveDate("2026-12-31", "2027-01-01"), true);
  assert.equal(isConsecutiveDate("2026-12-20", "2026-12-22"), false);

  let s = getDefaultStats();
  s = recordDailyResult(s, { dateKey: "2026-12-31", won: true, attempts: 3 });
  assert.equal(s.played, 1);
  assert.equal(s.wins, 1);
  assert.equal(s.currentStreak, 1);
  assert.equal(s.maxStreak, 1);
  assert.equal(s.distribution["3"], 1);

  s = recordDailyResult(s, { dateKey: "2026-12-31", won: true, attempts: 3 });
  assert.equal(s.played, 1);

  s = recordDailyResult(s, { dateKey: "2027-01-01", won: true, attempts: 5 });
  assert.equal(s.currentStreak, 2);
  assert.equal(s.maxStreak, 2);

  s = recordDailyResult(s, { dateKey: "2027-01-02", won: false, attempts: MAX_ATTEMPTS });
  assert.equal(s.played, 3);
  assert.equal(s.wins, 2);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.maxStreak, 2);
});

test("exportProgressCode e importProgressCode validan y restauran progreso", () => {
  const validIds = new Set(leaves.map((l) => l.id));
  const stats = recordDailyResult(getDefaultStats(), {
    dateKey: "2026-12-22",
    won: true,
    attempts: 4,
  });
  const code = exportProgressCode({
    stats,
    collection: new Set(["electron", "quark_top", "id_inexistente"]),
    practiceStreak: { current: 3, best: 7 },
  });
  const restored = importProgressCode(code, validIds);
  assert.ok(restored);
  assert.equal(restored.stats.played, 1);
  assert.equal(restored.stats.wins, 1);
  assert.deepEqual([...restored.collection].sort(), ["electron", "quark_top"]);
  assert.deepEqual(restored.practiceStreak, { current: 3, best: 7 });
  assert.equal(importProgressCode("codigo_invalido!!!", validIds), null);
});

test("generateShareText y generateChallengeShareText formatean correctamente", () => {
  const guesses = [
    evaluateGuess("proton", "quark_top", nodeMap),
    evaluateGuess("quark_top", "quark_top", nodeMap),
  ];
  const daily = generateShareText({ mode: "daily", dateKey: "2026-12-22", guesses, won: true });
  assert.match(daily, /2026-12-22 — 2\/10/);
  assert.match(daily, /🟢/);

  const combo = generateChallengeShareText({
    guesses,
    won: true,
    challengeUrl: "https://example.com/?reto=abc",
  });
  assert.match(combo, /2\/10/);
  assert.match(combo, /https:\/\/example\.com\/\?reto=abc/);
});
