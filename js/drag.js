window.BottleSort = window.BottleSort || {};

window.BottleSort.Drag = (function () {
  const { Sound, Haptics } = window.BottleSort;

  const DRAG_THRESHOLD = 5;
  const TOUCH_LIFT_Y = 26;
  const HIT_PADDING = 10;

  let callbacks = null;
  let active = null; // Pending or active drag session
  let rafId = null;
  let suppressClickUntil = 0;
  let isDropAnimating = false;

  function isActive() {
    return Boolean((active && active.started) || isDropAnimating);
  }

  function shouldIgnoreClick() {
    return performance.now() < suppressClickUntil || isDropAnimating;
  }

  function preventTouchScroll(e) {
    if (active && active.started) {
      e.preventDefault();
    }
  }

  function preventContextMenu(e) {
    if (active) {
      e.preventDefault();
    }
  }

  function setBodyDragging(flag) {
    document.body.classList.toggle("is-dragging", flag);
  }

  function clearHoverClasses() {
    document.querySelectorAll(".slot--drop-hover, .slot--drop-locked, .slot--drag-valid, .tray-wrap--drop-hover").forEach((el) => {
      el.classList.remove("slot--drop-hover", "slot--drop-locked", "slot--drag-valid", "tray-wrap--drop-hover");
    });
  }

  function highlightValidSlots(state, sourceType, sourceSlotIndex) {
    const slotsEl = document.getElementById("user-slots");
    if (!slotsEl || !state) return;

    slotsEl.querySelectorAll(".slot").forEach((slotEl) => {
      const idx = Number(slotEl.dataset.index);
      if (sourceType === "tray") {
        slotEl.classList.add("slot--drag-valid");
      } else if (sourceType === "slot") {
        if (idx !== sourceSlotIndex && !state.lockedSlots.includes(idx)) {
          slotEl.classList.add("slot--drag-valid");
        }
      }
    });
  }

  function cacheDropTargets() {
    const slotTargets = [];
    const slotsEl = document.getElementById("user-slots");
    if (slotsEl) {
      slotsEl.querySelectorAll(".slot").forEach((el) => {
        const r = el.getBoundingClientRect();
        slotTargets.push({
          el,
          index: Number(el.dataset.index),
          left: r.left - HIT_PADDING,
          right: r.right + HIT_PADDING,
          top: r.top - HIT_PADDING,
          bottom: r.bottom + HIT_PADDING,
          midX: r.left + r.width / 2,
          midY: r.top + r.height / 2
        });
      });
    }

    let trayTarget = null;
    const trayWrap = document.getElementById("bottle-tray-wrap");
    if (trayWrap && !trayWrap.classList.contains("tray-wrap--hidden")) {
      const r = trayWrap.getBoundingClientRect();
      trayTarget = {
        el: trayWrap,
        left: r.left - HIT_PADDING,
        right: r.right + HIT_PADDING,
        top: r.top - HIT_PADDING,
        bottom: r.bottom + HIT_PADDING
      };
    }

    return { slotTargets, trayTarget };
  }

  function findHoveredSlot(cx, cy, slotTargets) {
    let best = null;
    let bestDist = Infinity;

    for (let i = 0; i < slotTargets.length; i++) {
      const t = slotTargets[i];
      if (cx >= t.left && cx <= t.right && cy >= t.top && cy <= t.bottom) {
        const dist = Math.hypot(cx - t.midX, cy - t.midY);
        if (dist < bestDist) {
          bestDist = dist;
          best = t;
        }
      }
    }

    return best;
  }

  function isOverTray(cx, cy, trayTarget) {
    if (!trayTarget) return false;
    return (
      cx >= trayTarget.left &&
      cx <= trayTarget.right &&
      cy >= trayTarget.top &&
      cy <= trayTarget.bottom
    );
  }

  function createGhost(bottleEl, rect) {
    const ghost = bottleEl.cloneNode(true);
    ghost.className = "bottle-item bottle-drag-ghost";
    ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, {
      left: "0px",
      top: "0px",
      width: `${rect.width}px`,
      height: `${rect.height}px`
    });
    document.body.appendChild(ghost);
    return ghost;
  }

  function positionGhost(ghost, x, y, tiltDeg, scale) {
    ghost.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tiltDeg.toFixed(1)}deg) scale(${scale})`;
  }

  function startDrag(e) {
    if (!active || active.started) return;

    const state = callbacks && callbacks.getState ? callbacks.getState() : null;
    if (!state || state.phase === "won") {
      cleanupImmediate();
      return;
    }

    active.started = true;
    setBodyDragging(true);

    if (callbacks.onDragStart) {
      callbacks.onDragStart(active.sourceType, active.bottleId, active.slotIndex);
    }

    const rect = active.bottleEl.getBoundingClientRect();
    active.originRect = rect;
    active.offsetX = active.startX - rect.left;
    active.offsetY = active.startY - rect.top;
    active.liftY = active.pointerType === "touch" ? TOUCH_LIFT_Y : 0;
    active.ghost = createGhost(active.bottleEl, rect);
    const cached = cacheDropTargets();
    active.slotTargets = cached.slotTargets;
    active.trayTarget = cached.trayTarget;
    active.currentTilt = 0;
    active.lastX = e.clientX;

    active.bottleEl.classList.add("bottle-item--drag-source");
    if (active.sourceEl) {
      active.sourceEl.classList.add("slot--drag-origin");
    }

    highlightValidSlots(state, active.sourceType, active.slotIndex);

    if (Sound && Sound.playPickup) Sound.playPickup();
    if (Haptics && Haptics.pickup) Haptics.pickup();

    updateGhostFrame();
  }

  function updateGhostFrame() {
    rafId = null;
    if (!active || !active.started || !active.ghost) return;

    const state = callbacks && callbacks.getState ? callbacks.getState() : null;
    const x = active.currX - active.offsetX;
    const y = active.currY - active.offsetY - active.liftY;

    // Subtle velocity-based tilt for natural physical feel
    const vx = active.currX - active.lastX;
    active.lastX = active.currX;
    const targetTilt = Math.max(-12, Math.min(12, vx * 0.65));
    active.currentTilt += (targetTilt - active.currentTilt) * 0.35;

    positionGhost(active.ghost, x, y, active.currentTilt, 1.12);

    // Hit-test using visual center of the floating bottle
    const cx = x + active.originRect.width / 2;
    const cy = y + active.originRect.height / 2;
    const hitTarget = findHoveredSlot(cx, cy, active.slotTargets || []);
    const hitEl = hitTarget ? hitTarget.el : null;
    const hitIdx = hitTarget ? hitTarget.index : null;
    const overTray =
      !hitEl &&
      state &&
      state.phase === "placing" &&
      active.sourceType === "slot" &&
      isOverTray(cx, cy, active.trayTarget);
    const hoverKey = hitEl ? `slot:${hitIdx}` : overTray ? "tray" : null;

    if (hoverKey !== active.hoverKey) {
      // Remove previous hover classes
      if (active.hoveredEl) {
        active.hoveredEl.classList.remove("slot--drop-hover", "slot--drop-locked", "tray-wrap--drop-hover");
      }

      active.hoverKey = hoverKey;
      active.hoveredEl = hitEl || (overTray ? document.getElementById("bottle-tray-wrap") : null);
      active.hoveredIndex = hitIdx;
      active.hoveredKind = null;

      if (overTray && active.hoveredEl) {
        active.hoveredEl.classList.add("tray-wrap--drop-hover");
        active.hoveredKind = "unplace";
        if (Sound && Sound.playHoverTick) Sound.playHoverTick();
        if (Haptics && Haptics.tap) Haptics.tap();
      } else if (hitEl && state) {
        if (active.sourceType === "tray") {
          hitEl.classList.add("slot--drop-hover");
          active.hoveredKind = "place";
          if (Sound && Sound.playHoverTick) Sound.playHoverTick();
          if (Haptics && Haptics.tap) Haptics.tap();
        } else if (active.sourceType === "slot") {
          if (hitIdx !== active.slotIndex) {
            if (state.lockedSlots.includes(hitIdx)) {
              hitEl.classList.add("slot--drop-locked");
              active.hoveredKind = "locked";
            } else if (state.phase === "placing") {
              hitEl.classList.add("slot--drop-hover");
              active.hoveredKind = state.slots[hitIdx] !== null ? "placing-swap" : "placing-move";
              if (Sound && Sound.playHoverTick) Sound.playHoverTick();
              if (Haptics && Haptics.tap) Haptics.tap();
            } else {
              hitEl.classList.add("slot--drop-hover");
              active.hoveredKind = "swap";
              if (Sound && Sound.playHoverTick) Sound.playHoverTick();
              if (Haptics && Haptics.tap) Haptics.tap();
            }
          }
        }
      }
    }
  }

  function onPointerMove(e) {
    if (!active || e.pointerId !== active.pointerId) return;

    active.currX = e.clientX;
    active.currY = e.clientY;

    if (!active.started) {
      const dist = Math.hypot(active.currX - active.startX, active.currY - active.startY);
      if (dist < DRAG_THRESHOLD) return;
      startDrag(e);
    }

    if (e.cancelable) e.preventDefault();

    updateGhostFrame();
  }

  function animateSpringBack(session, onDone) {
    const { ghost, originRect, bottleEl, sourceEl } = session;
    isDropAnimating = true;

    ghost.classList.add("bottle-drag-ghost--spring");
    void ghost.offsetWidth;
    requestAnimationFrame(() => {
      positionGhost(ghost, originRect.left, originRect.top, 0, 1);
    });

    setTimeout(() => {
      ghost.remove();
      if (bottleEl) bottleEl.classList.remove("bottle-item--drag-source");
      if (sourceEl) sourceEl.classList.remove("slot--drag-origin");
      isDropAnimating = false;
      if (onDone) onDone();
    }, 220);
  }

  function animateDropIntoSlot(session, targetSlotEl, onDone) {
    const { ghost, originRect } = session;
    const toRect = targetSlotEl.getBoundingClientRect();
    const targetX = toRect.left + (toRect.width - originRect.width) / 2;
    const targetY = toRect.bottom - originRect.height - 6;

    isDropAnimating = true;
    ghost.classList.add("bottle-drag-ghost--snap");
    void ghost.offsetWidth;
    requestAnimationFrame(() => {
      positionGhost(ghost, targetX, targetY, 0, 1);
    });

    setTimeout(() => {
      ghost.remove();
      isDropAnimating = false;
      if (onDone) onDone();
    }, 170);
  }

  function animateDropSwap(session, targetSlotEl, onDone) {
    const { ghost, originRect } = session;
    const targetBottle = targetSlotEl.querySelector(".bottle-item");
    const targetRect = targetBottle
      ? targetBottle.getBoundingClientRect()
      : targetSlotEl.getBoundingClientRect();

    let counterGhost = null;
    if (targetBottle) {
      counterGhost = targetBottle.cloneNode(true);
      counterGhost.className = "bottle-item bottle-drag-ghost bottle-drag-ghost--swap";
      counterGhost.setAttribute("aria-hidden", "true");
      Object.assign(counterGhost.style, {
        left: "0px",
        top: "0px",
        width: `${targetRect.width}px`,
        height: `${targetRect.height}px`
      });
      positionGhost(counterGhost, targetRect.left, targetRect.top, 0, 1);
      targetBottle.style.visibility = "hidden";
      document.body.appendChild(counterGhost);
    }

    isDropAnimating = true;
    ghost.classList.add("bottle-drag-ghost--snap");
    void ghost.offsetWidth;
    if (counterGhost) void counterGhost.offsetWidth;

    requestAnimationFrame(() => {
      positionGhost(ghost, targetRect.left, targetRect.top, 0, 1);
      if (counterGhost) {
        // Subtle arc for the displaced bottle returning to origin slot
        counterGhost.style.transform = `translate3d(${originRect.left}px, ${originRect.top}px, 0) scale(1)`;
      }
    });

    setTimeout(() => {
      ghost.remove();
      if (counterGhost) counterGhost.remove();
      isDropAnimating = false;
      if (onDone) onDone();
    }, 220);
  }

  function finishDrag(e, cancelled) {
    if (!active || (e && e.pointerId !== active.pointerId)) return;

    const session = active;
    active = null;

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);

    if (session.sourceEl && session.pointerId !== null) {
      try {
        if (session.sourceEl.hasPointerCapture(session.pointerId)) {
          session.sourceEl.releasePointerCapture(session.pointerId);
        }
      } catch {
        // Ignore if element was removed during drag
      }
    }

    setBodyDragging(false);
    clearHoverClasses();

    if (!session.started) {
      return;
    }

    // Suppress any trailing synthetic click fired right after pointerup
    suppressClickUntil = performance.now() + 350;

    if (!cancelled && session.hoveredEl && session.hoveredKind === "place") {
      const targetIdx = session.hoveredIndex;
      animateDropIntoSlot(session, session.hoveredEl, () => {
        if (callbacks && callbacks.onDropPlace) {
          callbacks.onDropPlace(session.bottleId, targetIdx);
        }
      });
      return;
    }

    if (!cancelled && session.hoveredEl && session.hoveredKind === "placing-move") {
      const fromIdx = session.slotIndex;
      const toIdx = session.hoveredIndex;
      animateDropIntoSlot(session, session.hoveredEl, () => {
        if (callbacks && callbacks.onDropMovePlaced) {
          callbacks.onDropMovePlaced(fromIdx, toIdx, false);
        }
      });
      return;
    }

    if (!cancelled && session.hoveredEl && session.hoveredKind === "placing-swap") {
      const fromIdx = session.slotIndex;
      const toIdx = session.hoveredIndex;
      if (Sound && Sound.playSwap) Sound.playSwap();
      if (Haptics && Haptics.swap) Haptics.swap();
      animateDropSwap(session, session.hoveredEl, () => {
        if (callbacks && callbacks.onDropMovePlaced) {
          callbacks.onDropMovePlaced(fromIdx, toIdx, true);
        }
      });
      return;
    }

    if (!cancelled && session.hoveredEl && session.hoveredKind === "unplace") {
      const fromIdx = session.slotIndex;
      animateDropIntoSlot(session, session.hoveredEl, () => {
        if (callbacks && callbacks.onDropUnplace) {
          callbacks.onDropUnplace(fromIdx);
        }
      });
      return;
    }

    if (!cancelled && session.hoveredEl && session.hoveredKind === "swap") {
      const fromIdx = session.slotIndex;
      const toIdx = session.hoveredIndex;
      if (Sound && Sound.playSwap) Sound.playSwap();
      if (Haptics && Haptics.swap) Haptics.swap();
      animateDropSwap(session, session.hoveredEl, () => {
        if (callbacks && callbacks.onDropSwap) {
          callbacks.onDropSwap(fromIdx, toIdx);
        }
      });
      return;
    }

    if (!cancelled && session.hoveredKind === "locked") {
      if (Haptics && Haptics.locked) Haptics.locked();
      if (callbacks && callbacks.onDropLocked) {
        callbacks.onDropLocked();
      }
      animateSpringBack(session);
      return;
    }

    // Dropped outside valid targets or cancelled -> spring back
    if (Sound && Sound.playCancel) Sound.playCancel();
    animateSpringBack(session);
  }

  function onPointerUp(e) {
    finishDrag(e, false);
  }

  function onPointerCancel(e) {
    finishDrag(e, true);
  }

  function cleanupImmediate() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (active) {
      if (active.ghost) active.ghost.remove();
      if (active.bottleEl) active.bottleEl.classList.remove("bottle-item--drag-source");
      if (active.sourceEl) active.sourceEl.classList.remove("slot--drag-origin");
      active = null;
    }
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);
    setBodyDragging(false);
    clearHoverClasses();
  }

  function attachDraggable(sourceEl, opts) {
    sourceEl.addEventListener("dragstart", (e) => e.preventDefault());

    sourceEl.addEventListener("pointerdown", (e) => {
      // Only primary mouse button (left click) or touch/pen; ignore if already dragging or animating
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (active || isDropAnimating) return;
      if (callbacks && callbacks.canDrag && !callbacks.canDrag()) return;

      const bottleEl = sourceEl.querySelector(".bottle-item");
      if (!bottleEl) return;

      active = {
        pointerId: e.pointerId,
        pointerType: e.pointerType || "mouse",
        startX: e.clientX,
        startY: e.clientY,
        currX: e.clientX,
        currY: e.clientY,
        lastX: e.clientX,
        started: false,
        sourceType: opts.sourceType,
        bottleId: opts.bottleId || null,
        slotIndex: typeof opts.slotIndex === "number" ? opts.slotIndex : null,
        sourceEl,
        bottleEl,
        ghost: null,
        originRect: null,
        hoveredEl: null,
        hoveredIndex: null,
        hoveredKind: null
      };

      try {
        sourceEl.setPointerCapture(e.pointerId);
      } catch {
        // Safe fallback for environments without pointer capture
      }

      window.addEventListener("pointermove", onPointerMove, { passive: false });
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerCancel);
    });
  }

  function init(cb) {
    callbacks = cb;
    document.addEventListener("touchmove", preventTouchScroll, { passive: false });
    document.addEventListener("contextmenu", preventContextMenu);
    window.addEventListener("blur", cleanupImmediate);
  }

  return {
    init,
    attachDraggable,
    cancel: cleanupImmediate,
    isActive,
    shouldIgnoreClick
  };
})();
