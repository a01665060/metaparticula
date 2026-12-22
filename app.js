import {
  MAX_ATTEMPTS,
  buildNodeMap,
  normalizeText,
  evaluateGuess,
  getDailyTarget,
  getRandomTarget,
  getTodayKey,
  getPathToRoot,
  searchParticles,
  buildDiscoveredTree,
  countDescendantLeaves,
  generateShareText,
  generateChallengeShareText,
  encodeChallengeId,
  decodeChallengeId,
  getDefaultStats,
  recordDailyResult,
  exportProgressCode,
  importProgressCode,
} from "./gameLogic.js";
import { renderParticleIllustration } from "./particleVisuals.js";
import {
  isSoundEnabled,
  setSoundEnabled,
  playGuessSound,
  playCloserSound,
  playWinSound,
  playLoseSound,
  launchConfetti,
} from "./soundAndFx.js";

const STORAGE_KEY_PREFIX = "metaparticula_daily_";
const THEME_STORAGE_KEY = "metaparticula_theme";
const STATS_STORAGE_KEY = "metaparticula_daily_stats";
const COLLECTION_STORAGE_KEY = "metaparticula_collection";
const PRACTICE_STREAK_KEY = "metaparticula_practice_streak";
const SVG_NS = "http://www.w3.org/2000/svg";
const MYSTERY_NODE_ID = "__mystery__";

const state = {
  nodes: [],
  nodeMap: {},
  mode: "daily", // "daily" | "practice" | "challenge"
  target: null,
  guesses: [],
  won: false,
  finished: false,
  gaveUp: false,
  activeSuggestionIndex: -1,
  currentSuggestions: [],
  giveUpConfirmTimer: null,
  shareFeedbackTimer: null,
  challengeFeedbackTimer: null,
  countdownInterval: null,
  hideDiscarded: false,
  expandTargetPath: true,
  lastGuessedId: null,
  lastImprovedLcaId: null,
  prevBestDepth: 0,
  treeZoom: 1,
  lastTreeData: null,
  lastCanvasSize: { width: 0, height: 0 },
  mobileView: "controls",
  stats: getDefaultStats(),
  collection: new Set(),
  practiceStreak: { current: 0, best: 0 },
  collectionView: "cards",
  resizeTimer: null,
};

// Referencias DOM
const dom = {
  tabDaily: document.getElementById("tab-daily"),
  tabPractice: document.getElementById("tab-practice"),
  attemptsPill: document.getElementById("attempts-pill"),
  btnCollection: document.getElementById("btn-collection"),
  btnChallenge: document.getElementById("btn-challenge"),
  btnStats: document.getElementById("btn-stats"),
  btnSound: document.getElementById("btn-sound"),
  btnTheme: document.getElementById("btn-theme"),
  btnHelp: document.getElementById("btn-help"),
  appLayout: document.querySelector(".app-layout"),
  mobileViewBar: document.getElementById("mobile-view-bar"),
  btnMobileControls: document.getElementById("btn-mobile-controls"),
  btnMobileTree: document.getElementById("btn-mobile-tree"),
  mobileTreeBadge: document.getElementById("mobile-tree-badge"),
  challengeBanner: document.getElementById("challenge-banner"),
  btnExitChallenge: document.getElementById("btn-exit-challenge"),
  practiceStreakPill: document.getElementById("practice-streak-pill"),
  btnViewResult: document.getElementById("btn-view-result"),
  btnGiveUp: document.getElementById("btn-give-up"),
  btnNewPractice: document.getElementById("btn-new-practice"),
  guessForm: document.getElementById("guess-form"),
  input: document.getElementById("particle-input"),
  btnSubmit: document.getElementById("btn-submit"),
  autocompleteList: document.getElementById("autocomplete-list"),
  statusBanner: document.getElementById("status-banner"),
  btnJumpTree: document.getElementById("btn-jump-tree"),
  dailyNextNote: document.getElementById("daily-next-note"),
  hintProgress: document.getElementById("hint-progress"),
  hintsContainer: document.getElementById("hints-container"),
  closestBranchBadge: document.getElementById("closest-branch-badge"),
  guessHistory: document.getElementById("guess-history"),
  btnToggleFullPath: document.getElementById("btn-toggle-full-path"),
  btnToggleDiscarded: document.getElementById("btn-toggle-discarded"),
  treeViewport: document.getElementById("tree-viewport"),
  treeStage: document.getElementById("tree-stage"),
  treeRoot: document.getElementById("tree-root"),
  treeTooltip: document.getElementById("tree-tooltip"),
  inspector: document.getElementById("node-inspector"),
  inspectorBadge: document.getElementById("inspector-badge"),
  inspectorTitle: document.getElementById("inspector-title"),
  inspectorVisual: document.getElementById("inspector-visual"),
  inspectorDesc: document.getElementById("inspector-desc"),
  inspectorMeta: document.getElementById("inspector-meta"),
  btnCloseInspector: document.getElementById("btn-close-inspector"),
  resultModal: document.getElementById("result-modal"),
  btnCloseResult: document.getElementById("btn-close-result"),
  resultKicker: document.getElementById("result-kicker"),
  resultTitle: document.getElementById("result-title"),
  resultSubtitle: document.getElementById("result-subtitle"),
  resultParticleCard: document.getElementById("result-particle-card"),
  resultStreakBadge: document.getElementById("result-streak-badge"),
  dailyCountdown: document.getElementById("daily-countdown"),
  btnShare: document.getElementById("btn-share"),
  btnChallengeSame: document.getElementById("btn-challenge-same"),
  btnPlayAgain: document.getElementById("btn-play-again"),
  shareFeedback: document.getElementById("share-feedback"),
  shareFallback: document.getElementById("share-fallback"),
  shareFallbackText: document.getElementById("share-fallback-text"),
  statsModal: document.getElementById("stats-modal"),
  btnCloseStats: document.getElementById("btn-close-stats"),
  statPlayed: document.getElementById("stat-played"),
  statWinrate: document.getElementById("stat-winrate"),
  statStreak: document.getElementById("stat-streak"),
  statMaxStreak: document.getElementById("stat-max-streak"),
  statsDistribution: document.getElementById("stats-distribution"),
  btnExportProgress: document.getElementById("btn-export-progress"),
  btnImportProgress: document.getElementById("btn-import-progress"),
  backupPanel: document.getElementById("backup-panel"),
  backupTextarea: document.getElementById("backup-textarea"),
  btnApplyBackup: document.getElementById("btn-apply-backup"),
  backupFeedback: document.getElementById("backup-feedback"),
  challengeModal: document.getElementById("challenge-modal"),
  btnCloseChallenge: document.getElementById("btn-close-challenge"),
  challengeSearch: document.getElementById("challenge-search"),
  challengeMatchCount: document.getElementById("challenge-match-count"),
  challengeParticleSelect: document.getElementById("challenge-particle-select"),
  btnChallengeRandom: document.getElementById("btn-challenge-random"),
  btnCopyChallenge: document.getElementById("btn-copy-challenge"),
  challengeFeedback: document.getElementById("challenge-feedback"),
  challengeFallback: document.getElementById("challenge-fallback"),
  challengeFallbackText: document.getElementById("challenge-fallback-text"),
  collectionModal: document.getElementById("collection-modal"),
  btnCloseCollection: document.getElementById("btn-close-collection"),
  collectionProgressText: document.getElementById("collection-progress-text"),
  collectionProgressFill: document.getElementById("collection-progress-fill"),
  collectionDetail: document.getElementById("collection-detail"),
  btnColCards: document.getElementById("btn-col-cards"),
  btnColTree: document.getElementById("btn-col-tree"),
  collectionGroups: document.getElementById("collection-groups"),
  collectionTreeView: document.getElementById("collection-tree-view"),
  helpModal: document.getElementById("help-modal"),
  btnCloseHelp: document.getElementById("btn-close-help"),
  btnStartPlaying: document.getElementById("btn-start-playing"),
};

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSymbolHtml(symbol = "") {
  return escapeHtml(symbol).replace(/_([a-zA-Z0-9μτπθ]+)/g, "<sub>$1</sub>");
}

function initTheme() {
  let theme = localStorage.getItem(THEME_STORAGE_KEY);
  if (theme !== "light" && theme !== "dark") {
    theme = window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  applyTheme(theme, false);
}

function applyTheme(theme, persist = true) {
  document.documentElement.dataset.theme = theme;
  const label = theme === "light" ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
  dom.btnTheme.textContent = theme === "light" ? "☾" : "☀";
  dom.btnTheme.title = label;
  dom.btnTheme.setAttribute("aria-label", label);
  if (persist) {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  applyTheme(current === "light" ? "dark" : "light", true);
}

function resetGiveUpConfirm() {
  if (state.giveUpConfirmTimer) {
    clearTimeout(state.giveUpConfirmTimer);
    state.giveUpConfirmTimer = null;
  }
  dom.btnGiveUp.classList.remove("confirming");
  dom.btnGiveUp.textContent = "Rendirse";
}

function updateSoundButton() {
  const on = isSoundEnabled();
  dom.btnSound.textContent = on ? "🔊" : "🔇";
  const label = on ? "Sonidos activados (clic para silenciar)" : "Sonidos silenciados (clic para activar)";
  dom.btnSound.title = label;
  dom.btnSound.setAttribute("aria-label", label);
}

function toggleSound() {
  setSoundEnabled(!isSoundEnabled());
  updateSoundButton();
  if (isSoundEnabled()) playCloserSound();
}

function loadPracticeStreak() {
  try {
    const raw = localStorage.getItem(PRACTICE_STREAK_KEY);
    if (!raw) return { current: 0, best: 0 };
    const p = JSON.parse(raw);
    const current = Math.max(0, Number(p.current) || 0);
    const best = Math.max(current, Number(p.best) || 0);
    return { current, best };
  } catch {
    return { current: 0, best: 0 };
  }
}

function savePracticeStreak() {
  localStorage.setItem(PRACTICE_STREAK_KEY, JSON.stringify(state.practiceStreak));
}

function renderPracticeStreak() {
  if (state.mode !== "practice") {
    dom.practiceStreakPill.classList.add("hidden");
    return;
  }
  const { current, best } = state.practiceStreak;
  dom.practiceStreakPill.textContent = `🔥 ${current} · Récord ${best}`;
  dom.practiceStreakPill.classList.remove("hidden");
}

function handleGiveUpClick() {
  if (state.mode === "daily" || state.finished) return;
  if (!dom.btnGiveUp.classList.contains("confirming")) {
    dom.btnGiveUp.classList.add("confirming");
    dom.btnGiveUp.textContent = "¿Confirmar?";
    state.giveUpConfirmTimer = setTimeout(resetGiveUpConfirm, 3500);
    return;
  }
  resetGiveUpConfirm();
  state.finished = true;
  state.won = false;
  state.gaveUp = true;
  if (state.mode === "practice") {
    state.practiceStreak.current = 0;
    savePracticeStreak();
  }
  playLoseSound();
  closeAutocomplete();
  renderAll();
  setTimeout(openResultModal, 220);
}

function formatTimeUntilNextDaily() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const diffSec = Math.max(0, Math.floor((next - now) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const s = String(diffSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function updateDailyCountdown() {
  if (state.mode !== "daily" || !state.finished) {
    dom.dailyNextNote.classList.add("hidden");
    dom.dailyCountdown.classList.add("hidden");
    return;
  }
  const label = `Siguiente reto diario en ${formatTimeUntilNextDaily()}`;
  dom.dailyNextNote.textContent = label;
  dom.dailyNextNote.classList.remove("hidden");
  dom.dailyCountdown.textContent = label;
  dom.dailyCountdown.classList.remove("hidden");
}

function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return getDefaultStats();
    const parsed = JSON.parse(raw);
    const base = getDefaultStats();
    return {
      ...base,
      ...parsed,
      distribution: { ...base.distribution, ...(parsed.distribution || {}) },
    };
  } catch {
    return getDefaultStats();
  }
}

function saveStats() {
  localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(state.stats));
}

function syncDailyStatsIfFinished() {
  if (state.mode !== "daily" || !state.finished) return;
  const dateKey = getTodayKey();
  if (state.stats.lastCompletedDate === dateKey) return;
  state.stats = recordDailyResult(state.stats, {
    dateKey,
    won: state.won,
    attempts: state.guesses.length,
  });
  saveStats();
}

function openStatsModal() {
  const s = state.stats;
  const winRate = s.played > 0 ? Math.round((s.wins / s.played) * 100) : 0;
  dom.statPlayed.textContent = String(s.played);
  dom.statWinrate.textContent = `${winRate}%`;
  dom.statStreak.textContent = String(s.currentStreak);
  dom.statMaxStreak.textContent = String(s.maxStreak);

  const values = [];
  for (let i = 1; i <= MAX_ATTEMPTS; i++) {
    values.push(s.distribution[String(i)] || 0);
  }
  const maxVal = Math.max(1, ...values);
  const wonToday =
    state.mode === "daily" &&
    state.finished &&
    state.won &&
    s.lastWonDate === getTodayKey();
  const todayAttempts = wonToday ? state.guesses.length : -1;

  dom.statsDistribution.innerHTML = "";
  for (let i = 1; i <= MAX_ATTEMPTS; i++) {
    const count = s.distribution[String(i)] || 0;
    const pct = count > 0 ? Math.max(10, Math.round((count / maxVal) * 100)) : 8;
    const row = document.createElement("div");
    row.className = "dist-row";
    row.innerHTML = `
      <span class="dist-num">${i}</span>
      <div class="dist-bar-wrap">
        <div class="dist-bar${i === todayAttempts ? " today" : ""}" style="width:${pct}%">${count}</div>
      </div>
    `;
    dom.statsDistribution.appendChild(row);
  }

  dom.backupPanel.classList.add("hidden");
  dom.backupFeedback.classList.add("hidden");
  dom.statsModal.classList.remove("hidden");
}

function setBackupFeedback(msg, isError = false) {
  dom.backupFeedback.textContent = msg;
  dom.backupFeedback.classList.toggle("backup-error", isError);
  dom.backupFeedback.classList.remove("hidden");
}

async function handleExportProgress() {
  const code = exportProgressCode({
    stats: state.stats,
    collection: state.collection,
    practiceStreak: state.practiceStreak,
  });
  dom.backupTextarea.value = code;
  dom.backupTextarea.readOnly = true;
  dom.btnApplyBackup.classList.add("hidden");
  dom.backupPanel.classList.remove("hidden");
  try {
    if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
    await navigator.clipboard.writeText(code);
    setBackupFeedback("¡Código de respaldo copiado al portapapeles!");
  } catch {
    dom.backupTextarea.focus();
    dom.backupTextarea.select();
    setBackupFeedback("Copia este código para guardar tu progreso.");
  }
}

function handleOpenImportProgress() {
  dom.backupTextarea.value = "";
  dom.backupTextarea.readOnly = false;
  dom.btnApplyBackup.classList.remove("hidden");
  dom.backupFeedback.classList.add("hidden");
  dom.backupPanel.classList.remove("hidden");
  dom.backupTextarea.focus();
}

function handleApplyBackup() {
  const validLeafIds = new Set(state.nodes.filter((n) => n.isLeaf).map((n) => n.id));
  const imported = importProgressCode(dom.backupTextarea.value.trim(), validLeafIds);
  if (!imported) {
    setBackupFeedback("El código no es válido o está incompleto.", true);
    return;
  }
  state.stats = imported.stats;
  state.collection = imported.collection;
  state.practiceStreak = imported.practiceStreak;
  saveStats();
  saveCollection();
  savePracticeStreak();
  updateCollectionButtonTitle();
  renderPracticeStreak();
  openStatsModal();
  dom.backupPanel.classList.remove("hidden");
  dom.btnApplyBackup.classList.add("hidden");
  setBackupFeedback(`¡Progreso restaurado! (${state.collection.size}/${validLeafIds.size} en colección)`);
}

function isAnyModalOpen() {
  return [
    dom.helpModal,
    dom.resultModal,
    dom.statsModal,
    dom.challengeModal,
    dom.collectionModal,
  ].some((m) => !m.classList.contains("hidden"));
}

function focusSearchIfDesktop() {
  if (window.innerWidth >= 960 && !state.finished && !isAnyModalOpen()) {
    dom.input.focus();
  }
}

function loadCollection() {
  try {
    const raw = localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function saveCollection() {
  localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify([...state.collection]));
}

function updateCollectionButtonTitle() {
  const total = state.nodes.filter((n) => n.isLeaf).length || 80;
  dom.btnCollection.title = `Colección (${state.collection.size}/${total})`;
}

function unlockParticle(particleId) {
  if (!particleId || !state.nodeMap[particleId]?.isLeaf) return;
  if (state.collection.has(particleId)) return;
  state.collection.add(particleId);
  saveCollection();
  updateCollectionButtonTitle();
}

function renderCollectionDetail(node) {
  const pathNames = getPathToRoot(node.id, state.nodeMap)
    .map((id) => state.nodeMap[id].name)
    .join(" → ");
  const m = node.meta;
  dom.collectionDetail.innerHTML = `
    <div class="collection-detail-head">
      <div>
        <span class="badge-muted">${escapeHtml(pathNames)}</span>
        <h3>${escapeHtml(node.name)} <span class="node-symbol">${formatSymbolHtml(m.symbol)}</span></h3>
      </div>
      <button id="btn-close-col-detail" class="icon-btn-sm" type="button" aria-label="Cerrar detalle">✕</button>
    </div>
    <div class="inspector-visual">${renderParticleIllustration(node)}</div>
    <p class="inspector-desc">${escapeHtml(m.hint)}</p>
    <div class="inspector-meta">
      <span class="meta-chip">Carga: <strong>${escapeHtml(m.charge)}</strong></span>
      <span class="meta-chip">Espín: <strong>${escapeHtml(m.spin)}</strong></span>
      <span class="meta-chip">Masa: <strong>${escapeHtml(m.mass)}</strong></span>
      <span class="meta-chip">Año: <strong>${escapeHtml(m.year)}</strong></span>
      <span class="meta-chip">Composición: <strong>${escapeHtml(m.composition)}</strong></span>
      <span class="meta-chip">Interacciones: <strong>${escapeHtml(m.interactions)}</strong></span>
      <span class="meta-chip">Estabilidad: <strong>${escapeHtml(m.stability)}</strong></span>
    </div>
  `;
  dom.collectionDetail.querySelector("#btn-close-col-detail")?.addEventListener("click", () => {
    dom.collectionDetail.classList.add("hidden");
    dom.collectionGroups.querySelectorAll(".collection-item.selected").forEach((el) => {
      el.classList.remove("selected");
    });
  });
  dom.collectionDetail.classList.remove("hidden");
  dom.collectionDetail.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function openCollectionModal() {
  const allLeaves = state.nodes.filter((n) => n.isLeaf);
  const total = allLeaves.length;
  const unlocked = allLeaves.filter((n) => state.collection.has(n.id)).length;
  const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;

  dom.collectionProgressText.textContent = `${unlocked} / ${total} descubiertas (${pct}%)`;
  dom.collectionProgressFill.style.width = `${pct}%`;
  dom.collectionDetail.classList.add("hidden");
  dom.collectionGroups.innerHTML = "";

  const topBranches = ["elementales", "compuestas", "cuasiparticulas", "hipoteticas"];
  for (const branchId of topBranches) {
    const branchNode = state.nodeMap[branchId];
    if (!branchNode) continue;
    const branchLeaves = allLeaves
      .filter((n) => getPathToRoot(n.id, state.nodeMap).includes(branchId))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
    const branchUnlocked = branchLeaves.filter((n) => state.collection.has(n.id)).length;

    const section = document.createElement("section");
    const title = document.createElement("h3");
    title.className = "collection-group-title";
    title.innerHTML = `<span>${escapeHtml(branchNode.name)}</span><span class="badge-muted">${branchUnlocked} / ${branchLeaves.length}</span>`;
    section.appendChild(title);

    const grid = document.createElement("div");
    grid.className = "collection-grid";

    for (const leaf of branchLeaves) {
      const isUnlocked = state.collection.has(leaf.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `collection-item${isUnlocked ? "" : " locked"}`;
      if (isUnlocked) {
        btn.innerHTML = `<span>${escapeHtml(leaf.name)}</span><span class="node-symbol">${formatSymbolHtml(leaf.meta.symbol)}</span>`;
        btn.addEventListener("click", () => {
          dom.collectionGroups.querySelectorAll(".collection-item.selected").forEach((el) => {
            el.classList.remove("selected");
          });
          btn.classList.add("selected");
          renderCollectionDetail(leaf);
        });
      } else {
        btn.disabled = true;
        btn.textContent = "???";
      }
      grid.appendChild(btn);
    }

    section.appendChild(grid);
    dom.collectionGroups.appendChild(section);
  }

  setCollectionView(state.collectionView);
  renderCollectionTree();
  dom.collectionModal.classList.remove("hidden");
}

function setCollectionView(view) {
  state.collectionView = view;
  dom.btnColCards.classList.toggle("active", view === "cards");
  dom.btnColTree.classList.toggle("active", view === "tree");
  dom.collectionGroups.classList.toggle("hidden", view !== "cards");
  dom.collectionTreeView.classList.toggle("hidden", view !== "tree");
}

function renderCollectionTree() {
  const childrenMap = {};
  for (const n of state.nodes) childrenMap[n.id] = [];
  for (const n of state.nodes) {
    if (n.parentId && childrenMap[n.parentId]) childrenMap[n.parentId].push(n.id);
  }

  function buildSubtree(nodeId) {
    const node = state.nodeMap[nodeId];
    const wrap = document.createElement("div");
    wrap.className = "col-tree-node";

    const rawKids = childrenMap[nodeId] || [];
    const cats = rawKids
      .filter((id) => !state.nodeMap[id].isLeaf)
      .sort((a, b) => state.nodeMap[a].name.localeCompare(state.nodeMap[b].name, "es"));
    const leaves = rawKids
      .filter((id) => state.nodeMap[id].isLeaf)
      .sort((a, b) => state.nodeMap[a].name.localeCompare(state.nodeMap[b].name, "es"));

    const total = countDescendantLeaves(nodeId, state.nodes);
    const unlocked = state.nodes.filter(
      (n) => n.isLeaf && state.collection.has(n.id) && getPathToRoot(n.id, state.nodeMap).includes(nodeId)
    ).length;

    const head = document.createElement("div");
    head.className = "col-tree-head";
    head.innerHTML = `<span>${escapeHtml(node.name)}</span><span class="badge-muted">${unlocked}/${total}</span>`;
    wrap.appendChild(head);

    if (cats.length > 0 || leaves.length > 0) {
      const childrenWrap = document.createElement("div");
      childrenWrap.className = "col-tree-children";

      if (leaves.length > 0) {
        const leafRow = document.createElement("div");
        leafRow.className = "col-tree-leaves";
        for (const lid of leaves) {
          const leaf = state.nodeMap[lid];
          const isUnlocked = state.collection.has(lid);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `collection-item col-tree-leaf${isUnlocked ? "" : " locked"}`;
          if (isUnlocked) {
            btn.innerHTML = `<span>${escapeHtml(leaf.name)}</span><span class="node-symbol">${formatSymbolHtml(leaf.meta.symbol)}</span>`;
            btn.addEventListener("click", () => {
              dom.collectionTreeView.querySelectorAll(".collection-item.selected").forEach((el) => {
                el.classList.remove("selected");
              });
              btn.classList.add("selected");
              renderCollectionDetail(leaf);
            });
          } else {
            btn.disabled = true;
            btn.textContent = "???";
          }
          leafRow.appendChild(btn);
        }
        childrenWrap.appendChild(leafRow);
      }

      for (const cid of cats) {
        childrenWrap.appendChild(buildSubtree(cid));
      }

      wrap.appendChild(childrenWrap);
    }

    return wrap;
  }

  dom.collectionTreeView.innerHTML = "";
  dom.collectionTreeView.appendChild(buildSubtree("root"));
}

function populateChallengeSelect(filterQuery = "") {
  const q = normalizeText(filterQuery);
  const leaves = state.nodes
    .filter((n) => n.isLeaf)
    .filter((n) => {
      if (!q) return true;
      const inName = normalizeText(n.name).includes(q);
      const inSym = normalizeText(n.meta?.symbol || "").includes(q);
      const inSyn = (n.synonyms || []).some((s) => normalizeText(s).includes(q));
      return inName || inSym || inSyn;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  dom.challengeParticleSelect.innerHTML = "";
  for (const node of leaves) {
    const opt = document.createElement("option");
    opt.value = node.id;
    opt.textContent = node.meta?.symbol ? `${node.name} (${node.meta.symbol})` : node.name;
    dom.challengeParticleSelect.appendChild(opt);
  }
  dom.challengeMatchCount.textContent = String(leaves.length);
  dom.btnCopyChallenge.disabled = leaves.length === 0;
}

function buildChallengeUrl(particleId) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("reto", encodeChallengeId(particleId));
  return url.toString();
}

function clearChallengeParamFromUrl() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("reto")) return;
  url.searchParams.delete("reto");
  const clean = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(null, "", clean);
}

function openChallengeModal(preferredId = null) {
  dom.challengeSearch.value = "";
  populateChallengeSelect("");
  if (preferredId && state.nodeMap[preferredId]?.isLeaf) {
    dom.challengeParticleSelect.value = preferredId;
  } else if (state.finished && state.target?.id) {
    dom.challengeParticleSelect.value = state.target.id;
  }
  dom.challengeFeedback.classList.add("hidden");
  dom.challengeFallback.classList.add("hidden");
  dom.challengeModal.classList.remove("hidden");
  setTimeout(() => dom.challengeSearch.focus(), 40);
}

function selectRandomChallengeParticle() {
  const options = dom.challengeParticleSelect.options;
  if (options.length === 0) return;
  dom.challengeParticleSelect.selectedIndex = Math.floor(Math.random() * options.length);
}

async function copyTextWithFeedback(text, successMsg, feedbackEl, fallbackWrap, fallbackText) {
  if (state.challengeFeedbackTimer) {
    clearTimeout(state.challengeFeedbackTimer);
    state.challengeFeedbackTimer = null;
  }

  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard API unavailable");
    }
    await navigator.clipboard.writeText(text);
    fallbackWrap.classList.add("hidden");
    feedbackEl.textContent = successMsg;
    feedbackEl.classList.remove("hidden");
    state.challengeFeedbackTimer = setTimeout(() => {
      feedbackEl.classList.add("hidden");
    }, 3000);
  } catch {
    feedbackEl.classList.add("hidden");
    fallbackText.value = text;
    fallbackWrap.classList.remove("hidden");
    fallbackText.focus();
    fallbackText.select();
  }
}

function copyChallengeUrl(particleId, feedbackEl, fallbackWrap, fallbackText) {
  const url = buildChallengeUrl(particleId);
  return copyTextWithFeedback(
    url,
    "¡Enlace de reto copiado al portapapeles!",
    feedbackEl,
    fallbackWrap,
    fallbackText
  );
}

function copyCombinedResultAndChallenge() {
  const url = buildChallengeUrl(state.target.id);
  const text = generateChallengeShareText({
    guesses: state.guesses,
    won: state.won,
    challengeUrl: url,
  });
  return copyTextWithFeedback(
    text,
    "¡Resultado y enlace de reto copiados!",
    dom.shareFeedback,
    dom.shareFallback,
    dom.shareFallbackText
  );
}

function startChallengeRound(targetId) {
  const target = state.nodeMap[targetId];
  if (!target || !target.isLeaf) {
    clearChallengeParamFromUrl();
    startMode("daily");
    return;
  }

  state.mode = "challenge";
  state.target = target;
  state.guesses = [];
  state.won = false;
  state.finished = false;
  state.gaveUp = false;
  state.expandTargetPath = true;
  state.lastGuessedId = null;
  state.lastImprovedLcaId = null;
  state.prevBestDepth = 0;
  resetGiveUpConfirm();
  dom.input.value = "";
  dom.inspector.classList.add("hidden");
  closeAutocomplete();

  dom.tabDaily.classList.remove("active");
  dom.tabDaily.setAttribute("aria-selected", "false");
  dom.tabPractice.classList.remove("active");
  dom.tabPractice.setAttribute("aria-selected", "false");
  dom.btnNewPractice.classList.add("hidden");
  dom.challengeBanner.classList.remove("hidden");
  renderAll();
  focusSearchIfDesktop();
}

function setMobileView(view) {
  state.mobileView = view;
  dom.appLayout.dataset.mobileView = view;
  dom.btnMobileControls.classList.toggle("active", view === "controls");
  dom.btnMobileTree.classList.toggle("active", view === "tree");

  if (view === "tree" && state.lastTreeData) {
    requestAnimationFrame(() => renderTree(state.lastTreeData));
  }
}

async function init() {
  initTheme();
  updateSoundButton();
  state.stats = loadStats();
  state.collection = loadCollection();
  state.practiceStreak = loadPracticeStreak();
  try {
    const res = await fetch("./particles.json");
    if (!res.ok) throw new Error("No se pudo cargar particles.json");
    state.nodes = await res.json();
    state.nodeMap = buildNodeMap(state.nodes);

    updateCollectionButtonTitle();
    populateChallengeSelect();
    bindEvents();

    const params = new URLSearchParams(window.location.search);
    const challengeCode = params.get("reto");
    const decodedId = challengeCode ? decodeChallengeId(challengeCode) : null;
    if (decodedId && state.nodeMap[decodedId]?.isLeaf) {
      startChallengeRound(decodedId);
    } else {
      if (challengeCode) clearChallengeParamFromUrl();
      startMode("daily");
    }

    if (state.countdownInterval) clearInterval(state.countdownInterval);
    state.countdownInterval = setInterval(updateDailyCountdown, 1000);

    if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  } catch (err) {
    dom.statusBanner.textContent =
      "Error cargando particles.json. Asegúrate de abrir el sitio desde un servidor local (ej. Live Server o Vercel).";
    dom.statusBanner.classList.add("error");
    console.error(err);
  }
}

function bindEvents() {
  dom.btnCollection.addEventListener("click", openCollectionModal);
  dom.btnChallenge.addEventListener("click", () => openChallengeModal());
  dom.btnStats.addEventListener("click", openStatsModal);
  dom.btnSound.addEventListener("click", toggleSound);
  dom.btnTheme.addEventListener("click", toggleTheme);
  dom.tabDaily.addEventListener("click", () => startMode("daily"));
  dom.tabPractice.addEventListener("click", () => startMode("practice"));
  dom.btnExitChallenge.addEventListener("click", () => startMode("daily"));
  dom.btnViewResult.addEventListener("click", openResultModal);
  dom.btnGiveUp.addEventListener("click", handleGiveUpClick);
  dom.btnNewPractice.addEventListener("click", () => {
    if (state.mode === "practice" && state.guesses.length > 0 && !state.finished) {
      state.practiceStreak.current = 0;
      savePracticeStreak();
    }
    startPracticeRound();
  });

  dom.btnMobileControls.addEventListener("click", () => setMobileView("controls"));
  dom.btnMobileTree.addEventListener("click", () => setMobileView("tree"));
  dom.btnJumpTree.addEventListener("click", () => setMobileView("tree"));

  dom.btnToggleFullPath.addEventListener("click", () => {
    state.expandTargetPath = !state.expandTargetPath;
    renderAll();
  });

  dom.btnToggleDiscarded.addEventListener("click", () => {
    state.hideDiscarded = !state.hideDiscarded;
    if (state.lastTreeData) renderTree(state.lastTreeData);
  });

  window.addEventListener("resize", () => {
    if (state.resizeTimer) clearTimeout(state.resizeTimer);
    state.resizeTimer = setTimeout(() => {
      if (state.lastTreeData && dom.treeViewport.clientWidth > 0) {
        renderTree(state.lastTreeData);
      }
    }, 150);
  });

  dom.input.addEventListener("input", handleInput);
  dom.input.addEventListener("focus", handleInput);
  dom.input.addEventListener("keydown", handleKeyDown);

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".autocomplete-wrap")) {
      closeAutocomplete();
    }
  });

  dom.guessForm.addEventListener("submit", (e) => {
    e.preventDefault();
    submitCurrentInput();
  });

  dom.btnCloseInspector.addEventListener("click", () => {
    dom.inspector.classList.add("hidden");
  });

  dom.btnHelp.addEventListener("click", () => dom.helpModal.classList.remove("hidden"));
  dom.btnCloseHelp.addEventListener("click", () => dom.helpModal.classList.add("hidden"));
  dom.btnStartPlaying.addEventListener("click", () => dom.helpModal.classList.add("hidden"));

  dom.btnCloseStats.addEventListener("click", () => dom.statsModal.classList.add("hidden"));
  dom.btnExportProgress.addEventListener("click", handleExportProgress);
  dom.btnImportProgress.addEventListener("click", handleOpenImportProgress);
  dom.btnApplyBackup.addEventListener("click", handleApplyBackup);
  dom.btnCloseCollection.addEventListener("click", () => dom.collectionModal.classList.add("hidden"));
  dom.btnColCards.addEventListener("click", () => setCollectionView("cards"));
  dom.btnColTree.addEventListener("click", () => setCollectionView("tree"));
  dom.btnCloseChallenge.addEventListener("click", () => dom.challengeModal.classList.add("hidden"));
  dom.challengeSearch.addEventListener("input", () => populateChallengeSelect(dom.challengeSearch.value));
  dom.btnChallengeRandom.addEventListener("click", selectRandomChallengeParticle);
  dom.btnCopyChallenge.addEventListener("click", () => {
    if (!dom.challengeParticleSelect.value) return;
    copyChallengeUrl(
      dom.challengeParticleSelect.value,
      dom.challengeFeedback,
      dom.challengeFallback,
      dom.challengeFallbackText
    );
  });

  dom.btnCloseResult.addEventListener("click", () => dom.resultModal.classList.add("hidden"));
  dom.btnChallengeSame.addEventListener("click", copyCombinedResultAndChallenge);
  dom.btnPlayAgain.addEventListener("click", () => {
    dom.resultModal.classList.add("hidden");
    startMode("practice", true);
  });

  dom.btnShare.addEventListener("click", handleShare);

  for (const modal of [
    dom.helpModal,
    dom.resultModal,
    dom.statsModal,
    dom.challengeModal,
    dom.collectionModal,
  ]) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "/") {
      const tag = document.activeElement?.tagName || "";
      if (
        !["INPUT", "TEXTAREA", "SELECT"].includes(tag) &&
        !state.finished &&
        !isAnyModalOpen()
      ) {
        e.preventDefault();
        dom.input.focus();
      }
      return;
    }

    if (e.key !== "Escape") return;
    if (!dom.helpModal.classList.contains("hidden")) {
      dom.helpModal.classList.add("hidden");
    } else if (!dom.collectionModal.classList.contains("hidden")) {
      dom.collectionModal.classList.add("hidden");
    } else if (!dom.statsModal.classList.contains("hidden")) {
      dom.statsModal.classList.add("hidden");
    } else if (!dom.challengeModal.classList.contains("hidden")) {
      dom.challengeModal.classList.add("hidden");
    } else if (!dom.resultModal.classList.contains("hidden")) {
      dom.resultModal.classList.add("hidden");
    }
  });
}

function startMode(mode, forceNewPractice = false) {
  const prevMode = state.mode;
  if (mode === prevMode && !forceNewPractice && state.target) return;

  clearChallengeParamFromUrl();
  state.mode = mode;

  dom.tabDaily.classList.toggle("active", mode === "daily");
  dom.tabDaily.setAttribute("aria-selected", String(mode === "daily"));
  dom.tabPractice.classList.toggle("active", mode === "practice");
  dom.tabPractice.setAttribute("aria-selected", String(mode === "practice"));
  dom.btnNewPractice.classList.toggle("hidden", mode !== "practice");
  dom.challengeBanner.classList.add("hidden");
  dom.inspector.classList.add("hidden");
  resetGiveUpConfirm();
  closeAutocomplete();

  if (mode === "daily") {
    loadDailyRound();
  } else {
    startPracticeRound();
  }
}

function loadDailyRound() {
  const todayKey = getTodayKey();
  state.target = getDailyTarget(state.nodes);
  state.guesses = [];
  state.won = false;
  state.finished = false;
  state.gaveUp = false;
  state.expandTargetPath = true;
  state.lastGuessedId = null;
  state.lastImprovedLcaId = null;
  state.prevBestDepth = 0;
  resetGiveUpConfirm();
  dom.input.value = "";
  closeAutocomplete();

  const savedRaw = localStorage.getItem(STORAGE_KEY_PREFIX + todayKey);
  if (savedRaw) {
    try {
      const saved = JSON.parse(savedRaw);
      if (saved.targetId === state.target.id && Array.isArray(saved.guessIds)) {
        const seen = new Set();
        for (const gid of saved.guessIds) {
          if (state.guesses.length >= MAX_ATTEMPTS) break;
          const node = state.nodeMap[gid];
          if (node && node.isLeaf && !seen.has(gid)) {
            seen.add(gid);
            const evalRes = evaluateGuess(gid, state.target.id, state.nodeMap);
            state.guesses.push(evalRes);
            state.prevBestDepth = Math.max(state.prevBestDepth, evalRes.sharedDepth);
          }
        }
        const last = state.guesses[state.guesses.length - 1];
        state.won = Boolean(last?.isCorrect);
        state.finished = state.won || state.guesses.length >= MAX_ATTEMPTS;
        if (state.won) unlockParticle(state.target.id);
        syncDailyStatsIfFinished();
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY_PREFIX + todayKey);
    }
  }

  renderAll();
  focusSearchIfDesktop();
}

function saveDailyProgress() {
  if (state.mode !== "daily") return;
  const todayKey = getTodayKey();
  const payload = {
    targetId: state.target.id,
    guessIds: state.guesses.map((g) => g.guessId),
  };
  localStorage.setItem(STORAGE_KEY_PREFIX + todayKey, JSON.stringify(payload));
}

function startPracticeRound() {
  const prevId = state.target?.id || null;
  state.target = getRandomTarget(state.nodes, prevId);
  state.guesses = [];
  state.won = false;
  state.finished = false;
  state.gaveUp = false;
  state.expandTargetPath = true;
  state.lastGuessedId = null;
  state.lastImprovedLcaId = null;
  state.prevBestDepth = 0;
  resetGiveUpConfirm();
  dom.input.value = "";
  dom.inspector.classList.add("hidden");
  renderAll();
  focusSearchIfDesktop();
}

function getGuessedIdSet() {
  return new Set(state.guesses.map((g) => g.guessId));
}

function handleInput() {
  if (state.finished) return;
  const query = dom.input.value;
  state.currentSuggestions = searchParticles(query, state.nodes, getGuessedIdSet());
  state.activeSuggestionIndex = query.trim() && state.currentSuggestions.length > 0 ? 0 : -1;
  renderAutocomplete();
}

function handleKeyDown(e) {
  if (dom.autocompleteList.classList.contains("hidden")) return;
  const len = state.currentSuggestions.length;
  if (len === 0) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    state.activeSuggestionIndex = (state.activeSuggestionIndex + 1) % len;
    renderAutocomplete();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    state.activeSuggestionIndex =
      state.activeSuggestionIndex <= 0 ? len - 1 : state.activeSuggestionIndex - 1;
    renderAutocomplete();
  } else if (e.key === "Escape") {
    closeAutocomplete();
  } else if (e.key === "Enter" && state.activeSuggestionIndex >= 0) {
    e.preventDefault();
    const chosen = state.currentSuggestions[state.activeSuggestionIndex];
    if (chosen) submitGuess(chosen.id);
  }
}

function renderAutocomplete() {
  if (state.currentSuggestions.length === 0) {
    closeAutocomplete();
    return;
  }

  dom.autocompleteList.innerHTML = "";
  state.currentSuggestions.forEach((node, idx) => {
    const li = document.createElement("li");
    li.className = `autocomplete-item${idx === state.activeSuggestionIndex ? " active" : ""}`;
    li.setAttribute("role", "option");
    li.innerHTML = `
      <span>${escapeHtml(node.name)}</span>
      <span class="autocomplete-symbol">${formatSymbolHtml(node.meta?.symbol || "")}</span>
    `;
    li.addEventListener("mousedown", (e) => {
      e.preventDefault();
      submitGuess(node.id);
    });
    dom.autocompleteList.appendChild(li);
  });

  dom.autocompleteList.classList.remove("hidden");
  dom.input.setAttribute("aria-expanded", "true");

  const activeItem = dom.autocompleteList.querySelector(".autocomplete-item.active");
  if (activeItem) {
    activeItem.scrollIntoView({ block: "nearest" });
  }
}

function closeAutocomplete() {
  dom.autocompleteList.classList.add("hidden");
  dom.input.setAttribute("aria-expanded", "false");
}

function submitCurrentInput() {
  if (state.finished) return;
  const query = dom.input.value.trim();
  if (!query) return;

  const matches = searchParticles(query, state.nodes, getGuessedIdSet());
  if (matches.length === 0) {
    setStatus("No encontramos esa partícula o ya la intentaste.", "error");
    return;
  }
  submitGuess(matches[0].id);
}

function submitGuess(particleId) {
  if (state.finished || getGuessedIdSet().has(particleId)) return;
  resetGiveUpConfirm();
  state.gaveUp = false;

  const prevDepth = state.prevBestDepth;
  const result = evaluateGuess(particleId, state.target.id, state.nodeMap);
  state.guesses.push(result);
  state.lastGuessedId = particleId;
  state.lastImprovedLcaId = result.sharedDepth > prevDepth ? result.lcaId : null;
  state.prevBestDepth = Math.max(prevDepth, result.sharedDepth);

  if (result.isCorrect) {
    state.won = true;
    state.finished = true;
    unlockParticle(state.target.id);
    if (state.mode === "practice") {
      state.practiceStreak.current += 1;
      state.practiceStreak.best = Math.max(state.practiceStreak.best, state.practiceStreak.current);
      savePracticeStreak();
    }
    playWinSound();
    launchConfetti();
  } else if (state.guesses.length >= MAX_ATTEMPTS) {
    state.finished = true;
    if (state.mode === "practice") {
      state.practiceStreak.current = 0;
      savePracticeStreak();
    }
    playLoseSound();
  } else if (result.sharedDepth > prevDepth) {
    playCloserSound();
  } else {
    playGuessSound();
  }

  saveDailyProgress();
  syncDailyStatsIfFinished();
  dom.input.value = "";
  closeAutocomplete();
  renderAll({ animate: true });

  if (state.finished) {
    setTimeout(openResultModal, 380);
  } else {
    focusSearchIfDesktop();
  }
}

function setStatus(message, variant = "") {
  dom.statusBanner.textContent = message;
  dom.statusBanner.className = `status-banner${variant ? " " + variant : ""}`;
}

function renderAll({ animate = false } = {}) {
  dom.attemptsPill.textContent = `${state.guesses.length} / ${MAX_ATTEMPTS}`;
  dom.input.disabled = state.finished;
  dom.btnSubmit.disabled = state.finished;
  dom.btnViewResult.classList.toggle("hidden", !state.finished);
  dom.btnGiveUp.classList.toggle("hidden", state.mode === "daily" || state.finished);
  dom.btnJumpTree.classList.toggle("hidden", state.guesses.length === 0);

  if (state.guesses.length === 0 && !state.finished) {
    setStatus("Empieza eligiendo cualquier partícula para revelar su rama en el árbol.");
  } else if (state.won) {
    setStatus(
      `¡Correcto! Descubriste ${state.target.name} en ${state.guesses.length} ${
        state.guesses.length === 1 ? "intento" : "intentos"
      }.`,
      "success"
    );
  } else if (state.finished) {
    const prefix = state.gaveUp ? "Te rendiste." : "Se acabaron los intentos.";
    setStatus(`${prefix} La partícula secreta era ${state.target.name}.`, "error");
  } else {
    const last = state.guesses[state.guesses.length - 1];
    const lastNode = state.nodeMap[last.guessId];
    setStatus(
      `${lastNode.name} comparte rama con el objetivo en «${last.lca.name}» (a ${last.stepsFromTarget} ${
        last.stepsFromTarget === 1 ? "nivel" : "niveles"
      }).`
    );
  }

  updateDailyCountdown();
  renderPracticeStreak();
  const treeData = buildDiscoveredTree(state.guesses, state.target.id, state.nodeMap, state.finished, {
    expandTargetPath: state.expandTargetPath,
  });
  renderHints();
  renderHistory(treeData);
  renderTree(treeData, { animate });
}

function renderHints() {
  const attempts = state.guesses.length;
  const meta = state.target.meta;

  const hints = [
    {
      unlockAt: 2,
      label: "Pista 1 · Interacciones y Estabilidad",
      value: `${meta.interactions} · ${meta.stability}`,
    },
    {
      unlockAt: 4,
      label: "Pista 2 · Carga y Espín",
      value: `Carga: ${meta.charge} · Espín: ${meta.spin}`,
    },
    {
      unlockAt: 6,
      label: "Pista 3 · Masa y Año",
      value: `Masa: ${meta.mass} · Año: ${meta.year}`,
    },
    {
      unlockAt: 8,
      label: "Pista 4 · Nota de laboratorio",
      value: meta.hint,
    },
  ];

  let unlockedCount = 0;
  dom.hintsContainer.innerHTML = "";

  for (const h of hints) {
    const unlocked = state.finished || attempts >= h.unlockAt;
    if (unlocked) unlockedCount++;

    const div = document.createElement("div");
    div.className = `hint-box ${unlocked ? "unlocked" : "locked"}`;
    div.innerHTML = `
      <span class="hint-label">${escapeHtml(h.label)}</span>
      <div>${escapeHtml(unlocked ? h.value : `Se desbloquea tras ${h.unlockAt} intentos`)}</div>
    `;
    dom.hintsContainer.appendChild(div);
  }

  dom.hintProgress.textContent = `${unlockedCount} / ${hints.length} desbloqueadas`;
}

function renderHistory(treeData) {
  dom.guessHistory.innerHTML = "";
  if (state.guesses.length === 0) {
    dom.guessHistory.innerHTML = `<li class="empty-state">Aún no has realizado intentos.</li>`;
    dom.closestBranchBadge.classList.add("hidden");
    return;
  }

  dom.closestBranchBadge.textContent = `Rama: ${state.nodeMap[treeData.bestLcaId].name}`;
  dom.closestBranchBadge.classList.remove("hidden");

  [...state.guesses].reverse().forEach((g, revIdx) => {
    const attemptNum = state.guesses.length - revIdx;
    const node = state.nodeMap[g.guessId];
    const li = document.createElement("li");
    li.className = `history-item${g.isCorrect ? " correct" : ""}`;
    li.tabIndex = 0;

    let distClass = "";
    let distText = `A ${g.stepsFromTarget} niv.`;
    if (g.isCorrect) {
      distClass = "hot";
      distText = "¡Exacto!";
    } else if (g.stepsFromTarget <= 1) {
      distClass = "warm";
      distText = "Muy cerca";
    }

    li.innerHTML = `
      <div class="history-main">
        <strong>#${attemptNum} ${escapeHtml(node.name)} <span class="node-symbol">${formatSymbolHtml(
          node.meta?.symbol || ""
        )}</span></strong>
        <span class="history-lca">Ancestro común: ${escapeHtml(g.lca.name)}</span>
      </div>
      <span class="distance-pill ${distClass}">${escapeHtml(distText)}</span>
    `;
    li.addEventListener("click", () => inspectNode(node.id));
    li.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        inspectNode(node.id);
      }
    });
    dom.guessHistory.appendChild(li);
  });
}

function applyTreeZoom() {
  const { width, height } = state.lastCanvasSize;
  const zoom = state.treeZoom;
  dom.treeRoot.style.width = `${width}px`;
  dom.treeRoot.style.height = `${height}px`;
  dom.treeRoot.style.transform = `scale(${zoom})`;
  dom.treeStage.style.width = `${Math.floor(width * zoom)}px`;
  dom.treeStage.style.height = `${Math.ceil(height * zoom)}px`;
}

function showNodeTooltip(node, anchorEl) {
  if (!node || window.innerWidth < 960) return;
  if (node.isLeaf && node.meta) {
    dom.treeTooltip.innerHTML = `
      <strong>${escapeHtml(node.name)} <span class="node-symbol">${formatSymbolHtml(node.meta.symbol)}</span></strong>
      <div class="tip-meta">
        <span>Q: ${escapeHtml(node.meta.charge)}</span>
        <span>S: ${escapeHtml(node.meta.spin)}</span>
        <span>${escapeHtml(node.meta.mass)}</span>
      </div>
    `;
  } else {
    const leafCount = countDescendantLeaves(node.id, state.nodes);
    dom.treeTooltip.innerHTML = `
      <strong>${escapeHtml(node.name)}</strong>
      <div>${leafCount} ${leafCount === 1 ? "partícula" : "partículas"} en esta rama</div>
    `;
  }

  dom.treeTooltip.classList.remove("hidden");
  const panelRect = anchorEl.closest(".tree-panel")?.getBoundingClientRect();
  const rect = anchorEl.getBoundingClientRect();
  if (!panelRect) return;

  const tipW = dom.treeTooltip.offsetWidth || 200;
  const tipH = dom.treeTooltip.offsetHeight || 56;
  let left = rect.left - panelRect.left + rect.width / 2 - tipW / 2;
  let top = rect.top - panelRect.top - tipH - 8;
  left = Math.max(8, Math.min(panelRect.width - tipW - 8, left));
  if (top < 8) {
    top = rect.bottom - panelRect.top + 8;
  }
  dom.treeTooltip.style.left = `${Math.round(left)}px`;
  dom.treeTooltip.style.top = `${Math.round(top)}px`;
}

function hideNodeTooltip() {
  dom.treeTooltip.classList.add("hidden");
}

function renderTree(treeData, { animate = false } = {}) {
  state.lastTreeData = treeData;
  const { rootId, childrenMap, bestLcaId, confirmedPathIds, discardedNodeIds, nodeHeat } = treeData;

  hideNodeTooltip();
  const totalVisible = Object.keys(childrenMap).length;
  dom.mobileTreeBadge.textContent = String(totalVisible);

  dom.btnToggleFullPath.classList.toggle("hidden", !state.finished);
  dom.btnToggleFullPath.textContent = state.expandTargetPath ? "Vista compacta" : "Ver ruta completa";

  const hasDiscarded = discardedNodeIds.size > 0;
  dom.btnToggleDiscarded.classList.toggle("hidden", !hasDiscarded);
  dom.btnToggleDiscarded.classList.toggle("btn-toggle-active", state.hideDiscarded);
  dom.btnToggleDiscarded.textContent = state.hideDiscarded
    ? "Mostrar descartadas"
    : "Ocultar descartadas";

  if (dom.treeViewport.clientWidth === 0) return;

  dom.treeRoot.classList.toggle("tree-finished", state.finished);
  dom.treeRoot.innerHTML = "";

  const nodesLayer = document.createElement("div");
  nodesLayer.className = "tree-nodes-layer";
  dom.treeRoot.appendChild(nodesLayer);

  const hideDisc = state.hideDiscarded && hasDiscarded;
  const enteringNodeId = animate ? state.lastGuessedId : null;
  const pulseLcaId = animate ? state.lastImprovedLcaId : null;
  const layoutNodes = new Map();

  function buildLayoutNode(nodeId) {
    const isMystery = nodeId === MYSTERY_NODE_ID;
    const node = isMystery ? null : state.nodeMap[nodeId];
    const isConfirmed = isMystery || confirmedPathIds.has(nodeId);
    const isDiscarded = !isMystery && discardedNodeIds.has(nodeId);
    const isLeaf = isMystery || Boolean(node?.isLeaf);
    const heat = isMystery ? "target" : nodeHeat?.[nodeId] || "";

    const el = document.createElement(isMystery ? "span" : "button");
    if (!isMystery) el.type = "button";
    el.className = "tree-node-btn";
    if (heat) el.dataset.heat = heat;

    if (isMystery) {
      el.classList.add("node-mystery");
      el.innerHTML = `<span>? Partícula secreta</span>`;
    } else {
      el.classList.add(isLeaf ? "node-leaf" : "node-category");
      if (nodeId === "root") el.classList.add("node-root");
      if (nodeId === bestLcaId && !state.finished) el.classList.add("node-best-lca");
      if (
        isConfirmed &&
        !(nodeId === bestLcaId && !state.finished) &&
        !(state.finished && nodeId === state.target.id)
      ) {
        el.classList.add("node-on-path");
      }
      if (isDiscarded) el.classList.add("node-discarded");
      if (state.finished && nodeId === state.target.id) el.classList.add("node-correct");
      if (nodeId === enteringNodeId) el.classList.add("node-entering");
      if (nodeId === pulseLcaId) el.classList.add("node-lca-pulse");

      let inner = `<span>${escapeHtml(node.name)}</span>`;
      if (node.meta?.symbol) {
        inner += `<span class="node-symbol">${formatSymbolHtml(node.meta.symbol)}</span>`;
      }
      if (nodeId === bestLcaId && state.guesses.length > 0 && !state.finished) {
        inner += `<span class="node-tag">Más cercano</span>`;
      }
      el.innerHTML = inner;
      el.addEventListener("click", () => {
        hideNodeTooltip();
        inspectNode(nodeId);
      });
      el.addEventListener("mouseenter", () => showNodeTooltip(node, el));
      el.addEventListener("mouseleave", hideNodeTooltip);
      el.addEventListener("focus", () => showNodeTooltip(node, el));
      el.addEventListener("blur", hideNodeTooltip);
    }

    nodesLayer.appendChild(el);

    const childIds = [];
    if (!isMystery) {
      const rawChildren = (childrenMap[nodeId] || []).filter(
        (cid) => !(hideDisc && discardedNodeIds.has(cid))
      );
      const branches = rawChildren
        .filter((cid) => !state.nodeMap[cid].isLeaf)
        .sort((a, b) => state.nodeMap[a].name.localeCompare(state.nodeMap[b].name, "es"));
      const leaves = rawChildren
        .filter((cid) => state.nodeMap[cid].isLeaf)
        .sort((a, b) => {
          if (state.finished) {
            if (a === state.target.id) return -1;
            if (b === state.target.id) return 1;
          }
          return state.nodeMap[a].name.localeCompare(state.nodeMap[b].name, "es");
        });

      childIds.push(...branches);
      if (!state.finished && nodeId === bestLcaId) {
        childIds.push(MYSTERY_NODE_ID);
      }
      childIds.push(...leaves);
    }

    const children = childIds.map(buildLayoutNode);
    const lNode = {
      id: nodeId,
      isMystery,
      isConfirmed,
      isDiscarded,
      isLeaf,
      heat,
      el,
      w: el.offsetWidth,
      h: el.offsetHeight,
      subtreeWidth: 0,
      x: 0,
      y: 0,
      cx: 0,
      children,
    };
    layoutNodes.set(nodeId, lNode);
    return lNode;
  }

  const rootLayout = buildLayoutNode(rootId);

  const H_GAP = 14;
  const V_GAP = 46;
  const STAGGER_Y = 24;
  const PAD_X = 16;
  const PAD_Y = 18;

  function computeWidths(ln) {
    if (ln.children.length === 0) {
      ln.subtreeWidth = ln.w;
      return ln.subtreeWidth;
    }
    let total = 0;
    ln.children.forEach((child, idx) => {
      total += computeWidths(child);
      if (idx > 0) total += H_GAP;
    });
    ln.subtreeWidth = Math.max(ln.w, total);
    return ln.subtreeWidth;
  }

  computeWidths(rootLayout);

  let maxBottom = 0;

  function assignCoords(ln, leftX, topY) {
    ln.cx = leftX + ln.subtreeWidth / 2;
    ln.x = ln.cx - ln.w / 2;
    ln.y = topY;
    maxBottom = Math.max(maxBottom, ln.y + ln.h);

    if (ln.children.length === 0) return;

    const totalChildrenWidth =
      ln.children.reduce((acc, c) => acc + c.subtreeWidth, 0) +
      H_GAP * (ln.children.length - 1);
    let cursorX = ln.cx - totalChildrenWidth / 2;

    const leafChildrenCount = ln.children.filter((c) => c.isLeaf).length;
    let leafIdx = 0;

    for (const child of ln.children) {
      let childY = topY + ln.h + V_GAP;
      if (child.isLeaf && leafChildrenCount >= 2) {
        childY += (leafIdx % 3) * STAGGER_Y;
        leafIdx += 1;
      }
      assignCoords(child, cursorX, childY);
      cursorX += child.subtreeWidth + H_GAP;
    }
  }

  assignCoords(rootLayout, PAD_X, PAD_Y);

  const canvasW = rootLayout.subtreeWidth + PAD_X * 2;
  const canvasH = maxBottom + PAD_Y * 2;

  for (const ln of layoutNodes.values()) {
    ln.el.style.left = `${Math.round(ln.x)}px`;
    ln.el.style.top = `${Math.round(ln.y)}px`;
  }

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "tree-svg");
  svg.setAttribute("width", String(canvasW));
  svg.setAttribute("height", String(canvasH));
  svg.setAttribute("viewBox", `0 0 ${canvasW} ${canvasH}`);

  function drawEdges(ln) {
    for (const child of ln.children) {
      const x1 = ln.cx;
      const y1 = ln.y + ln.h - 2;
      const x2 = child.cx;
      const y2 = child.y + 2;
      const midY = y1 + (y2 - y1) * 0.52;

      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`);

      let edgeClass = "tree-edge ";
      if (child.isMystery) {
        edgeClass += "edge-mystery";
      } else if (ln.isConfirmed && child.isConfirmed) {
        edgeClass += "edge-confirmed";
      } else if (child.isLeaf) {
        edgeClass += "edge-discarded-leaf";
      } else {
        edgeClass += "edge-discarded-branch";
      }
      if (!child.isMystery && (child.id === enteringNodeId || child.id === pulseLcaId)) {
        edgeClass += " edge-entering";
      }
      path.setAttribute("class", edgeClass);
      if (child.heat) path.dataset.heat = child.heat;
      svg.appendChild(path);

      drawEdges(child);
    }
  }

  drawEdges(rootLayout);
  dom.treeRoot.insertBefore(svg, nodesLayer);

  const vw = Math.max(240, dom.treeViewport.clientWidth - 8);
  const vh = Math.max(280, dom.treeViewport.clientHeight - 8);
  const scaleX = vw / canvasW;
  const scaleY = vh / canvasH;
  state.treeZoom = Math.min(1, scaleX, Math.max(0.68, scaleY));

  state.lastCanvasSize = { width: canvasW, height: canvasH };
  applyTreeZoom();

  if (animate) {
    state.lastGuessedId = null;
    state.lastImprovedLcaId = null;
  }
}

function inspectNode(nodeId) {
  const node = state.nodeMap[nodeId];
  if (!node) return;

  dom.inspectorBadge.textContent = node.isLeaf ? "Partícula" : "Categoría taxonómica";
  if (node.meta?.symbol) {
    dom.inspectorTitle.innerHTML = `${escapeHtml(node.name)} (${formatSymbolHtml(node.meta.symbol)})`;
  } else {
    dom.inspectorTitle.textContent = node.name;
  }
  dom.inspectorVisual.innerHTML = renderParticleIllustration(node);
  dom.inspectorDesc.textContent = node.isLeaf ? node.meta.hint : node.description;

  dom.inspectorMeta.innerHTML = "";
  if (node.isLeaf && node.meta) {
    const fields = [
      ["Carga", node.meta.charge],
      ["Espín", node.meta.spin],
      ["Masa", node.meta.mass],
      ["Año", node.meta.year],
      ["Composición", node.meta.composition],
      ["Interacciones", node.meta.interactions],
      ["Estabilidad", node.meta.stability],
    ];
    for (const [k, v] of fields) {
      const chip = document.createElement("span");
      chip.className = "meta-chip";
      chip.innerHTML = `${escapeHtml(k)}: <strong>${escapeHtml(v)}</strong>`;
      dom.inspectorMeta.appendChild(chip);
    }
  } else {
    const count = countDescendantLeaves(node.id, state.nodes);
    const chip = document.createElement("span");
    chip.className = "meta-chip";
    chip.innerHTML = `Rama: <strong>${count} ${count === 1 ? "partícula" : "partículas"}</strong>`;
    dom.inspectorMeta.appendChild(chip);
  }

  dom.inspector.classList.remove("hidden");
}

function openResultModal() {
  const t = state.target;
  const pathNames = getPathToRoot(t.id, state.nodeMap)
    .map((id) => state.nodeMap[id].name)
    .join(" → ");

  dom.resultKicker.textContent =
    state.mode === "daily"
      ? `Reto Diario · ${getTodayKey()}`
      : state.mode === "challenge"
        ? "Reto de un amigo"
        : "Modo Práctica";
  dom.resultTitle.textContent = state.won
    ? "¡Partícula descubierta!"
    : state.gaveUp
      ? "Partida revelada"
      : "Fin de los intentos";
  dom.resultSubtitle.textContent = state.won
    ? `La encontraste en ${state.guesses.length} ${state.guesses.length === 1 ? "intento" : "intentos"}.`
    : `La respuesta correcta era ${t.name}.`;

  dom.resultParticleCard.innerHTML = `
    <p class="summary-path">${escapeHtml(pathNames)}</p>
    <h3 style="margin:0 0 0.45rem;">${escapeHtml(t.name)} <span class="node-symbol">${formatSymbolHtml(
      t.meta.symbol
    )}</span></h3>
    <div class="summary-visual">${renderParticleIllustration(t)}</div>
    <div class="inspector-meta" style="margin-top:0;">
      <span class="meta-chip">Carga: <strong>${escapeHtml(t.meta.charge)}</strong></span>
      <span class="meta-chip">Espín: <strong>${escapeHtml(t.meta.spin)}</strong></span>
      <span class="meta-chip">Masa: <strong>${escapeHtml(t.meta.mass)}</strong></span>
      <span class="meta-chip">Año: <strong>${escapeHtml(t.meta.year)}</strong></span>
      <span class="meta-chip">Composición: <strong>${escapeHtml(t.meta.composition)}</strong></span>
      <span class="meta-chip">Interacciones: <strong>${escapeHtml(t.meta.interactions)}</strong></span>
      <span class="meta-chip">Estabilidad: <strong>${escapeHtml(t.meta.stability)}</strong></span>
    </div>
    <p class="summary-hint">${escapeHtml(t.meta.hint)}</p>
  `;

  if (state.mode === "daily") {
    const s = state.stats;
    dom.resultStreakBadge.textContent = `🔥 Racha diaria: ${s.currentStreak} ${
      s.currentStreak === 1 ? "día" : "días"
    } · Mejor: ${s.maxStreak}`;
    dom.resultStreakBadge.classList.remove("hidden");
  } else if (state.mode === "practice") {
    const p = state.practiceStreak;
    dom.resultStreakBadge.textContent = `🔥 Racha de práctica: ${p.current} · Récord: ${p.best}`;
    dom.resultStreakBadge.classList.remove("hidden");
  } else {
    dom.resultStreakBadge.classList.add("hidden");
  }

  dom.btnPlayAgain.textContent = state.mode === "daily" ? "Jugar en Práctica" : "Nueva partida";
  dom.shareFeedback.classList.add("hidden");
  dom.shareFallback.classList.add("hidden");
  updateDailyCountdown();
  dom.resultModal.classList.remove("hidden");
}

async function handleShare() {
  const text = generateShareText({
    mode: state.mode,
    dateKey: getTodayKey(),
    guesses: state.guesses,
    won: state.won,
  });

  if (state.shareFeedbackTimer) {
    clearTimeout(state.shareFeedbackTimer);
    state.shareFeedbackTimer = null;
  }

  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard API unavailable");
    }
    await navigator.clipboard.writeText(text);
    dom.shareFallback.classList.add("hidden");
    dom.shareFeedback.textContent = "¡Resultado copiado al portapapeles!";
    dom.shareFeedback.classList.remove("hidden");
    state.shareFeedbackTimer = setTimeout(() => {
      dom.shareFeedback.classList.add("hidden");
    }, 3000);
  } catch {
    dom.shareFeedback.classList.add("hidden");
    dom.shareFallbackText.value = text;
    dom.shareFallback.classList.remove("hidden");
    dom.shareFallbackText.focus();
    dom.shareFallbackText.select();
  }
}

init();
