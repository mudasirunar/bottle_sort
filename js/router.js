window.BottleSort = window.BottleSort || {};

window.BottleSort.Router = (function () {
  const { Config } = window.BottleSort;
  let routeHandler = null;

  function parseHash(rawHash) {
    const clean = (rawHash || "#/").replace(/^#\/?/, "").trim().toLowerCase();
    if (!clean) return { screen: "home" };
    if (clean === "classic" || clean === "levels") return { screen: "difficulty" };
    if (clean === "campaign") return { screen: "game", mode: "campaign", isDaily: false };
    if (clean === "daily") return { screen: "game", mode: "daily", difficulty: "daily", isDaily: true };

    if (clean.startsWith("play/custom/")) {
      const n = Number(clean.slice("play/custom/".length));
      if (
        Number.isInteger(n) &&
        n >= Config.CUSTOM_RANGE.MIN &&
        n <= Config.CUSTOM_RANGE.MAX
      ) {
        return { screen: "game", mode: "classic", difficulty: `custom_${n}`, isDaily: false };
      }
      return { screen: "home" };
    }

    if (clean.startsWith("play/")) {
      const diffKey = clean.slice(5);
      if (Config.resolveDifficulty(diffKey)) {
        return { screen: "game", mode: "classic", difficulty: diffKey, isDaily: false };
      }
    }
    return { screen: "home" };
  }

  function buildHash(route) {
    if (route.screen === "difficulty") return "#/classic";
    if (route.screen === "game") {
      if (route.mode === "campaign") return "#/campaign";
      if (route.isDaily || route.mode === "daily") return "#/daily";
      const key = route.difficulty || "medium";
      const customMatch = /^custom_(\d+)$/.exec(key);
      if (customMatch) return `#/play/custom/${customMatch[1]}`;
      return `#/play/${key}`;
    }
    return "#/";
  }

  function navigate(route, replace = false) {
    const targetHash = buildHash(route);
    if (window.location.hash === targetHash) {
      if (routeHandler) routeHandler(parseHash(targetHash));
      return;
    }
    if (replace) {
      window.location.replace(targetHash);
    } else {
      window.location.hash = targetHash;
    }
  }

  function init(handler) {
    routeHandler = handler;
    const handle = () => {
      if (routeHandler) routeHandler(parseHash(window.location.hash));
    };
    window.addEventListener("hashchange", handle);
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/");
    }
    handle();
  }

  return { init, navigate, parseHash };
})();
