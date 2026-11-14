// 入口：尺寸自适应、固定步长主循环、状态切换。
import { W, H } from './util.js';
import { createWorld } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const boot = document.getElementById('boot');
if (boot) boot.remove();

const audio = createAudio();
const renderer = createRenderer(canvas);
const input = createInput(canvas, audio);

const HI_KEY = 'danmaku-stg.hi';
let hi = 0;
try {
  hi = Number(localStorage.getItem(HI_KEY)) || 0;
} catch (e) {
  hi = 0;
}

const world = createWorld({
  hi,
  sfx: (name) => audio.play(name),
  onHi: (v) => {
    try {
      localStorage.setItem(HI_KEY, String(v));
    } catch (e) {
      /* 隐私模式下忽略 */
    }
  },
});

// 标题界面也留一台机体待命，免得空荡荡
world.start();
world.state = 'title';
world.msg = null;
if (world.player) world.player.invuln = 1e9;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const cssW = Math.max(1, Math.floor(W * scale));
  const cssH = Math.max(1, Math.floor(H * scale));
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);
  renderer.ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}

resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

const STEP = 1 / 60;
let acc = 0;
let last = performance.now();

function handleTaps() {
  for (const tap of input.takeTaps()) {
    if (tap === 'mute') {
      audio.toggleMute();
      continue;
    }
    if (tap === 'pause') {
      if (world.state === 'play' || world.state === 'pause') world.pause();
      continue;
    }
    if (tap === 'start') {
      // 暂停时随便点一下也继续，手机上别卡在暂停页
      if (world.state === 'pause') {
        world.pause();
        continue;
      }
      if (world.state === 'title' || world.state === 'over' || world.state === 'clear') {
        world.start();
        audio.startMusic();
      }
    }
  }
}

function tick(dt) {
  input.syncPlayer(world.player);
  handleTaps();
  world.step(dt, input.state);
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  if (dt < 0) dt = 0;
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    tick(STEP);
    acc -= STEP;
    guard++;
  }
  if (acc >= STEP * 5) acc = 0;
  renderer.draw(world, { muted: audio.isMuted(), touch: input.state.touch });
}

// 切走标签页时自动暂停，回来别被弹幕秒杀
document.addEventListener('visibilitychange', () => {
  if (document.hidden && world.state === 'play') world.pause();
});

requestAnimationFrame(frame);
