/* Yellow dot-matrix with restored travelling hover waves and click ripples. */
(() => {
  "use strict";
  const canvas = document.getElementById("portfolio-dots-bg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const accent = getComputedStyle(document.documentElement)
    .getPropertyValue("--orange-yellow-crayola").trim() || "hsl(45, 90%, 49%)";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0, height = 0, dpr = 1, spacing = 24;
  let dots = [], ripples = [], animationId = 0;
  const startTime = performance.now();
  const pointer = { x: -1000, y: -1000, active: false, movedAt: 0 };

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    spacing = Math.max(20, Math.min(29, Math.round(width / 52)));
    const columns = Math.ceil(width / spacing) + 1;
    const rows = Math.ceil(height / spacing) + 1;
    dots = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        dots.push({
          x: column * spacing,
          y: row * spacing,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
  }

  function requestDraw() {
    if (!animationId) animationId = requestAnimationFrame(draw);
  }

  function addRipple(x, y) {
    ripples.push({ x, y, born: performance.now() });
    if (ripples.length > 3) ripples.shift();
    requestDraw();
  }

  function draw(now) {
    animationId = 0;
    ctx.clearRect(0, 0, width, height);
    const time = (now - startTime) / 1000;
    const influenceRadius = Math.min(width, height) * 0.30;

    for (const dot of dots) {
      const nx = (dot.x - width / 2) / (width * 0.58);
      const ny = (dot.y - height / 2) / (height * 0.62);
      const center = Math.max(0, 1 - Math.sqrt(nx * nx + ny * ny));

      // Gentle ambient breathing wave, independent for each dot.
      const ambientWave = Math.sin(
        dot.x * 0.012 + dot.y * 0.009 - time * 0.9 + dot.phase
      );
      let radius = 0.36 + center * 1.0 + (ambientWave + 1) * 0.07;
      let alpha = 0.018 + center * 0.075;

      // Travelling concentric waves centred on the pointer.
      // Distance + time makes the bright band move outwards continuously.
      if (pointer.active) {
        const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
        const falloff = Math.max(0, 1 - distance / influenceRadius);
        const travellingWave = Math.sin(distance * 0.060 - time * 4.2);
        const waveBand = (travellingWave + 1) * 0.5;

        radius += falloff * (0.45 + waveBand * 0.85);
        alpha += falloff * (0.025 + waveBand * 0.45);
      }

      // Expanding click/tap ripple rings.
      for (const ripple of ripples) {
        const age = (now - ripple.born) / 1000;
        const distance = Math.hypot(dot.x - ripple.x, dot.y - ripple.y);
        const waveFront = age * 270;
        const band = Math.exp(-Math.pow((distance - waveFront) / 38, 2));
        const fade = Math.max(0, 1 - age / 2.2);
        radius += band * 1.0 * fade;
        alpha += band * 0.12 * fade;
      }

      radius = Math.max(0.3, Math.min(radius, 2.6));
      alpha = Math.max(0.012, Math.min(alpha, 0.45));

      ctx.beginPath();
      ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = alpha;
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ripples = ripples.filter(ripple => now - ripple.born < 2300);

    // Keep a smooth wave while pointer is on the page. In reduced-motion mode,
    // only draw briefly after a pointer event or click.
    if (!reduceMotion || pointer.active || ripples.length) {
      animationId = requestAnimationFrame(draw);
    }
  }

  function onPointerMove(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    pointer.movedAt = performance.now();
    requestDraw();
  }

  function onPointerLeave() {
    pointer.active = false;
    requestDraw();
  }

  window.addEventListener("resize", () => {
    resizeCanvas();
    requestDraw();
  }, { passive: true });

  // Window-level listener means movement is tracked over every portfolio element.
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", event => {
    addRipple(event.clientX, event.clientY);
  }, { passive: true });
  window.addEventListener("pointerout", event => {
    if (!event.relatedTarget) onPointerLeave();
  }, { passive: true });
  window.addEventListener("blur", onPointerLeave);

  resizeCanvas();
  requestDraw();
})();
