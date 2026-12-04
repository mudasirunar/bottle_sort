window.BottleSort = window.BottleSort || {};

window.BottleSort.Haptics = (function () {
  const { Storage } = window.BottleSort;
  let iosSwitchLabel = null;
  let iosSwitchInput = null;

  function isTouchDevice() {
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

  function hasVibrateAPI() {
    return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
  }

  function isIOS() {
    if (typeof navigator === "undefined") return false;
    return /iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  // Only show the Vibration toggle on mobile/tablet touch devices (hidden on desktop)
  function shouldShowSetting() {
    return isTouchDevice();
  }

  function isEnabled() {
    return shouldShowSetting() && Boolean(Storage.getSettings().haptics);
  }

  // Safari 17.4+ Taptic Engine fallback via hidden native switch control
  function ensureIOSSwitch() {
    if (iosSwitchLabel) return;
    try {
      const label = document.createElement("label");
      label.setAttribute("aria-hidden", "true");
      Object.assign(label.style, {
        position: "fixed",
        left: "-9999px",
        top: "-9999px",
        opacity: "0",
        pointerEvents: "none"
      });

      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("switch", "");

      label.appendChild(input);
      document.body.appendChild(label);
      iosSwitchLabel = label;
      iosSwitchInput = input;
    } catch {
      // Ignore on unsupported DOM environments
    }
  }

  function triggerIOSTick() {
    try {
      ensureIOSSwitch();
      if (iosSwitchLabel) iosSwitchLabel.click();
    } catch {
      // Safe no-op on older iOS / iPad
    }
  }

  function run(pattern, iosPulses = 1) {
    if (!isEnabled()) return;
    try {
      if (hasVibrateAPI()) {
        navigator.vibrate(pattern);
        return;
      }
      if (isIOS()) {
        triggerIOSTick();
        if (iosPulses > 1) {
          for (let i = 1; i < iosPulses; i++) {
            setTimeout(triggerIOSTick, i * 65);
          }
        }
      }
    } catch {
      // Never break gameplay on older or restricted browsers
    }
  }

  return {
    shouldShowSetting,
    tap: () => run(8, 1),
    pickup: () => run(12, 1),
    place: () => run(18, 1),
    autoPlace: () => run([10, 32, 10, 32, 16], 2),
    swap: () => run([12, 26, 16], 1),
    hint: () => run([14, 24, 14, 24, 24], 2),
    locked: () => run([20, 24, 20], 1),
    feedback: (delta) => {
      if (delta > 0) run([12, 24, 22], 1);
      else if (delta < 0) run(30, 1);
      else run(10, 1);
    },
    win: () => run([24, 34, 24, 34, 65], 2),
    miracle: () => run([32, 28, 32, 28, 45, 28, 95], 3)
  };
})();