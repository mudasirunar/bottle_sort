window.BottleSort = window.BottleSort || {};

window.BottleSort.Router = (function () {
  const { Config } = window.BottleSort;
  let routeHandler = null;

  function parseHash(rawHash) {
    const clean = (rawHash || "#/").replace(/^#\/?/, "").trim().toLowerCase();
    if (!clean) return { screen: "home" };
    if (clean === "levels") return { screen: "difficulty" };
    if (clean === "daily") return { screen: "game", difficulty: "hard", isDaily: true };

    if (clean.startsWith("play/custom/")) {
      const n = Number(clean.slice("play/custom/".length));
      if (
        Number.isInteger(n) &&
        n >= Config.CUSTOM_RANGE.MIN &&
        n <= Config.CUSTOM_RANGE.MAX
      ) {
        return { screen: "game", difficulty: `custom_${n}`, isDaily: false };
      }
      return { screen: "home" };
    }

    if (clean.startsWith("play/")) {
      const diffKey = clean.slice(5);
      if (Config.resolveDifficulty(diffKey)) {
        return { screen: "game", difficulty: diffKey, isDaily: false };
      }
    }
    return { screen: "home" };
  }

  function buildHash(route) {
    if (route.screen === "difficulty") return "#/levels";
    if (route.screen === "game") {
      if (route.isDaily) return "#/daily";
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