window.BottleSort = window.BottleSort || {};

window.BottleSort.Router = (function () {
  const { Config } = window.BottleSort;
  let routeHandler = null;

  function parseHash(rawHash) {
    const clean = (rawHash || "#/").replace(/^#\/?/, "").trim().toLowerCase();
    if (!clean) return { screen: "home" };
    if (clean === "levels") return { screen: "difficulty" };
    if (clean === "daily") return { screen: "game", difficulty: "hard", isDaily: true };

    if (clean.startsWith("play/")) {
      const diffKey = clean.slice(5);
      if (Config.DIFFICULTIES[diffKey]) {
        return { screen: "game", difficulty: diffKey, isDaily: false };
      }
    }
    return { screen: "home" };
  }

  function buildHash(route) {
    if (route.screen === "difficulty") return "#/levels";
    if (route.screen === "game") {
      return route.isDaily ? "#/daily" : `#/play/${route.difficulty || "medium"}`;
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