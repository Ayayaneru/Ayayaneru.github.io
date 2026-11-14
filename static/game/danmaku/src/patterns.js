// 弹幕图案库。全是纯数据/纯函数：给世界塞子弹，不负责画。
// 想加新弹幕，就在这里写一个函数，然后注册到 PATTERNS 里。

import { TAU } from './util.js';

export const COLORS = {
  pink: '#ff6ec7',
  rose: '#ff5470',
  cyan: '#5ee7ff',
  violet: '#b98bff',
  gold: '#ffd166',
  mint: '#7cf29c',
};

/** 环形扩散：从中心均匀撒一圈 */
export function ring(w, x, y, o = {}) {
  const { count = 12, speed = 110, offset = 0, ...rest } = o;
  for (let i = 0; i < count; i++) {
    const a = offset + (i / count) * TAU;
    w.spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, rest);
  }
}

/** 自机狙：朝玩家方向射，带一点扇形 */
export function aimed(w, x, y, o = {}) {
  const { count = 1, spread = 0.16, speed = 165, ...rest } = o;
  const base = Math.atan2(w.player.y - y, w.player.x - x);
  for (let i = 0; i < count; i++) {
    const a = base + spread * (i - (count - 1) / 2);
    w.spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, rest);
  }
}

/** 固定方向扇形（默认朝下） */
export function fan(w, x, y, o = {}) {
  const { count = 5, spread = 0.9, speed = 140, angle = Math.PI / 2, ...rest } = o;
  for (let i = 0; i < count; i++) {
    const k = count > 1 ? i / (count - 1) - 0.5 : 0;
    const a = angle + spread * k;
    w.spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, rest);
  }
}

/** 螺旋：调用方每帧推进 angle，就转起来了 */
export function spiral(w, x, y, o = {}) {
  const { arms = 3, speed = 100, angle = 0, ...rest } = o;
  for (let i = 0; i < arms; i++) {
    const a = angle + (i / arms) * TAU;
    w.spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, rest);
  }
}

/** 杂鱼弹幕 */
export const PATTERNS = {
  aimed3: (w, e) =>
    aimed(w, e.x, e.y, { count: 3, spread: 0.2, speed: 168, color: COLORS.pink, r: 5, shape: 'rice' }),

  ring14: (w, e) =>
    ring(w, e.x, e.y, { count: 14, speed: 112, offset: e.t * 0.9, color: COLORS.violet, r: 5 }),

  fan7: (w, e) =>
    fan(w, e.x, e.y, { count: 7, spread: 1.15, speed: 152, color: COLORS.cyan, r: 5 }),

  spiral2: (w, e) =>
    spiral(w, e.x, e.y, { arms: 2, speed: 122, angle: e.t * 2.4, color: COLORS.gold, r: 4.5 }),

  cross: (w, e) =>
    ring(w, e.x, e.y, { count: 4, speed: 190, offset: e.t, color: COLORS.rose, r: 6, shape: 'rice' }),
};

/** BOSS 三阶段弹幕。血线在 game.js 里切。 */
export const BOSS = {
  phase1(w, e) {
    ring(w, e.x, e.y, { count: 18, speed: 106, offset: e.t * 0.5, color: COLORS.violet, r: 5 });
    aimed(w, e.x, e.y, { count: 3, speed: 205, spread: 0.12, color: COLORS.pink, r: 5, shape: 'rice' });
  },

  phase2(w, e) {
    for (let k = 0; k < 3; k++) {
      ring(w, e.x, e.y, {
        count: 12,
        speed: 92 + k * 30,
        offset: e.t * (0.7 + k * 0.22),
        color: [COLORS.cyan, COLORS.violet, COLORS.gold][k],
        r: 5,
      });
    }
    spiral(w, e.x, e.y, { arms: 4, speed: 152, angle: -e.t * 1.8, color: COLORS.rose, r: 4 });
  },

  phase3(w, e) {
    ring(w, e.x, e.y, { count: 26, speed: 122, offset: -e.t * 0.4, color: COLORS.pink, r: 4 });
    spiral(w, e.x, e.y, { arms: 6, speed: 176, angle: e.t * 3.1, color: COLORS.cyan, r: 4 });
    aimed(w, e.x, e.y, { count: 5, spread: 0.28, speed: 232, color: COLORS.gold, r: 5, shape: 'rice' });
  },
};
