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

  function pulseHud(el) {
    el.classList.remove("hud-correct--pop");
    void el.offsetWidth;
    el.classList.add("hud-correct--pop");
  }

  function launchConfetti() {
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

  return { animateSwap, pulseHud, launchConfetti, launchMiracleCelebration };
})();