/** The final flat terminal breaks into a complete set of panels, then fades.
 * All geometry uses the same 1728×972 stage as the sequence. */
window.HeroExplode = (() => {
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // 0 → 1: старт с нулевой скоростью, в конце скорость m1 (кубический Эрмит)
  const hermite = (x, m1) => 3 * x * x - 2 * x * x * x + (x * x * x - x * x) * m1;

  function el(tag, cls, parent) {
    const node = document.createElement(tag);
    node.className = cls;
    if (parent) parent.appendChild(node);
    return node;
  }

  function create({ pin, flash, cfg, stageW, stageH }) {
    const box = cfg.box;
    const src = cfg.source;
    const sx = box.w / src.w;
    const sy = box.h / src.h;
    const depth = cfg.depth ?? 10;
    const radius = cfg.radius ?? 0;
    const LAYERS = 6;

    const root = el("div", "hero-explode");
    root.setAttribute("aria-hidden", "true");
    const stage = el("div", "hero-explode__stage", root);
    stage.style.width = `${stageW}px`;
    stage.style.height = `${stageH}px`;

    const place = (node) => {
      node.style.left = `${box.x}px`;
      node.style.top = `${box.y}px`;
      node.style.width = `${box.w}px`;
      node.style.height = `${box.h}px`;
    };

    const group = el("div", "hero-explode__group", stage);
    place(group);

    const slabs = cfg.panels.map((p) => {
      const rects = p.rects.map(([x0, y0, x1, y1]) => ({
        x: x0 * sx,
        y: y0 * sy,
        w: (x1 - x0) * sx,
        h: (y1 - y0) * sy,
      }));
      const x = Math.min(...rects.map((r) => r.x));
      const y = Math.min(...rects.map((r) => r.y));
      const w = Math.max(...rects.map((r) => r.x + r.w)) - x;
      const h = Math.max(...rects.map((r) => r.y + r.h)) - y;

      const slab = el("div", "hero-explode__slab", group);
      slab.dataset.panel = p.id;
      slab.style.left = `${x}px`;
      slab.style.top = `${y}px`;
      slab.style.width = `${w}px`;
      slab.style.height = `${h}px`;

      rects.forEach((r) => {
        const part = el("div", "hero-explode__part", slab);
        part.style.left = `${r.x - x}px`;
        part.style.top = `${r.y - y}px`;
        part.style.width = `${r.w}px`;
        part.style.height = `${r.h}px`;
        // толщина — стопка тонких слоёв (так торец повторяет скругление углов)
        for (let k = 1; k <= LAYERS; k++) {
          const layer = el("i", "hero-explode__layer", part);
          layer.style.setProperty("--k", String(k / LAYERS));
          if (k === 1) layer.classList.add("hero-explode__layer--rim");
        }
        const face = el("div", "hero-explode__face", part);
        face.style.backgroundImage = `url("${cfg.image}")`;
        face.style.backgroundSize = `${box.w}px ${box.h}px`;
        face.style.backgroundPosition = `${-r.x}px ${-r.y}px`;
      });

      return {
        slab,
        ox: x + w / 2 - box.w / 2,
        oy: y + h / 2 - box.h / 2,
        z: p.z ?? 0,
      };
    });

    const shade = el("div", "hero-explode__shade", root);

    pin.appendChild(root);

    function layout(viewW, viewH) {
      const scale = Math.max(viewW / stageW, viewH / stageH);
      const x = (viewW - stageW * scale) / 2;
      const y = (viewH - stageH * scale) / 2;
      stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    }

    // Separation starts on the first animated frame: no whole-screen tilt.
    const ANCHOR = 0.62;
    const FADE_FROM = 0.62;
    const DRIFT = 0.6;
    const TONE = cfg.matchBrightness ?? 1;

    function render(t, driveFlash = true) {
      const grow = t <= ANCHOR
        ? hermite(seg(t, 0, ANCHOR), DRIFT * ANCHOR / (1 - ANCHOR))
        : 1 + DRIFT * (t - ANCHOR) / (1 - ANCHOR);
      group.style.setProperty("--slab-depth", `${depth * Math.min(1, grow)}px`);
      group.style.setProperty("--slab-radius", `${radius * Math.min(1, grow)}px`);
      group.style.transform = "none";
      // Fly toward the camera with only a small lateral opening. The shared
      // forward travel keeps the panels together; the shallow depth gradient
      // and radial tilts preserve a concave bowl with its outer edges closer.
      // Stay well behind the 1500px perspective plane through the global fade.
      // Translation and rotation share one continuous curve and start at zero.
      const spread = 0.012 * grow;
      for (const s of slabs) {
        const nx = s.ox / (box.w / 2);
        const ny = s.oy / (box.h / 2);
        const rx = ny * 24 * grow;
        const ry = -nx * 28 * grow;
        const rz = nx * ny * 5 * grow;
        const z = (420 + 65 * (nx * nx + ny * ny)) * grow;
        s.slab.style.transform =
          `translate3d(${s.ox * spread}px, ${s.oy * spread}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
      }
      root.style.opacity = "1";
      root.style.filter = "none";
      // Preserve the sequence's tone; no exposure jump at the handoff.
      shade.style.opacity = String(1 - TONE);
      shade.style.display = TONE < 1 ? "" : "none";
      if (driveFlash) flash.style.opacity = String(easeInOut(seg(t, FADE_FROM, 1)));
    }

    let raf = 0;

    function play(duration) {
      cancelAnimationFrame(raf);
      root.classList.add("is-active");
      render(0);
      return new Promise((resolve) => {
        const t0 = performance.now();
        const tick = (now) => {
          const t = clamp01((now - t0) / (duration * 1000));
          render(t);
          if (t < 1) raf = requestAnimationFrame(tick);
          else resolve();
        };
        raf = requestAnimationFrame(tick);
      });
    }

    function seek(t) {
      cancelAnimationFrame(raf);
      root.classList.add("is-active");
      render(clamp01(t));
    }

    function reset() {
      cancelAnimationFrame(raf);
      root.classList.remove("is-active");
      render(0, false);
    }

    reset();
    return { layout, play, seek, reset };
  }

  return { create };
})();
