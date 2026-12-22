/**
 * Motor lógico de MetaPartícula (sin dependencias externas)
 */

export const MAX_ATTEMPTS = 10;

export function buildNodeMap(nodes) {
  return Object.fromEntries(nodes.map((node) => [node.id, node]));
}

export function normalizeText(str = "") {
  return str
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\u0304/g, "bar")
    .replace(/([a-z\u0370-\u03ff])\u0303/g, (_, ch) => (ch === "n" ? "n" : `${ch}tilde`))
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u2212/g, "-")
    .replace(/_/g, "")
    .trim();
}

export function getPathToRoot(nodeId, nodeMap) {
  const path = [];
  let current = nodeMap[nodeId];
  while (current) {
    path.unshift(current.id);
    current = current.parentId ? nodeMap[current.parentId] : null;
  }
  return path;
}

export function evaluateGuess(guessId, targetId, nodeMap) {
  const guessPath = getPathToRoot(guessId, nodeMap);
  const targetPath = getPathToRoot(targetId, nodeMap);

  let lcaId = "root";
  let sharedDepth = 0;

  const limit = Math.min(guessPath.length, targetPath.length);
  for (let i = 0; i < limit; i++) {
    if (guessPath[i] === targetPath[i]) {
      lcaId = guessPath[i];
      sharedDepth = i;
    } else {
      break;
    }
  }

  return {
    guessId,
    isCorrect: guessId === targetId,
    lcaId,
    lca: nodeMap[lcaId],
    sharedDepth,
    guessPath,
    stepsFromTarget: targetPath.length - 1 - sharedDepth,
  };
}

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDailyTarget(nodes, date = new Date()) {
  const leaves = nodes.filter((n) => n.isLeaf);
  const dateStr = getTodayKey(date);
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return leaves[hash % leaves.length];
}

export function getRandomTarget(nodes, excludeId = null) {
  const leaves = nodes.filter((n) => n.isLeaf && n.id !== excludeId);
  return leaves[Math.floor(Math.random() * leaves.length)];
}

export function searchParticles(query, nodes, guessedIds) {
  const rawQ = query.trim();
  const q = normalizeText(query);
  const leaves = nodes.filter((n) => n.isLeaf && !guessedIds.has(n.id));
  if (!q) return leaves.slice(0, 8);

  const scored = [];
  for (const node of leaves) {
    const normName = normalizeText(node.name);
    const rawSymbol = (node.meta?.symbol || "").trim();
    const normSymbol = normalizeText(rawSymbol);
    const synonyms = (node.synonyms || []).map(normalizeText);

    let score = 0;
    if (rawSymbol && rawQ === rawSymbol) score = 105;
    else if (normName === q || normSymbol === q) score = 100;
    else if (normName.startsWith(q)) score = 80;
    else if (synonyms.some((s) => s === q)) score = 75;
    else if (normSymbol && normSymbol.startsWith(q)) score = 70;
    else if (synonyms.some((s) => s.startsWith(q))) score = 60;
    else if (normName.includes(q)) score = 45;
    else if (synonyms.some((s) => s.includes(q))) score = 30;

    if (score > 0) scored.push({ node, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.node.name.localeCompare(b.node.name, "es"))
    .slice(0, 8)
    .map((item) => item.node);
}

/**
 * Cuenta cuántas partículas (nodos hoja) descienden de una categoría dada.
 */
export function countDescendantLeaves(categoryId, nodes) {
  if (!categoryId || !Array.isArray(nodes)) return 0;
  const nodeMap = buildNodeMap(nodes);
  let count = 0;
  for (const node of nodes) {
    if (!node.isLeaf) continue;
    let cur = node;
    while (cur) {
      if (cur.id === categoryId) {
        count += 1;
        break;
      }
      cur = cur.parentId ? nodeMap[cur.parentId] : null;
    }
  }
  return count;
}

/**
 * Construye el subárbol descubierto estilo Metazooa (comprimido por LCAs):
 * - Un intento suelto cuelga directo de su último ancestro común con la secreta.
 * - Dos o más intentos de una misma rama descartada se agrupan bajo su categoría común.
 * - Las categorías intermedias con un solo hijo visible se omiten para mantener el árbol limpio.
 * - Al finalizar con expandTargetPath=true, revela la jerarquía completa hasta el objetivo.
 */
export function buildDiscoveredTree(guesses, targetId, nodeMap, isFinished, options = {}) {
  const { expandTargetPath = false } = options;
  let bestLcaId = "root";
  let bestDepth = 0;
  const guessedSet = new Set();

  for (const g of guesses) {
    guessedSet.add(g.guessId);
    if (g.sharedDepth >= bestDepth) {
      bestDepth = g.sharedDepth;
      bestLcaId = g.lcaId;
    }
  }

  // Incluir siempre el objetivo al construir rutas para detectar los LCAs con la secreta
  const targetPath = targetId && nodeMap[targetId] ? getPathToRoot(targetId, nodeMap) : ["root"];
  const terminalIds = new Set(guessedSet);
  if (targetId && nodeMap[targetId]) {
    terminalIds.add(targetId);
  }

  const rawChildrenMap = new Map();
  for (const tid of terminalIds) {
    const path = getPathToRoot(tid, nodeMap);
    for (let i = 0; i < path.length; i++) {
      const id = path[i];
      if (!rawChildrenMap.has(id)) {
        rawChildrenMap.set(id, new Set());
      }
      if (i + 1 < path.length) {
        rawChildrenMap.get(id).add(path[i + 1]);
      }
    }
  }

  const keptNodeIds = new Set(["root"]);
  for (const gid of guessedSet) {
    if (nodeMap[gid]) keptNodeIds.add(gid);
  }
  if (isFinished && targetId && nodeMap[targetId]) {
    keptNodeIds.add(targetId);
    if (expandTargetPath) {
      for (const pid of targetPath) {
        keptNodeIds.add(pid);
      }
    }
  }
  for (const [id, children] of rawChildrenMap.entries()) {
    if (children.size >= 2) {
      keptNodeIds.add(id);
    }
  }

  // Mapa padre -> hijos usando el ancestro conservado más cercano
  const childrenMap = {};
  for (const id of keptNodeIds) {
    childrenMap[id] = [];
  }

  for (const id of keptNodeIds) {
    if (id === "root") continue;
    let current = nodeMap[id]?.parentId || null;
    while (current && !keptNodeIds.has(current)) {
      current = nodeMap[current]?.parentId || null;
    }
    const parentId = current && keptNodeIds.has(current) ? current : "root";
    childrenMap[parentId].push(id);
  }

  // Ordenar hijos: primero ramas internas, luego hojas alfabéticamente
  for (const parentId of Object.keys(childrenMap)) {
    childrenMap[parentId].sort((a, b) => {
      const nodeA = nodeMap[a];
      const nodeB = nodeMap[b];
      if (nodeA.isLeaf !== nodeB.isLeaf) return nodeA.isLeaf ? 1 : -1;
      return nodeA.name.localeCompare(nodeB.name, "es");
    });
  }

  const activeEndId = isFinished ? targetId : bestLcaId;
  const confirmedPathIds = new Set(
    getPathToRoot(activeEndId, nodeMap).filter((id) => keptNodeIds.has(id))
  );
  const discardedNodeIds = new Set();
  if (guesses.length > 0 || isFinished) {
    for (const id of keptNodeIds) {
      if (!confirmedPathIds.has(id)) {
        discardedNodeIds.add(id);
      }
    }
  }

  // Nivel de cercanía por nodo para colorear ramas y hojas
  const nodeHeat = {};
  const targetDepth = Math.max(1, targetPath.length - 1);
  for (const id of keptNodeIds) {
    if (isFinished && id === targetId) {
      nodeHeat[id] = "target";
    } else if (id === "root") {
      nodeHeat[id] = "root";
    } else if (confirmedPathIds.has(id)) {
      const d = targetPath.indexOf(id);
      const r = d >= 0 ? d / targetDepth : 0;
      nodeHeat[id] = r >= 0.7 ? "path-3" : r >= 0.4 ? "path-2" : "path-1";
    } else {
      const nodePath = getPathToRoot(id, nodeMap);
      let lcaDepth = 0;
      const lim = Math.min(nodePath.length, targetPath.length);
      for (let i = 0; i < lim; i++) {
        if (nodePath[i] === targetPath[i]) lcaDepth = i;
        else break;
      }
      const steps = targetDepth - lcaDepth;
      nodeHeat[id] = steps <= 1 ? "hot" : steps === 2 ? "warm" : "far";
    }
  }

  return {
    rootId: "root",
    childrenMap,
    bestLcaId,
    bestDepth,
    confirmedPathIds,
    discardedNodeIds,
    nodeHeat,
  };
}

export function generateShareText({ mode, dateKey, guesses, won }) {
  let header;
  if (mode === "daily") {
    header = `⚛ MetaPartícula ${dateKey} — ${won ? guesses.length : "X"}/${MAX_ATTEMPTS}`;
  } else if (mode === "challenge") {
    header = `⚛ MetaPartícula (Reto de amigo) — ${won ? guesses.length : "X"}/${MAX_ATTEMPTS}`;
  } else {
    header = `⚛ MetaPartícula (Práctica) — ${won ? guesses.length : "X"}/${MAX_ATTEMPTS}`;
  }

  const blocks = guesses
    .map((g) => {
      if (g.isCorrect) return "🟢";
      if (g.stepsFromTarget <= 1) return "🟡";
      if (g.stepsFromTarget === 2) return "🔵";
      return "⚪";
    })
    .join("");

  return blocks ? `${header}\n${blocks}` : header;
}

export function generateChallengeShareText({ guesses, won, challengeUrl }) {
  const blocks = guesses
    .map((g) => {
      if (g.isCorrect) return "🟢";
      if (g.stepsFromTarget <= 1) return "🟡";
      if (g.stepsFromTarget === 2) return "🔵";
      return "⚪";
    })
    .join("");

  const header = won
    ? `⚛ MetaPartícula — ¡La adiviné en ${guesses.length}/${MAX_ATTEMPTS}!`
    : `⚛ MetaPartícula — Se me resistió esta partícula (X/${MAX_ATTEMPTS})`;
  const cta = won
    ? `¿Puedes superarme? ${challengeUrl}`
    : `¿Tú puedes adivinarla? ${challengeUrl}`;

  return blocks ? `${header}\n${blocks}\n${cta}` : `${header}\n${cta}`;
}

const CHALLENGE_KEY = "MP26";

export function encodeChallengeId(particleId) {
  const raw = String(particleId || "");
  let xored = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i) ^ CHALLENGE_KEY.charCodeAt(i % CHALLENGE_KEY.length);
    xored += String.fromCharCode(code);
  }
  return btoa(xored).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeChallengeId(code) {
  if (!code || typeof code !== "string") return null;
  try {
    const padded = code.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((code.length + 3) % 4);
    const xored = atob(padded);
    let out = "";
    for (let i = 0; i < xored.length; i++) {
      out += String.fromCharCode(
        xored.charCodeAt(i) ^ CHALLENGE_KEY.charCodeAt(i % CHALLENGE_KEY.length)
      );
    }
    return out;
  } catch {
    return null;
  }
}

export function getDefaultStats() {
  const distribution = {};
  for (let i = 1; i <= MAX_ATTEMPTS; i++) distribution[String(i)] = 0;
  return {
    played: 0,
    wins: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastCompletedDate: null,
    lastWonDate: null,
    distribution,
  };
}

export function isConsecutiveDate(prevKey, nextKey) {
  if (!prevKey || !nextKey) return false;
  const [py, pm, pd] = prevKey.split("-").map(Number);
  const [ny, nm, nd] = nextKey.split("-").map(Number);
  if (!py || !pm || !pd || !ny || !nm || !nd) return false;
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const nextUtc = Date.UTC(ny, nm - 1, nd);
  return nextUtc - prevUtc === 86400000;
}

export function recordDailyResult(stats, { dateKey, won, attempts }) {
  const base = getDefaultStats();
  const merged = {
    ...base,
    ...(stats || {}),
    distribution: { ...base.distribution, ...(stats?.distribution || {}) },
  };

  if (merged.lastCompletedDate === dateKey) return merged;

  merged.played += 1;
  if (won) {
    merged.wins += 1;
    merged.currentStreak =
      merged.lastWonDate && isConsecutiveDate(merged.lastWonDate, dateKey)
        ? merged.currentStreak + 1
        : 1;
    merged.maxStreak = Math.max(merged.maxStreak, merged.currentStreak);
    merged.lastWonDate = dateKey;
    const bucket = String(Math.min(MAX_ATTEMPTS, Math.max(1, attempts)));
    merged.distribution[bucket] = (merged.distribution[bucket] || 0) + 1;
  } else {
    merged.currentStreak = 0;
  }
  merged.lastCompletedDate = dateKey;
  return merged;
}

export function exportProgressCode({ stats, collection, practiceStreak }) {
  const payload = {
    v: 1,
    s: stats || getDefaultStats(),
    c: Array.from(collection || []),
    p: {
      current: Math.max(0, Number(practiceStreak?.current) || 0),
      best: Math.max(0, Number(practiceStreak?.best) || 0),
    },
  };
  const json = JSON.stringify(payload);
  return btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function importProgressCode(code, validLeafIds = null) {
  if (!code || typeof code !== "string") return null;
  try {
    const clean = code.trim();
    const padded = clean.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((clean.length + 3) % 4);
    const parsed = JSON.parse(atob(padded));
    if (!parsed || typeof parsed !== "object" || parsed.v !== 1) return null;

    const base = getDefaultStats();
    const s = parsed.s && typeof parsed.s === "object" ? parsed.s : {};
    const stats = {
      ...base,
      played: Math.max(0, Number(s.played) || 0),
      wins: Math.max(0, Number(s.wins) || 0),
      currentStreak: Math.max(0, Number(s.currentStreak) || 0),
      maxStreak: Math.max(0, Number(s.maxStreak) || 0),
      lastCompletedDate: typeof s.lastCompletedDate === "string" ? s.lastCompletedDate : null,
      lastWonDate: typeof s.lastWonDate === "string" ? s.lastWonDate : null,
      distribution: { ...base.distribution, ...(s.distribution && typeof s.distribution === "object" ? s.distribution : {}) },
    };

    const rawCol = Array.isArray(parsed.c) ? parsed.c : [];
    const collection = new Set(
      rawCol.filter((id) => typeof id === "string" && (!validLeafIds || validLeafIds.has(id)))
    );

    const pCurrent = Math.max(0, Number(parsed.p?.current) || 0);
    const pBest = Math.max(pCurrent, Number(parsed.p?.best) || 0);

    return {
      stats,
      collection,
      practiceStreak: { current: pCurrent, best: pBest },
    };
  } catch {
    return null;
  }
}
