// The still photograph is also the texture for every animation frame.
(() => {
  const section = document.querySelector('.photo-hero');
  const photo = section.querySelector('.subject');
  const choice = section.querySelector('.photo-variant');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'subject subject-motion';
  canvas.setAttribute('aria-hidden', 'true');
  photo.after(canvas);

  let gl, program, texture, phase, viewport, request = 0, visible = false;
  let elapsed = 0, previous = null, activeTexture = '', unavailable = false;
  const vertex = 'attribute vec2 corner; void main(){gl_Position=vec4(corner,0.,1.);}';
  const fragment = `
    precision highp float;
    uniform sampler2D still;
    uniform vec2 viewport;
    uniform float t;
    const vec2 size = vec2(992.,941.);
    float softArea(vec2 p, vec2 origin, vec2 radius) {
      return 1. - smoothstep(.18,1.,length((p-origin)/radius));
    }
    float gesture(float start, float end) {
      float u = clamp((t-start)/(end-start),0.,1.);
      return pow(sin(3.14159265*u),2.);
    }
    void main() {
      vec2 p = vec2(gl_FragCoord.x/viewport.x,1.-gl_FragCoord.y/viewport.y)*size;
      vec2 source = p;
      // A slight nod around the contact point of cheek and supporting palm.
      float head = (1.-smoothstep(325.,433.,p.y))*smoothstep(320.,385.,p.x)
                 * (1.-smoothstep(671.,706.,p.x));
      float nod = gesture(.45,3.54);
      vec2 pivot = vec2(602.,380.);
      vec2 arm = p-pivot;
      source -= head*nod*(vec2(-arm.y,arm.x)*.012 + vec2(-.65,.85));
      // Brief upper-lid movement just above the glasses. The rims stay rigid.
      float blink = smoothstep(1.63,1.72,t)*(1.-smoothstep(1.75,1.90,t));
      source.y -= 2.4*blink*(softArea(source,vec2(536.,291.),vec2(20.,5.))
                           +softArea(source,vec2(620.,285.),vec2(15.,4.)));
      // Two short trackpad gestures. Taper at the wrist, palm rest and laptop lid.
      float hand = softArea(p,vec2(521.,773.),vec2(102.,48.))
                 * smoothstep(718.,742.,p.y)*(1.-smoothstep(800.,811.,p.y))
                 * (1.-smoothstep(551.,555.,p.x+(p.y-805.)*.24));
      float glide = gesture(.12,1.68)-.72*gesture(2.12,3.77);
      float fingers = smoothstep(456.,519.,p.x);
      source -= hand*vec2(glide*(1.1+4.4*fingers),-2.6*glide*fingers);
      gl_FragColor = texture2D(still,source/size);
    }`;
  function init() {
    gl = canvas.getContext('webgl', {alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
    if (!gl) return false;
    program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program,'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    viewport = gl.getUniformLocation(program,'viewport');
    phase = gl.getUniformLocation(program,'t');
    return true;
  }
  function stop() {
    cancelAnimationFrame(request);
    request = 0;
    previous = null;
    section.classList.remove('idle-running');
  }
  function draw(now) {
    if (previous !== null) elapsed = (elapsed + (now-previous)/1000)%4;
    previous = now;
    gl.uniform1f(phase,elapsed);
    gl.drawArrays(gl.TRIANGLES,0,3);
    section.classList.add('idle-running');
    request = requestAnimationFrame(draw);
  }
  function sync() {
    if (unavailable || !visible || document.hidden || reduced.matches ||
        choice.value !== 'desert-black' || !photo.complete || !photo.naturalWidth ||
        !photo.currentSrc.endsWith('/foreground-black-chair-v2.webp')) {
      stop();
      elapsed = 0;
      return;
    }
    if (!gl && !init()) { unavailable = true; return; }
    if (photo.currentSrc !== activeTexture) {
      try { gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo); }
      catch { unavailable = true; stop(); return; }
      activeTexture = photo.currentSrc;
    }
    const box = photo.getBoundingClientRect();
    const w = Math.max(1,Math.round(box.width*devicePixelRatio));
    const h = Math.max(1,Math.round(box.height*devicePixelRatio));
    if (canvas.width!==w || canvas.height!==h) {
      canvas.width=w; canvas.height=h;
      gl.viewport(0,0,w,h); gl.uniform2f(viewport,w,h);
    }
    if (!request) request=requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(section);
  new ResizeObserver(sync).observe(photo);
  window.addEventListener('resize',sync);
  choice.addEventListener('change',sync);
  photo.addEventListener('load',sync);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();unavailable=true;stop();});
  canvas.addEventListener('webglcontextrestored',()=>{gl=null;activeTexture='';unavailable=false;sync();});
})();
