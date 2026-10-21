"use client";

import { useEffect, useRef } from "react";
import { WargMark } from "@/components/brand/warg-mark";

/** The mark is 1.418 times as wide as it is tall. Ribbon geometry below is in units of the mark's height. */
const ASPECT = 512 / 361;

/**
 * The ribbon's spine, fitted to the mark's own silhouette (94% overlap, including its inner tip): x and y across the mark (0 to 1), and the
 * signed half width in units of its height. Where the sign flips, the ribbon has turned over.
 */
const SPINE: [number, number, number][] = [
  [0.0379, 0.6886, 0.0584],
  [0.1593, 0.5631, 0.1275],
  [0.2366, 0.479, 0.1555],
  [0.4294, 0.2758, 0.2241],
  [0.5087, 0.3225, 0.1516],
  [0.6648, 0.4938, -0.0154],
  [0.7491, 0.5284, -0.1137],
  [1.0157, 0.3894, -0.0315],
  [0.7569, 0.7278, 0.1043],
  [0.6286, 0.8334, 0.1247],
  [0.4619, 0.5927, 0.0265],
  [0.4191, 0.5676, -0.0039],
];

const SAMPLES = 220;
const REVEAL_MS = 1500;
const FLIP_MS = 1150;
/** Room around the mark, as fractions of its width and height, for the ribbon to fly into. */
const PAD = { left: 0.25, right: 0.25, top: 0.45, bottom: 0.45 };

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
attribute float a_alpha;
uniform vec4 u_box; // x0, y0, width, height of the canvas, in mark-height units
varying vec2 v_uv;
varying float v_light;
varying float v_s;
varying float v_across;
varying float v_alpha;
void main() {
  v_alpha = a_alpha;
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
varying float v_alpha;
uniform vec3 u_body;
void main() {
  // The ribbon carries the mark's own pixels: at rest it is exactly the mark, including its silhouette.
  vec4 c = texture2D(u_tex, clamp(v_uv, 0.0, 1.0));
  // v_light: 1 facing the viewer, 0 edge on, negative for the back. Light only appears once the ribbon turns.
  float face = abs(v_light);
  float edge = 1.0 - face;
  vec3 glow = mix(vec3(0.12, 0.42, 1.0), vec3(0.08, 0.92, 0.66), smoothstep(0.35, 0.8, v_s));
  vec3 rgb = c.rgb * (0.62 + 0.38 * face) * (v_light < 0.0 ? 0.8 : 1.0) + glow * pow(edge, 1.8) * 0.8 * c.a;
  gl_FragColor = vec4(rgb, c.a * v_alpha);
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
 * The ribbon, as a real ribbon. The mark is rebuilt in 3D (a spine fitted to the mark, a width and a twist) carrying
 * the mark's own colours. On page load it lays itself down from tail to head, each stretch turning over in the air
 * and settling into place; on hover a turn runs along the whole ribbon, like a gust, and it settles back. The shape
 * stays a ribbon throughout and always lands exactly on the mark.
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
    const dpr = Math.min(4, Math.max(2, window.devicePixelRatio || 1));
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
    const alpha = new Float32Array(count).fill(1);
    const sArr = new Float32Array(count);
    const across = new Float32Array(count);
    // Texture coordinates come from the rest pose, so the artwork travels with the ribbon as it moves.
    // The polygon is a little wider than the fitted ribbon, so the mark's own edge (from its pixels) is what shows.
    for (const r of rest) r.h *= 1.16;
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
    const alphaBuf = attr(alpha, "a_alpha", 1, true);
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

    /**
     * Two motions, both made of the same thing: a stretch of the ribbon lifting off, turning over about its own spine,
     * and settling back into place.
     *  reveal: the ribbon lays itself down from its tail to its head; the stretch just behind the head is still in
     *          the air, turned and raised, and lands as the head moves on. Nothing ahead of the head is drawn yet.
     *  flip:   the whole ribbon is there; a lifted, turning stretch runs along it from tail to head, like a gust.
     */
    const pose = (p: number, mode: "reveal" | "flip") => {
      const n = rest.length;
      const span = mode === "reveal" ? 0.28 : 0.34;
      const out = 1 - (1 - p) * (1 - p);
      const head = mode === "reveal" ? out * (1 + span) : -span + ease(p) * (1 + 2 * span);
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1);
        const r = rest[i]!;
        // How far this point is into the lifted stretch (0 at rest, 1 at the top of the lift).
        const d = (head - s) / span; // 0 at the head, 1 at the stretch's tail end
        let L = 0;
        if (mode === "reveal") L = d >= 0 && d < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * d) : 0;
        else L = d > -1 && d < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * d) : 0;
        const turn = Math.PI * (mode === "reveal" ? 0.4 : 0.42) * L; // never fully edge on, so it narrows but never breaks // the ribbon turns over as it lifts
        const ct = Math.cos(turn);
        const st = Math.sin(turn);
        const lift = 0.06 * L; // toward the viewer, so perspective makes it larger while airborne
        const rise = -0.05 * L * Math.sin(Math.PI * Math.min(1, s * 1.2));
        const w = r.h * (1 + 0.06 * L);
        const vis = mode === "reveal" ? (s <= head ? 1 : Math.max(0, 1 - (s - head) / 0.02)) : 1;
        for (const side of [0, 1]) {
          const sign = side ? -1 : 1;
          const k = (i * 2 + side) * 3;
          pos[k] = r.c[0] + r.n[0] * w * ct * sign;
          pos[k + 1] = r.c[1] + rise + r.n[1] * w * ct * sign;
          pos[k + 2] = w * st * sign * 1.2 + lift + (s - 0.5) * 0.01;
          light[i * 2 + side] = ct;
          alpha[i * 2 + side] = vis;
        }
      }
    };

    let raf = 0;
    let start = 0;
    let mode: "reveal" | "flip" = "reveal";
    const draw = (now: number) => {
      const p = Math.min(1, (now - start) / (mode === "reveal" ? REVEAL_MS : FLIP_MS));
      pose(p, mode);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, lightBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, light);
      gl.bindBuffer(gl.ARRAY_BUFFER, alphaBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, alpha);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
      // The ribbon is drawn the whole time; the still mark returns only when the ribbon has landed exactly on it.
      const hand = p < 1 ? 1 : 0;
      canvas.style.opacity = String(hand);
      still.style.opacity = String(1 - hand);
      if (p < 1) raf = requestAnimationFrame(draw);
      else {
        delete el.dataset.flowing;
        canvas.style.opacity = "0";
        still.style.opacity = "1";
      }
    };
    const flow = (m: "reveal" | "flip") => {
      if (!loaded || el.dataset.flowing !== undefined) return;
      mode = m;
      el.dataset.flowing = "";
      start = performance.now();
      raf = requestAnimationFrame(draw);
    };
    // Until the first reveal plays, the mark is hidden so the ribbon can draw itself in.
    still.style.opacity = "0";
    const waitStart = performance.now();
    const first = window.setInterval(() => {
      // If the artwork never arrives, show the plain mark rather than nothing.
      if (!loaded && performance.now() - waitStart > 1500) {
        window.clearInterval(first);
        still.style.opacity = "1";
        return;
      }
      if (loaded) {
        window.clearInterval(first);
        window.setTimeout(() => flow("reveal"), 200);
      }
    }, 50);
    const link = el.closest("a") ?? el;
    const onHover = () => flow("flip");
    link.addEventListener("pointerenter", onHover);
    const themeWatch = new MutationObserver(load);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      window.clearInterval(first);
      cancelAnimationFrame(raf);
      link.removeEventListener("pointerenter", onHover);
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
