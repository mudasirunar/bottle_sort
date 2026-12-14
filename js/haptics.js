window.BottleSort = window.BottleSort || {};

window.BottleSort.Haptics = (function () {
  const { Storage } = window.BottleSort;

  function hasVibrateAPI() {
    return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
  }

  function isTouchDevice() {
    // Prefer CrazyGames SDK device detection when available so touchscreen laptops
    // are accurately treated as desktop rather than mobile.
    const cg = window.BottleSort.CrazyGames;
    const cgDevice = cg && typeof cg.getDeviceType === "function" ? cg.getDeviceType() : null;
    if (cgDevice) {
      return cgDevice === "mobile" || cgDevice === "tablet";
    }

    try {
      return (
        window.matchMedia("(pointer: coarse)").matches ||
        "ontouchstart" in window ||
        navigator.maxTouchPoints > 0
      );
    } catch {
      return false;
    }
  }

  // Show Vibration only on touch devices that actually support navigator.vibrate
  function shouldShowSetting() {
    return hasVibrateAPI() && isTouchDevice();
  }

  function run(pattern) {
    if (!shouldShowSetting() || !Storage.getSettings().haptics) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Safe no-op on restricted browsers
    }
  }

  return {
    shouldShowSetting,
    tap: () => run(8),
    pickup: () => run(12),
    place: () => run(18),
    autoPlace: () => run([10, 32, 10, 32, 16]),
    swap: () => run([12, 26, 16]),
    hint: () => run([14, 24, 14, 24, 24]),
    locked: () => run([20, 24, 20]),
    feedback: (delta) => {
      if (delta > 0) run([12, 24, 22]);
      else if (delta < 0) run(30);
      else run(10);
    },
    win: () => run([24, 34, 24, 34, 65]),
    miracle: () => run([32, 28, 32, 28, 45, 28, 95])
  };
})();