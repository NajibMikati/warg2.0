"use client";

import { useEffect, useRef } from "react";
import { WargMark } from "@/components/brand/warg-mark";

const RATIO = 512 / 361;
/** Room around the mark for the ribbon to travel into while it flows. */
const PAD = 0.32;
const COLS = 48;
const ROWS = 12;
const DURATION = 2300;

const VERT = `
attribute vec2 a_uv;
uniform float u_t;      // 0..1 through the motion
uniform float u_amp;    // overall strength, rises and falls
uniform float u_pad;
varying vec2 v_uv;
varying float v_shade;
void main() {
  vec2 uv = a_uv;
  // A wave travelling left to right along the ribbon, plus a slower second one, like cloth moving through air.
  float phase = uv.x * 7.0 - u_t * 13.0;
  float wave = sin(phase) * 0.11 + sin(uv.x * 3.1 - u_t * 7.0 + 1.3) * 0.05;
  // The far end moves more than the near end, as if the ribbon were held at its left tip.
  float reach = smoothstep(0.0, 0.85, uv.x);
  float dy = wave * u_amp * (0.35 + reach);
  // Twist: the top and bottom edges move against each other, so the band appears to turn as the wave passes.
  float twist = cos(phase) * 0.06 * u_amp * (uv.y - 0.5) * 2.0;
  float dx = sin(phase * 0.5) * 0.025 * u_amp;
  vec2 p = vec2(uv.x + dx, uv.y + dy + twist);
  // Flight: the whole ribbon lifts, glides forward and banks, then lands back where it started. The tail (left)
  // trails the head, so the ribbon reads as carried by air rather than moved.
  float f = sin(3.14159 * u_t);
  float lag = (1.0 - uv.x) * 0.18;
  float ft = clamp(u_t - lag * 0.5, 0.0, 1.0);
  float fl = sin(3.14159 * ft);
  vec2 c = vec2(0.5, 0.5);
  float bank = sin(6.28318 * ft) * 0.16 * fl;
  vec2 q = p - c;
  q = vec2(q.x * cos(bank) - q.y * sin(bank), q.x * sin(bank) + q.y * cos(bank));
  p = c + q * (1.0 - 0.06 * f);
  p += vec2(0.1 * fl, -0.17 * fl + 0.04 * sin(6.28318 * ft) * fl);
  // Light catches each fold as it turns toward the viewer.
  v_shade = cos(phase) * u_amp;
  v_uv = uv;
  vec2 clip = (p + u_pad) / (1.0 + 2.0 * u_pad);
  gl_Position = vec4(clip.x * 2.0 - 1.0, 1.0 - clip.y * 2.0, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D u_tex;
varying vec2 v_uv;
varying float v_shade;
void main() {
  vec4 c = texture2D(u_tex, v_uv);
  float lift = max(v_shade, 0.0) * 0.3;
  float dim = max(-v_shade, 0.0) * 0.18;
  vec3 rgb = c.rgb + lift * c.a * vec3(0.35, 0.75, 1.0) - dim * c.rgb;
  gl_FragColor = vec4(rgb, c.a);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

/**
 * The ribbon, flying. The mark's own artwork is laid on a fine mesh: a travelling wave bends and twists the mesh while
 * the whole ribbon lifts, glides forward and banks with its tail trailing, light catching each fold, then it lands
 * back into the exact mark. Played
 * when the page loads and whenever the logo is hovered. At rest the mark is the plain image. The wordmark never moves.
 * Falls back to the still mark without WebGL or under reduced motion.
 */
export function RibbonMark({ size = 22 }: { size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = Math.round(size * RATIO);

  useEffect(() => {
    const el = ref.current;
    const canvas = canvasRef.current;
    if (!el || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = width * (1 + 2 * PAD);
    const ch = size * (1 + 2 * PAD);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    const gl = canvas.getContext("webgl", { premultipliedAlpha: false, alpha: true, antialias: true });
    if (!gl) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    // A grid of triangles over the mark.
    const verts: number[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const x0 = c / COLS, x1 = (c + 1) / COLS, y0 = r / ROWS, y1 = (r + 1) / ROWS;
        verts.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
      }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_uv");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, "u_t");
    const uAmp = gl.getUniformLocation(prog, "u_amp");
    gl.uniform1f(gl.getUniformLocation(prog, "u_pad"), PAD);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const tex = gl.createTexture();
    let loaded = false;
    const load = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      const img = new Image();
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        loaded = true;
      };
      img.src = dark ? "/brand/warg-mark-dark.png" : "/brand/warg-mark.png";
    };
    load();

    let raf = 0;
    let start = 0;
    const draw = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      // Strength rises quickly and settles slowly, like a gust passing.
      const amp = Math.sin(Math.PI * Math.pow(p, 0.8));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uT, p);
      gl.uniform1f(uAmp, amp);
      gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2);
      if (p < 1) raf = requestAnimationFrame(draw);
      else delete el.dataset.flowing;
    };
    const flow = () => {
      if (!loaded || el.dataset.flowing !== undefined) return;
      el.dataset.flowing = "";
      start = performance.now();
      raf = requestAnimationFrame(draw);
    };
    const first = window.setInterval(() => {
      if (loaded) {
        window.clearInterval(first);
        window.setTimeout(flow, 250);
      }
    }, 50);
    const link = el.closest("a") ?? el;
    link.addEventListener("pointerenter", flow);
    const themeWatch = new MutationObserver(load);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      window.clearInterval(first);
      cancelAnimationFrame(raf);
      link.removeEventListener("pointerenter", flow);
      themeWatch.disconnect();
    };
  }, [size, width]);

  return (
    <span ref={ref} aria-hidden className="ribbon" style={{ width, height: size }}>
      <WargMark size={size} className="ribbon__still" />
      <canvas
        ref={canvasRef}
        className="ribbon__canvas"
        style={{ width: width * (1 + 2 * PAD), height: size * (1 + 2 * PAD), left: -width * PAD, top: -size * PAD }}
      />
    </span>
  );
}
