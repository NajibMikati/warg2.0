"use client";

import { useEffect, useRef } from "react";
import { WargMark } from "@/components/brand/warg-mark";

/** The mark is 1.418 times as wide as it is tall. Ribbon geometry below is in units of the mark's height. */
const ASPECT = 512 / 361;

/**
 * The ribbon's spine, fitted to the mark's own silhouette (94% overlap): x and y across the mark (0 to 1), and the
 * signed half width in units of its height. Where the sign flips, the ribbon has turned over.
 */
const SPINE: [number, number, number][] = [
  [0.0379, 0.6886, 0.0584],
  [0.1593, 0.563, 0.1284],
  [0.2336, 0.4792, 0.1555],
  [0.4295, 0.2817, 0.2247],
  [0.5087, 0.3229, 0.1522],
  [0.6632, 0.4938, -0.0135],
  [0.7516, 0.5284, -0.114],
  [1.0133, 0.3951, -0.0366],
  [0.7586, 0.7276, 0.1043],
  [0.6294, 0.8334, 0.1206],
  [0.4608, 0.5862, 0.0299],
];

const SAMPLES = 220;
const DURATION = 2600;
/** Room around the mark, as fractions of its width and height, for the ribbon to fly into. */
const PAD = { left: 0.85, right: 0.22, top: 0.6, bottom: 0.6 };

type V2 = [number, number];

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** The ribbon at rest: centre, normal and signed half width at each sample, in mark-height units. */
function restRibbon() {
  const m = SPINE.length;
  const pts: { c: V2; h: number }[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const u = (i / SAMPLES) * (m - 1);
    const k = Math.min(Math.floor(u), m - 2);
    const t = u - k;
    const p = (j: number) => SPINE[Math.max(0, Math.min(m - 1, j))]!;
    const [a, b, c, d] = [p(k - 1), p(k), p(k + 1), p(k + 2)];
    pts.push({ c: [catmull(a[0], b[0], c[0], d[0], t) * ASPECT, catmull(a[1], b[1], c[1], d[1], t)], h: catmull(a[2], b[2], c[2], d[2], t) });
  }
  return pts.map((q, i) => {
    const prev = pts[Math.max(0, i - 1)]!.c;
    const next = pts[Math.min(pts.length - 1, i + 1)]!.c;
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    return { c: q.c, n: [-ty / len, tx / len] as V2, h: q.h };
  });
}

const VERT = `
attribute vec3 a_pos;
attribute vec2 a_uv;
attribute float a_light;
attribute float a_s;
attribute float a_across;
uniform vec4 u_box; // x0, y0, width, height of the canvas, in mark-height units
varying vec2 v_uv;
varying float v_light;
varying float v_s;
varying float v_across;
void main() {
  v_uv = a_uv;
  v_across = a_across;
  v_light = a_light;
  v_s = a_s;
  // A little perspective: parts that come toward the viewer grow, parts that turn away shrink.
  vec2 cxy = vec2(u_box.x + u_box.z * 0.5, u_box.y + u_box.w * 0.5);
  vec2 p = cxy + (a_pos.xy - cxy) / (1.0 - a_pos.z * 0.25);
  vec2 clip = (p - u_box.xy) / u_box.zw;
  gl_Position = vec4(clip.x * 2.0 - 1.0, 1.0 - clip.y * 2.0, clamp(a_pos.z * 0.5, -0.9, 0.9), 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D u_tex;
varying vec2 v_uv;
varying float v_light;
varying float v_s;
varying float v_across;
uniform vec3 u_body;
void main() {
  // The ribbon is solid: the artwork gives it colour where it has some, the body colour elsewhere.
  vec4 c = texture2D(u_tex, clamp(v_uv, 0.0, 1.0));
  vec3 base = mix(u_body, c.rgb, c.a);
  // v_light: 1 when the face looks at the viewer, 0 when it is edge on, negative for the back of the ribbon.
  float face = abs(v_light);
  float edge = 1.0 - face;
  vec3 glow = mix(vec3(0.12, 0.42, 1.0), vec3(0.08, 0.92, 0.66), smoothstep(0.35, 0.8, v_s));
  float rim = pow(abs(v_across), 7.0) * 0.35;
  vec3 rgb = base * (0.6 + 0.4 * face) * (v_light < 0.0 ? 0.8 : 1.0) + glow * (pow(edge, 2.0) * 0.9 + rim);
  // Soft long edges, and soft ends, so it reads as cloth, not a cut-out.
  float a = 1.0 - smoothstep(0.86, 1.0, abs(v_across));
  a *= smoothstep(0.0, 0.025, v_s) * (1.0 - smoothstep(0.975, 1.0, v_s));
  gl_FragColor = vec4(rgb, a);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

/** Smooth 0 to 1, flat at both ends. */
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

/**
 * The ribbon, flying. The mark is rebuilt as a real ribbon in 3D (a spine fitted to the mark, a width and a twist)
 * that carries the mark's own artwork on its surface. When it plays the geometry itself changes: the ribbon unfurls
 * into a long streamer, twists roll along it so it turns edge on and over, it stretches and narrows, light glows
 * along its edges as they come round, and then it curls back into the exact mark. On page load and on hover.
 * At rest, without WebGL, or under reduced motion it is the plain mark. The wordmark never moves.
 */
export function RibbonMark({ size = 22 }: { size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLSpanElement>(null);
  const width = Math.round(size * ASPECT);
  const cssW = width * (1 + PAD.left + PAD.right);
  const cssH = size * (1 + PAD.top + PAD.bottom);

  useEffect(() => {
    const el = ref.current;
    const canvas = canvasRef.current;
    const still = stillRef.current;
    if (!el || !canvas || !still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const gl = canvas.getContext("webgl", { premultipliedAlpha: false, alpha: true, antialias: true, depth: true });
    if (!gl) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const rest = restRibbon();
    const count = rest.length * 2;
    const pos = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const light = new Float32Array(count);
    const sArr = new Float32Array(count);
    const across = new Float32Array(count);
    // Texture coordinates come from the rest pose, so the artwork travels with the ribbon as it moves.
    rest.forEach((r, i) => {
      const s = i / (rest.length - 1);
      for (const side of [0, 1]) {
        const sign = side ? -1 : 1;
        uv[(i * 2 + side) * 2] = (r.c[0] + r.n[0] * r.h * sign) / ASPECT;
        uv[(i * 2 + side) * 2 + 1] = r.c[1] + r.n[1] * r.h * sign;
        sArr[i * 2 + side] = s;
        across[i * 2 + side] = sign;
      }
    });

    const attr = (data: Float32Array, name: string, n: number, changes: boolean) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, changes ? gl["DYNAMIC_DRAW"] : gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
      return b;
    };
    const posBuf = attr(pos, "a_pos", 3, true);
    attr(uv, "a_uv", 2, false);
    const lightBuf = attr(light, "a_light", 1, true);
    attr(sArr, "a_s", 1, false);
    attr(across, "a_across", 1, false);

    gl.uniform4f(gl.getUniformLocation(prog, "u_box"), -PAD.left * ASPECT, -PAD.top, ASPECT * (1 + PAD.left + PAD.right), 1 + PAD.top + PAD.bottom);
    const body = gl.getUniformLocation(prog, "u_body");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    const tex = gl.createTexture();
    let loaded = false;
    const load = () => {
      const img = new Image();
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        loaded = true;
      };
      const dark = document.documentElement.dataset.theme === "dark";
      img.src = dark ? "/brand/warg-mark-dark.png" : "/brand/warg-mark.png";
      gl.uniform3f(body, dark ? 0.16 : 0.04, dark ? 0.2 : 0.06, dark ? 0.3 : 0.11);
    };
    load();

    /** The ribbon at moment p (0 to 1). Every change is zero at both ends, so it starts and lands as the mark. */
    const pose = (p: number) => {
      const env = Math.sin(Math.PI * p) ** 1.2;
      const unfurl = 0.86 * ease(p / 0.42) * (1 - ease((p - 0.55) / 0.45));
      const n = rest.length;
      const cs: V2[] = [];
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1);
        const r = rest[i]!;
        // A long streamer to unfurl into, spanning the flight space, with a travelling wave of its own.
        const lx = -0.95 * ASPECT + s * 2.15 * ASPECT;
        const ly = 0.5 + 0.3 * Math.sin(2 * Math.PI * (1.05 * s - 1.5 * p)) + 0.08 * Math.sin(2 * Math.PI * (2.4 * s + 0.8 * p));
        const wave = 0.07 * env * Math.sin(2 * Math.PI * (2.1 * s - 2.4 * p));
        cs.push([r.c[0] + (lx - r.c[0]) * unfurl + r.n[0] * wave - 0.06 * env, r.c[1] + (ly - r.c[1]) * unfurl + r.n[1] * wave - 0.1 * env * Math.sin(Math.PI * s)]);
      }
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1);
        const r = rest[i]!;
        const a = cs[Math.max(0, i - 1)]!;
        const b = cs[Math.min(n - 1, i + 1)]!;
        // Turn the rest cross-section by however much the spine has turned here. Continuous, so it never tears.
        const rt = Math.atan2(r.n[0], -r.n[1]);
        let d = Math.atan2(b[1] - a[1], b[0] - a[0]) - rt;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const nx = r.n[0] * Math.cos(d) - r.n[1] * Math.sin(d);
        const ny = r.n[0] * Math.sin(d) + r.n[1] * Math.cos(d);
        // The twist: a turn about the spine that rolls along the ribbon. Past 90 degrees its back faces us.
        const twist = 2.3 * env * Math.sin(2 * Math.PI * (1.25 * s - 1.7 * p));
        // While it flies the ribbon keeps a body: never thinner than a ribbon, a little wider in the gust.
        const hh = Math.sign(r.h || 1) * Math.max(Math.abs(r.h), 0.1 * unfurl);
        const w = hh * (1 + 0.28 * env * Math.sin(2 * Math.PI * (1.6 * s - 1.1 * p))) * (1 + 0.45 * unfurl);
        const ct = Math.cos(twist);
        const st = Math.sin(twist);
        const zc = (s - 0.5) * 0.02;
        for (const side of [0, 1]) {
          const sign = side ? -1 : 1;
          const k = (i * 2 + side) * 3;
          pos[k] = cs[i]![0] + nx * w * ct * sign;
          pos[k + 1] = cs[i]![1] + ny * w * ct * sign;
          pos[k + 2] = w * st * sign * 1.4 + zc;
          light[i * 2 + side] = ct;
        }
      }
    };

    let raf = 0;
    let start = 0;
    const draw = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      pose(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, lightBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, light);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
      // Hand over between the still mark and the ribbon in the first and last moments, where they are the same shape.
      const hand = Math.min(1, Math.min(p, 1 - p) / 0.06);
      canvas.style.opacity = String(hand);
      still.style.opacity = String(1 - hand);
      if (p < 1) raf = requestAnimationFrame(draw);
      else {
        delete el.dataset.flowing;
        canvas.style.opacity = "0";
        still.style.opacity = "1";
      }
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
  }, [cssW, cssH]);

  return (
    <span ref={ref} aria-hidden className="ribbon" style={{ width, height: size }}>
      <span ref={stillRef} className="ribbon__still inline-flex">
        <WargMark size={size} />
      </span>
      <canvas ref={canvasRef} className="ribbon__canvas" style={{ width: cssW, height: cssH, left: -width * PAD.left, top: -size * PAD.top, opacity: 0 }} />
    </span>
  );
}
