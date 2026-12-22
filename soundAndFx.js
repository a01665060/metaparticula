/**
 * Efectos de sonido sintetizados (Web Audio API) y confeti ligero en canvas.
 * Sin archivos de audio ni dependencias externas.
 */

const SOUND_KEY = "metaparticula_sound";
let audioCtx = null;

export function isSoundEnabled() {
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    return saved !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? "on" : "off");
  } catch {
    // ignore storage errors
  }
}

function getAudioCtx() {
  if (!isSoundEnabled()) return null;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(ctx, freq, startOffset, duration, type = "sine", peakGain = 0.08) {
  const t0 = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playGuessSound() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    playTone(ctx, 290, 0, 0.09, "triangle", 0.055);
  } catch {
    // ignore audio errors
  }
}

export function playCloserSound() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    playTone(ctx, 440, 0, 0.1, "sine", 0.065);
    playTone(ctx, 587.33, 0.075, 0.14, "sine", 0.07);
  } catch {
    // ignore audio errors
  }
}

export function playWinSound() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(ctx, n, idx * 0.085, 0.28, "triangle", 0.075);
    });
  } catch {
    // ignore audio errors
  }
}

export function playLoseSound() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    playTone(ctx, 311.13, 0, 0.18, "sine", 0.06);
    playTone(ctx, 233.08, 0.14, 0.28, "sine", 0.06);
  } catch {
    // ignore audio errors
  }
}

export function launchConfetti() {
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText =
      "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:100;";
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const colors = ["#38bdf8", "#34d399", "#fbbf24", "#a78bfa", "#f472b6", "#f8fafc"];
    const particles = Array.from({ length: 85 }, () => ({
      x: width * (0.25 + Math.random() * 0.5),
      y: height * 0.22 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 9,
      vy: -5 - Math.random() * 6,
      size: 5 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      gravity: 0.22 + Math.random() * 0.08,
    }));

    const start = performance.now();
    const duration = 2200;

    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);
      const alpha = elapsed > duration * 0.65 ? Math.max(0, 1 - (elapsed - duration * 0.65) / (duration * 0.35)) : 1;

      for (const p of particles) {
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }

      if (elapsed < duration) {
        requestAnimationFrame(frame);
      } else {
        canvas.remove();
      }
    }

    requestAnimationFrame(frame);
  } catch {
    // ignore confetti errors
  }
}
