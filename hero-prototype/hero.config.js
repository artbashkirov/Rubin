/**
 * Hero — 117-frame sequence (frame-0000…0116) + idle loop.
 *
 * Idle: assets/landing/hero-idle.mp4
 *
 * Sequence (chrono file order, reverse:false):
 *   frame-0000 = girl cafe start (scroll start) — master L05
 *   frame-0116 = last scroll frame (approved end)
 * Narrative: cafe orbit → dark → flat UI → explode
 */
window.HERO_SEQ = {
  preferSequence: true,
  reframe: { plate: "./assets/hero/interior-left.png" },

  dir: "../assets/hero-seq/webp/",
  prefix: "frame-",
  ext: "webp",
  pad: 4,
  /** Первый номер файла и кол-во: frame-0000 … frame-0116 */
  startIndex: 0,
  count: 117,

  rawDir: "../assets/hero-seq/raw/",
  rawPrefix: "",
  rawExt: "jpg",
  rawPad: 2,

  // Idle loop: до скролла — L05 луп; скролл — sequence
  idleVideo: "../assets/landing/hero-idle-aligned.mp4?v=geometry-1",
  idleExitAt: 0.001,
  idleReenterAt: 0.01,
  // Скролл посреди лупа: sequence сразу, её кадр проявляется поверх лупа, который продолжает играть (с)
  idleBlend: 0.25,
  // One gesture plays the turn and explosion through to the next section.
  autoTurnDuration: 3.2,
  motion: { dir: "./assets/hero/motion-native/" },
  // До конца цикла меньше этого — доигрываем луп: стык с первым кадром бесшовный (с)
  idleTail: 0.9,

  // Последние N% скролла: hold на exploded + fade в section 2
  endHold: 0.08,
  endFade: true,

  // Конец секвенции (кадр 116): автоплей распада → белый → section 2.
  // mode "live" — 3D-плиты кодом (hero-explode.js); "video" — готовый ролик из video.
  explode: {
    mode: "live",
    video: "../assets/landing/explode/explode.mp4",
    duration: 1.45,
    whiteOut: 0.4,
    // стык с кадром 116: распад проявляется поверх него (с) и стартует в его яркости (доля от мастера)
    fadeIn: 0,
    matchBrightness: 0.8,
    image: "../assets/landing/explode/terminal-master@2x.png",
    // px исходного скриншота terminal-flat-live-raw.png
    source: { w: 3456, h: 1944 },
    // где UI стоит в кадре 116 (px стейджа 1728×972)
    box: { x: 194, y: 110, w: 1339, h: 752 },
    // толщина и скругление кусков (px стейджа), набираются вместе с объёмом
    depth: 10,
    radius: 8,
    // Exact partition of the entire master: no omitted pixels or static remainder.
    // Coordinates follow UI boundaries; every region participates in the breakup.
    panels: [
      { id: "header", rects: [[0, 0, 2816, 96]], z: 70 },
      { id: "markets", rects: [[0, 96, 1594, 286]], z: 110 },
      { id: "chart", rects: [[0, 286, 1594, 1458]], z: 55 },
      { id: "orderbook", rects: [[1594, 96, 2176, 1458]], z: 90 },
      { id: "leverage", rects: [[2176, 96, 2816, 220]], z: 150 },
      { id: "order-entry", rects: [[2176, 220, 2816, 1458]], z: 110 },
      { id: "positions", rects: [[0, 1458, 2176, 1886]], z: 90 },
      { id: "wallet", rects: [[2176, 1458, 2816, 1886]], z: 120 },
      { id: "status", rects: [[0, 1886, 2816, 1944]], z: 60 },
      { id: "tv", rects: [[2816, 0, 3456, 432]], z: 130 },
      { id: "news", rects: [[2816, 432, 3456, 1944]], z: 65 },
    ],
  },

  // Заголовок/подзаголовок (.copy): плавно гаснут в начале разворота
  // (номера файлов frame-NNNN; при startIndex:0)
  copyFadeFrom: 10,
  copyFadeTo: 28,

  firstHiRes: null,
  lastHiRes: "../assets/landing/explode/terminal-master@2x.png",
  firstHold: 0,
  firstFade: 0,
  lastFade: 1,
  lastHold: 1,

  // файлы уже в порядке рассказа
  reverse: false,

  video: "../assets/landing/hero-v2.mp4",
  videoFallbacks: ["../assets/landing/hero-explode.mp4"],

  stageWidth: 1728,
  stageHeight: 972,
};
