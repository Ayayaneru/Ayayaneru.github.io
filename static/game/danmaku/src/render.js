// 渲染层：纯 Canvas 2D，所有东西都是代码画出来的，没有一张图片素材。
import { W, H, TAU, clamp, pad, rgba } from './util.js';
import { COLORS } from './patterns.js';

const FONT =
  '"Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei","WenQuanYi Zen Hei",system-ui,sans-serif';
const TITLE_FONT =
  '"Songti SC","Noto Serif SC","Source Han Serif SC","WenQuanYi Zen Hei",serif';

// 屏幕上的按钮（逻辑坐标），main.js 用它做点击命中测试
export const BTN = {
  pause: { x: W - 54, y: 12, w: 42, h: 42 },
  mute: { x: W - 54, y: 62, w: 42, h: 42 },
  bomb: { x: W - 86, y: H - 86, w: 70, h: 70 },
};

const PATTERN_COLOR = {
  aimed3: COLORS.pink,
  ring14: COLORS.violet,
  fan7: COLORS.cyan,
  spiral2: COLORS.gold,
  cross: COLORS.rose,
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sprites = new Map();
  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    z: 0.18 + Math.random() * 0.82,
    w: 0.7 + Math.random() * 1.5,
  }));

  // ---- 子弹预烘焙：上千个弹幕每帧画渐变会卡，先烘成小图 ----
  function bulletSprite(color, r, shape) {
    const eye = shape === 'rice' ? 0.62 : 1;
    const key = `${color}|${r}|${shape}`;
    let s = sprites.get(key);
    if (s) return s;
    const pad2 = r * 1.15;
    const size = (r + pad2) * 2;
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(size * 2); // 2x 超采样，缩放后不糊
    const g = c.getContext('2d');
    g.scale(2, 2);
    g.translate(size / 2, size / 2);
    g.scale(1, eye);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r + pad2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.34, color);
    grad.addColorStop(0.62, rgba(color, 0.42));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, r + pad2, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.arc(0, 0, r * 0.52, 0, TAU);
    g.fill();
    s = { canvas: c, size };
    sprites.set(key, s);
    return s;
  }

  function drawBackground(world) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070913');
    g.addColorStop(0.5, '#0a0a1d');
    g.addColorStop(1, '#140a20');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 缓慢下落的星
    for (const s of stars) {
      const y = (s.y + world.t * 22 * s.z) % (H + 24) - 12;
      ctx.globalAlpha = 0.16 + s.z * 0.5;
      ctx.fillStyle = s.z > 0.72 ? '#dbe4ff' : '#7480b8';
      ctx.fillRect(s.x, y, s.w, s.w * 2.6);
    }
    ctx.globalAlpha = 1;

    // 顶部远景光
    const top = ctx.createRadialGradient(W / 2, -120, 0, W / 2, -120, 460);
    top.addColorStop(0, 'rgba(120,90,255,0.20)');
    top.addColorStop(1, 'rgba(120,90,255,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 460);
  }

  function drawSpellCircle(x, y, r, t, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate(t * (k % 2 ? -0.35 : 0.28) + k);
      ctx.strokeStyle = rgba(color, 0.16 - k * 0.03);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.72 + k * 0.18), 0, TAU);
      ctx.stroke();
      // 环上的刻度
      const n = 18 + k * 6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const r0 = r * (0.72 + k * 0.18);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * (r0 + 7), Math.sin(a) * (r0 + 7));
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    const color = PATTERN_COLOR[e.pattern] || COLORS.pink;
    const hurt = e.flash > 0;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, e.r * 2);
    g.addColorStop(0, rgba(color, hurt ? 0.9 : 0.42));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 2, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.t * 0.9);
    ctx.strokeStyle = hurt ? '#ffffff' : color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -e.r);
    ctx.lineTo(e.r * 0.8, 0);
    ctx.lineTo(0, e.r);
    ctx.lineTo(-e.r * 0.8, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = hurt ? '#ffffff' : rgba(color, 0.35);
    ctx.fill();
    ctx.restore();

    // 血条
    if (e.hp < e.maxHp) {
      const w = 30;
      const f = clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(e.x - w / 2, e.y - e.r - 9, w, 3);
      ctx.fillStyle = color;
      ctx.fillRect(e.x - w / 2, e.y - e.r - 9, w * f, 3);
    }
  }

  function drawBoss(world) {
    const b = world.boss;
    if (!b) return;
    const hurt = b.flash > 0;
    const core = b.phase === 3 ? COLORS.rose : b.phase === 2 ? COLORS.cyan : COLORS.violet;

    drawSpellCircle(b.x, b.y, 150, world.t, core);

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, b.r * 2.4);
    g.addColorStop(0, rgba(core, hurt ? 1 : 0.55));
    g.addColorStop(0.45, rgba(core, 0.18));
    g.addColorStop(1, rgba(core, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(-b.t * 0.7);
    ctx.strokeStyle = hurt ? '#fff' : '#f2e9ff';
    ctx.lineWidth = 2.4;
    for (let ringI = 0; ringI < 3; ringI++) {
      const rr = b.r * (1 - ringI * 0.22);
      const sides = 6 + ringI * 2;
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * TAU;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = rgba(hurt ? '#ffffff' : core, 0.85 - ringI * 0.2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = hurt ? '#ffffff' : '#fff6ff';
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(world) {
    const p = world.player;
    if (!p) return;
    const blink = world.state === 'play' && p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = blink ? 0.35 : 1;

    // 光晕
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 32);
    g.addColorStop(0, 'rgba(150,235,255,0.5)');
    g.addColorStop(1, 'rgba(110,160,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // 机体
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(6.5, 5);
    ctx.lineTo(0, 1.5);
    ctx.lineTo(-6.5, 5);
    ctx.closePath();
    ctx.fill();

    // 侧翼
    ctx.fillStyle = 'rgba(120,215,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(-7.5, 1);
    ctx.lineTo(-15, 8);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7.5, 1);
    ctx.lineTo(15, 8);
    ctx.lineTo(6, 7);
    ctx.closePath();
    ctx.fill();

    // 判定点
    ctx.fillStyle = '#ff2e5f';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, TAU);
    ctx.fill();

    if (p.focus) {
      ctx.strokeStyle = 'rgba(255,140,190,0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBullets(world) {
    ctx.globalCompositeOperation = 'lighter';
    const arr = world.bullets;
    for (let i = 0; i < arr.length; i++) {
      const b = arr[i];
      const s = bulletSprite(b.color, b.r, b.shape);
      ctx.drawImage(s.canvas, b.x - s.size / 2, b.y - s.size / 2, s.size, s.size);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawShots(world) {
    ctx.globalCompositeOperation = 'lighter';
    for (const s of world.shots) {
      const g = ctx.createLinearGradient(s.x, s.y - 14, s.x, s.y + 6);
      g.addColorStop(0, 'rgba(180,255,255,0)');
      g.addColorStop(0.5, 'rgba(160,245,255,0.9)');
      g.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(s.x - 1.6, s.y - 14, 3.2, 20);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawItems(world) {
    for (const it of world.items) {
      const isPower = it.type === 'power';
      const color = isPower ? COLORS.mint : COLORS.gold;
      const pulse = 1 + Math.sin(it.t * 6) * 0.12;
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 16 * pulse);
      g.addColorStop(0, rgba(color, 0.55));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 16 * pulse, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = color;
      ctx.fillRect(it.x - 5, it.y - 5, 10, 10);
      ctx.fillStyle = '#06121a';
      ctx.font = `bold 8px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isPower ? 'P' : '★', it.x, it.y + 0.5);
    }
  }

  function drawParticles(world) {
    ctx.globalCompositeOperation = 'lighter';
    for (const q of world.particles) {
      const a = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = rgba(q.color, a * 0.9);
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r * a, 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function button(rect, label, active) {
    ctx.save();
    roundRect(rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fillStyle = active ? 'rgba(120,200,255,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,200,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(220,235,255,0.85)';
    ctx.font = `bold ${rect.w > 50 ? 15 : 16}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
    ctx.restore();
  }

  function spacedText(text, cx, y, size, spacing, color, glow) {
    ctx.save();
    ctx.font = `bold ${size}px ${TITLE_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    let total = 0;
    const widths = chars.map((ch) => {
      const w = ctx.measureText(ch).width;
      total += w + spacing;
      return w;
    });
    total -= spacing;
    let x = cx - total / 2;
    for (let i = 0; i < chars.length; i++) {
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 22;
      }
      ctx.fillStyle = color;
      ctx.fillText(chars[i], x, y);
      x += widths[i] + spacing;
    }
    ctx.restore();
  }

  function drawHud(world, ui) {
    const p = world.player;

    // 分数
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(190,205,255,0.55)';
    ctx.font = `10px ${FONT}`;
    ctx.fillText('SCORE', 14, 12);
    ctx.fillStyle = '#eef2ff';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(pad(world.score), 14, 24);
    ctx.fillStyle = 'rgba(190,205,255,0.42)';
    ctx.font = `10px ${FONT}`;
    ctx.fillText(`HI  ${pad(Math.max(world.hi, world.score))}`, 14, 52);

    // 残机 / 炸弹
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = 'rgba(255,140,180,0.9)';
    let hx = 14;
    const hearts = Math.min(8, Math.max(0, p ? p.lives : 0));
    for (let i = 0; i < hearts; i++) {
      ctx.beginPath();
      ctx.arc(hx + 4, 78, 3.6, 0, TAU);
      ctx.fill();
      hx += 13;
    }

    // POWER
    if (p) {
      const f = clamp(p.power / 4, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(14, H - 26, 96, 6);
      ctx.fillStyle = COLORS.mint;
      ctx.fillRect(14, H - 26, 96 * f, 6);
      ctx.fillStyle = 'rgba(190,205,255,0.5)';
      ctx.font = `9px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`POWER ${p.power}/4`, 14, H - 38);
      ctx.fillText(`GRAZE ${world.graze}`, 14, H - 50);
    }

    // BOSS 血条
    if (world.boss && world.boss.hp > 0) {
      const b = world.boss;
      const f = clamp(b.hp / b.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, W, 5);
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, COLORS.rose);
      bg.addColorStop(0.5, COLORS.violet);
      bg.addColorStop(1, COLORS.cyan);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W * f, 5);
    }

    // 按钮
    button(BTN.pause, world.state === 'pause' ? '▶' : '❚❚', false);
    button(BTN.mute, ui.muted ? '🔇' : '🔊', false);
    if (p && p.bombs > 0) {
      button(BTN.bomb, String(p.bombs), true);
    }

    // 中央提示
    if (world.msg) {
      const m = world.msg;
      const fadeIn = clamp((m.dur - m.t) / 0.25, 0, 1);
      const fadeOut = clamp(m.t / 0.35, 0, 1);
      ctx.globalAlpha = Math.min(fadeIn, fadeOut);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(150,120,255,0.9)';
      ctx.shadowBlur = 26;
      ctx.fillStyle = '#f2eeff';
      ctx.font = `bold 34px ${FONT}`;
      ctx.fillText(m.text, W / 2, H * 0.32);
      if (m.sub) {
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(200,190,255,0.85)';
        ctx.font = `12px ${FONT}`;
        ctx.fillText(m.sub, W / 2, H * 0.32 + 30);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function veil(alpha) {
    ctx.fillStyle = `rgba(6,7,18,${alpha})`;
    ctx.fillRect(0, 0, W, H);
  }

  function drawTitle(world, ui) {
    veil(0.55);
    const bob = Math.sin(world.t * 1.2) * 4;
    spacedText('弾幕', W / 2, H * 0.3 + bob, 92, 10, '#ffffff', 'rgba(140,180,255,0.95)');
    spacedText('S T A R F A L L', W / 2, H * 0.3 + 76 + bob, 15, 2, 'rgba(190,200,255,0.8)');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `bold 15px ${FONT}`;
    const blink = 0.55 + 0.45 * Math.sin(world.t * 3);
    ctx.globalAlpha = blink;
    ctx.fillText('点击屏幕 / 按回车 开始', W / 2, H * 0.57);
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(170,180,225,0.55)';
    ctx.font = `11px ${FONT}`;
    const lines = ui.touch
      ? ['拖拽移动 · 自动射击 · 右下角放炸弹', '机体中央的红点才是判定点']
      : ['方向键 / WASD 移动    Z 射击    Shift 低速', 'X 炸弹    P 暂停    M 静音'];
    lines.forEach((line, i) => ctx.fillText(line, W / 2, H * 0.68 + i * 20));

    ctx.fillStyle = 'rgba(255,215,130,0.65)';
    ctx.font = `11px ${FONT}`;
    ctx.fillText(`HI SCORE  ${pad(world.hi)}`, W / 2, H * 0.79);
  }

  function drawPause() {
    veil(0.6);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eef2ff';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('PAUSE', W / 2, H * 0.44);
    ctx.fillStyle = 'rgba(180,190,230,0.7)';
    ctx.font = `12px ${FONT}`;
    ctx.fillText('按 P 或点右上角继续', W / 2, H * 0.44 + 34);
  }

  function drawOver(world, title, sub, color) {
    veil(0.62);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText(title, W / 2, H * 0.34);
    ctx.restore();

    ctx.fillStyle = 'rgba(210,215,255,0.75)';
    ctx.font = `12px ${FONT}`;
    ctx.fillText('SCORE', W / 2, H * 0.46);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(pad(world.score), W / 2, H * 0.46 + 30);

    ctx.fillStyle = 'rgba(255,215,130,0.7)';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`HI  ${pad(world.hi)}`, W / 2, H * 0.46 + 62);

    ctx.fillStyle = 'rgba(200,205,240,0.75)';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(sub, W / 2, H * 0.66);
  }

  function draw(world, ui) {
    ctx.save();
    drawBackground(world);

    // 震屏只影响游戏对象
    if (world.shake > 0.2) {
      const a = world.shake;
      ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
    }

    drawBoss(world);
    for (const e of world.enemies) drawEnemy(e);
    drawItems(world);
    drawShots(world);
    if (world.state !== 'over') drawPlayer(world);
    drawBullets(world);
    drawParticles(world);
    ctx.restore();

    // 全屏闪光
    if (world.flash > 0.01) {
      ctx.fillStyle = `rgba(220,235,255,${Math.min(0.55, world.flash * 0.5)})`;
      ctx.fillRect(0, 0, W, H);
    }

    drawHud(world, ui);

    if (world.state === 'title') drawTitle(world, ui);
    else if (world.state === 'pause') drawPause();
    else if (world.state === 'over') drawOver(world, 'GAME OVER', '点击 / 回车 再来一次', 'rgba(255,90,130,0.9)');
    else if (world.state === 'clear')
      drawOver(world, 'STAGE CLEAR', '点击 / 回车 再战一局', 'rgba(140,220,255,0.9)');
  }

  return { draw, ctx };
}
