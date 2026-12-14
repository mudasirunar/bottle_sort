window.BottleSort = window.BottleSort || {};

window.BottleSort.Sound = (function () {
  const { Storage } = window.BottleSort;
  let ctx = null;
  let musicInterval = null;
  let musicStep = 0;
  let externalMuted = false;

  const MELODY = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];

  function isExternallyMuted() {
    const cg = window.BottleSort.CrazyGames;
    return externalMuted || Boolean(cg && cg.isMutedByPlatform && cg.isMutedByPlatform());
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended" && !isExternallyMuted()) {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function resumeContext() {
    if (ctx && ctx.state === "suspended" && !isExternallyMuted()) {
      ctx.resume().catch(() => {});
    }
  }

  function setExternalMute(muted) {
    externalMuted = Boolean(muted);
    if (externalMuted) {
      stopMusic();
      if (ctx && ctx.state === "running") {
        ctx.suspend().catch(() => {});
      }
    } else {
      resumeContext();
      syncMusic();
    }
  }

  function tone(freq, duration, type = "sine", volume = 0.14, delay = 0) {
    if (isExternallyMuted() || !Storage.getSettings().sfx) return;
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() {
    tone(520, 0.06, "triangle", 0.08);
  }

  function playPickup() {
    tone(360, 0.09, "sine", 0.12, 0);
    tone(540, 0.08, "sine", 0.1, 0.04);
  }

  function playHoverTick() {
    tone(740, 0.032, "sine", 0.035);
  }

  function playCancel() {
    tone(270, 0.06, "sine", 0.065, 0);
    tone(210, 0.07, "sine", 0.05, 0.035);
  }

  function playPlace() {
    tone(480, 0.07, "triangle", 0.12, 0);
    tone(680, 0.08, "sine", 0.08, 0.04);
  }

  function playAutoPlace(count) {
    const baseNotes = [392, 440, 494, 523, 587, 659, 784];
    for (let i = 0; i < count; i++) {
      const freq = baseNotes[i % baseNotes.length];
      tone(freq, 0.09, "triangle", 0.1, i * 0.055);
    }
  }

  function playSwap() {
    tone(320, 0.08, "sine", 0.1, 0);
    tone(440, 0.08, "sine", 0.1, 0.06);
    tone(580, 0.09, "triangle", 0.11, 0.12);
  }

  function playHint() {
    tone(659.25, 0.12, "triangle", 0.13, 0);
    tone(880.0, 0.14, "sine", 0.14, 0.08);
    tone(1174.66, 0.2, "triangle", 0.13, 0.16);
  }

  function playFeedback(delta, correctCount = 0, totalCount = 0) {
    const progress = totalCount > 0 ? Math.max(0, Math.min(1, correctCount / totalCount)) : 0.5;
    const pitchScale = 0.88 + progress * 0.48;

    if (delta > 0) {
      const root = 523.25 * pitchScale;
      tone(root, 0.11, "triangle", 0.12, 0.14);
      tone(root * 1.25, 0.14, "sine", 0.13, 0.22);
      if (delta >= 2 || (totalCount > 0 && correctCount >= totalCount - 1)) {
        tone(root * 1.5, 0.17, "triangle", 0.11, 0.3);
      }
    } else if (delta < 0) {
      tone(300, 0.1, "sine", 0.085, 0.14);
      tone(235, 0.13, "sine", 0.075, 0.22);
    } else {
      tone(400 + progress * 90, 0.09, "sine", 0.075, 0.14);
    }
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => tone(n, 0.28, "triangle", 0.16, i * 0.11));
  }

  function playVaultIntro() {
    tone(196, 0.22, "sawtooth", 0.08, 0);
    tone(246.94, 0.22, "triangle", 0.1, 0.14);
    tone(293.66, 0.34, "sawtooth", 0.09, 0.28);
  }

  function playVaultFail() {
    // Mischievous cackling evil-laugh cadence
    const notes = [440, 392, 415, 349, 370, 293, 261];
    notes.forEach((n, i) => tone(n, 0.11, "sawtooth", 0.085, i * 0.085));
  }

  function playVaultDefeat() {
    // Tumble-down slide followed by victory sparkle
    const fall = [520, 440, 360, 280, 210];
    fall.forEach((n, i) => tone(n, 0.09, "triangle", 0.09, i * 0.065));
  }

  function playHintEarned() {
    // Crisp crystalline merge chime when +1 Hint lands in the Hint Bank
    tone(783.99, 0.14, "sine", 0.12, 0);
    tone(1046.5, 0.18, "triangle", 0.13, 0.07);
    tone(1567.98, 0.28, "sine", 0.11, 0.14);
  }

  function playMiracleWin() {
    const arpeggio = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    arpeggio.forEach((n, i) => tone(n, 0.36, "triangle", 0.16, i * 0.09));
    tone(523.25, 0.7, "sine", 0.12, 0.55);
    tone(1046.5, 0.7, "sine", 0.12, 0.55);
  }

  function startMusic() {
    if (musicInterval || isExternallyMuted() || !Storage.getSettings().music) return;
    const audio = ensureContext();
    if (!audio) return;

    musicInterval = setInterval(() => {
      if (isExternallyMuted() || !Storage.getSettings().music || document.hidden) {
        stopMusic();
        return;
      }
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(MELODY[musicStep % MELODY.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.48);
      musicStep++;
    }, 520);
  }

  function stopMusic() {
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
  }

  function syncMusic() {
    if (!isExternallyMuted() && !document.hidden && Storage.getSettings().music) {
      startMusic();
    } else {
      stopMusic();
    }
  }

  // Resume suspended AudioContext after iOS interruptions (CrazyGames requirement)
  document.addEventListener("touchend", resumeContext, { passive: true });
  document.addEventListener("pointerdown", resumeContext, { passive: true });

  // Pause background music when browser tab or iframe is hidden
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopMusic();
    } else {
      resumeContext();
      syncMusic();
    }
  });

  return {
    playClick,
    playPickup,
    playHoverTick,
    playCancel,
    playPlace,
    playAutoPlace,
    playSwap,
    playHint,
    playFeedback,
    playWin,
    playMiracleWin,
    playVaultIntro,
    playVaultFail,
    playVaultDefeat,
    playHintEarned,
    startMusic,
    stopMusic,
    syncMusic,
    setExternalMute,
    resumeContext
  };
})();