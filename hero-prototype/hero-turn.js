(() => {
  const section = document.querySelector('.photo-hero');
  const terminal = document.getElementById('terminal');
  const grid = terminal?.querySelector('.terminal-grid');
  if (!section || !grid) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const params = new URLSearchParams(location.search);
  section.classList.toggle('split-exit', params.get('exit') !== 'fade');
  const shaded = params.get('shade') === 'soft';
  section.classList.toggle('turn-shade', shaded);
  const enabled = () => section.classList.contains('is-fused') && !reduced.matches;
  const desktop = matchMedia('(min-width: 981px)');
  const idle = document.createElement('video');
  idle.className = 'hero-idle';
  idle.muted = idle.defaultMuted = idle.playsInline = idle.loop = true;
  idle.setAttribute('aria-hidden', 'true');
  let visible = false;
  function syncIdle() {
    const available = enabled() && desktop.matches;
    if (!available) idle.hidden = true;
    if (!available || !visible || document.hidden || phase !== 'idle') {
      idle.pause();
      return;
    }
    if (!idle.src) {
      idle.poster = 'assets/hero/turn-21x9-still.jpg?v=2';
      idle.src = 'assets/hero/idle-calm.mp4?v=5';
    }
    if (!idle.error) idle.hidden = false;
    idle.play().catch(() => { /* Keep the still when autoplay is unavailable. */ });
  }
  idle.hidden = true;
  idle.addEventListener('error', () => { idle.hidden = true; });
  const scene = document.createElement('div');
  scene.className = 'hero-turn-scene';
  scene.setAttribute('aria-hidden', 'true');
  const video = document.createElement('video');
  video.muted = video.defaultMuted = video.playsInline = true;
  video.preload = 'auto';
  const screen = document.createElement('div');
  screen.className = 'hero-turn-panel';
  const display = new Image();
  display.alt = '';
  screen.append(display);
  const curtain = document.createElement('div');
  curtain.className = 'hero-turn-fade';
  curtain.setAttribute('aria-hidden', 'true');
  const film = document.createElement('canvas');
  const paint = film.getContext('2d', { alpha: false });
  if (!paint) return;
  scene.append(video, film, screen);
  section.append(idle, scene);
  document.body.append(curtain);

  // The cutout and the first video frame share this point on the face.
  const plate = { w: 1672, h: 941, x: 1230, y: 270 };
  const frame = { w: 2206, h: 946, x: 1760, y: 270 };
  const smooth = t => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  // Display corners in the source clip, clockwise from top left, frames 86–90.
  const track = [
    [532.5,139.4, 1706.3,132,   1700.6,830.6, 524.1,809.6],
    [522.6,135.1, 1708.9,128.5, 1704.5,829.6, 516.4,812.9],
    [515,131.2,   1711.5,125.5, 1707.9,829,   510.1,815.6],
    [505.6,126.4, 1714.8,121.8, 1712.3,828.9, 502.2,819],
    [497.4,122.3, 1718.3,118.3, 1716.9,828.9, 495.2,822],
  ];
  // 2.5 s, frame 150 of the 60 Hz render lands on source frame 90.
  const fps = 60;
  const cut = 150;
  const sourceRate = 90 * fps / cut;
  // Fractional source positions of the final samples from the retimed clip.
  const samples = [86.277, 86.906, 87.599, 88.253, 88.798, 89.385, 90];
  const pushMs = 620;
  const handoffMs = 90;
  const fadeMs = 130;
  const revealMs = 170;
  let originX, originY, scale, fit, startQuad, endQuad, easePower;
  let width, height;
  let phase = 'idle';
  let raf, frameCallback, started, lastFrame, lastTime, decoded = false;

  // Project the whole PNG into the tracked quadrilateral relative to the stage centre.
  function project([x0,y0, x1,y1, x2,y2, x3,y3]) {
    const dx = x0 - x1 + x2 - x3, dy = y0 - y1 + y2 - y3;
    const det = (x1 - x2) * (y3 - y2) - (x3 - x2) * (y1 - y2);
    const g = (dx * (y3 - y2) - dy * (x3 - x2)) / det;
    const h = (dy * (x1 - x2) - dx * (y1 - y2)) / det;
    const matrix = [
      ((1+g)*x1-x0)/3456, ((1+g)*y1-y0)/3456, 0, g/3456,
      ((1+h)*x3-x0)/2000, ((1+h)*y3-y0)/2000, 0, h/2000,
      0, 0, 1, 0, x0, y0, 0, 1,
    ];
    screen.style.transform = `matrix3d(${matrix.join(',')})`;
  }

  function toStage(quad) {
    return quad.map((value, i) => (value - (i % 2 ? frame.h : frame.w) / 2) * scale * fit);
  }

  function measure() {
    if (!enabled()) return;
    const w = section.clientWidth;
    const h = section.clientHeight;
    width = w;
    height = h;
    const density = Math.min(window.devicePixelRatio || 1, 1 / Math.max(w / frame.w, h / frame.h));
    if (film.width !== Math.round(w * density)) film.width = Math.round(w * density);
    if (film.height !== Math.round(h * density)) film.height = Math.round(h * density);
    const sg = Math.max(w / plate.w, h / plate.h);
    scale = Math.max(w / frame.w, h / frame.h);
    const crop = (offset, overflow) => Math.abs(overflow) < 0.5 ? 0.5
      : Math.max(0, Math.min(1, offset / overflow));
    originX = crop((w - plate.w * sg) / 2 + plate.x * sg - frame.x * scale, w - frame.w * scale);
    originY = crop(h - plate.h * sg + plate.y * sg - frame.y * scale, h - frame.h * scale);
    idle.style.objectPosition = `${100 * originX}% ${100 * originY}%`;
    const limit = Math.min(w, h * 3456 / 2000) * 0.94;
    fit = Math.min(1, limit * 0.88 / (1221 * scale));
    startQuad = toStage(track.at(-1));
    const initial = 1221 * scale * fit;
    const endWidth = Math.min(limit, initial * 1.16);
    const x = endWidth / 2, y = x * 2000 / 3456;
    endQuad = [-x,-y, x,-y, x,y, -x,y];
    // Continue the measured expansion (~11 source pixels per frame) without a pause.
    easePower = 11 * scale * fit * sourceRate * pushMs / 1000 / (endWidth - initial);

    // Keep both rows, including captions, above the fold below the sticky bar.
    const available = innerHeight - headerHeight() - 40;
    grid.style.setProperty('--turn-grid-width', grid.parentElement.clientWidth + 'px');
    grid.style.setProperty('--turn-grid-zoom', '1');
    const zoom = Math.min(1, Math.max(0.1, available / grid.offsetHeight));
    grid.style.setProperty('--turn-grid-zoom', zoom);
  }

  function headerHeight() {
    return document.querySelector('.photo-sticky')?.offsetHeight || 0;
  }

  // Paint the decoded image and its crop together. CSS panning a live video
  // lets the compositor advance the picture before the crop has caught up.
  function present(index, now) {
    if (phase !== 'playing' || video.readyState < 2) return;
    const sample = index - (cut - samples.length + 1);
    const n = samples[sample] ?? index * 90 / cut;
    const t = smooth(n / 86);
    const zoom = 1 + (fit - 1) * smooth((n - 66) / 20);
    const w = frame.w * scale, h = frame.h * scale;
    const x = (width - w) * (originX + (0.5 - originX) * t);
    const y = (height - h) * (originY + (0.5 - originY) * t);
    paint.setTransform(film.width / width, 0, 0, film.height / height, 0, 0);
    if (zoom < 1) paint.fillRect(0, 0, width, height);
    paint.drawImage(video, x * zoom + width * (1 - zoom) / 2,
      y * zoom + height * (1 - zoom) / 2, w * zoom, h * zoom);
    // Keep the plate and the first frames under one veil. Clear it by the PNG handoff.
    if (shaded) section.style.setProperty('--turn-shade', 1 - smooth((n - 36) / 50));
    section.classList.add('is-playing');
    // Let the browser rasterize the 3456px surface before the moving seam.
    // Zero opacity can postpone the first paint until the crossfade.
    if (decoded && sample < 0 && !screen.style.transform) {
      project(startQuad);
      screen.style.willChange = 'opacity, transform';
      screen.style.opacity = '0.001';
    }
    if (sample < 0 || !decoded) return;
    if (index < cut) {
      const i = Math.floor(n) - 86;
      const quad = track[i].map((v, k) => v + (track[i + 1][k] - v) * (n - 86 - i));
      project(toStage(quad));
      screen.style.opacity = smooth((n - 86) / 4);
      return;
    }
    phase = 'push';
    started = now;
    // Let the cards finish their own entrance behind the last close-up.
    grid.querySelectorAll('li').forEach(item => item.classList.add('is-revealed'));
    project(startQuad);
    screen.style.opacity = '1';
    video.pause();
  }

  function onFrame(now, metadata) {
    present(Math.round(metadata.mediaTime * fps), metadata.expectedDisplayTime);
    if (phase === 'playing') frameCallback = video.requestVideoFrameCallback(onFrame);
  }

  function push(now) {
    const t = Math.max(0, Math.min(1, (now - started) / pushMs));
    const remaining = (1 - t) ** easePower;
    project(endQuad.map((v, i) => v + (startQuad[i] - v) * remaining));
  }

  function reset() {
    cancelAnimationFrame(raf);
    if (frameCallback != null) video.cancelVideoFrameCallback(frameCallback);
    frameCallback = null;
    phase = 'idle';
    video.pause();
    if (video.currentTime) video.currentTime = 0;
    section.classList.remove('is-playing', 'is-departing');
    scene.style.opacity = '';
    if (shaded) section.style.removeProperty('--turn-shade');
    screen.style.opacity = '0';
    screen.style.willChange = '';
    screen.style.transform = '';
    curtain.style.opacity = '0';
    syncIdle();
  }

  function land() {
    measure();
    const top = grid.getBoundingClientRect().top + scrollY - headerHeight() - 18;
    window.scrollTo({ top, behavior: 'instant' });
  }

  function tick(now) {
    if (phase === 'handoff') {
      const progress = Math.min(1, (now - started) / handoffMs);
      scene.style.opacity = smooth(progress);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
        return;
      }
      scene.style.opacity = '';
      startTurn();
      return;
    }
    if (phase === 'playing') {
      const n = video.currentTime * fps;
      if (n !== lastFrame) {
        lastFrame = n;
        lastTime = now;
      } else if (now - lastTime > 1800) {
        reset();
        land();
        return;
      }
      if (!video.requestVideoFrameCallback || video.ended) present(Math.min(cut, Math.floor(n)), now);
      if (video.ended && phase === 'playing') {
        reset();
        land();
        return;
      }
    }
    const elapsed = now - started;
    if (phase === 'push') {
      push(now);
      if (elapsed >= pushMs) {
        phase = 'fade';
        started = now;
        curtain.style.backgroundColor = getComputedStyle(terminal).backgroundColor;
      }
    } else if (phase === 'fade') {
      // Cross the solid colour at speed, without easing into a blank frame.
      curtain.style.opacity = Math.min(1, elapsed / fadeMs) ** 2;
      if (elapsed >= fadeMs) {
        phase = 'reveal';
        started = now;
        land();
      }
    } else if (phase === 'reveal') {
      curtain.style.opacity = Math.max(0, 1 - elapsed / revealMs) ** 2;
      if (elapsed >= revealMs) return reset();
    }
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    terminal.classList.toggle('is-turn-landing', enabled());
    if (!enabled()) return reset();
    if (!video.src) {
      video.src = 'assets/hero/turn-60.mp4?v=4';
      display.src = '../assets/landing/terminal-demo.png';
      display.decode().then(() => { decoded = true; }).catch(() => {});
    }
    measure();
    syncIdle();
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncIdle();
  }).observe(section);
  desktop.addEventListener('change', syncIdle);
  sync();
  new MutationObserver(() => {
    if (enabled() !== terminal.classList.contains('is-turn-landing')) sync();
  }).observe(section, { attributes: true, attributeFilter: ['class'] });
  reduced.addEventListener('change', sync);
  new ResizeObserver(measure).observe(section);
  document.fonts.ready.then(measure);

  function advance(event, delta) {
    if (!enabled() || !delta || event.ctrlKey || event.defaultPrevented || !event.cancelable) return;
    if (delta < 0) {
      if (phase !== 'idle') reset();
      return;
    }
    if (phase !== 'idle') return event.preventDefault();
    if (scrollY > 2 || video.error || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    phase = 'playing';
    lastFrame = -1;
    section.classList.add('is-departing');
    idle.pause();
    // At any point in the loop, ease back to the stationary first frame
    // while the headline departs. Never blend two moving camera positions.
    if (!idle.hidden && video.readyState >= 2 && !video.seeking && video.currentTime === 0) {
      present(0, performance.now());
      phase = 'handoff';
      started = performance.now();
      scene.style.opacity = '0';
      raf = requestAnimationFrame(tick);
      return;
    }
    startTurn();
  }
  function startTurn() {
    phase = 'playing';
    frameCallback = video.requestVideoFrameCallback?.(onFrame);
    const play = video.play();
    raf = requestAnimationFrame(tick);
    play.catch(error => {
      if (phase !== 'playing' || error.name === 'AbortError') return;
      reset();
      land();
    });
  }
  window.addEventListener('wheel', e => advance(e, e.deltaY), { passive: false });
  let touchY;
  window.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', e => {
    if (e.touches.length !== 1) return;
    const y = e.touches[0].clientY;
    advance(e, touchY - y);
    touchY = y;
  }, { passive: false });
  window.addEventListener('keydown', e => {
    if (phase !== 'idle' && (e.key === 'Tab' || e.key === 'Escape')) return reset();
    if (e.target.closest('input, textarea, select, button, [contenteditable]') || e.metaKey || e.altKey) return;
    if (['ArrowUp', 'PageUp', 'Home'].includes(e.key) || e.shiftKey && e.key === ' ') advance(e, -1);
    else if (['ArrowDown', 'PageDown', ' '].includes(e.key)) advance(e, 1);
  });
  window.addEventListener('scroll', () => {
    if (phase !== 'idle' && phase !== 'reveal' && scrollY > 2) reset();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && phase !== 'idle') reset();
    else syncIdle();
  });
})();
