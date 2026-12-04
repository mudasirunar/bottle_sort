window.BottleSort = window.BottleSort || {};

window.BottleSort.Sound = (function () {
  const { Storage } = window.BottleSort;
  let ctx = null;
  let musicInterval = null;
  let musicStep = 0;

  const MELODY = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume();
    }
    return ctx;
  }

  function tone(freq, duration, type = "sine", volume = 0.14, delay = 0) {
    const settings = Storage.getSettings();
    if (!settings.sfx) return;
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

  function vibrate(ms) {
    const settings = Storage.getSettings();
    if (settings.haptics && navigator.vibrate) {
      navigator.vibrate(ms);
    }
  }

  function playClick() {
    tone(520, 0.06, "triangle", 0.08);
  }

  function playPickup() {
    tone(360, 0.09, "sine", 0.12, 0);
    tone(540, 0.08, "sine", 0.1, 0.04);
    vibrate(12);
  }

  function playPlace() {
    tone(480, 0.07, "triangle", 0.12, 0);
    tone(680, 0.08, "sine", 0.08, 0.04);
    vibrate(15);
  }

  function playSwap() {
    tone(320, 0.08, "sine", 0.1, 0);
    tone(440, 0.08, "sine", 0.1, 0.06);
    tone(580, 0.09, "triangle", 0.11, 0.12);
    vibrate(18);
  }

  function playFeedback(delta) {
    if (delta > 0) {
      tone(587.33, 0.12, "triangle", 0.12, 0.18);
      tone(783.99, 0.16, "sine", 0.13, 0.27);
    } else if (delta < 0) {
      tone(310, 0.14, "sine", 0.09, 0.18);
    } else {
      tone(440, 0.1, "sine", 0.08, 0.18);
    }
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => tone(n, 0.28, "triangle", 0.16, i * 0.11));
    vibrate([30, 40, 60]);
  }

  function startMusic() {
    if (musicInterval) return;
    const settings = Storage.getSettings();
    if (!settings.music) return;
    const audio = ensureContext();
    if (!audio) return;

    musicInterval = setInterval(() => {
      if (!Storage.getSettings().music) {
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
    if (Storage.getSettings().music) {
      startMusic();
    } else {
      stopMusic();
    }
  }

  return {
    playClick,
    playPickup,
    playPlace,
    playSwap,
    playFeedback,
    playWin,
    startMusic,
    stopMusic,
    syncMusic
  };
})();