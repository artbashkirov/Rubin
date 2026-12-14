// The source contains the 1138 × 1080 foreground at the right of a 1920 × 1080 plate.
function startPhotoLoop(still, url) {
  const canvas = document.createElement('canvas');
  canvas.className = 'subject';
  canvas.width = 1138;
  canvas.height = 1080;
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return () => {};

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  video.setAttribute('aria-hidden', 'true');
  video.style.cssText = 'position:absolute;width:1px;height:1px;bottom:0;pointer-events:none;opacity:0';
  const program = gl.createProgram();
  function attach(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      gl_Position = vec4(position, 0., 1.);
      uv = vec2((782. + (position.x + 1.) * 569.) / 1920., (1. - position.y) * .5);
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D frame;
    void main() {
      vec3 rgb = texture2D(frame, uv).rgb;
      vec3 bg = texture2D(frame, vec2(.1,.1)).rgb;
      float spill = min((rgb.g-rgb.r)/(bg.g-bg.r), (rgb.b-rgb.r)/(bg.b-bg.r));
      float a = 1. - clamp((spill - .08) / .86, 0., 1.);
      gl_FragColor = vec4(clamp(rgb - bg * (1.-a), vec3(0.), vec3(a)), a);
    }`);
  gl.linkProgram(program);
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  let callback, stopped = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    if (callback !== undefined) video.cancelVideoFrameCallback(callback);
    observer.disconnect();
    still.style.opacity = '';
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    canvas.remove();
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (stopped) return;
    if (entry.isIntersecting) video.play().catch(error => { if (error.name !== 'AbortError') stop(); });
    else video.pause();
  });
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) || !video.requestVideoFrameCallback) {
    stop();
    return stop;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  function draw() {
    if (stopped) return;
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (gl.getError() !== gl.NO_ERROR) return stop();
      still.style.opacity = '0';
      callback = video.requestVideoFrameCallback(draw);
    } catch { stop(); }
  }
  still.after(canvas, video);
  canvas.addEventListener('webglcontextlost', stop, { once: true });
  video.addEventListener('error', stop, { once: true });
  video.src = url;
  callback = video.requestVideoFrameCallback(draw);
  observer.observe(still.parentElement);
  return stop;
}
