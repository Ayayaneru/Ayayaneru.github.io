// 游戏世界：只做逻辑，不碰 canvas。Node 里可以逐帧 step 做冒烟测试。
import { W, H, TAU, clamp, rand, dist2 } from './util.js';
import { PATTERNS, BOSS, COLORS } from './patterns.js';

const PLAYER_SPEED = 272;
const FOCUS_SPEED = 116;
const HIT_R = 3.4; // 判定点半径（小得离谱，这是东方味的关键）
const GRAZE_R = 18;
const MAX_BULLETS = 1500;
const SHOT_SPEED = 900;
const SHOT_RATE = 0.085;
const BOSS_HP = 1800;

const WAVES = [
  { name: 'WAVE 1', dur: 11, every: 1.15, hp: 34, pattern: 'aimed3', rate: 1.55, speed: 56 },
  { name: 'WAVE 2', dur: 12, every: 0.95, hp: 42, pattern: 'ring14', rate: 1.75, speed: 50 },
  { name: 'WAVE 3', dur: 12, every: 0.8, hp: 54, pattern: 'fan7', rate: 1.5, speed: 62 },
  { name: 'WAVE 4', dur: 13, every: 0.68, hp: 64, pattern: 'spiral2', rate: 1.25, speed: 54 },
];

const noop = () => {};

export function createWorld(opts = {}) {
  const w = {
    t: 0,
    state: 'title', // title | play | pause | over | clear
    sfx: opts.sfx || noop,
    onHi: opts.onHi || noop,
    hi: opts.hi || 0,
    score: 0,
    graze: 0,
    bullets: [],
    bulletPool: [],
    shots: [],
    shotPool: [],
    enemies: [],
    items: [],
    particles: [],
    player: null,
    boss: null,
    waveIdx: 0,
    waveT: 0,
    spawnT: 0,
    bossSpawned: false,
    clearT: 0,
    msg: null,
    shake: 0,
    flash: 0,
    maxBullets: MAX_BULLETS,
    stats: { kills: 0, bulletsSeen: 0, time: 0 },
  };

  // ---- 对象池：子弹每帧生灭上千个，别让 GC 抖 ----
  w.spawnBullet = (x, y, vx, vy, o = {}) => {
    if (w.bullets.length >= w.maxBullets) return null;
    const b = w.bulletPool.pop() || {};
    b.x = x;
    b.y = y;
    b.vx = vx;
    b.vy = vy;
    b.r = o.r || 5;
    b.color = o.color || COLORS.pink;
    b.shape = o.shape || 'orb';
    b.spin = 0;
    b.spinRate = o.spinRate || 0;
    b.grazed = false;
    b.dead = false;
    w.bullets.push(b);
    w.stats.bulletsSeen++;
    return b;
  };

  function spawnShot(x, y, angle, dmg = 2) {
    const s = w.shotPool.pop() || {};
    s.x = x;
    s.y = y;
    s.vx = Math.cos(angle) * SHOT_SPEED;
    s.vy = Math.sin(angle) * SHOT_SPEED;
    s.r = 5;
    s.dmg = dmg;
    s.dead = false;
    w.shots.push(s);
  }

  function makePlayer() {
    return {
      x: W / 2,
      y: H - 90,
      r: 9,
      invuln: 2.4,
      lives: 3,
      bombs: 3,
      power: 1,
      fireCd: 0,
      focus: false,
      hitFlash: 0,
    };
  }

  function setMsg(text, dur = 1.6, sub = '') {
    w.msg = { text, sub, t: dur, dur };
  }

  function burst(x, y, n, color, speed = 220) {
    if (w.particles.length > 420) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const s = rand(speed * 0.25, speed);
      const life = rand(0.3, 0.85);
      w.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: rand(1.2, 3.2),
        life,
        max: life,
        color,
      });
    }
  }

  function dropItem(x, y, type) {
    w.items.push({ x, y, vy: 88, type, t: 0 });
  }

  function killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    w.stats.kills++;
    w.score += e.score;
    burst(e.x, e.y, 18, COLORS.pink, 210);
    w.shake = Math.max(w.shake, 4);
    w.sfx('explode');
    if (Math.random() < 0.8) dropItem(e.x, e.y, Math.random() < 0.55 ? 'power' : 'point');
  }

  function killBoss() {
    const b = w.boss;
    if (!b) return;
    b.hp = 0;
    w.score += 12000;
    burst(b.x, b.y, 90, COLORS.gold, 460);
    burst(b.x, b.y, 60, COLORS.cyan, 300);
    w.flash = 1;
    w.shake = 24;
    w.sfx('bossdown');
    w.state = 'clear';
    w.clearT = 0;
    if (w.score > w.hi) {
      w.hi = w.score;
      w.onHi(w.hi);
    }
  }

  function spawnBoss() {
    w.bossSpawned = true;
    w.boss = {
      x: W / 2,
      y: 150,
      r: 44,
      hp: BOSS_HP,
      maxHp: BOSS_HP,
      t: 0,
      phase: 1,
      fireT: 1.6,
      flash: 0,
      entering: 1,
    };
    setMsg('WARNING', 2.2, 'BOSS APPROACHING');
    w.flash = 0.6;
    w.shake = 10;
    w.sfx('warning');
  }

  function spawnWaveEnemy(wave) {
    const baseX = rand(W * 0.16, W * 0.84);
    w.enemies.push({
      x: baseX,
      y: -32,
      baseX,
      hp: wave.hp,
      maxHp: wave.hp,
      r: 16,
      t: 0,
      flash: 0,
      dead: false,
      vy: wave.speed,
      amp: rand(18, 66),
      swayF: rand(0.8, 1.6),
      phase: rand(0, TAU),
      fireT: rand(0.5, 1.2),
      rate: wave.rate,
      pattern: wave.pattern,
      score: 260,
    });
  }

  function playerHit() {
    const p = w.player;
    if (!p || p.invuln > 0) return;
    p.lives--;
    p.invuln = 2.6;
    p.power = Math.max(1, p.power - 1);
    p.hitFlash = 0.5;
    w.flash = 0.7;
    w.shake = 16;
    w.sfx('death');
    burst(p.x, p.y, 30, COLORS.rose, 260);
    for (const b of w.bullets) {
      if (!b.dead && dist2(b.x, b.y, p.x, p.y) < 95 * 95) b.dead = true;
    }
    if (p.lives <= 0) {
      w.state = 'over';
      if (w.score > w.hi) {
        w.hi = w.score;
        w.onHi(w.hi);
      }
      w.sfx('gameover');
    } else {
      p.x = W / 2;
      p.y = H - 90;
    }
  }

  function useBomb() {
    const p = w.player;
    if (!p || p.bombs <= 0 || p.invuln > 1.2) return;
    p.bombs--;
    p.invuln = Math.max(p.invuln, 2.4);
    w.flash = 1;
    w.shake = 22;
    w.sfx('bomb');
    burst(p.x, p.y - 20, 70, COLORS.cyan, 430);
    let cleared = 0;
    for (const b of w.bullets) {
      if (!b.dead) {
        b.dead = true;
        cleared++;
      }
    }
    w.score += cleared * 20;
    for (const e of w.enemies) {
      if (e.dead) continue;
      e.hp -= 60;
      e.flash = 0.2;
      if (e.hp <= 0) killEnemy(e);
    }
    if (w.boss && w.boss.hp > 0) {
      w.boss.hp -= 170;
      w.boss.flash = 0.2;
      if (w.boss.hp <= 0) killBoss();
    }
  }

  // ---------------- 生命周期 ----------------
  w.start = () => {
    w.state = 'play';
    w.t = 0;
    w.score = 0;
    w.graze = 0;
    w.bullets.length = 0;
    w.shots.length = 0;
    w.enemies.length = 0;
    w.items.length = 0;
    w.particles.length = 0;
    w.player = makePlayer();
    w.boss = null;
    w.bossSpawned = false;
    w.waveIdx = 0;
    w.waveT = 0;
    w.spawnT = 0.6;
    w.clearT = 0;
    w.flash = 0.3;
    w.shake = 0;
    w.stats = { kills: 0, bulletsSeen: 0, time: 0 };
    setMsg('STAGE 1', 2, '星 屑 迴 廊');
  };

  w.pause = () => {
    if (w.state === 'play') w.state = 'pause';
    else if (w.state === 'pause') w.state = 'play';
  };

  // ---------------- 每帧 ----------------
  w.step = (dt, input) => {
    w.t += dt;
    w.flash = Math.max(0, w.flash - dt * 2.2);
    w.shake = Math.max(0, w.shake - dt * 26);
    if (w.msg) {
      w.msg.t -= dt;
      if (w.msg.t <= 0) w.msg = null;
    }
    updateParticles(dt);

    if (w.state !== 'play') {
      if (w.state === 'clear') w.clearT += dt;
      return;
    }

    w.stats.time += dt;
    const p = w.player;

    // ---- 移动：触摸是相对拖拽，键盘是八向 ----
    if (input.pointer) {
      p.x = clamp(input.pointer.x, 10, W - 10);
      p.y = clamp(input.pointer.y, 44, H - 12);
    } else {
      let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (dx && dy) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
      }
      const sp = input.focus ? FOCUS_SPEED : PLAYER_SPEED;
      p.x = clamp(p.x + dx * sp * dt, 10, W - 10);
      p.y = clamp(p.y + dy * sp * dt, 44, H - 12);
    }
    p.focus = !!input.focus;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hitFlash > 0) p.hitFlash -= dt;

    if (input.bomb) {
      useBomb();
      input.bomb = false;
    }

    // ---- 射击 ----
    p.fireCd -= dt;
    if ((input.fire || input.pointer) && p.fireCd <= 0) {
      p.fireCd = SHOT_RATE;
      const shots = Math.min(5, 1 + p.power);
      const spread = p.focus ? 0.022 : 0.075;
      for (let i = 0; i < shots; i++) {
        const off = i - (shots - 1) / 2;
        spawnShot(p.x + off * 6, p.y - 12, -Math.PI / 2 + off * spread);
      }
      w.sfx('shot');
    }

    // ---- 弹幕推进 ----
    for (const b of w.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.spinRate) b.spin += b.spinRate * dt;
      if (b.x < -60 || b.x > W + 60 || b.y < -90 || b.y > H + 90) b.dead = true;
    }

    // ---- 自机判定 + 擦弹 ----
    if (p.invuln <= 0) {
      const hr = HIT_R;
      for (const b of w.bullets) {
        if (b.dead) continue;
        const d2 = dist2(b.x, b.y, p.x, p.y);
        const hitR = b.r + hr;
        if (d2 < hitR * hitR) {
          playerHit();
          break;
        }
      }
    }
    for (const b of w.bullets) {
      if (b.dead || b.grazed) continue;
      const gr = b.r + GRAZE_R;
      if (dist2(b.x, b.y, p.x, p.y) < gr * gr) {
        b.grazed = true;
        w.graze++;
        w.score += 30;
        if (w.graze % 7 === 0) w.sfx('graze');
      }
    }

    // ---- 自机弹 ----
    for (const s of w.shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y < -20 || s.x < -20 || s.x > W + 20) s.dead = true;
    }

    // ---- 命中判定 ----
    for (const s of w.shots) {
      if (s.dead) continue;
      for (const e of w.enemies) {
        if (e.dead) continue;
        const rr = e.r + s.r;
        if (dist2(s.x, s.y, e.x, e.y) < rr * rr) {
          e.hp -= s.dmg;
          e.flash = 0.12;
          s.dead = true;
          if (e.hp <= 0) killEnemy(e);
          break;
        }
      }
      if (s.dead) continue;
      const b = w.boss;
      if (b && b.hp > 0) {
        const rr = b.r + s.r;
        if (dist2(s.x, s.y, b.x, b.y) < rr * rr) {
          b.hp -= s.dmg;
          b.flash = 0.1;
          s.dead = true;
          if (b.hp <= 0) killBoss();
        }
      }
    }

    // ---- 回收 ----
    recycle(w.bullets, w.bulletPool);
    recycle(w.shots, w.shotPool);
    compact(w.enemies);

    // ---- 敌机 ----
    for (const e of w.enemies) {
      if (e.dead) continue;
      e.t += dt;
      e.y += e.vy * dt;
      e.x = e.baseX + Math.sin(e.t * e.swayF + e.phase) * e.amp;
      if (e.flash > 0) e.flash -= dt;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 0 && e.y < H - 120) {
        e.fireT = e.rate * rand(0.85, 1.2);
        const fn = PATTERNS[e.pattern];
        if (fn) fn(w, e);
        w.sfx('enemyshot');
      }
      if (e.y > H + 70) e.dead = true;
    }

    // ---- BOSS ----
    if (w.boss) {
      const b = w.boss;
      b.t += dt;
      b.entering = Math.max(0, b.entering - dt * 0.6);
      const targetY = 150;
      b.y += (targetY - b.y) * Math.min(1, dt * 2.2);
      b.x = W / 2 + Math.sin(b.t * 0.55) * 118;
      if (b.flash > 0) b.flash -= dt;
      if (b.hp > 0 && b.entering <= 0) {
        const frac = b.hp / b.maxHp;
        const phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
        if (phase !== b.phase) {
          b.phase = phase;
          w.flash = 0.55;
          w.shake = 10;
          b.fireT = 1.2;
          w.sfx('phase');
          burst(b.x, b.y, 40, COLORS.violet, 320);
        }
        b.fireT -= dt;
        if (b.fireT <= 0) {
          b.fireT = phase === 3 ? 0.6 : phase === 2 ? 0.68 : 0.76;
          const fn = BOSS['phase' + phase];
          if (fn) fn(w, b);
          w.sfx('enemyshot');
        }
      }
    }

    // ---- 道具 ----
    const magnet = 88;
    for (const it of w.items) {
      it.t += dt;
      const d = Math.sqrt(dist2(it.x, it.y, p.x, p.y));
      if (d < magnet) {
        const k = 1 - d / magnet;
        it.x += (p.x - it.x) * k * dt * 6;
        it.y += (p.y - it.y) * k * dt * 6;
      } else {
        it.y += it.vy * dt;
      }
      if (d < 18) {
        it.dead = true;
        if (it.type === 'power') {
          if (p.power < 4) p.power++;
          w.score += 100;
          w.sfx('item');
        } else {
          w.score += 500;
          w.sfx('item');
        }
      }
      if (it.y > H + 40) it.dead = true;
    }
    compact(w.items);

    // ---- 关卡导演 ----
    if (!w.bossSpawned) {
      const wave = WAVES[w.waveIdx];
      if (wave) {
        w.waveT += dt;
        w.spawnT -= dt;
        if (w.spawnT <= 0) {
          w.spawnT = wave.every;
          spawnWaveEnemy(wave);
        }
        if (w.waveT >= wave.dur) {
          w.waveIdx++;
          w.waveT = 0;
          w.spawnT = 0.35;
          if (WAVES[w.waveIdx]) setMsg(WAVES[w.waveIdx].name, 1.5);
          else spawnBoss();
        }
      } else {
        spawnBoss();
      }
    }
  };

  function updateParticles(dt) {
    for (const q of w.particles) {
      q.life -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 1 - Math.min(1, dt * 3.2);
      q.vy *= 1 - Math.min(1, dt * 3.2);
    }
    recycle(w.particles, null, (q) => q.life <= 0);
  }

  return w;
}

function compact(arr) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) {
    if (!arr[i].dead) arr[j++] = arr[i];
  }
  arr.length = j;
}

function recycle(arr, pool, extra) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) {
    const o = arr[i];
    const dead = extra ? extra(o) : o.dead;
    if (!dead) arr[j++] = o;
    else if (pool) {
      o.dead = false;
      pool.push(o);
    }
  }
  arr.length = j;
}

export const STAGE_INFO = { waves: WAVES, bossHp: BOSS_HP };
