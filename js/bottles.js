window.BottleSort = window.BottleSort || {};

window.BottleSort.Bottles = (function () {
  const LIST = [
    {
      id: "cola",
      name: "Ruby Cola",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Ruby Cola">
          <rect x="24" y="6" width="16" height="8" rx="3" fill="#e2e8f0"/>
          <path d="M26 14h12v12c0 6 8 10 8 20v36a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10V46c0-10 8-14 8-20V14z" fill="#dc2626"/>
          <path d="M20 48h24v32a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8V48z" fill="#991b1b" opacity="0.55"/>
          <rect x="20" y="54" width="24" height="16" rx="3" fill="#fef2f2"/>
          <circle cx="32" cy="62" r="4.5" fill="#dc2626"/>
          <path d="M23 44v34" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
        </svg>`
    },
    {
      id: "aqua",
      name: "Ocean Water",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Ocean Water">
          <rect x="23" y="5" width="18" height="9" rx="3" fill="#0284c7"/>
          <path d="M25 14h14v10l7 11v47a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10V35l7-11V14z" fill="#38bdf8"/>
          <path d="M20 46h24v35a7 7 0 0 1-7 7H27a7 7 0 0 1-7-7V46z" fill="#0369a1" opacity="0.4"/>
          <rect x="19" y="50" width="26" height="15" rx="3" fill="#e0f2fe"/>
          <path d="M23 58q4.5-4 9 0t9 0" stroke="#0284c7" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path d="M23 36v42" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
        </svg>`
    },
    {
      id: "citrus",
      name: "Sunny Orange",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Sunny Orange">
          <rect x="22" y="10" width="20" height="8" rx="3" fill="#15803d"/>
          <path d="M25 18h14v8c8 4 11 12 11 22v30a14 14 0 0 1-14 14H28a14 14 0 0 1-14-14V48c0-10 3-18 11-22v-8z" fill="#f97316"/>
          <path d="M17 52h30v26a10 10 0 0 1-10 10H27a10 10 0 0 1-10-10V52z" fill="#c2410c" opacity="0.4"/>
          <circle cx="32" cy="60" r="10" fill="#ffedd5"/>
          <circle cx="32" cy="60" r="5" fill="#f97316"/>
          <path d="M20 45v30" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
        </svg>`
    },
    {
      id: "lime",
      name: "Emerald Elixir",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Emerald Elixir">
          <rect x="25" y="6" width="14" height="10" rx="2" fill="#a16207"/>
          <path d="M26 16h12v14l11 22a16 16 0 0 1-14 23H29a16 16 0 0 1-14-23l11-22V16z" fill="#22c55e" transform="translate(0 15)"/>
          <path d="M26 16h12v18l11 22c3 7 1 16-4 23a14 14 0 0 1-11 13H30a14 14 0 0 1-11-13c-5-7-7-16-4-23l11-22V16z" fill="#16a34a"/>
          <circle cx="28" cy="66" r="4" fill="#bbf7d0" opacity="0.8"/>
          <circle cx="37" cy="56" r="3" fill="#bbf7d0" opacity="0.7"/>
          <path d="M21 56l-2 16" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
        </svg>`
    },
    {
      id: "berry",
      name: "Grape Fizz",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Grape Fizz">
          <rect x="23" y="12" width="18" height="8" rx="3" fill="#facc15"/>
          <rect x="16" y="26" width="32" height="66" rx="14" fill="#9333ea"/>
          <rect x="25" y="20" width="14" height="10" fill="#a855f7"/>
          <rect x="18" y="48" width="28" height="18" rx="4" fill="#f3e8ff"/>
          <path d="M26 57h12" stroke="#7e22ce" stroke-width="4" stroke-linecap="round"/>
          <path d="M21 36v42" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.42"/>
        </svg>`
    },
    {
      id: "milk",
      name: "Vanilla Milk",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Vanilla Milk">
          <rect x="21" y="8" width="22" height="8" rx="3" fill="#ef4444"/>
          <path d="M23 16h18v12l6 12v42a10 10 0 0 1-10 10H27a10 10 0 0 1-10-10V40l6-12V16z" fill="#f1f5f9"/>
          <path d="M19 42h26v40a8 8 0 0 1-8 8H27a8 8 0 0 1-8-8V42z" fill="#cbd5e1" opacity="0.45"/>
          <rect x="19" y="52" width="26" height="16" rx="3" fill="#3b82f6"/>
          <rect x="24" y="58" width="16" height="4" rx="2" fill="#ffffff"/>
          <path d="M22 40v38" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
        </svg>`
    },
    {
      id: "gold",
      name: "Honey Spice",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Honey Spice">
          <rect x="22" y="10" width="20" height="9" rx="3" fill="#78350f"/>
          <polygon points="24,19 40,19 49,38 49,82 40,92 24,92 15,82 15,38" fill="#eab308"/>
          <polygon points="18,44 46,44 46,80 39,89 25,89 18,80" fill="#ca8a04" opacity="0.45"/>
          <polygon points="32,48 42,57 32,66 22,57" fill="#fef9c3"/>
          <path d="M20 40v38" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
        </svg>`
    },
    {
      id: "rose",
      name: "Berry Rose",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Berry Rose">
          <rect x="25" y="5" width="14" height="9" rx="3" fill="#831843"/>
          <path d="M27 14h10v16c0 6 10 10 10 22v29a11 11 0 0 1-11 11H28a11 11 0 0 1-11-11V52c0-12 10-16 10-22V14z" fill="#ec4899"/>
          <path d="M20 52h24v28a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8V52z" fill="#be185d" opacity="0.45"/>
          <path d="M32 70l-7.5-7a4.8 4.8 0 0 1 7.5-5.8 4.8 4.8 0 0 1 7.5 5.8L32 70z" fill="#fce7f3"/>
          <path d="M22 48v30" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.48"/>
        </svg>`
    },
    {
      id: "mint",
      name: "Arctic Mint",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Arctic Mint">
          <rect x="22" y="8" width="20" height="8" rx="3" fill="#ccfbf1"/>
          <rect x="25" y="16" width="14" height="10" fill="#0f766e"/>
          <rect x="15" y="26" width="34" height="66" rx="8" fill="#14b8a6"/>
          <rect x="18" y="48" width="28" height="40" rx="5" fill="#0f766e" opacity="0.42"/>
          <rect x="21" y="49" width="22" height="22" rx="5" fill="#f0fdfa"/>
          <path d="M32 54v12M26 60h12" stroke="#0d9488" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M20 33v48" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
        </svg>`
    },
    {
      id: "mocha",
      name: "Dark Espresso",
      svg: `
        <svg class="bottle-svg" viewBox="0 0 64 100" aria-label="Dark Espresso">
          <rect x="22" y="9" width="20" height="8" rx="3" fill="#f59e0b"/>
          <path d="M24 17h16v10l8 9v46a10 10 0 0 1-10 10H26a10 10 0 0 1-10-10V36l8-9V17z" fill="#334155"/>
          <path d="M19 46h26v35a7 7 0 0 1-7 7H26a7 7 0 0 1-7-7V46z" fill="#0f172a" opacity="0.55"/>
          <path d="M16 54l32-8v9l-32 8z" fill="#fbbf24"/>
          <path d="M16 68l32-8v6l-32 8z" fill="#fde68a" opacity="0.85"/>
          <path d="M21 38v40" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.32"/>
        </svg>`
    }
  ];

  const BY_ID = Object.fromEntries(LIST.map((b) => [b.id, b]));

  function getById(id) {
    return BY_ID[id];
  }

  function getSubset(count) {
    return LIST.slice(0, count);
  }

  return { LIST, getById, getSubset };
})();