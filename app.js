import {
  MAX_ATTEMPTS,
  buildNodeMap,
  evaluateGuess,
  getDailyTarget,
  getRandomTarget,
  getTodayKey,
  getPathToRoot,
  searchParticles,
  buildDiscoveredTree,
  generateShareText,
  encodeChallengeId,
  decodeChallengeId,
  getDefaultStats,
  recordDailyResult,
} from "./gameLogic.js";

const STORAGE_KEY_PREFIX = "metaparticula_daily_";
const THEME_STORAGE_KEY = "metaparticula_theme";
const STATS_STORAGE_KEY = "metaparticula_daily_stats";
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
  treeZoom: 1,
  lastTreeData: null,
  lastCanvasSize: { width: 0, height: 0 },
  mobileView: "controls",
  stats: getDefaultStats(),
  resizeTimer: null,
};

// Referencias DOM
const dom = {
  tabDaily: document.getElementById("tab-daily"),
  tabPractice: document.getElementById("tab-practice"),
  attemptsPill: document.getElementById("attempts-pill"),
  btnChallenge: document.getElementById("btn-challenge"),
  btnStats: document.getElementById("btn-stats"),
  btnTheme: document.getElementById("btn-theme"),
  btnHelp: document.getElementById("btn-help"),
  appLayout: document.querySelector(".app-layout"),
  mobileViewBar: document.getElementById("mobile-view-bar"),
  btnMobileControls: document.getElementById("btn-mobile-controls"),
  btnMobileTree: document.getElementById("btn-mobile-tree"),
  mobileTreeBadge: document.getElementById("mobile-tree-badge"),
  challengeBanner: document.getElementById("challenge-banner"),
  btnExitChallenge: document.getElementById("btn-exit-challenge"),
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
  btnToggleDiscarded: document.getElementById("btn-toggle-discarded"),
  btnZoomOut: document.getElementById("btn-zoom-out"),
  zoomLabel: document.getElementById("zoom-label"),
  btnZoomIn: document.getElementById("btn-zoom-in"),
  btnZoomFit: document.getElementById("btn-zoom-fit"),
  treeViewport: document.getElementById("tree-viewport"),
  treeStage: document.getElementById("tree-stage"),
  treeRoot: document.getElementById("tree-root"),
  inspector: document.getElementById("node-inspector"),
  inspectorBadge: document.getElementById("inspector-badge"),
  inspectorTitle: document.getElementById("inspector-title"),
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
  challengeModal: document.getElementById("challenge-modal"),
  btnCloseChallenge: document.getElementById("btn-close-challenge"),
  challengeParticleSelect: document.getElementById("challenge-particle-select"),
  btnChallengeRandom: document.getElementById("btn-challenge-random"),
  btnCopyChallenge: document.getElementById("btn-copy-challenge"),
  challengeFeedback: document.getElementById("challenge-feedback"),
  challengeFallback: document.getElementById("challenge-fallback"),
  challengeFallbackText: document.getElementById("challenge-fallback-text"),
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

  dom.statsModal.classList.remove("hidden");
}

function populateChallengeSelect() {
  const leaves = state.nodes
    .filter((n) => n.isLeaf)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  dom.challengeParticleSelect.innerHTML = "";
  for (const node of leaves) {
    const opt = document.createElement("option");
    opt.value = node.id;
    opt.textContent = node.meta?.symbol ? `${node.name} (${node.meta.symbol})` : node.name;
    dom.challengeParticleSelect.appendChild(opt);
  }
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
  if (preferredId && state.nodeMap[preferredId]?.isLeaf) {
    dom.challengeParticleSelect.value = preferredId;
  } else if (state.finished && state.target?.id) {
    dom.challengeParticleSelect.value = state.target.id;
  }
  dom.challengeFeedback.classList.add("hidden");
  dom.challengeFallback.classList.add("hidden");
  dom.challengeModal.classList.remove("hidden");
}

function selectRandomChallengeParticle() {
  const options = dom.challengeParticleSelect.options;
  if (options.length === 0) return;
  dom.challengeParticleSelect.selectedIndex = Math.floor(Math.random() * options.length);
}

async function copyChallengeUrl(particleId, feedbackEl, fallbackWrap, fallbackText) {
  const url = buildChallengeUrl(particleId);
  if (state.challengeFeedbackTimer) {
    clearTimeout(state.challengeFeedbackTimer);
    state.challengeFeedbackTimer = null;
  }

  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard API unavailable");
    }
    await navigator.clipboard.writeText(url);
    fallbackWrap.classList.add("hidden");
    feedbackEl.textContent = "¡Enlace de reto copiado al portapapeles!";
    feedbackEl.classList.remove("hidden");
    state.challengeFeedbackTimer = setTimeout(() => {
      feedbackEl.classList.add("hidden");
    }, 3000);
  } catch {
    feedbackEl.classList.add("hidden");
    fallbackText.value = url;
    fallbackWrap.classList.remove("hidden");
    fallbackText.focus();
    fallbackText.select();
  }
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
  state.treeZoom = 1;
  renderAll();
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

function initTreePan() {
  let isPanning = false;
  let startX = 0;
  let startY = 0;
  let startScrollLeft = 0;
  let startScrollTop = 0;

  dom.treeViewport.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.pointerType === "touch") return;
    if (e.target.closest("button")) return;
    isPanning = true;
    startX = e.clientX;
    startY = e.clientY;
    startScrollLeft = dom.treeViewport.scrollLeft;
    startScrollTop = dom.treeViewport.scrollTop;
    dom.treeViewport.classList.add("is-panning");
    dom.treeViewport.setPointerCapture(e.pointerId);
  });

  dom.treeViewport.addEventListener("pointermove", (e) => {
    if (!isPanning) return;
    dom.treeViewport.scrollLeft = startScrollLeft - (e.clientX - startX);
    dom.treeViewport.scrollTop = startScrollTop - (e.clientY - startY);
  });

  const endPan = () => {
    if (!isPanning) return;
    isPanning = false;
    dom.treeViewport.classList.remove("is-panning");
  };

  dom.treeViewport.addEventListener("pointerup", endPan);
  dom.treeViewport.addEventListener("pointercancel", endPan);
  dom.treeViewport.addEventListener("pointerleave", endPan);
}

async function init() {
  initTheme();
  state.stats = loadStats();
  try {
    const res = await fetch("./particles.json");
    if (!res.ok) throw new Error("No se pudo cargar particles.json");
    state.nodes = await res.json();
    state.nodeMap = buildNodeMap(state.nodes);

    populateChallengeSelect();
    bindEvents();
    initTreePan();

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
  } catch (err) {
    dom.statusBanner.textContent =
      "Error cargando particles.json. Asegúrate de abrir el sitio desde un servidor local (ej. Live Server o Vercel).";
    dom.statusBanner.classList.add("error");
    console.error(err);
  }
}

function bindEvents() {
  dom.btnChallenge.addEventListener("click", () => openChallengeModal());
  dom.btnStats.addEventListener("click", openStatsModal);
  dom.btnTheme.addEventListener("click", toggleTheme);
  dom.tabDaily.addEventListener("click", () => startMode("daily"));
  dom.tabPractice.addEventListener("click", () => startMode("practice"));
  dom.btnExitChallenge.addEventListener("click", () => startMode("daily"));
  dom.btnViewResult.addEventListener("click", openResultModal);
  dom.btnGiveUp.addEventListener("click", handleGiveUpClick);
  dom.btnNewPractice.addEventListener("click", () => startPracticeRound());

  dom.btnMobileControls.addEventListener("click", () => setMobileView("controls"));
  dom.btnMobileTree.addEventListener("click", () => setMobileView("tree"));
  dom.btnJumpTree.addEventListener("click", () => setMobileView("tree"));

  dom.btnToggleDiscarded.addEventListener("click", () => {
    state.hideDiscarded = !state.hideDiscarded;
    if (state.lastTreeData) renderTree(state.lastTreeData);
  });

  dom.btnZoomOut.addEventListener("click", () => {
    state.treeZoom = Math.max(0.45, Math.round((state.treeZoom - 0.15) * 100) / 100);
    applyTreeZoom();
  });

  dom.btnZoomIn.addEventListener("click", () => {
    state.treeZoom = Math.min(1.5, Math.round((state.treeZoom + 0.15) * 100) / 100);
    applyTreeZoom();
  });

  dom.btnZoomFit.addEventListener("click", fitTreeToViewport);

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
  dom.btnCloseChallenge.addEventListener("click", () => dom.challengeModal.classList.add("hidden"));
  dom.btnChallengeRandom.addEventListener("click", selectRandomChallengeParticle);
  dom.btnCopyChallenge.addEventListener("click", () => {
    copyChallengeUrl(
      dom.challengeParticleSelect.value,
      dom.challengeFeedback,
      dom.challengeFallback,
      dom.challengeFallbackText
    );
  });

  dom.btnCloseResult.addEventListener("click", () => dom.resultModal.classList.add("hidden"));
  dom.btnChallengeSame.addEventListener("click", () => {
    copyChallengeUrl(
      state.target.id,
      dom.shareFeedback,
      dom.shareFallback,
      dom.shareFallbackText
    );
  });
  dom.btnPlayAgain.addEventListener("click", () => {
    dom.resultModal.classList.add("hidden");
    startMode("practice", true);
  });

  dom.btnShare.addEventListener("click", handleShare);

  for (const modal of [dom.helpModal, dom.resultModal, dom.statsModal, dom.challengeModal]) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!dom.helpModal.classList.contains("hidden")) {
      dom.helpModal.classList.add("hidden");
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
  state.treeZoom = 1;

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
          }
        }
        const last = state.guesses[state.guesses.length - 1];
        state.won = Boolean(last?.isCorrect);
        state.finished = state.won || state.guesses.length >= MAX_ATTEMPTS;
        syncDailyStatsIfFinished();
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY_PREFIX + todayKey);
    }
  }

  renderAll();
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
  resetGiveUpConfirm();
  dom.input.value = "";
  dom.inspector.classList.add("hidden");
  renderAll();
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

  const result = evaluateGuess(particleId, state.target.id, state.nodeMap);
  state.guesses.push(result);

  if (result.isCorrect) {
    state.won = true;
    state.finished = true;
  } else if (state.guesses.length >= MAX_ATTEMPTS) {
    state.finished = true;
  }

  saveDailyProgress();
  syncDailyStatsIfFinished();
  dom.input.value = "";
  closeAutocomplete();
  renderAll();

  if (state.finished) {
    setTimeout(openResultModal, 320);
  }
}

function setStatus(message, variant = "") {
  dom.statusBanner.textContent = message;
  dom.statusBanner.className = `status-banner${variant ? " " + variant : ""}`;
}

function renderAll() {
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
  const treeData = buildDiscoveredTree(state.guesses, state.target.id, state.nodeMap, state.finished);
  renderHints();
  renderHistory(treeData);
  renderTree(treeData);
}

function renderHints() {
  const attempts = state.guesses.length;
  const meta = state.target.meta;

  const hints = [
    {
      unlockAt: 3,
      label: "Pista 1 · Carga y Espín",
      value: `Carga: ${meta.charge} · Espín: ${meta.spin}`,
    },
    {
      unlockAt: 5,
      label: "Pista 2 · Masa y Año",
      value: `Masa: ${meta.mass} · Año: ${meta.year}`,
    },
    {
      unlockAt: 7,
      label: "Pista 3 · Nota de laboratorio",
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
  dom.treeStage.style.width = `${Math.ceil(width * zoom)}px`;
  dom.treeStage.style.height = `${Math.ceil(height * zoom)}px`;
  dom.zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
}

function fitTreeToViewport() {
  const { width } = state.lastCanvasSize;
  const vw = dom.treeViewport.clientWidth;
  if (!width || !vw) return;
  const fit = Math.min(1, Math.max(0.45, (vw - 12) / width));
  state.treeZoom = Math.round(fit * 100) / 100;
  applyTreeZoom();
  dom.treeViewport.scrollLeft = 0;
  dom.treeViewport.scrollTop = 0;
}

function renderTree(treeData) {
  state.lastTreeData = treeData;
  const { rootId, childrenMap, bestLcaId, confirmedPathIds, discardedNodeIds } = treeData;

  const totalVisible = Object.keys(childrenMap).length;
  dom.mobileTreeBadge.textContent = String(totalVisible);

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
  const layoutNodes = new Map();

  function buildLayoutNode(nodeId) {
    const isMystery = nodeId === MYSTERY_NODE_ID;
    const node = isMystery ? null : state.nodeMap[nodeId];
    const isConfirmed = isMystery || confirmedPathIds.has(nodeId);
    const isDiscarded = !isMystery && discardedNodeIds.has(nodeId);
    const isLeaf = isMystery || Boolean(node?.isLeaf);

    const el = document.createElement(isMystery ? "span" : "button");
    if (!isMystery) el.type = "button";
    el.className = "tree-node-btn";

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

      let inner = `<span>${escapeHtml(node.name)}</span>`;
      if (node.meta?.symbol) {
        inner += `<span class="node-symbol">${formatSymbolHtml(node.meta.symbol)}</span>`;
      }
      if (nodeId === bestLcaId && state.guesses.length > 0 && !state.finished) {
        inner += `<span class="node-tag">Más cercano</span>`;
      }
      el.innerHTML = inner;
      el.addEventListener("click", () => inspectNode(nodeId));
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

  const H_GAP = 18;
  const V_GAP = 54;
  const STAGGER_Y = 22;
  const PAD_X = 28;
  const PAD_Y = 24;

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

  const contentW = rootLayout.subtreeWidth + PAD_X * 2;
  const viewportW = Math.max(0, dom.treeViewport.clientWidth - 4);
  const canvasW = Math.max(contentW, viewportW);
  const canvasH = maxBottom + PAD_Y * 2;
  const shiftX = (canvasW - contentW) / 2;

  for (const ln of layoutNodes.values()) {
    ln.x += shiftX;
    ln.cx += shiftX;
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
      path.setAttribute("class", edgeClass);
      svg.appendChild(path);

      drawEdges(child);
    }
  }

  drawEdges(rootLayout);
  dom.treeRoot.insertBefore(svg, nodesLayer);

  state.lastCanvasSize = { width: canvasW, height: canvasH };
  applyTreeZoom();

  const focusId = state.finished ? state.target.id : bestLcaId;
  const focusNode = layoutNodes.get(focusId);
  if (focusNode) {
    const targetLeft = focusNode.cx * state.treeZoom - dom.treeViewport.clientWidth / 2;
    const targetTop = (focusNode.y + focusNode.h / 2) * state.treeZoom - dom.treeViewport.clientHeight / 2;
    dom.treeViewport.scrollTo({
      left: Math.max(0, targetLeft),
      top: Math.max(0, targetTop),
      behavior: "auto",
    });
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
  dom.inspectorDesc.textContent = node.isLeaf ? node.meta.hint : node.description;

  dom.inspectorMeta.innerHTML = "";
  if (node.isLeaf && node.meta) {
    const fields = [
      ["Carga", node.meta.charge],
      ["Espín", node.meta.spin],
      ["Masa", node.meta.mass],
      ["Año", node.meta.year],
    ];
    for (const [k, v] of fields) {
      const chip = document.createElement("span");
      chip.className = "meta-chip";
      chip.innerHTML = `${escapeHtml(k)}: <strong>${escapeHtml(v)}</strong>`;
      dom.inspectorMeta.appendChild(chip);
    }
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
    <div class="inspector-meta" style="margin-top:0;">
      <span class="meta-chip">Carga: <strong>${escapeHtml(t.meta.charge)}</strong></span>
      <span class="meta-chip">Espín: <strong>${escapeHtml(t.meta.spin)}</strong></span>
      <span class="meta-chip">Masa: <strong>${escapeHtml(t.meta.mass)}</strong></span>
      <span class="meta-chip">Año: <strong>${escapeHtml(t.meta.year)}</strong></span>
    </div>
    <p class="summary-hint">${escapeHtml(t.meta.hint)}</p>
  `;

  if (state.mode === "daily") {
    const s = state.stats;
    dom.resultStreakBadge.textContent = `🔥 Racha actual: ${s.currentStreak} ${
      s.currentStreak === 1 ? "día" : "días"
    } · Mejor: ${s.maxStreak}`;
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
