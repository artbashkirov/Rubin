(() => {
  const CFG = window.HERO_SEQ;

  const pin = document.querySelector(".hero-pin");
  const canvas = document.querySelector(".hero-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
  const status = document.querySelector(".hero-status");

  // ≤950 (как в hero.css): статичный первый кадр — без лупа, секвенции и распада, их файлы не грузим
  const mobileQuery = window.matchMedia("(max-width: 950px)");
  const MOBILE = mobileQuery.matches;
  // режим выбирается при загрузке — при переходе через брейкпоинт (поворот планшета, ресайз окна) перезагружаемся
  mobileQuery.addEventListener("change", () => window.location.reload());

  // Hash URLs and reloads retain their intended section; position is resolved
  // below after hero layout rather than relying on native anchor restoration.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  let viewW = 0;
  let viewH = 0;
  let dpr = 1;

  // :root zoom (шире 1728): layout в CSS-px артборда, scrollY/innerHeight — в px окна
  function pageZoom() {
    return parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  }

  function sectionBelowHero(hash) {
    if (!hash || hash.length < 2) return null;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch (_) { return null; }
    const el = document.getElementById(id);
    const hero = document.querySelector(".hero-scroll");
    return el && hero && !hero.contains(el) ? el : null;
  }

  function sectionScrollTop(target) {
    let y = 0;
    for (let n = target; n; n = n.offsetParent) y += n.offsetTop;
    // Sections supply their own header clearance. Align the section itself to
    // the viewport so a translucent header cannot reveal the previous chapter.
    return Math.max(0, y * pageZoom());
  }

  function bindSectionAnchors(jump, home) {
    document.addEventListener("click", e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute("href");
      if (hash === "#") {
        e.preventDefault();
        history.pushState(null, "", location.pathname + location.search);
        home();
        return;
      }
      const target = sectionBelowHero(hash);
      if (!target) return;
      e.preventDefault();
      if (location.hash !== hash) history.pushState(null, "", hash);
      jump(target);
    });
    window.addEventListener("hashchange", () => {
      const target = sectionBelowHero(location.hash);
      if (target) jump(target);
      else if (!location.hash) home();
    });
  }

  // --fold под zoom (100vh / zoom через tan(atan2()) в CSS) Safari не вычисляет — высота героя падает в 0,
  // наверху оказывается section 2, а idle держит скролл. Ставим высоту окна в px артборда из JS
  function setFold() {
    const z = pageZoom();
    if (z !== 1) document.documentElement.style.setProperty("--fold", `${window.innerHeight / z}px`);
    else document.documentElement.style.removeProperty("--fold");
  }
  setFold();
  window.addEventListener("resize", setFold);

  function fitCanvas() {
    viewW = pin.clientWidth;
    viewH = pin.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2) * pageZoom();
    canvas.width = Math.max(1, Math.round(viewW * dpr));
    canvas.height = Math.max(1, Math.round(viewH * dpr));
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (explode) explode.layout(viewW, viewH);
  }

  const EX = MOBILE ? null : CFG.explode || null;
  let flash = null;
  if (EX) {
    flash = document.createElement("div");
    flash.className = "page-flash";
    flash.setAttribute("aria-hidden", "true");
    document.body.appendChild(flash);
  }
  const explode =
    EX && EX.mode !== "video" && window.HeroExplode
      ? window.HeroExplode.create({ pin, flash, cfg: EX, stageW: CFG.stageWidth, stageH: CFG.stageHeight })
      : null;

  fitCanvas();
  window.addEventListener("resize", () => {
    fitCanvas();
    if (window.__heroRedraw) window.__heroRedraw();
  });

  function setStatus(text) {
    if (!status) return;
    if (!text) {
      status.hidden = true;
      status.textContent = "";
      return;
    }
    status.hidden = false;
    status.textContent = text;
  }

  function coverRect(sw, sh, dw, dh) {
    const scale = Math.max(dw / sw, dh / sh);
    const w = sw * scale;
    const h = sh * scale;
    return { x: (dw - w) / 2, y: (dh - h) / 2, w, h };
  }

  function drawCover(source, sw, sh, alpha = 1) {
    if (!sw || !sh || alpha <= 0) return;
    const r = coverRect(sw, sh, viewW, viewH);
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = alpha;
    ctx.drawImage(source, r.x, r.y, r.w, r.h);
    ctx.globalAlpha = prev;
  }

  function clear() {
    ctx.fillStyle = "#101012";
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(src));
      img.src = src;
    });
  }

  function fileNumber(arrayIndex) {
    return (CFG.startIndex ?? 1) + arrayIndex;
  }

  function pathWebp(arrayIndex) {
    return `${CFG.dir}${CFG.prefix}${String(fileNumber(arrayIndex)).padStart(CFG.pad, "0")}.${CFG.ext}`;
  }

  function pathRaw(arrayIndex) {
    const pad = CFG.rawPad ?? 2;
    const prefix = CFG.rawPrefix ?? "";
    const ext = CFG.rawExt ?? "png";
    return `${CFG.rawDir}${prefix}${String(fileNumber(arrayIndex)).padStart(pad, "0")}.${ext}`;
  }

  async function resolveMode() {
    try {
      await loadImage(pathWebp(0));
      return { mode: "webp", pathFn: pathWebp };
    } catch (_) {}
    try {
      await loadImage(pathRaw(0));
      return { mode: "raw", pathFn: pathRaw };
    } catch (_) {}
    throw new Error("no sequence");
  }

  /** Грузит кадры сразу в общий массив — скролл работает по мере загрузки, не ждёт все 144. */
  async function preloadInto(frames, pathFn, count, onProgress) {
    const queue = [count - 1];
    for (let i = 0; i < count - 1; i++) queue.push(i);
    let loaded = frames.filter(Boolean).length;
    const failed = [];

    async function loadOne(arrayIndex) {
      if (frames[arrayIndex]) return;
      const src = pathFn(arrayIndex);
      try {
        frames[arrayIndex] = await loadImage(src);
      } catch (_) {
        try {
          frames[arrayIndex] = await loadImage(`${src}${src.includes("?") ? "&" : "?"}r=1`);
        } catch (err) {
          failed.push(fileNumber(arrayIndex));
          console.warn("[hero] frame fail", fileNumber(arrayIndex), err);
          return;
        }
      }
      loaded += 1;
      if (onProgress) onProgress(loaded, count, arrayIndex);
    }

    async function worker() {
      while (queue.length) {
        await loadOne(queue.shift());
      }
    }

    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker(), worker(), worker()]);
    if (failed.length > count * 0.1) {
      throw new Error(`frames failed: ${failed.slice(0, 8).join(",")}… (${failed.length})`);
    }
    return { loaded, failed };
  }

  function tryLoadIdleVideo(src) {
    if (!src) return Promise.resolve(null);
    return new Promise((resolve) => {
      const v = document.createElement("video");
      v.muted = true;
      v.defaultMuted = true;
      v.volume = 0;
      v.playsInline = true;
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");
      v.preload = "auto";
      v.loop = true;
      v.autoplay = true;
      let done = false;
      const finish = (val) => {
        if (done) return;
        done = true;
        resolve(val);
      };
      v.addEventListener(
        "error",
        () => {
          console.warn("[hero] idle video error", src, v.error);
          finish(null);
        },
        { once: true }
      );
      const ok = () => {
        if (v.videoWidth) finish(v);
      };
      v.addEventListener("loadeddata", ok);
      v.addEventListener("canplay", ok);
      v.addEventListener("canplaythrough", ok, { once: true });
      setTimeout(() => {
        if (v.videoWidth) finish(v);
        else {
          console.warn("[hero] idle video timeout", src);
          finish(null);
        }
      }, 8000);
      // absolute from site root avoids path issues with query strings
      const abs = src.startsWith("http") || src.startsWith("/")
        ? src
        : new URL(src, window.location.href).href;
      v.src = abs;
      v.load();
    });
  }

  async function initSequence() {
    const { mode, pathFn } = await resolveMode();
    const count = CFG.count;
    const seqStartIdx = CFG.reverse ? count - 1 : 0;

    // Сразу постер (мастер), не ждём 144 кадра — иначе чёрный экран
    setStatus("");
    let frames = new Array(count);
    const startFrame = await loadImage(pathFn(seqStartIdx));
    frames[seqStartIdx] = startFrame;
    // Desktop-only background reconstruction. Mobile retains its approved crop
    // and does not request the plate or any extra sequence frames.
    let reframe = null;
    if (!MOBILE && CFG.reframe && window.HeroReframe) {
      try { reframe = await window.HeroReframe.create(CFG.reframe, pathFn, startFrame); }
      catch (err) { console.warn("[hero] reframe unavailable; original composition", err); }
    }
    const reframeReady = reframe ? reframe.ready.catch(err => {
      console.warn("[hero] reframe background load failed", err);
      reframe = null;
    }) : Promise.resolve();
    function drawScene(source, sw, sh, alpha = 1, index = 0) {
      const composed = reframe?.render(source, sw, sh, index);
      if (composed && composed !== source) drawCover(composed, CFG.stageWidth, CFG.stageHeight, alpha);
      else drawCover(source, sw, sh, alpha);
    }
    clear();
    drawScene(startFrame, startFrame.naturalWidth, startFrame.naturalHeight, 1);

    if (MOBILE) {
      window.__heroRedraw = () => {
        clear();
        drawCover(startFrame, startFrame.naturalWidth, startFrame.naturalHeight, 1);
      };
      const jump = target => window.scrollTo({ top: sectionScrollTop(target), behavior: "instant" });
      bindSectionAnchors(jump, () => window.scrollTo({ top: 0, behavior: "instant" }));
      const target = sectionBelowHero(location.hash);
      if (target) jump(target);
      console.info("[hero] mobile — static first frame");
      return;
    }

    const motion=CFG.motion && !CFG.reverse && window.HeroMotion ? window.HeroMotion.create(CFG.motion) : null;
    const motionReady=motion ? motion.ready : Promise.resolve();
    let terminalMaster = null;
    const terminalMasterReady = CFG.lastHiRes ? loadImage(CFG.lastHiRes)
      .then(async img => {
        if (img.decode) await img.decode().catch(() => {});
        terminalMaster = img;
      }).catch(err => console.warn("[hero] sharp terminal unavailable", err)) : Promise.resolve();
    const idleVideo = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : await tryLoadIdleVideo(CFG.idleVideo);

    let scrollProgress = 0;
    let phase = idleVideo ? "idle" : "sequence";
    let rafId = 0;
    let lastSeqIndex = -1;
    let framesReady = false;
    let sequenceLoad = Promise.resolve();
    let autoLockY = 0;
    /** Скроллнул под самый конец цикла — доигрываем луп, потом sequence. */
    let pendingSequence = false;
    /** Наплыв sequence на идущий луп: время старта, 0 — наплыва нет. */
    let blendFrom = 0;
    const blendMs = (CFG.idleBlend ?? 0.6) * 1000;
    const idleTail = CFG.idleTail ?? 0.9;
    /** После возврата в idle игнорим инерцию скролла. */
    let idleGestureGateUntil = 0;
    let idlePrevTime = 0;
    let idleCanvasPainted = false;
    /** Разрешить возврат в idle только после того, как ушли вглубь секвенции. */
    let allowIdleReenter = false;
    const exitAt = CFG.idleExitAt ?? 0.001;
    const reenterAt = CFG.idleReenterAt ?? 0.01;
    /** Распад стартует, когда скролл доходит до последнего кадра (начало endHold). */
    const explodeAt = 1 - (CFG.endHold ?? 0);
    let prevProgress = 0;
    let explodeLockY = 0;
    /** Обратный проход из section 2: последний кадр без затухания — разворот назад, как только ушла section 2. */
    let returning = false;
    /** Повторный распад вниз — только если на обратном проходе реально ушли в секвенцию. */
    let explodeArmed = true;
    const rearmAt = explodeAt - 0.06;
    /**
     * Кадр ведём от точки разворота скролла: вниз — к последнему кадру к explodeAt (тот же запас под инерцию,
     * что и в первом проходе), вверх — к первому кадру к началу. С самого верха это ровно p / explodeAt.
     */
    let seqF = 0;
    let seqDir = 1;
    let anchorP = 0;
    let anchorF = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const explodeImageReady = explode
      ? Promise.all(
          [EX.image, EX.rest].filter(Boolean).map((src) =>
            loadImage(src)
              .then((img) => (img.decode ? img.decode().catch(() => {}) : null))
              .catch((err) => console.warn("[hero] explode image", src, err))
          )
        )
      : Promise.resolve();
    let explodeVideo = null;
    if (EX && EX.mode === "video") {
      explodeVideo = document.createElement("video");
      explodeVideo.muted = true;
      explodeVideo.playsInline = true;
      explodeVideo.setAttribute("muted", "");
      explodeVideo.setAttribute("playsinline", "");
      explodeVideo.preload = "auto";
      explodeVideo.src = EX.video;
    }

    function resetSeq(p, f, dir) {
      seqF = f;
      seqDir = dir;
      anchorP = p;
      anchorF = f;
    }

    function updateSeqFrame(p) {
      const d = p > scrollProgress ? 1 : p < scrollProgress ? -1 : 0;
      if (d && d !== seqDir) resetSeq(scrollProgress, seqF, d);
      const down = seqDir > 0;
      const toP = down ? (returning && !explodeArmed ? 1 : explodeAt) : 0;
      const toF = down ? count - 1 : 0;
      const span = toP - anchorP;
      const k = span === 0 ? 1 : Math.min(1, Math.max(0, (p - anchorP) / span));
      seqF = anchorF + (toF - anchorF) * k;
    }

    function frameIndex() {
      const forward = Math.round(seqF);
      return CFG.reverse ? count - 1 - forward : forward;
    }

    function nearestFrame(idx) {
      if (frames[idx]) return { frame: frames[idx], idx };
      for (let d = 1; d < count; d++) {
        if (idx - d >= 0 && frames[idx - d]) return { frame: frames[idx - d], idx: idx - d };
        if (idx + d < count && frames[idx + d]) return { frame: frames[idx + d], idx: idx + d };
      }
      return { frame: startFrame, idx: seqStartIdx };
    }

    function idleFrameReady() {
      return idleVideo && idleVideo.videoWidth && idleVideo.readyState >= 2 && !idleVideo.seeking;
    }

    function stopIdleVideo() {
      if (!idleVideo) return;
      try {
        idleVideo.pause();
        // Reverse playback prepares frame zero early. Do not start another seek
        // when returning to idle: the decoder already holds the correct frame.
        if (idleVideo.currentTime > 0.001) idleVideo.currentTime = 0;
      } catch (_) {}
    }

    function endBlend() {
      if (!blendFrom) return;
      blendFrom = 0;
      stopIdleVideo();
    }

    /** Доля sequence поверх лупа (ease-in-out). Движение в лупе растворяется на ходу, а не пропадает кадром. */
    function blendAmount() {
      if (!blendFrom) return 1;
      const t = (performance.now() - blendFrom) / blendMs;
      if (t >= 1) {
        endBlend();
        return 1;
      }
      return t * t * (3 - 2 * t);
    }

    function paintSequence() {
      clear();
      const k = blendAmount();
      if (k < 1) {
        if (idleFrameReady()) drawScene(idleVideo, idleVideo.videoWidth, idleVideo.videoHeight, 1);
        else drawScene(startFrame, startFrame.naturalWidth, startFrame.naturalHeight, 1);
      }
      const want = frameIndex();
      const sample=motion?.pick(seqF,frames);
      const {frame,idx}=sample ? {frame:sample.frame,idx:sample.index ?? sample.time} : nearestFrame(want);
      if (frame) {
        drawScene(frame,frame.naturalWidth,frame.naturalHeight,k,sample?.time ?? idx);
        lastSeqIndex=idx;
      }
      // The sequence is a compressed 1x movie. Resolve its final flat terminal
      // into the exact same 2x master and stage box used by the live explosion.
      const sharp = terminalMaster && EX?.box ? Math.min(1, Math.max(0, seqF - (count - 2))) : 0;
      if (sharp) {
        const r = coverRect(CFG.stageWidth, CFG.stageHeight, viewW, viewH);
        const scale = r.w / CFG.stageWidth;
        const b = EX.box;
        const x = r.x + b.x * scale, y = r.y + b.y * scale;
        const w = b.w * scale, h = b.h * scale;
        ctx.globalAlpha = sharp;
        ctx.drawImage(terminalMaster, x, y, w, h);
        ctx.globalAlpha = sharp * (1 - (EX.matchBrightness ?? 1));
        ctx.fillStyle = "#000";
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
      }
    }

    function tickBlend() {
      rafId = 0;
      if (!blendFrom || phase !== "sequence") return;
      paintSequence();
      if (blendFrom) rafId = requestAnimationFrame(tickBlend);
    }

    function paintIdleVideo(force = false) {
      if (phase !== "idle") return;
      const ready = idleFrameReady();
      // A normal loop wrap may briefly seek/buffer. Keep its last painted frame
      // instead of flashing the poster; a fresh idle entry still needs a poster.
      if (!ready && idleCanvasPainted && !force) return;
      clear();
      if (ready) {
        drawScene(idleVideo, idleVideo.videoWidth, idleVideo.videoHeight, 1);
      } else if (startFrame) {
        drawScene(startFrame, startFrame.naturalWidth, startFrame.naturalHeight, 1);
      }
      idleCanvasPainted = true;
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function ensureIdlePlaying() {
      if (!idleFrameReady() || phase !== "idle") return;
      idleVideo.loop = true;
      idleVideo.muted = true;
      if (idleVideo.paused) {
        const play = idleVideo.play();
        if (play && typeof play.catch === "function") {
          play.catch((err) => console.warn("[hero] idle play blocked", err));
        }
      }
    }

    function tickIdle() {
      if (phase !== "idle") {
        stopRaf();
        return;
      }
      ensureIdlePlaying();
      paintIdleVideo();
      rafId = requestAnimationFrame(tickIdle);
    }

    function lockScrollTop() {
      if (window.scrollY !== 0) window.scrollTo(0, 0);
      scrollProgress = 0;
      resetSeq(0, 0, 1);
      applyEndFade(0);
      applyCopyFade(0);
    }

    function enterSequence(blend = false) {
      pendingSequence = false;
      allowIdleReenter = false;
      returning = false;
      explodeArmed = true;
      playTurn(1, blend);
    }

    // One gesture drives the entire transition: turn → sharp terminal →
    // explosion → cards, with no stop or second gesture at the final frame.
    function playTurn(direction, blend = false) {
      stopRaf();
      phase = "autoplay";
      autoLockY = direction > 0 ? 0 : heroEndY();
      window.scrollTo({ top: autoLockY, behavior: "instant" });
      const from = direction > 0 ? 0 : count - 1;
      const to = direction > 0 ? count - 1 : 0;
      seqF = from;
      blendFrom = blend && idleVideo?.videoWidth ? performance.now() : 0;
      if (!blendFrom) stopIdleVideo();
      pin.style.setProperty("--hero-end-fade", "1");
      applyCopyFade();
      paintSequence();
      const begin = () => {
        if (phase !== "autoplay") return;
        setStatus("");
        const start = performance.now();
        const duration = reducedMotion ? 0 : (CFG.autoTurnDuration ?? 2.4) * 1000;
        const tick = now => {
          if (phase !== "autoplay") return;
          const t = duration ? Math.min(1, (now - start) / duration) : 1;
          const eased = window.HeroMotion ? window.HeroMotion.progress(t) : t * t * (3 - 2 * t);
          seqF = from + (to - from) * eased;
          applyCopyFade();
          paintSequence();
          if (t < 1) { rafId = requestAnimationFrame(tick); return; }
          rafId = 0;
          endBlend();
          if (direction < 0) { enterIdle(); return; }
          seqF = count - 1;
          startExplode();
        };
        rafId = requestAnimationFrame(tick);
      };
      Promise.all([sequenceLoad, terminalMasterReady, explodeImageReady, reframeReady, motionReady]).then(begin, begin);
    }

    function enterIdle() {
      idleCanvasPainted = false;
      const isReturningToIdle = phase !== "idle";
      if (!idleVideo) {
        stopRaf();
        idleGestureGateUntil = isReturningToIdle ? performance.now() + 650 : 0;
        phase = "idle";
        blendFrom = 0;
        lockScrollTop();
        paintIdleVideo();
        return;
      }
      stopRaf();
      blendFrom = 0;
      pendingSequence = false;
      allowIdleReenter = false;
      returning = false;
      explodeArmed = true;
      // длинный gate: инерция trackpad иначе снова заказывает sequence
      idleGestureGateUntil = isReturningToIdle ? performance.now() + 650 : 0;
      phase = "idle";
      lastSeqIndex = -1;
      idlePrevTime = 0;
      lockScrollTop();
      idleVideo.muted = true;
      idleVideo.defaultMuted = true;
      idleVideo.loop = true;
      stopIdleVideo();
      // One RAF loop owns readiness, drawing and playback. An unfinished reset
      // seek starts with the matching poster; ordinary loop wraps hold the canvas.
      tickIdle();
      console.info("[hero] idle loop", idleVideo.videoWidth, idleVideo.videoHeight);
    }

    function finishIdleAndEnterSequence() {
      if (phase !== "idle" || !pendingSequence) return;
      enterSequence();
    }

    /**
     * Жест скролла в idle: sequence сразу, с наплывом поверх лупа. Под самый конец цикла — ждём wrap:
     * стык бесшовный. НЕ выключаем video.loop (иначе после возврата наверх луп отыгрывает 1 раз и становится статикой).
     */
    function requestSequenceAfterLoop() {
      if (phase !== "idle") return;
      if (performance.now() < idleGestureGateUntil) return;
      if (!idleVideo) { enterSequence(); return; }
      if (pendingSequence) return;
      const dur = idleVideo.duration || 0;
      if (dur > 0 && dur - (idleVideo.currentTime || 0) > idleTail) {
        enterSequence(true);
        return;
      }
      pendingSequence = true;
      idlePrevTime = idleVideo.currentTime || 0;
      lockScrollTop();
      ensureIdlePlaying();
      console.info(
        "[hero] pending sequence — wait loop wrap",
        idlePrevTime.toFixed(2),
        "/",
        (idleVideo.duration || 0).toFixed(2)
      );
    }

    if (idleVideo) {
      idleVideo.loop = true;
      idleVideo.addEventListener("timeupdate", () => {
        if (phase !== "idle") {
          idlePrevTime = idleVideo.currentTime || 0;
          return;
        }
        const t = idleVideo.currentTime || 0;
        const dur = idleVideo.duration || 0;
        // доиграли цикл после заказа sequence → в разворот
        if (pendingSequence && dur > 0 && idlePrevTime > dur * 0.55 && t < Math.min(0.5, dur * 0.2)) {
          finishIdleAndEnterSequence();
          idlePrevTime = t;
          return;
        }
        idlePrevTime = t;
      });
    }

    function applyEndFade(p) {
      if (returning) {
        pin.style.setProperty("--hero-end-fade", "1");
        return;
      }
      if (!CFG.endFade) {
        pin.style.removeProperty("--hero-end-fade");
        return;
      }
      const hold = CFG.endHold ?? 0;
      if (hold <= 0) {
        pin.style.setProperty("--hero-end-fade", "1");
        return;
      }
      const start = 1 - hold;
      const opacity = p <= start ? 1 : Math.max(0, 1 - (p - start) / hold);
      pin.style.setProperty("--hero-end-fade", String(opacity));
    }

    /** Fade заголовка в начале разворота (по номерам кадров). */
    function applyCopyFade() {
      const from = CFG.copyFadeFrom;
      const to = CFG.copyFadeTo;
      if (from == null || to == null || to <= from) {
        pin.style.setProperty("--hero-copy-fade", "1");
        return;
      }
      const frame = (CFG.startIndex ?? 0) + seqF;
      let opacity = 1;
      if (frame <= from) opacity = 1;
      else if (frame >= to) opacity = 0;
      else opacity = 1 - (frame - from) / (to - from);
      pin.style.setProperty("--hero-copy-fade", String(Math.max(0, Math.min(1, opacity))));
    }

    function explodeLive() {
      return explodeImageReady.then(() => {
        const duration = reducedMotion ? 0.01 : EX.duration;
        const run = explode.play(duration);
        // The complete panel partition replaces the flat master immediately.
        // Match the source frame's black surround, with no duplicate UI below.
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, viewW, viewH);
        return run;
      });
    }

    function explodeFromVideo() {
      const v = explodeVideo;
      return new Promise((resolve) => {
        let raf = 0;
        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          cancelAnimationFrame(raf);
          flash.style.opacity = "1";
          resolve();
        };
        const tick = () => {
          if (v.videoWidth) {
            clear();
            drawCover(v, v.videoWidth, v.videoHeight, 1);
          }
          // ролик может не заканчиваться белым — добеливаем последние 0.4 с
          const left = (v.duration || EX.duration) - v.currentTime;
          flash.style.opacity = String(Math.pow(Math.min(1, Math.max(0, 1 - left / 0.4)), 2));
          if (v.ended) {
            done();
            return;
          }
          raf = requestAnimationFrame(tick);
        };
        v.addEventListener("error", done, { once: true });
        setTimeout(done, ((v.duration || EX.duration) + 4) * 1000);
        try {
          v.currentTime = 0;
        } catch (_) {}
        const play = v.play();
        if (play && typeof play.catch === "function") play.catch(done);
        raf = requestAnimationFrame(tick);
      });
    }

    function fadeFlashOut() {
      if (reducedMotion) { flash.style.opacity = "0"; return; }
      const dur = (EX.whiteOut ?? 0.6) * 1000;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        flash.style.opacity = String(Math.pow(1 - k, 3));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    function finishExplode() {
      if (explode) explode.reset();
      phase = "sequence";
      prevProgress = 1;
      scrollProgress = 1;
      returning = true;
      explodeArmed = false;
      resetSeq(1, count - 1, 1);
      const next = document.querySelector(".showcase");
      if (next) window.scrollTo({ top: sectionScrollTop(next), behavior: "instant" });
      onProgress(nativeProgress());
      fadeFlashOut();
      console.info("[hero] explode done → section 2");
    }

    function startExplode() {
      endBlend();
      phase = "explode";
      returning = false;
      explodeLockY = Math.min(window.scrollY, heroEndY());
      if (Math.abs(window.scrollY - explodeLockY) > 1) window.scrollTo(0, explodeLockY);
      scrollProgress = explodeAt;
      seqF = count - 1;
      pin.style.setProperty("--hero-end-fade", "1");
      paintSequence();
      const run = explodeVideo ? explodeFromVideo() : explode ? explodeLive() : Promise.resolve();
      run.then(finishExplode);
      console.info("[hero] explode start", EX?.mode);
    }

    function onProgress(p) {
      // пока idle (в т.ч. доигрыш лупа) — секвенцию не скраббим
      if (phase === "idle") {
        lockScrollTop();
        return;
      }

      if (phase === "autoplay") {
        if (Math.abs(window.scrollY - autoLockY) > 1) window.scrollTo({ top: autoLockY, behavior: "instant" });
        return;
      }
      if (phase === "explode") {
        if (Math.abs(window.scrollY - explodeLockY) > 1) window.scrollTo(0, explodeLockY);
        return;
      }
      // Re-entering the hero from below plays the turn backwards automatically.
      if (returning) {
        seqF = count - 1;
        applyCopyFade();
        paintSequence();
        if (p < .98) {
          playTurn(-1);
        }
        return;
      }

      // только при движении вниз через последний кадр и когда он уже загружен
      if (returning && p < rearmAt) explodeArmed = true;
      const crossed = EX && explodeArmed && prevProgress < explodeAt && p >= explodeAt && frames[count - 1];
      prevProgress = p;
      if (crossed) {
        startExplode();
        return;
      }

      updateSeqFrame(p);
      scrollProgress = p;
      if (p >= 1 && !returning) {
        returning = true;
        explodeArmed = false;
        resetSeq(1, seqF, 1);
      }
      applyEndFade(p);
      applyCopyFade();

      // возврат в луп только после того, как реально ушли в разворот и вернулись наверх
      if (p > reenterAt + 0.02) allowIdleReenter = true;
      if (idleVideo && allowIdleReenter && p <= reenterAt) {
        enterIdle();
        return;
      }

      paintSequence();
    }

    let touchStartY = null;
    window.addEventListener("touchstart", (e) => (touchStartY = e.touches[0] ? e.touches[0].clientY : null), { passive: true });

    /** Только жест вниз. Вверх (в т.ч. инерция после возврата наверх), горизонталь и щипок луп не прерывают. */
    function isDownGesture(e) {
      if (e.type === "wheel") return e.deltaY > 0 && Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      if (e.type === "touchmove") return touchStartY != null && e.touches[0] && touchStartY - e.touches[0].clientY > 8;
      if (e.type === "keydown") return ["ArrowDown", "PageDown", "End", " ", "Spacebar"].includes(e.key) && !e.shiftKey;
      return false;
    }

    /** Hero gestures only; dialogs and form controls retain native input. */
    function onIdleScrollGesture(e) {
      if (document.querySelector("dialog[open]")) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable=true]")) return;
      if (e.type === "wheel" && e.ctrlKey) return;
      if (e.type === "keydown" && e.target.closest?.("button, a") && [" ", "Spacebar"].includes(e.key)) return;
      if (e.type === "keydown" && e.key === "Home" && phase !== "explode") {
        if (e.cancelable) e.preventDefault();
        enterIdle();
        return;
      }
      const down = isDownGesture(e);
      const up = e.type === "wheel" ? e.deltaY < 0 && Math.abs(e.deltaY) >= Math.abs(e.deltaX) :
        e.type === "touchmove" ? touchStartY != null && e.touches[0] && e.touches[0].clientY - touchStartY > 8 :
        e.type === "keydown" && (["ArrowUp", "PageUp", "Home"].includes(e.key) || e.shiftKey && [" ", "Spacebar"].includes(e.key));
      if (!down && !up) return;
      if (phase === "explode" || phase === "autoplay") {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (phase !== "idle") return;
      if (e.cancelable) e.preventDefault();
      lockScrollTop();
      if (performance.now() < idleGestureGateUntil || !down) return;
      requestSequenceAfterLoop();
    }

    /**
     * Якорь ниже героя: сразу в состояние «вернулись из section 2» (последний кадр, распад не взведён) и мгновенный прыжок.
     * Плавный скролл нельзя: по дороге вниз он пересёк бы explodeAt.
     */
    function jumpToSection(target) {
      if (phase === "explode") return;
      stopRaf();
      blendFrom = 0;
      stopIdleVideo();
      pendingSequence = false;
      phase = "sequence";
      returning = true;
      explodeArmed = false;
      prevProgress = 1;
      scrollProgress = 1;
      resetSeq(1, count - 1, 1);
      applyEndFade(1);
      applyCopyFade();
      paintSequence();
      window.scrollTo({ top: sectionScrollTop(target), behavior: "instant" });
    }

    bindSectionAnchors(jumpToSection, () => {
      if (phase !== "explode") enterIdle();
    });

    window.__heroRedraw = () => {
      if (["sequence", "autoplay"].includes(phase)) paintSequence();
      // fitCanvas() clears the bitmap even when the decoder is buffering.
      else paintIdleVideo(true);
    };

    // Idle сразу; секвенцию догружаем в фоне. Открыли по ссылке на раздел ниже героя — сразу туда
    const bootTarget = sectionBelowHero(location.hash);
    if (bootTarget) {
      jumpToSection(bootTarget);
      console.info("[hero] boot at", location.hash);
    } else if (idleVideo) {
      enterIdle();
      console.info("[hero] idle playing; preloading sequence in background");
    } else {
      phase = "idle";
      paintIdleVideo();
      console.info("[hero] no idle — poster + automatic sequence preload");
    }

    setStatus("Загрузка разворота…");
    sequenceLoad = preloadInto(frames, pathFn, count, (loaded, total) => {
      if (loaded === 1 || loaded % 24 === 0 || loaded === total) {
        setStatus(loaded < total ? `Загрузка разворота… ${loaded}/${total}` : "");
      }
      if (phase === "sequence") paintSequence();
    })
      .then(({ loaded, failed }) => {
        framesReady = true;
        setStatus("");
        console.info(`[hero] sequence ready (${mode}, ${loaded}/${count}, fail=${failed.length})`);
        if (phase === "sequence") paintSequence();
      })
      .catch((err) => {
        console.warn("[hero] sequence preload failed", err);
        setStatus("Ошибка загрузки кадров");
      });

    function heroRange() {
      const el = document.querySelector(".hero-scroll");
      if (!el) return null;
      const z = pageZoom();
      return { top: el.offsetTop * z, range: Math.max(1, el.offsetHeight * z - window.innerHeight) };
    }

    function heroEndY() {
      const r = heroRange();
      return r ? r.top + r.range : window.scrollY;
    }

    function nativeProgress() {
      const r = heroRange();
      if (!r) return 0;
      return Math.min(1, Math.max(0, (window.scrollY - r.top) / r.range));
    }

    function bindScrollScrub() {
      const onScroll = () => {
        if (phase === "idle") {
          lockScrollTop();
          return;
        }
        onProgress(nativeProgress());
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      onScroll();
    }

    bindScrollScrub();

    window.__heroDebug = () => ({
      phase,
      pendingSequence,
      blending: !!blendFrom,
      idleGateMs: Math.max(0, idleGestureGateUntil - performance.now()),
      allowIdleReenter,
      returning,
      explodeArmed,
      seqF,
      scrollProgress,
      lastSeqIndex,
      framesReady,
      sharpTerminalReady: !!terminalMaster,
      reframeActive: !!reframe,
      nativeMotionFrames: motion?.loaded ?? 0,
      reframeOffset: reframe ? reframe.offset(Math.round(seqF)) : 0,
      loaded: frames.filter(Boolean).length,
      count,
      idleT: idleVideo ? idleVideo.currentTime : null,
      idlePaused: idleVideo ? idleVideo.paused : null,
      idleLoop: idleVideo ? idleVideo.loop : null,
      gsap: typeof window.gsap,
      zoom: pageZoom(),
      explodeMode: EX ? EX.mode : null,
    });

    window.__heroExplode = {
      start: () => phase === "sequence" && startExplode(),
      seek: (t) => {
        if (!explode) return;
        clear();
        explode.seek(t);
      },
      reset: () => {
        if (explode) explode.reset();
        flash.style.opacity = "0";
        if (phase === "sequence") paintSequence();
      },
    };

    // passive:false — чтобы preventDefault держал страницу на месте, пока идёт idle/доигрыш
    window.addEventListener("wheel", onIdleScrollGesture, { passive: false });
    window.addEventListener("touchmove", onIdleScrollGesture, { passive: false });
    window.addEventListener(
      "keydown",
      (e) => {
        if (!["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Spacebar"].includes(e.key)) {
          return;
        }
        onIdleScrollGesture(e);
      },
      { passive: false }
    );

    console.info(`[hero] boot ${mode}, reverse=${!!CFG.reverse}, idle=${!!idleVideo}, framesReady=${framesReady}`);
  }

  initSequence().catch((err) => {
    console.warn(err);
    setStatus("Нет кадров. Проверь assets/hero-seq/webp/");
  });

})();

(() => {
  const featureVideos = [...document.querySelectorAll(".feature__media video")];
  if (featureVideos.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const featureObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.play().catch(() => {});
          else entry.target.pause();
        }
      },
      { threshold: 0.25 }
    );
    featureVideos.forEach((video) => featureObserver.observe(video));
  }

  /** Буква в своей ячейке теряет кернинг с соседями — возвращаем его отрицательным margin-right,
   *  иначе слово шире исходного. Мерим после загрузки шрифта. */
  function splitRollLabel(label) {
    const existing = [...label.children];
    const text = (existing.some(cell => cell.classList.contains("roll__char"))
      ? existing.map(cell => cell.classList.contains("roll__space") ? " " : cell.querySelector(".roll__track > span")?.textContent || cell.textContent).join("")
      : label.textContent).trim();
    label.textContent = text;
    const node = label.firstChild;
    const range = document.createRange();
    const chars = [...text];
    const starts = [];
    let off = 0;
    for (const ch of chars) {
      range.setStart(node, off);
      range.setEnd(node, off + ch.length);
      starts.push(range.getBoundingClientRect().left);
      off += ch.length;
    }
    starts.push(label.getBoundingClientRect().right);

    label.textContent = "";
    const cells = chars.map((ch, i) => {
      if (ch === " ") return Object.assign(document.createElement("span"), { className: "roll__space", textContent: " " });
      const cell = document.createElement("span");
      cell.className = "roll__char";
      const track = document.createElement("span");
      track.className = "roll__track";
      track.style.setProperty("--i", i);
      for (let k = 0; k < 2; k++) track.append(Object.assign(document.createElement("span"), { textContent: ch }));
      cell.append(track);
      return cell;
    });
    label.append(...cells);

    const fontPx = (parseFloat(getComputedStyle(label).fontSize) || 16) * (parseFloat(getComputedStyle(document.documentElement).zoom) || 1);
    cells.forEach((cell, i) => {
      const kern = starts[i + 1] - starts[i] - cell.getBoundingClientRect().width;
      if (Math.abs(kern) > 0.01) cell.style.marginRight = `${(kern / fontPx).toFixed(4)}em`;
    });
  }

  window.rubinSplitRollLabel = splitRollLabel;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    document.querySelectorAll(".roll__label").forEach(splitRollLabel);
  });
})();
