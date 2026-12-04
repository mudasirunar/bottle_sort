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

      if (now - start < 2600) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(frame);
  }

  return { animateSwap, pulseHud, launchConfetti };
})();