import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { DIVE_STOPS, WATER_REGIONS, getStopUrl } from '../data/diveStops';

const TOTAL = DIVE_STOPS.length;
const DRIFT_SPEED = 0.085;
const MAX_SPEED = 3.2;

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_f;
uniform float u_time;
uniform float u_reducedMotion;

uniform sampler2D u_tex0;
uniform sampler2D u_tex0_sharp;
uniform float u_mix0;
uniform float u_texSize0;

uniform sampler2D u_tex1;
uniform sampler2D u_tex1_sharp;
uniform float u_mix1;
uniform float u_texSize1;

uniform sampler2D u_tex2;
uniform sampler2D u_tex2_sharp;
uniform float u_mix2;
uniform float u_texSize2;

// Water region uniforms: (active, top, halfWidth, widening)
uniform vec4 u_water0;
uniform vec4 u_water1;
uniform vec4 u_water2;

vec2 applyWater(vec2 uv, vec4 w, float scalePx) {
  if (w.x < 0.5 || u_reducedMotion > 0.5) return uv;
  if (uv.y < w.y) return uv;
  float dy = (uv.y - w.y) / max(1.0 - w.y, 0.001);
  float hw = w.z + w.w * dy;
  if (abs(uv.x - 0.5) > hw) return uv;
  // Fade toward edges of ring & top edge so joins stay exact
  float edgeFade = smoothstep(0.0, 0.08, dy) * (1.0 - smoothstep(0.88, 1.0, dy));
  float xFade = 1.0 - smoothstep(hw * 0.7, hw, abs(uv.x - 0.5));
  float ringFade = min(
    min(smoothstep(0.0, 0.05, uv.x), smoothstep(1.0, 0.95, uv.x)),
    min(smoothstep(0.0, 0.05, uv.y), smoothstep(1.0, 0.95, uv.y))
  );
  float amp = (0.75 / max(scalePx, 512.0)) * edgeFade * xFade * ringFade;
  float wave = sin(uv.y * 160.0 - u_time * 2.1 + uv.x * 22.0) * 0.65
             + sin(uv.y * 290.0 + u_time * 1.4 - uv.x * 35.0) * 0.35;
  return vec2(uv.x + wave * amp, uv.y + wave * amp * 0.3);
}

vec4 sampleSharpened(sampler2D baseTex, sampler2D sharpTex, float mixAmt, vec2 uv, float texSize, float screenSide) {
  vec4 cBase = texture(baseTex, uv, -0.5);
  vec4 cSharp = mixAmt > 0.001 ? texture(sharpTex, uv, -0.5) : cBase;
  vec4 c = mix(cBase, cSharp, mixAmt);

  // Subtle unsharp-clamped firming when drawn larger than source pixels
  float pxPerTexel = screenSide / max(texSize, 512.0);
  float strength = clamp((pxPerTexel - 0.7) * 1.1, 0.0, 1.4);
  if (strength > 0.01) {
    float stepUv = 1.0 / max(texSize, 512.0);
    vec3 n1 = texture(sharpTex, uv + vec2(stepUv, 0.0), -0.5).rgb;
    vec3 n2 = texture(sharpTex, uv - vec2(stepUv, 0.0), -0.5).rgb;
    vec3 n3 = texture(sharpTex, uv + vec2(0.0, stepUv), -0.5).rgb;
    vec3 n4 = texture(sharpTex, uv - vec2(0.0, stepUv), -0.5).rgb;
    vec3 avg = (n1 + n2 + n3 + n4) * 0.25;
    vec3 minC = min(min(n1, n2), min(n3, n4));
    vec3 maxC = max(max(n1, n2), max(n3, n4));
    vec3 pushed = clamp(c.rgb + (c.rgb - avg) * strength * 0.45, minC, maxC);
    c.rgb = pushed;
  }
  return c;
}

float softEdgeAlpha(vec2 uv, float edgeWidth) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  if (edgeWidth <= 0.0001) return 1.0;
  float dx = min(uv.x, 1.0 - uv.x);
  float dy = min(uv.y, 1.0 - uv.y);
  float d = min(dx, dy);
  return smoothstep(0.0, edgeWidth, d);
}

void main() {
  float maxDim = max(u_res.x, u_res.y);
  float scale0 = maxDim * pow(2.0, u_f);
  float scale1 = scale0 * 0.5;
  float scale2 = scale0 * 0.25;

  vec2 centerPx = u_res * 0.5;
  vec2 fragPx = v_uv * u_res;

  vec2 uv0 = (fragPx - centerPx) / scale0 + 0.5;
  vec2 uv1 = (fragPx - centerPx) / scale1 + 0.5;
  vec2 uv2 = (fragPx - centerPx) / scale2 + 0.5;

  float edge1 = 0.03 * (1.0 - smoothstep(0.72, 1.0, u_f));
  float a1 = softEdgeAlpha(uv1, edge1);
  float a2 = softEdgeAlpha(uv2, 0.03);

  vec4 col = vec4(0.051, 0.078, 0.125, 1.0);

  if (a2 >= 0.999) {
    vec2 wuv2 = applyWater(uv2, u_water2, scale2);
    col = sampleSharpened(u_tex2, u_tex2_sharp, u_mix2, wuv2, u_texSize2, scale2);
  } else {
    if (a1 >= 0.999) {
      vec2 wuv1 = applyWater(uv1, u_water1, scale1);
      col = sampleSharpened(u_tex1, u_tex1_sharp, u_mix1, wuv1, u_texSize1, scale1);
    } else {
      vec2 wuv0 = applyWater(clamp(uv0, 0.0, 1.0), u_water0, scale0);
      vec4 c0 = sampleSharpened(u_tex0, u_tex0_sharp, u_mix0, wuv0, u_texSize0, scale0);
      if (a1 > 0.001) {
        vec2 wuv1 = applyWater(clamp(uv1, 0.0, 1.0), u_water1, scale1);
        vec4 c1 = sampleSharpened(u_tex1, u_tex1_sharp, u_mix1, wuv1, u_texSize1, scale1);
        col = mix(c0, c1, a1);
      } else {
        col = c0;
      }
    }
    if (a2 > 0.001) {
      vec2 wuv2 = applyWater(clamp(uv2, 0.0, 1.0), u_water2, scale2);
      vec4 c2 = sampleSharpened(u_tex2, u_tex2_sharp, u_mix2, wuv2, u_texSize2, scale2);
      col = mix(col, c2, a2);
    }
  }

  outColor = vec4(col.rgb, 1.0);
}`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s));
  }
  return s;
}

function createProgram(gl) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog));
  }
  return prog;
}

function wrapIdx(i) {
  return ((i % TOTAL) + TOTAL) % TOTAL;
}

const EndlessDiveCanvas = forwardRef(function EndlessDiveCanvas(
  { onLoadProgress, onReady, onPositionChange, onFirstInteract, isPausedExternal = false },
  ref
) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    T: 4.1,
    speed: DRIFT_SPEED,
    driftDir: 1,
    paused: false,
    interacted: false,
  });

  useImperativeHandle(ref, () => ({
    pushSpeed(delta) {
      const st = stateRef.current;
      st.speed = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, st.speed + delta));
      if (Math.abs(delta) > 0.05) {
        st.driftDir = delta >= 0 ? 1 : -1;
      }
      if (!st.interacted) {
        st.interacted = true;
        onFirstInteract?.();
      }
    },
    jumpTo(targetT) {
      stateRef.current.T = targetT;
      onPositionChange?.(targetT);
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      stateRef.current.speed = 0;
    }

    const prog = createProgram(gl);
    gl.useProgram(prog);

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      res: gl.getUniformLocation(prog, 'u_res'),
      f: gl.getUniformLocation(prog, 'u_f'),
      time: gl.getUniformLocation(prog, 'u_time'),
      reducedMotion: gl.getUniformLocation(prog, 'u_reducedMotion'),
      tex0: gl.getUniformLocation(prog, 'u_tex0'),
      tex0Sharp: gl.getUniformLocation(prog, 'u_tex0_sharp'),
      mix0: gl.getUniformLocation(prog, 'u_mix0'),
      texSize0: gl.getUniformLocation(prog, 'u_texSize0'),
      tex1: gl.getUniformLocation(prog, 'u_tex1'),
      tex1Sharp: gl.getUniformLocation(prog, 'u_tex1_sharp'),
      mix1: gl.getUniformLocation(prog, 'u_mix1'),
      texSize1: gl.getUniformLocation(prog, 'u_texSize1'),
      tex2: gl.getUniformLocation(prog, 'u_tex2'),
      tex2Sharp: gl.getUniformLocation(prog, 'u_tex2_sharp'),
      mix2: gl.getUniformLocation(prog, 'u_mix2'),
      texSize2: gl.getUniformLocation(prog, 'u_texSize2'),
      water0: gl.getUniformLocation(prog, 'u_water0'),
      water1: gl.getUniformLocation(prog, 'u_water1'),
      water2: gl.getUniformLocation(prog, 'u_water2'),
    };

    // Texture caches
    const baseTextures = new Array(TOTAL).fill(null); // 512px
    const sharpTextures = new Map(); // idx -> { tex, size, fadeStart }
    const pendingSharp = new Set();

    function makePlaceholderTex() {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([13, 20, 32, 255]));
      return t;
    }

    const fallbackTex = makePlaceholderTex();

    function uploadTexture(img) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    function getTargetSharpSize() {
      const isPhone = /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 640;
      const w = canvas.width;
      if (w > 1100 && !isPhone) return 2048; // Fast crisp progressive sharp
      if (w > 560) return 1024;
      return 1024;
    }

    function updateCanvasSize() {
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      while (cw * dpr * (ch * dpr) > 9_500_000 && dpr > 0.75) {
        dpr -= 0.25;
      }
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);

    let destroyed = false;
    let loadedBaseCount = 0;

    // Preload all 33 at 512px
    DIVE_STOPS.forEach((stop, i) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (destroyed) return;
        baseTextures[i] = uploadTexture(img);
        loadedBaseCount += 1;
        const pct = Math.round((loadedBaseCount / TOTAL) * 100);
        onLoadProgress?.(pct);
        if (loadedBaseCount === TOTAL) {
          onReady?.();
        }
      };
      img.onerror = () => {
        if (destroyed) return;
        loadedBaseCount += 1;
        onLoadProgress?.(Math.round((loadedBaseCount / TOTAL) * 100));
        if (loadedBaseCount === TOTAL) {
          onReady?.();
        }
      };
      img.src = getStopUrl(stop.url, 512);
    });

    function requestSharp(idx) {
      if (pendingSharp.has(idx) || pendingSharp.size >= 3) return;
      const targetSize = getTargetSharpSize();
      const existing = sharpTextures.get(idx);
      if (existing && existing.size >= targetSize) return;

      pendingSharp.add(idx);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        pendingSharp.delete(idx);
        if (destroyed) return;
        const tex = uploadTexture(img);
        if (existing?.tex) gl.deleteTexture(existing.tex);
        sharpTextures.set(idx, { tex, size: targetSize, fadeStart: performance.now() });
      };
      img.onerror = () => {
        pendingSharp.delete(idx);
      };
      img.src = getStopUrl(DIVE_STOPS[idx].url, targetSize);
    }

    function markInteract() {
      if (!stateRef.current.interacted) {
        stateRef.current.interacted = true;
        onFirstInteract?.();
      }
    }

    // Input handlers
    const onWheel = (e) => {
      if (isPausedExternal) return;
      e.preventDefault();
      markInteract();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      const clamped = Math.max(-240, Math.min(240, dy));
      const push = clamped * 0.0022;
      const st = stateRef.current;
      st.speed = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, st.speed + push));
      if (Math.abs(clamped) > 2) st.driftDir = clamped >= 0 ? 1 : -1;
    };

    let dragging = false;
    let lastY = 0;

    const onPointerDown = (e) => {
      if (e.target !== canvas) return;
      dragging = true;
      lastY = e.clientY;
      canvas.style.cursor = 'grabbing';
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      markInteract();
      const dy = lastY - e.clientY;
      lastY = e.clientY;
      const st = stateRef.current;
      st.speed = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, st.speed + dy * 0.008));
      if (Math.abs(dy) > 1) st.driftDir = dy >= 0 ? 1 : -1;
    };

    const onPointerUp = () => {
      dragging = false;
      canvas.style.cursor = 'grab';
    };

    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const st = stateRef.current;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        markInteract();
        st.speed = Math.min(MAX_SPEED, st.speed + 0.9);
        st.driftDir = 1;
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        markInteract();
        st.speed = Math.max(-MAX_SPEED, st.speed - 0.9);
        st.driftDir = -1;
      } else if (e.key === ' ') {
        e.preventDefault();
        markInteract();
        st.paused = !st.paused;
      }
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);

    let animId;
    let lastTime = performance.now();
    let lastUiSync = 0;

    const bindStop = (unitBase, unitSharp, idx, now) => {
      const bTex = baseTextures[idx] || fallbackTex;
      const sharp = sharpTextures.get(idx);
      gl.activeTexture(gl.TEXTURE0 + unitBase);
      gl.bindTexture(gl.TEXTURE_2D, bTex);
      gl.activeTexture(gl.TEXTURE0 + unitSharp);
      gl.bindTexture(gl.TEXTURE_2D, sharp ? sharp.tex : bTex);
      const mixAmt = sharp ? Math.min(1, (now - sharp.fadeStart) / 450) : 0;
      const size = sharp ? sharp.size : 512;
      return { mixAmt, size };
    };

    const getWaterVec = (idx) => {
      const w = WATER_REGIONS[idx];
      return w ? [1, w.top, w.halfWidth, w.widening] : [0, 0, 0, 0];
    };

    const render = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;
      if (!st.paused && !isPausedExternal) {
        const targetDrift = reducedMotion ? 0 : DRIFT_SPEED * st.driftDir;
        const rate = Math.abs(st.speed) > Math.abs(targetDrift) ? 1.6 : 0.8;
        st.speed += (targetDrift - st.speed) * (1 - Math.exp(-rate * dt));
        st.T += st.speed * dt;
      }

      if (now - lastUiSync > 32) {
        lastUiSync = now;
        onPositionChange?.(st.T);
      }

      // Compute k and f
      const kRaw = Math.floor(st.T);
      const f = st.T - kRaw;
      const idx0 = wrapIdx(kRaw);
      const idx1 = wrapIdx(kRaw + 1);
      const idx2 = wrapIdx(kRaw + 2);

      // Sharp texture management (skip new downloads if moving faster than 1.4 pic/s)
      if (Math.abs(st.speed) <= 1.4 && loadedBaseCount > 0) {
        const dir = st.speed >= 0 ? 1 : -1;
        requestSharp(idx0);
        requestSharp(wrapIdx(kRaw + dir));
        requestSharp(wrapIdx(kRaw + dir * 2));
        requestSharp(wrapIdx(kRaw + dir * 3));
        requestSharp(wrapIdx(kRaw - dir));
      }

      // Release distant sharp textures (> 4 away)
      for (const [sIdx, entry] of sharpTextures.entries()) {
        const d = Math.min(
          Math.abs(sIdx - idx0),
          TOTAL - Math.abs(sIdx - idx0)
        );
        if (d > 4) {
          gl.deleteTexture(entry.tex);
          sharpTextures.delete(sIdx);
        }
      }

      const b0 = bindStop(0, 1, idx0, now);
      const b1 = bindStop(2, 3, idx1, now);
      const b2 = bindStop(4, 5, idx2, now);

      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.f, f);
      gl.uniform1f(uniforms.time, now / 1000);
      gl.uniform1f(uniforms.reducedMotion, reducedMotion ? 1.0 : 0.0);

      gl.uniform1i(uniforms.tex0, 0);
      gl.uniform1i(uniforms.tex0Sharp, 1);
      gl.uniform1f(uniforms.mix0, b0.mixAmt);
      gl.uniform1f(uniforms.texSize0, b0.size);

      gl.uniform1i(uniforms.tex1, 2);
      gl.uniform1i(uniforms.tex1Sharp, 3);
      gl.uniform1f(uniforms.mix1, b1.mixAmt);
      gl.uniform1f(uniforms.texSize1, b1.size);

      gl.uniform1i(uniforms.tex2, 4);
      gl.uniform1i(uniforms.tex2Sharp, 5);
      gl.uniform1f(uniforms.mix2, b2.mixAmt);
      gl.uniform1f(uniforms.texSize2, b2.size);

      gl.uniform4fv(uniforms.water0, getWaterVec(idx0));
      gl.uniform4fv(uniforms.water1, getWaterVec(idx1));
      gl.uniform4fv(uniforms.water2, getWaterVec(idx2));

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      destroyed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', updateCanvasSize);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isPausedExternal]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-screen h-screen bg-[#0d1420] cursor-grab select-none touch-none"
      style={{ zIndex: 0 }}
    />
  );
});

export default EndlessDiveCanvas;
