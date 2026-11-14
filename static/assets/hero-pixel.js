/* 首页首屏的像素小场景：黄昏 / 夜晚的睡猫。零依赖，10fps，减少动态时只画一帧。 */
(() => {
  "use strict";

  const canvas = document.getElementById("heroCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const FPS = 10;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dark = window.matchMedia("(prefers-color-scheme: dark)");

  const PALETTES = {
    light: {
      sky: ["#f6d7ae", "#efb894", "#cf8f92", "#8e6b85"],
      moon: "#fff3d0",
      star: "#fff3d0",
      cloud: "#d99a9a",
      cloudLit: "#efc0ae",
      hillFar: "#5b4a68",
      hillNear: "#3a3048",
      cushion: "#6b5370",
      cushionTop: "#7d6480",
      cat: "#2a2233",
      catEye: "#9b8aa9",
      nose: "#c97a6a",
      paw: "#453a52",
      whisker: "#8a7f9a",
      scarf: "#b4442e",
      zzz: "#fff3d0"
    },
    dark: {
      sky: ["#0a0c18", "#111528", "#1a2038", "#242b48"],
      moon: "#e9e7e2",
      star: "#cfd6ff",
      cloud: "#232a48",
      cloudLit: "#2e375c",
      hillFar: "#0a0c16",
      hillNear: "#05060b",
      cushion: "#2d3556",
      cushionTop: "#3a446b",
      cat: "#e9e7e2",
      catEye: "#4b5168",
      nose: "#e0735a",
      paw: "#cfcbd8",
      whisker: "#5a6078",
      scarf: "#e0735a",
      zzz: "#cfd6ff"
    }
  };

  let palette = dark.matches ? PALETTES.dark : PALETTES.light;
  let frame = 0;
  let timer = null;
  let visible = true;

  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x | 0, y | 0, 1, 1);
  };

  /* 固定种子，星星的位置每次刷新都一样 */
  let seed = 20261113;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const stars = Array.from({ length: 34 }, () => ({
    x: 4 + Math.floor(rnd() * (W - 8)),
    y: 4 + Math.floor(rnd() * 46),
    phase: Math.floor(rnd() * 9),
    big: rnd() > 0.82
  }));

  const clouds = [
    { x: 16, y: 30, w: 28, v: 0.16 },
    { x: 112, y: 22, w: 20, v: 0.1 },
    { x: 74, y: 40, w: 34, v: 0.07 }
  ];

  const CAT = [
    "........................",
    ".....KK..........KK.....",
    "....KKKK........KKKK....",
    "....KKKKK......KKKKK....",
    "....KKKKKKKKKKKKKKKK....",
    "....KKKKKKKKKKKKKKKK....",
    "....KKEEKKKKKKKKEEKK....",
    "....KKKKKKNNKKKKKKKK....",
    "..WWKKKKKKKKKKKKKKKKWW..",
    "....KKKKKKKKKKKKKKKK....",
    ".....KSSSSSSSSSSSSK.....",
    "..KKKKKKKKKKKKKKKSSKK...",
    "..KKKKKKKKKKKKKKKSSKK...",
    "..KKKKKKKKKKKKKKKKKKKK..",
    "..KKKKKKKKKKKKKKKKKKKK..",
    "..KKKKKKKKKKKKKKKKKKKK..",
    "..KPPKKKKKKKKKKKKPPKK...",
    "...KKKKKKKKKKKKKKKKKK..."
  ];

  const CAT_SCALE = 2;
  const CAT_X = 56;
  const CAT_Y = 34;

  const CAT_COLOR = {
    K: "cat",
    E: "catEye",
    N: "nose",
    S: "scarf",
    P: "paw",
    W: "whisker"
  };

  function drawSky() {
    const s = palette.sky;
    const bands = [[0, 22], [22, 42], [42, 58], [58, H]];
    bands.forEach(([a, b], i) => {
      ctx.fillStyle = s[i];
      ctx.fillRect(0, a, W, b - a);
      if (i < 3) {
        for (let x = i % 2; x < W; x += 2) px(x, b - 1, s[i + 1]);
      }
    });
  }

  function drawStars() {
    for (const st of stars) {
      if ((frame + st.phase) % 9 >= 7) continue;
      px(st.x, st.y, palette.star);
      if (st.big) {
        px(st.x - 1, st.y, palette.star);
        px(st.x + 1, st.y, palette.star);
        px(st.x, st.y - 1, palette.star);
        px(st.x, st.y + 1, palette.star);
      }
    }
  }

  function drawMoon() {
    const cx = 174;
    const cy = 19;
    const r = 9;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const inMoon = x * x + y * y <= r * r;
        const bx = x - 4;
        const by = y + 3;
        const inCut = bx * bx + by * by <= (r - 1) * (r - 1);
        if (inMoon && !inCut) px(cx + x, cy + y, palette.moon);
      }
    }
  }

  function drawShooting() {
    const t = frame % 210;
    if (t > 16) return;
    const x = 24 + t * 5;
    const y = 8 + t * 2;
    for (let i = 0; i < 5; i++) {
      px(x - i, y - Math.floor(i / 2), i === 0 ? palette.moon : palette.star);
    }
  }

  function drawClouds() {
    for (const c of clouds) {
      const x = Math.floor(c.x);
      ctx.fillStyle = palette.cloud;
      ctx.fillRect(x, c.y + 4, c.w, 2);
      ctx.fillStyle = palette.cloudLit;
      ctx.fillRect(x + 3, c.y + 2, c.w - 6, 2);
      ctx.fillRect(x + 7, c.y, c.w - 14, 2);
      ctx.fillRect(x + 12, c.y - 2, Math.max(4, c.w - 24), 2);
    }
  }

  function drawHills() {
    for (let x = 0; x < W; x++) {
      const far = 60 + Math.round(Math.sin(x * 0.045) * 4 + Math.sin(x * 0.11) * 2);
      ctx.fillStyle = palette.hillFar;
      ctx.fillRect(x, far, 1, H - far);

      const near = 72 + Math.round(Math.sin(x * 0.035 + 1.2) * 3);
      ctx.fillStyle = palette.hillNear;
      ctx.fillRect(x, near, 1, H - near);
    }
  }

  function drawZ(x, y, color) {
    px(x, y, color); px(x + 1, y, color); px(x + 2, y, color); px(x + 3, y, color);
    px(x + 2, y + 1, color);
    px(x + 1, y + 2, color);
    px(x, y + 3, color); px(x + 1, y + 3, color); px(x + 2, y + 3, color); px(x + 3, y + 3, color);
  }

  function drawCushion() {
    const cx = 80;
    const cy = 72;
    const rx = 30;
    const ry = 4;
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
          px(cx + x, cy + y, y < 0 ? palette.cushionTop : palette.cushion);
        }
      }
    }
  }

  /* 打盹：头单独下移 0~1 个 sprite 行（0~2 像素），围巾行最后画，下巴沉到围巾后面 */
  const HEAD_ROWS = 9;   // 0..8 是头，9 是围巾，10+ 是身体
  const DIP_FRAMES = 100;

  function dipLevel() {
    if (reduce.matches) return 0;
    const p = (frame % DIP_FRAMES) / DIP_FRAMES;
    let v;
    if (p < 0.12) v = p / 0.12;            // 低头 1.2s
    else if (p < 0.27) v = 1;              // 停 1.5s
    else if (p < 0.33) v = 1 - (p - 0.27) / 0.06;  // 抬起 0.6s
    else v = 0;                            // 静止 6.7s
    return Math.round(Math.sin(Math.max(0, Math.min(1, v)) * Math.PI / 2) * 2);
  }

  const HEAD_DROP = [0, 1, 2];   // 头相对身体额外下沉的像素
  const BODY_DROP = [0, 0, 1];   // 身体一起沉一点，整只猫往下坐

  function drawCatRow(r, yOffset) {
    const row = CAT[r];
    const y = CAT_Y + yOffset;
    for (let c = 0; c < row.length; c++) {
      const color = CAT_COLOR[row[c]];
      if (!color) continue;
      ctx.fillStyle = palette[color];
      ctx.fillRect(CAT_X + c * CAT_SCALE, y + r * CAT_SCALE, CAT_SCALE, CAT_SCALE);
    }
  }

  function drawCat() {
    const lv = dipLevel();
    const body = BODY_DROP[lv];
    const head = HEAD_DROP[lv];
    // 身体
    for (let r = HEAD_ROWS + 1; r < CAT.length; r++) drawCatRow(r, body);
    // 头：身体的下沉 + 自己的低头
    for (let r = 0; r < HEAD_ROWS; r++) drawCatRow(r, body + head);
    // 围巾行压在最后，低头时下巴收在围巾后面
    drawCatRow(HEAD_ROWS, body);
  }

  function drawZzz() {
    for (let i = 0; i < 3; i++) {
      const t = (frame + i * 16) % 48;
      const x = 92 + i * 6 + Math.floor(t / 14);
      const y = 30 - Math.floor(t / 4) - i * 2;
      const alpha = 1 - t / 52;
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      drawZ(x, y, palette.zzz);
      ctx.globalAlpha = 1;
    }
  }

  function draw() {
    drawSky();
    drawStars();
    drawMoon();
    drawShooting();
    drawClouds();
    drawHills();
    drawCushion();
    drawCat();
    drawZzz();
  }

  function tick() {
    for (const c of clouds) {
      c.x -= c.v;
      if (c.x < -c.w) c.x = W + 2;
    }
    draw();
    frame++;
  }

  function start() {
    if (timer || reduce.matches) return;
    timer = setInterval(tick, 1000 / FPS);
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  draw();

  if (!reduce.matches) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) start();
        else stop();
      }, { threshold: 0.05 }).observe(canvas);
    } else {
      start();
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (visible) start();
  });

  dark.addEventListener("change", event => {
    palette = event.matches ? PALETTES.dark : PALETTES.light;
    draw();
  });

  reduce.addEventListener("change", event => {
    if (event.matches) {
      stop();
      draw();
    } else if (visible) {
      start();
    }
  });
})();
