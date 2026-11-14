// 基础数学 / 颜色工具。不碰 DOM，Node 里也能直接 import 做测试。

export const W = 480; // 逻辑画布宽
export const H = 800; // 逻辑画布高
export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];

export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function shade(hex, k) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => clamp(Math.round(v * k), 0, 255);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export const pad = (n, len = 8) => String(Math.max(0, Math.floor(n))).padStart(len, '0');
