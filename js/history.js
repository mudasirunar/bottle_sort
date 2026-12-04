window.BottleSort = window.BottleSort || {};

window.BottleSort.History = (function () {
  const { Bottles } = window.BottleSort;
  let collapsed = false;

  const $ = (id) => document.getElementById(id);

  function init() {
    const btn = $("btn-history-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      collapsed = !collapsed;
      $("history-panel").classList.toggle("history-panel--collapsed", collapsed);
    });
  }

  function reset() {
    collapsed = false;
    const panel = $("history-panel");
    if (!panel) return;
    panel.classList.add("hidden");
    panel.classList.remove("history-panel--collapsed");
    $("history-list").innerHTML = "";
    $("history-count").textContent = "0";
  }

  function render(state) {
    const panel = $("history-panel");
    if (!panel || !state) return;

    if (!state.history || state.history.length === 0) {
      panel.classList.add("hidden");
      return;
    }

    panel.classList.remove("hidden");
    $("history-count").textContent = state.history.length;

    const total = state.difficulty.count;
    const rows = [...state.history].reverse();

    $("history-list").innerHTML = rows
      .map((entry, idx) => {
        const isLatest = idx === 0;
        const moveLabel = entry.move === 0 ? "Init" : `#${entry.move}`;

        let deltaHtml = `<span class="history-delta history-delta--same">•</span>`;
        if (entry.delta > 0) {
          deltaHtml = `<span class="history-delta history-delta--up">+${entry.delta}</span>`;
        } else if (entry.delta < 0) {
          deltaHtml = `<span class="history-delta history-delta--down">${entry.delta}</span>`;
        }

        const bottlesHtml = entry.order
          .map((id, slotIdx) => {
            const swapped = entry.swapped.includes(slotIdx);
            return `<div class="history-bottle ${swapped ? "history-bottle--swapped" : ""}">${Bottles.getById(id).svg}</div>`;
          })
          .join("");

        return `
          <div class="history-row ${isLatest ? "history-row--latest" : ""}">
            <span class="history-move">${moveLabel}</span>
            <div class="history-bottles">${bottlesHtml}</div>
            <div class="history-score">
              <span>${entry.correct}/${total}</span>
              ${deltaHtml}
            </div>
          </div>`;
      })
      .join("");
  }

  return { init, reset, render };
})();