/* Recover the original 30 fps camera cadence. No synthesized in-between images. */
(() => {
  function progress(t) {
    t = Math.max(0, Math.min(1, t));
    const ramp = .1;
    const entry = x => .5 * (x - ramp / Math.PI * Math.sin(Math.PI * x / ramp)) / (1 - ramp);
    if (t < ramp) return entry(t);
    if (t > 1 - ramp) return 1 - entry(1 - t);
    return (t - ramp / 2) / (1 - ramp);
  }
  function create(cfg) {
    const extras = new Map();
    const samples = Array.from({length:117}, (_, index) => ({
      index, time:Math.round(index * 1.25) / 1.25
    }));
    for (let extra=0; extra<15; extra++) samples.push({extra,time:(2 + extra * 5) / 1.25});
    samples.sort((a,b) => a.time-b.time);
    const ready = Promise.all(Array.from({length:15}, (_,extra) => new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { extras.set(extra,img); resolve(); };
      img.onerror = () => { console.warn('[hero] native motion frame unavailable',extra); resolve(); };
      img.src = `${cfg.dir}extra-${String(extra).padStart(2,'0')}.webp`;
    })));
    return {
      ready,
      pick(time, frames) {
        // These are capture timestamps, not uniform indices: the approved
        // terminal tail keeps its original timing and exact final frame.
        let best=null, distance=Infinity;
        for (const sample of samples) {
          const frame = sample.extra === undefined ? frames[sample.index] : extras.get(sample.extra);
          const delta = Math.abs(time-sample.time);
          if (frame && delta < distance) { best={...sample,frame}; distance=delta; }
        }
        return best;
      },
      get loaded() { return extras.size; }
    };
  }
  window.HeroMotion = {create,progress};
})();
