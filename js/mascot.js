window.BottleSort = window.BottleSort || {};

window.BottleSort.Mascot = (function () {
  let reactTimer = null;
  let introTimer = null;

  const TIER_PALETTES = {
    early: {
      bodyTop: "#d99b52",
      bodyBot: "#854d1b",
      stroke: "#4a2709",
      trim: "#b45309",
      eyeGlow: "#fde047",
      crown: "#f59e0b",
      bolt: "#fef3c7"
    },
    mid: {
      bodyTop: "#dc2626",
      bodyBot: "#6b1111",
      stroke: "#3b0707",
      trim: "#991b1b",
      eyeGlow: "#fb923c",
      crown: "#f97316",
      bolt: "#fecaca"
    },
    late: {
      bodyTop: "#7c3aed",
      bodyBot: "#2e1065",
      stroke: "#1e0a3c",
      trim: "#4c1d95",
      eyeGlow: "#38bdf8",
      crown: "#22d3ee",
      bolt: "#bae6fd"
    }
  };

  function getSvg(tier = "early") {
    const p = TIER_PALETTES[tier] || TIER_PALETTES.early;
    const crownMarkup =
      tier === "late"
        ? `<polygon points="24,14 32,3 40,14 48,5 52,16 20,16" fill="${p.crown}" stroke="${p.stroke}" stroke-width="2" stroke-linejoin="round"/>
           <circle cx="36" cy="9" r="2.3" fill="#ffffff"/>`
        : tier === "mid"
          ? `<path d="M18 18 L12 5 L26 14 L36 6 L46 14 L60 5 L54 18 Z" fill="${p.crown}" stroke="${p.stroke}" stroke-width="2" stroke-linejoin="round"/>`
          : `<rect x="20" y="10" width="32" height="7" rx="3" fill="${p.crown}" stroke="${p.stroke}" stroke-width="2"/>
             <circle cx="26" cy="13.5" r="1.5" fill="${p.bolt}"/>
             <circle cx="46" cy="13.5" r="1.5" fill="${p.bolt}"/>`;

    return `
      <svg class="vault-mascot-svg" viewBox="0 0 72 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="vm-grad-${tier}" x1="36" y1="14" x2="36" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${p.bodyTop}"/>
            <stop offset="100%" stop-color="${p.bodyBot}"/>
          </linearGradient>
        </defs>

        <!-- Tier Crown / Iron Cap -->
        ${crownMarkup}

        <!-- Crate Body -->
        <rect x="11" y="16" width="50" height="42" rx="10" fill="url(#vm-grad-${tier})" stroke="${p.stroke}" stroke-width="2.6"/>
        <rect x="15" y="20" width="42" height="34" rx="6" fill="rgba(0,0,0,0.16)" stroke="${p.trim}" stroke-width="1.2"/>

        <!-- Corner Bolts -->
        <circle cx="17" cy="22" r="1.8" fill="${p.bolt}" opacity="0.8"/>
        <circle cx="55" cy="22" r="1.8" fill="${p.bolt}" opacity="0.8"/>
        <circle cx="17" cy="52" r="1.8" fill="${p.bolt}" opacity="0.8"/>
        <circle cx="55" cy="52" r="1.8" fill="${p.bolt}" opacity="0.8"/>

        <!-- IDLE FACE -->
        <g class="vm-face vm-face--idle">
          <ellipse cx="26" cy="34" rx="4.4" ry="5" fill="${p.stroke}"/>
          <ellipse cx="46" cy="34" rx="4.4" ry="5" fill="${p.stroke}"/>
          <circle cx="26" cy="33.5" r="2.2" fill="${p.eyeGlow}"/>
          <circle cx="46" cy="33.5" r="2.2" fill="${p.eyeGlow}"/>
          <path d="M21 27 L31 29.5" stroke="${p.stroke}" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M51 27 L41 29.5" stroke="${p.stroke}" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M27 45 Q36 48.5 45 45" stroke="${p.stroke}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        </g>

        <!-- ANGRY FACE (+Warmer!) -->
        <g class="vm-face vm-face--angry">
          <ellipse cx="26" cy="34" rx="5" ry="4.5" fill="${p.stroke}"/>
          <ellipse cx="46" cy="34" rx="5" ry="4.5" fill="${p.stroke}"/>
          <circle cx="26.5" cy="34" r="2.6" fill="#ef4444"/>
          <circle cx="45.5" cy="34" r="2.6" fill="#ef4444"/>
          <path d="M19 25 L32 31.5" stroke="${p.stroke}" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M53 25 L40 31.5" stroke="${p.stroke}" stroke-width="3.2" stroke-linecap="round"/>
          <rect x="25" y="43" width="22" height="7" rx="3" fill="${p.stroke}"/>
          <path d="M29 43 V50 M36 43 V50 M43 43 V50" stroke="#fef3c7" stroke-width="1.8"/>
        </g>

        <!-- SMUG CHUCKLE FACE (-Colder) -->
        <g class="vm-face vm-face--smug">
          <path d="M21 35 Q26 29 31 35" stroke="${p.eyeGlow}" stroke-width="3" stroke-linecap="round" fill="none"/>
          <path d="M41 35 Q46 29 51 35" stroke="${p.eyeGlow}" stroke-width="3" stroke-linecap="round" fill="none"/>
          <path d="M25 43 Q36 52 47 43" stroke="${p.stroke}" stroke-width="3" stroke-linecap="round" fill="${p.stroke}"/>
          <path d="M28 45 Q36 48.5 44 45" stroke="#fef3c7" stroke-width="2" stroke-linecap="round" fill="none"/>
        </g>

        <!-- EVIL VICTORY LAUGH FACE (Out of Moves!) -->
        <g class="vm-face vm-face--evil">
          <path d="M19 34 Q26 25 32 34" stroke="${p.eyeGlow}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
          <path d="M40 34 Q46 25 53 34" stroke="${p.eyeGlow}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
          <path d="M20 24 L31 28" stroke="${p.stroke}" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M52 24 L41 28" stroke="${p.stroke}" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M22 41 Q36 56 50 41 Z" fill="${p.stroke}" stroke="${p.stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M26 43 L29 46 L33 43 L36 46 L39 43 L43 46 L46 43" stroke="#fef3c7" stroke-width="1.8" stroke-linejoin="round" fill="none"/>
        </g>

        <!-- DEFEATED FACE (Vault Cleared!) -->
        <g class="vm-face vm-face--defeated">
          <path d="M22 30 L30 38 M30 30 L22 38" stroke="${p.stroke}" stroke-width="3" stroke-linecap="round"/>
          <path d="M42 30 L50 38 M50 30 L42 38" stroke="${p.stroke}" stroke-width="3" stroke-linecap="round"/>
          <path d="M26 48 Q36 41 46 48" stroke="${p.stroke}" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        </g>
      </svg>`;
  }

  function getDock() {
    return document.getElementById("vault-mascot-dock");
  }

  function clearTimers() {
    clearTimeout(reactTimer);
    clearTimeout(introTimer);
    reactTimer = null;
    introTimer = null;
  }

  function hide() {
    clearTimers();
    const dock = getDock();
    if (dock) {
      dock.className = "vault-mascot-dock hidden";
      dock.innerHTML = "";
    }
    const overlay = document.getElementById("vault-intro-overlay");
    if (overlay) {
      overlay.classList.remove("vault-intro--show");
      overlay.classList.add("hidden");
    }
  }

  function mount(spec, showIntro = true) {
    clearTimers();
    const dock = getDock();
    if (!dock || !spec || !spec.isVault) {
      hide();
      return;
    }

    const tier = spec.tier || "early";
    dock.innerHTML = getSvg(tier);
    dock.dataset.tier = tier;
    dock.className = `vault-mascot-dock vault-mascot--${tier} mascot--idle`;

    if (!showIntro) return;

    const overlay = document.getElementById("vault-intro-overlay");
    if (!overlay) return;

    dock.classList.add("vault-mascot--waiting");
    const svgSlot = document.getElementById("vault-intro-svg");
    const nameEl = document.getElementById("vault-intro-name");
    const subEl = document.getElementById("vault-intro-sub");

    if (svgSlot) svgSlot.innerHTML = getSvg(tier);
    if (nameEl) nameEl.textContent = `${spec.mascotName} · Level ${spec.level}`;
    if (subEl) subEl.textContent = `${spec.count} Bottles · ${spec.moveLimit} Moves Limit`;

    overlay.dataset.tier = tier;
    overlay.classList.remove("hidden");
    void overlay.offsetWidth;
    overlay.classList.add("vault-intro--show");

    const finishIntro = () => {
      clearTimeout(introTimer);
      introTimer = null;
      overlay.classList.remove("vault-intro--show");
      setTimeout(() => overlay.classList.add("hidden"), 260);
      dock.classList.remove("vault-mascot--waiting");
      dock.classList.add("vault-mascot--land");
      setTimeout(() => dock.classList.remove("vault-mascot--land"), 620);
    };

    overlay.onclick = finishIntro;
    introTimer = setTimeout(finishIntro, 1450);
  }

  function setMood(mood, durationMs = 0) {
    const dock = getDock();
    if (!dock || dock.classList.contains("hidden")) return;

    clearTimeout(reactTimer);
    dock.classList.remove(
      "mascot--idle",
      "mascot--angry",
      "mascot--smug",
      "mascot--evil-laugh",
      "mascot--defeated"
    );
    void dock.offsetWidth;
    dock.classList.add(`mascot--${mood}`);

    if (durationMs > 0) {
      reactTimer = setTimeout(() => {
        if (!dock.classList.contains("mascot--evil-laugh") && !dock.classList.contains("mascot--defeated")) {
          dock.classList.remove("mascot--angry", "mascot--smug");
          dock.classList.add("mascot--idle");
        }
      }, durationMs);
    }
  }

  function reactWarmer() {
    setMood("angry", 1200);
  }

  function reactColder() {
    setMood("smug", 1250);
  }

  function reactFail() {
    setMood("evil-laugh", 0);
  }

  function reactWin() {
    setMood("defeated", 0);
  }

  return {
    getSvg,
    mount,
    hide,
    reactWarmer,
    reactColder,
    reactFail,
    reactWin
  };
})();
