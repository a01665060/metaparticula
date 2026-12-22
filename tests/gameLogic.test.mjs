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
} from "../gameLogic.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nodes = JSON.parse(fs.readFileSync(path.join(__dirname, "../particles.json"), "utf8"));
const nodeMap = buildNodeMap(nodes);
const leaves = nodes.filter((n) => n.isLeaf);

test("particles.json integridad completa", () => {
  assert.equal(nodes.length, 83);
  assert.equal(leaves.length, 65);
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

test("normalizeText y searchParticles desambiguan símbolos", () => {
  assert.equal(normalizeText("Electrón"), "electron");
  assert.equal(normalizeText("p̄"), "pbar");
  assert.equal(normalizeText("ẽ"), "etilde");
  assert.equal(normalizeText("año"), "ano");

  assert.equal(searchParticles("d", nodes, new Set())[0].id, "quark_down");
  assert.equal(searchParticles("D", nodes, new Set())[0].id, "meson_d");
  assert.equal(searchParticles("b", nodes, new Set())[0].id, "quark_bottom");
  assert.equal(searchParticles("B", nodes, new Set())[0].id, "meson_b");
  assert.equal(searchParticles("g", nodes, new Set())[0].id, "gluon");
  assert.equal(searchParticles("G", nodes, new Set())[0].id, "graviton");
  assert.equal(searchParticles("Mu", nodes, new Set())[0].id, "muonio");
});

test("countDescendantLeaves devuelve conteos correctos por categoría", () => {
  assert.equal(countDescendantLeaves("root", nodes), 65);
  assert.equal(countDescendantLeaves("quarks", nodes), 6);
  assert.equal(countDescendantLeaves("bariones", nodes), 8);
  assert.equal(countDescendantLeaves("hadrones_exoticos", nodes), 2);
});

test("buildDiscoveredTree comprime por LCA y expande ruta al finalizar", () => {
  const gProton = evaluateGuess("proton", "quark_top", nodeMap);
  const gNeutron = evaluateGuess("neutron", "quark_top", nodeMap);
  const gElectron = evaluateGuess("electron", "quark_top", nodeMap);

  // Un intento suelto en otra rama cuelga directo de root
  const t1 = buildDiscoveredTree([gProton], "quark_top", nodeMap, false);
  assert.deepEqual(t1.childrenMap.root, ["proton"]);
  assert.equal(t1.nodeHeat.proton, "far");

  // Dos hermanos descartados se agrupan bajo su categoría común (bariones)
  const t2 = buildDiscoveredTree([gProton, gNeutron], "quark_top", nodeMap, false);
  assert.deepEqual(t2.childrenMap.root, ["bariones"]);
  assert.deepEqual(t2.childrenMap.bariones, ["neutron", "proton"]);

  // Un intento con ancestro común más profundo (fermiones)
  const t3 = buildDiscoveredTree([gElectron], "quark_top", nodeMap, false);
  assert.equal(t3.bestLcaId, "fermiones");
  assert.deepEqual(t3.childrenMap.root, ["fermiones"]);
  assert.deepEqual(t3.childrenMap.fermiones, ["electron"]);

  // Al terminar con expandTargetPath=true, aparece toda la jerarquía hasta quark_top
  const tEnd = buildDiscoveredTree([gProton], "quark_top", nodeMap, true, {
    expandTargetPath: true,
  });
  assert.ok(tEnd.childrenMap.elementales);
  assert.ok(tEnd.childrenMap.fermiones);
  assert.ok(tEnd.childrenMap.quarks);
  assert.equal(tEnd.nodeHeat.quark_top, "target");
});

test("encodeChallengeId y decodeChallengeId hacen ida/vuelta en las 65 hojas", () => {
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

  // Doble registro del mismo día no duplica
  s = recordDailyResult(s, { dateKey: "2026-12-31", won: true, attempts: 3 });
  assert.equal(s.played, 1);

  // Día consecutivo (cruce de año)
  s = recordDailyResult(s, { dateKey: "2027-01-01", won: true, attempts: 5 });
  assert.equal(s.currentStreak, 2);
  assert.equal(s.maxStreak, 2);

  // Derrota reinicia racha actual pero conserva la máxima
  s = recordDailyResult(s, { dateKey: "2027-01-02", won: false, attempts: MAX_ATTEMPTS });
  assert.equal(s.played, 3);
  assert.equal(s.wins, 2);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.maxStreak, 2);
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
