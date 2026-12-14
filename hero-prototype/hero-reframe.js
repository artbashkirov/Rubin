/* Reframe the café without resynthesizing its subject. Every foreground pixel
   comes from the current original frame; only the exposed left strip is built. */
(() => {
  const W = 1728, H = 972;
  const mul = (a,b) => a.map(row => b[0].map((_,j) => row.reduce((sum,v,k) => sum + v*b[k][j],0)));
  function inverse(m) {
    const [[a,c,e],[b,d,f]] = m, det=a*d-b*c;
    return [[d/det,-c/det,(c*f-d*e)/det],[-b/det,a/det,(b*e-a*f)/det],[0,0,1]];
  }
  function surface(w,h) {
    const c=document.createElement('canvas'); c.width=w; c.height=h; return c;
  }
  function image(src) {
    return new Promise((resolve,reject) => {
      const img=new Image(); img.decoding='async'; img.onload=()=>resolve(img); img.onerror=reject; img.src=src;
    });
  }
  async function create(cfg, pathFn, firstFrame) {
    const data=window.HERO_REFRAME_DATA;
    if (!data || !cfg?.plate) return null;
    const plate=await image(cfg.plate);
    // Register the new concrete wall as its own plane: its foot sits at y=940
    // in the original, whereas the global feature fit follows the distant wall.
    const platePlane=data.plateToFrameZero.map(row=>row.slice());
    platePlane[1]=[0,940/805,0];
    // Load only the first 26 source frames. Their identical URLs are reused by
    // the sequence loader/cache; no rewritten copy of the sequence is needed.
    const originals=[firstFrame];
    const strips=new Map();
    const rows=[...data.frames,...(data.extraFrames||[])].sort((a,b)=>a.time-b.time);
    const offsetAt = time => { const t=Math.max(0,Math.min(1,time/26)); return 224*(1-t*t*(3-2*t)); };
    // A small stabilization of the original source's speed pulse near its
    // frame75. Measured from the laptop plane; translates the entire source.
    const correction=[[69,-0.0,-0.0],[70,-0.158004,0.010937],[71,-0.964375,-0.006234],[72,-1.864465,-0.025296],[73,-3.144476,-0.165884],[74,-6.431845,-0.737076],[75,0.0,1.305735],[76,-3.586941,0.009331],[77,-3.992472,-0.069465],[78,-2.674841,0.117135],[79,-1.831047,-0.079912],[80,-0.755354,0.082764],[81,-0.231711,-0.002253],[82,-0.0,-0.0]];
    function settle(time) {
      const native=time*1.25;
      if(native<=69 || native>=82) return [0,0];
      const i=Math.floor(native)-69,t=native-Math.floor(native);
      return [1,2].map(axis=>correction[i][axis]*(1-t)+correction[i+1][axis]*t);
    }
    function camera(time) {
      const scale=time>0 && time<68 ? 1+.15*Math.sin(Math.PI*time/68)**2 : 1;
      const [x,dy]=settle(time);
      return {offset:offsetAt(time),scale,x,y:(1-scale)*600+dy};
    }
    const output=surface(W,H), out=output.getContext('2d',{alpha:false});
    const build = row => {
      const index=row.time;
      if(strips.has(index)) return strips.get(index);
      const cumulative=row.cumulative;
      const offset=offsetAt(index);
      if(offset<=0) return null;
      const c=surface(Math.ceil(offset)+16,H), g=c.getContext('2d',{alpha:false});
      g.fillStyle='#484846'; g.fillRect(0,0,c.width,H);
      function stamp(img,m,feather=true) {
        g.setTransform(m[0][0],m[1][0],m[0][1],m[1][1],m[0][2]+offset,m[1][2]);
        // Two-pixel guard at the background floor edge. This canvas never
        // includes the current person, clothing, chair or laptop.
        g.drawImage(img,0,(img.naturalHeight||img.height)-2,(img.naturalWidth||img.width),2,0,(img.naturalHeight||img.height)-2,(img.naturalWidth||img.width),6);
        if(!feather) g.drawImage(img,0,0);
        else {
          const band=32;
          g.drawImage(img,band,0,(img.naturalWidth||img.width)-band,(img.naturalHeight||img.height),band,0,(img.naturalWidth||img.width)-band,(img.naturalHeight||img.height));
          for(let x=0;x<band;x++) {
            const t=(x+.5)/band; g.globalAlpha=t*t*(3-2*t);
            g.drawImage(img,x,0,1,(img.naturalHeight||img.height),x,0,1,(img.naturalHeight||img.height));
          }
          g.globalAlpha=1;
        }
      }
      stamp(plate,mul(cumulative,platePlane),false);
      // Match the first exposed wall's lighting to the original edge, only
      // inside the new background. This texture remains behind all originals.
      if(index===0) {
        g.setTransform(1,0,0,1,0,0);
        for(let x=0;x<96;x++) {
          const t=1-x/96; g.globalAlpha=t*t*(3-2*t);
          g.drawImage(firstFrame,x,0,1,H,offset-1-x,0,1,H);
        }
        g.globalAlpha=1;
      }
      if(index>0) stamp(strips.get(0),mul(cumulative,[[1,0,-224],[0,1,0],[0,0,1]]),false);
      const match=row.background;
      if(match && originals[match.source]) {
        // One source covers the strip, avoiding a ladder of historical seams.
        // Wall/foliage and pot/floor are separate depth planes.
        for(let y=0;y<H;y+=8) {
          const t=Math.max(0,Math.min(1,(y+4-530)/120));
          const m=match.top.map((row,i)=>row.map((v,j)=>v+(match.bottom[i][j]-v)*t));
          g.setTransform(1,0,0,1,0,0); g.save();
          g.beginPath(); g.rect(0,y,c.width,Math.min(8,H-y)); g.clip();
          stamp(originals[match.source],m); g.restore();
        }
      }
      // An early scrub may precede background loading; rebuild that strip
      // once its source arrives instead of keeping a partial reconstruction.
      if(!match || originals[match.source]) strips.set(index,c);
      return c;
    };
    build(rows[0]);
    const ready=Promise.all(Array.from({length:25},(_,j)=>image(pathFn(j+1)).then(img=>{originals[j+1]=img;}))).then(async()=>{
      // Yield between small strip renders to keep the poster/idle loop responsive.
      for(const row of rows.slice(1)) { if(row.time>=26) break; build(row); await new Promise(resolve=>setTimeout(resolve,0)); }
    });
    // Never leave an unhandled promise if a frame fails; caller can fall back.
    ready.catch(()=>{});
    return {
      ready,
      render(source,sw,sh,time=0) {
        const {offset,scale,x:cameraX,y}=camera(time);
        if(offset<=0 && scale===1) return source;
        let row=rows[0];
        for(const candidate of rows) if(Math.abs(candidate.time-time)<Math.abs(row.time-time)) row=candidate;
        const strip=offset>0 ? build(row) : null;
        // A modest push begins during the lateral reframe and continues into
        // the orbit. One draw of the source; no frame blending or face masking.
        out.setTransform(scale,0,0,scale,cameraX,y);
        if(strip) out.drawImage(strip,0,0);
        out.drawImage(source,0,0,sw,sh,offset,0,W,H);
        if(strip && time>0) for(let x=0;x<16;x++) {
          out.globalAlpha=1-(x+.5)/16;
          out.drawImage(strip,offset+x,0,1,H,offset+x,0,1,H);
        }
        out.globalAlpha=1;
        out.setTransform(1,0,0,1,0,0);
        return output;
      },
      camera,
      offset(time) { return camera(time).offset; }

    };
  }
  window.HeroReframe={create};
})();
