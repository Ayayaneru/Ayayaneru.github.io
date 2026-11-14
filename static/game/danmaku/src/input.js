// 输入：键盘（PC）+ 指针拖拽（手机），外加三个屏幕按钮的命中测试。
import { W, H, clamp } from './util.js';
import { BTN } from './render.js';

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  KeyZ: 'fire',
  KeyJ: 'fire',
  Space: 'fire',
  ShiftLeft: 'focus',
  ShiftRight: 'focus',
  KeyK: 'focus',
};

export function createInput(canvas, audio) {
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    focus: false,
    bomb: false,
    pointer: null,
    touch: typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)').matches : false,
  };

  const taps = [];
  let drag = null;
  let playerPos = { x: W / 2, y: H - 90 };

  const hit = (r, p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  function toLogical(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((clientX - box.left) / box.width) * W,
      y: ((clientY - box.top) / box.height) * H,
    };
  }

  canvas.addEventListener(
    'pointerdown',
    (ev) => {
      ev.preventDefault();
      audio.ensure();
      // 嵌在 iframe 里时，preventDefault 会把默认聚焦一起吃掉，
      // 焦点留在父页面，window 上的 keydown 永远不触发。这里补回来。
      window.focus();
      state.touch = ev.pointerType !== 'mouse';
      const p = toLogical(ev.clientX, ev.clientY);
      if (hit(BTN.pause, p)) {
        taps.push('pause');
        return;
      }
      if (hit(BTN.mute, p)) {
        taps.push('mute');
        return;
      }
      if (hit(BTN.bomb, p)) {
        state.bomb = true;
        return;
      }
      taps.push('start');
      drag = { id: ev.pointerId, ox: p.x, oy: p.y, px: playerPos.x, py: playerPos.y };
      state.pointer = { x: playerPos.x, y: playerPos.y };
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(ev.pointerId);
        } catch {}
      }
    },
    { passive: false }
  );

  canvas.addEventListener(
    'pointermove',
    (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      ev.preventDefault();
      const p = toLogical(ev.clientX, ev.clientY);
      state.pointer = {
        x: clamp(drag.px + (p.x - drag.ox), 10, W - 10),
        y: clamp(drag.py + (p.y - drag.oy), 44, H - 12),
      };
    },
    { passive: false }
  );

  const endDrag = (ev) => {
    if (drag && ev.pointerId === drag.id) {
      drag = null;
      state.pointer = null;
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const k = KEYMAP[e.code];
    if (k) {
      state[k] = true;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    }
    if (e.repeat) return;
    switch (e.code) {
      case 'Enter':
        taps.push('start');
        break;
      case 'KeyP':
      case 'Escape':
        taps.push('pause');
        break;
      case 'KeyX':
      case 'KeyL':
        state.bomb = true;
        break;
      case 'KeyM':
        taps.push('mute');
        break;
      default:
        break;
    }
    audio.ensure();
  });

  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) state[k] = false;
  });

  window.addEventListener('blur', () => {
    state.left = state.right = state.up = state.down = false;
    state.fire = state.focus = false;
    drag = null;
    state.pointer = null;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      drag = null;
      state.pointer = null;
      state.left = state.right = state.up = state.down = state.fire = false;
    }
  });

  return {
    state,
    takeTaps: () => taps.splice(0, taps.length),
    syncPlayer: (p) => {
      if (p) playerPos = { x: p.x, y: p.y };
    },
  };
}
