window.BottleSort = window.BottleSort || {};

window.BottleSort.Effects = (function () {
  function animateSwap(slotElA, slotElB, onComplete) {
    const bottleA = slotElA.querySelector(".bottle-item");
    const bottleB = slotElB.querySelector(".bottle-item");
    if (!bottleA || !bottleB) {
      onComplete();
      return;
    }

    const rectA = bottleA.getBoundingClientRect();
    const rectB = bottleB.getBoundingClientRect();

    const ghostA = bottleA.cloneNode(true);
    const ghostB = bottleB.cloneNode(true);
    ghostA.className = "bottle-item bottle-swap-ghost";
    ghostB.className = "bottle-item bottle-swap-ghost";

    Object.assign(ghostA.style, {
      left: `${rectA.left}px`,
      top: `${rectA.top}px`,
      width: `${rectA.width}px`,
      height: `${rectA.height}px`
    });
    Object.assign(ghostB.style, {
      left: `${rectB.left}px`,
      top: `${rectB.top}px`,
      width: `${rectB.width}px`,
      height: `${rectB.height}px`
    });

    bottleA.style.visibility = "hidden";
    bottleB.style.visibility = "hidden";
    document.body.append(ghostA, ghostB);

    const dx = rectB.left - rectA.left;
    const dy = rectB.top - rectA.top;

    requestAnimationFrame(() => {
      ghostA.style.transform = `translate(${dx}px, ${dy - 14}px) scale(1.06)`;
      ghostB.style.transform = `translate(${-dx}px, ${-dy + 8}px) scale(0.96)`;
    });

    setTimeout(() => {
      ghostA.remove();
      ghostB.remove();
      onComplete();
    }, 320);
  }

  function animateAutoPlace(flights, onComplete) {
    if (!flights || flights.length === 0) {
      onComplete();
      return;
    }

    const ghosts = [];
    const stagger = 45;
    const duration = 420;

    flights.forEach((flight, idx) => {
      const { sourceEl, fromRect, toRect } = flight;
      const ghost = sourceEl.cloneNode(true);
      ghost.className = "bottle-item bottle-swap-ghost";

      const tilt = (idx % 2 === 0 ? -1 : 1) * (8 + Math.random() * 8);
      Object.assign(ghost.style, {
        left: `${fromRect.left}px`,
        top: `${fromRect.top}px`,
        width: `${fromRect.width}px`,
        height: `${fromRect.height}px`,
        transform: `translate(0px, -10px) rotate(${tilt}deg) scale(1.08)`,
        transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * stagger}ms`
      });

      sourceEl.style.visibility = "hidden";
      document.body.appendChild(ghost);
      ghosts.push(ghost);

      const targetX = toRect.left + (toRect.width - fromRect.width) / 2;
      const targetY = toRect.bottom - fromRect.height - 6;
      const dx = targetX - fromRect.left;
      const dy = targetY - fromRect.top;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          ghost.style.transform = `translate(${dx}px, ${dy}px) rotate(0deg) scale(1)`;
        });
      });
    });

    const totalTime = duration + (flights.length - 1) * stagger + 35;
    setTimeout(() => {
      ghosts.forEach((g) => g.remove());
      onComplete();
    }, totalTime);
  }

  function pulseHud(el) {
    el.classList.remove("hud-correct--pop");
    void el.offsetWidth;
    el.classList.add("hud-correct--pop");
  }

  function stopSparkles() {
    if (sparkleRaf) {
      cancelAnimationFrame(sparkleRaf);
      sparkleRaf = null;
    }
    sparkleParticles = [];
  }

  function launchConfetti() {
    stopSparkles();
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#f59e0b", "#22c55e", "#38bdf8", "#ef4444", "#a855f7", "#fde047"];
    const pieces = Array.from({ length: 95 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 140,
      y: canvas.height * 0.42,
      vx: (Math.random() - 0.5) * 11,
      vy: Math.random() * -11 - 4,
      size: Math.random() * 7 + 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25
    }));

    const start = performance.now();
    function frame(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.rot += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });

      if (now - start < 2600) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(frame);
  }

  function launchMiracleCelebration() {
    stopSparkles();
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#fde047", "#f59e0b", "#ffffff", "#c084fc", "#38bdf8"];
    const sparks = [];

    function spawnBurst(cx, cy, count) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
        const speed = Math.random() * 7 + 3;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: Math.random() * 3.5 + 2,
          alpha: 1,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    spawnBurst(canvas.width * 0.5, canvas.height * 0.35, 55);
    setTimeout(() => spawnBurst(canvas.width * 0.25, canvas.height * 0.3, 45), 320);
    setTimeout(() => spawnBurst(canvas.width * 0.75, canvas.height * 0.3, 45), 620);
    setTimeout(() => spawnBurst(canvas.width * 0.5, canvas.height * 0.25, 65), 960);

    const start = performance.now();
    function frame(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      sparks.forEach((s) => {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.vx *= 0.985;
        s.alpha = Math.max(0, s.alpha - 0.012);

        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      if (now - start < 3400) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(frame);
  }

  let sparkleParticles = [];
  let sparkleRaf = null;

  function drawStar(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
    ctx.fill();
  }

  function launchWarmerSparkles(anchorEl, intensity = 1) {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    const rect = anchorEl ? anchorEl.getBoundingClientRect() : null;
    const cx = rect ? rect.left + rect.width / 2 : canvas.width / 2;
    const cy = rect ? rect.top + rect.height / 2 : canvas.height * 0.25;

    const colors = ["#fde047", "#4ade80", "#f59e0b", "#ffffff"];
    const count = Math.min(24, 14 + Math.max(0, intensity - 1) * 6);

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 1.2 + Math.random() * 2.2;
      sparkleParticles.push({
        x: cx + (Math.random() - 0.5) * (rect ? rect.width * 0.6 : 45),
        y: cy + (Math.random() - 0.5) * (rect ? rect.height * 0.45 : 22),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.35,
        size: 4.5 + Math.random() * 4.5,
        alpha: 1,
        decay: 0.011 + Math.random() * 0.007,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    if (sparkleRaf) return;

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const next = [];
      for (let i = 0; i < sparkleParticles.length; i++) {
        const p = sparkleParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.975;
        p.vy = p.vy * 0.975 + 0.035;
        p.alpha -= p.decay;
        if (p.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          drawStar(ctx, p.x, p.y, p.size * (0.6 + p.alpha * 0.4));
          ctx.restore();
          next.push(p);
        }
      }
      sparkleParticles = next;
      if (sparkleParticles.length > 0) {
        sparkleRaf = requestAnimationFrame(frame);
      } else {
        sparkleRaf = null;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    sparkleRaf = requestAnimationFrame(frame);
  }

  function animateCrateFeedback(crateEl, kind) {
    if (!crateEl) return;
    crateEl.classList.remove("mystery-crate--warmer", "mystery-crate--colder");
    void crateEl.offsetWidth;
    const cls = kind === "warmer" ? "mystery-crate--warmer" : "mystery-crate--colder";
    crateEl.classList.add(cls);
    clearTimeout(crateEl._feedbackTimer);
    crateEl._feedbackTimer = setTimeout(() => {
      crateEl.classList.remove(cls);
    }, kind === "warmer" ? 900 : 740);
  }

  let hintRewardCleanup = null;

  function cancelHintReward() {
    if (typeof hintRewardCleanup === "function") {
      hintRewardCleanup();
      hintRewardCleanup = null;
    }
  }

  function animateHintReward(fromEl, toEl, countEl, fromCount, toCount, onImpact) {
    cancelHintReward();
    if (!fromEl || !toEl) return;

    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();
    if (!fromRect.width || !toRect.width) return;

    if (countEl) countEl.textContent = String(fromCount);
    toEl.classList.add("hint-btn--spotlight");

    const bulbSvg =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M9 18h6" fill="none"/>' +
      '<path d="M10 22h4" fill="none"/>' +
      '<path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>' +
      "</svg>";

    const orb = document.createElement("div");
    orb.className = "hint-fly-orb";
    orb.innerHTML = bulbSvg;
    document.body.appendChild(orb);

    const startX = fromRect.left + fromRect.width / 2;
    const startY = fromRect.top + fromRect.height / 2;
    const endX = toRect.left + toRect.width / 2;
    const endY = toRect.top + toRect.height / 2;

    // Gentle outward curve so the bulb glides gracefully up to the top-right Hint Bank
    const ctrlX = Math.max(startX, endX) + Math.min(44, window.innerWidth * 0.08);
    const ctrlY = (startY + endY) * 0.48 - 22;

    const duration = 760;
    let rafId = null;
    let settleTimer = null;
    let startTime = null;
    let lastTrailTime = 0;
    const trails = [];

    function cleanup() {
      if (rafId) cancelAnimationFrame(rafId);
      if (settleTimer) clearTimeout(settleTimer);
      orb.remove();
      trails.forEach((t) => t.remove());
      toEl.classList.remove("hint-btn--spotlight", "hint-btn--merge");
      if (countEl) countEl.classList.remove("hint-badge--bump");
    }

    hintRewardCleanup = cleanup;

    function spawnTrail(x, y) {
      const dot = document.createElement("span");
      dot.className = "hint-fly-trail";
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      document.body.appendChild(dot);
      trails.push(dot);
      setTimeout(() => dot.remove(), 420);
    }

    function step(now) {
      if (!startTime) startTime = now;
      const rawT = Math.min(1, (now - startTime) / duration);
      // Smooth ease-in-out cubic
      const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      const inv = 1 - t;
      const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
      const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
      const scale = 0.85 + Math.sin(rawT * Math.PI) * 0.35 - rawT * 0.12;

      orb.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      orb.style.opacity = rawT > 0.88 ? String(Math.max(0, (1 - rawT) / 0.12)) : "1";

      if (now - lastTrailTime > 70 && rawT > 0.06 && rawT < 0.9) {
        lastTrailTime = now;
        spawnTrail(x, y);
      }

      if (rawT < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        orb.remove();
        toEl.classList.remove("hint-btn--merge");
        void toEl.offsetWidth;
        toEl.classList.add("hint-btn--merge");
        if (countEl) {
          countEl.textContent = String(toCount);
          countEl.classList.remove("hint-badge--bump");
          void countEl.offsetWidth;
          countEl.classList.add("hint-badge--bump");
        }
        launchWarmerSparkles(toEl, 2);
        if (typeof onImpact === "function") onImpact();

        settleTimer = setTimeout(() => {
          toEl.classList.remove("hint-btn--spotlight", "hint-btn--merge");
          if (countEl) countEl.classList.remove("hint-badge--bump");
          hintRewardCleanup = null;
        }, 720);
      }
    }

    rafId = requestAnimationFrame(step);
  }

  return {
    animateSwap,
    animateAutoPlace,
    pulseHud,
    launchWarmerSparkles,
    animateCrateFeedback,
    animateHintReward,
    cancelHintReward,
    launchConfetti,
    launchMiracleCelebration
  };
})();