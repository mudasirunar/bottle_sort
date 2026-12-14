window.BottleSort = window.BottleSort || {};

/**
 * CrazyGames SDK v3 Safe Adapter
 * - Works seamlessly on CrazyGames, localhost QA Tool, GitHub Pages, and file://
 * - Guards every SDK call against unavailable/disabled environments
 * - Respects CrazyGames platform muteAudio setting and ad lifecycle
 */
window.BottleSort.CrazyGames = (function () {
  const { Config } = window.BottleSort;

  let initialized = false;
  let sdkActive = false;
  let environment = "disabled";
  let gameplayActive = false;
  let platformMuted = false;
  let adActive = false;
  let muteChangeCallback = null;

  function getSDK() {
    return window.CrazyGames && window.CrazyGames.SDK ? window.CrazyGames.SDK : null;
  }

  function applyMuteState() {
    if (typeof muteChangeCallback === "function") {
      muteChangeCallback(platformMuted || adActive);
    }
  }

  async function init(options = {}) {
    if (initialized) return sdkActive;
    initialized = true;
    muteChangeCallback = options.onMuteChange || null;

    const sdk = getSDK();
    if (!sdk || typeof sdk.init !== "function") {
      sdkActive = false;
      environment = "disabled";
      return false;
    }

    try {
      await sdk.init();
      environment = sdk.environment || "disabled";
      sdkActive = environment !== "disabled";

      if (!sdkActive) return false;

      // Signal asset load completion (zero-build static bundle loads immediately)
      loadingStart();
      loadingStop();

      // Sync initial CrazyGames platform mute state
      if (sdk.game && sdk.game.settings) {
        platformMuted = Boolean(sdk.game.settings.muteAudio);
        applyMuteState();
      }

      // Listen for live CrazyGames toolbar mute/unmute toggles
      if (sdk.game && typeof sdk.game.addSettingsChangeListener === "function") {
        sdk.game.addSettingsChangeListener((newSettings) => {
          if (newSettings && typeof newSettings.muteAudio === "boolean") {
            platformMuted = newSettings.muteAudio;
            applyMuteState();
          }
        });
      }

      return true;
    } catch {
      sdkActive = false;
      environment = "disabled";
      return false;
    }
  }

  function isAvailable() {
    return sdkActive;
  }

  function isOnPortal() {
    return sdkActive && environment === "crazygames";
  }

  function getEnvironment() {
    return environment;
  }

  function loadingStart() {
    if (!sdkActive) return;
    try {
      getSDK()?.game?.loadingStart?.();
    } catch {
      // Safe no-op
    }
  }

  function loadingStop() {
    if (!sdkActive) return;
    try {
      getSDK()?.game?.loadingStop?.();
    } catch {
      // Safe no-op
    }
  }

  function gameplayStart() {
    if (!sdkActive || gameplayActive) return;
    gameplayActive = true;
    try {
      getSDK()?.game?.gameplayStart?.();
    } catch {
      // Safe no-op
    }
  }

  function gameplayStop() {
    if (!sdkActive || !gameplayActive) return;
    gameplayActive = false;
    try {
      getSDK()?.game?.gameplayStop?.();
    } catch {
      // Safe no-op
    }
  }

  function happytime() {
    if (!sdkActive) return;
    try {
      getSDK()?.game?.happytime?.();
    } catch {
      // Safe no-op
    }
  }

  /**
   * Returns CrazyGames device type ("desktop" | "tablet" | "mobile") when available,
   * or null when running outside the SDK so callers can fall back gracefully.
   */
  function getDeviceType() {
    if (!sdkActive) return null;
    try {
      const type = getSDK()?.user?.systemInfo?.device?.type;
      return typeof type === "string" ? type.toLowerCase() : null;
    } catch {
      return null;
    }
  }

  function isMutedByPlatform() {
    return platformMuted || adActive;
  }

  /**
   * Full-Launch Ad Hook (disabled by default during Basic Launch per CrazyGames policy).
   * Flip Config.CRAZYGAMES.ENABLE_ADS = true once invited to Full Launch.
   */
  function requestAd(type, callbacks = {}) {
    const onDone = callbacks.onDone || (() => {});
    const onReward = callbacks.onReward || (() => {});
    const adsEnabled = Boolean(Config.CRAZYGAMES && Config.CRAZYGAMES.ENABLE_ADS);

    if (!sdkActive || !adsEnabled) {
      onDone();
      return;
    }

    const sdk = getSDK();
    if (!sdk || !sdk.ad || typeof sdk.ad.requestAd !== "function") {
      onDone();
      return;
    }

    const wasPlaying = gameplayActive;
    gameplayStop();
    adActive = true;
    applyMuteState();

    const finish = (granted) => {
      adActive = false;
      applyMuteState();
      if (wasPlaying) gameplayStart();
      if (granted) onReward();
      onDone();
    };

    try {
      sdk.ad.requestAd(type, {
        adStarted: () => {
          adActive = true;
          applyMuteState();
        },
        adFinished: () => finish(type === "rewarded"),
        adError: () => finish(false)
      });
    } catch {
      finish(false);
    }
  }

  return {
    init,
    isAvailable,
    isOnPortal,
    getEnvironment,
    loadingStart,
    loadingStop,
    gameplayStart,
    gameplayStop,
    happytime,
    getDeviceType,
    isMutedByPlatform,
    requestMidgameAd: (onDone) => requestAd("midgame", { onDone }),
    requestRewardedAd: (onReward, onDone) => requestAd("rewarded", { onReward, onDone })
  };
})();
