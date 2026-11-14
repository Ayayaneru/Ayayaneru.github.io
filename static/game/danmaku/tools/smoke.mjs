// 冒烟测试：在 Node 里空跑整局，确认逻辑不会炸、能打到 BOSS 和结算。
// 不测渲染（没有 canvas），但把「每一帧都在算的东西」全跑一遍。
import assert from 'node:assert/strict';
import { createWorld } from '../src/game.js';

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  fire: true,
  focus: false,
  bomb: false,
  pointer: null,
};

function run({ god = false, maxT = 150, dodge = false } = {}) {
  let savedHi = 0;
  const w = createWorld({ hi: 1000, onHi: (h) => (savedHi = h) });
  w.start();
  const dt = 1 / 60;
  let maxBullets = 0;
  let sawBoss = false;
  let sawClear = false;
  let bombed = false;

  for (let i = 0; i < maxT * 60; i++) {
    if (god && w.player) w.player.lives = 3;
    // 有 BOSS 时贴着自己的位置对准它打，测试才能跑完
    if (god && w.boss) {
      input.pointer = { x: w.boss.x, y: Math.min(600, w.boss.y + 380) };
    } else if (!dodge) {
      input.pointer = null;
    }
    if (w.player) {
      // 简单躲弹：找最近的子弹，往垂直方向挪一点
      if (dodge) {
        let best = null;
        let bd = 1e9;
        for (const b of w.bullets) {
          const d = (b.x - w.player.x) ** 2 + (b.y - w.player.y) ** 2;
          if (d < bd) {
            bd = d;
            best = b;
          }
        }
        if (best && bd < 90 * 90) {
          const dx = w.player.x - best.x;
          input.left = dx < 0;
          input.right = dx > 0;
          input.up = true;
        } else {
          input.left = input.right = false;
          input.up = false;
          w.player.x += (240 - w.player.x) * 0.03;
        }
      }
      assert.ok(Number.isFinite(w.player.x) && Number.isFinite(w.player.y), 'player pos NaN');
    }

    if (!bombed && i === 1800) {
      input.bomb = true;
      bombed = true;
    }

    w.step(dt, input);

    for (const b of w.bullets) {
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y), 'bullet pos NaN');
    }
    maxBullets = Math.max(maxBullets, w.bullets.length);
    if (w.boss) sawBoss = true;
    if (w.state === 'clear') {
      sawClear = true;
      break;
    }
    if (w.state === 'over') break;
  }

  return { w, savedHi, maxBullets, sawBoss, sawClear };
}

// 1) 无敌模式：应该能一路打到 BOSS 并通关
const a = run({ god: true, maxT: 160 });
console.log(
  `[god] state=${a.w.state} wave=${a.w.waveIdx} score=${Math.round(a.w.score)} ` +
    `maxBullets=${a.maxBullets} kills=${a.w.stats.kills} graze=${a.w.graze} t=${a.w.stats.time.toFixed(1)}s`
);
assert.equal(a.w.state, 'clear', '无敌模式没通关');
assert.ok(a.sawBoss, '没刷出 BOSS');
assert.ok(a.w.stats.kills > 10, '敌机没被打死');
assert.ok(a.maxBullets > 100, '弹幕太稀');
assert.ok(a.w.graze > 20, '没触发擦弹');
assert.ok(a.w.score > 10000, '分数太低');

// 2) 站着不动：应该会被打死，进入结算并保存最高分
const b = run({ god: false, maxT: 120 });
console.log(`[idle] state=${b.w.state} score=${Math.round(b.w.score)} lives=${b.w.player.lives}`);
assert.equal(b.w.state, 'over', '站桩居然没死');
assert.ok(b.savedHi >= 1000, '最高分没保存');

// 3) 简单躲避：应该比站桩活得久
const c = run({ god: true, maxT: 40, dodge: true });
console.log(`[dodge] 40s 后 state=${c.w.state} wave=${c.w.waveIdx}`);
assert.equal(c.w.state, 'play', '躲避模式下 40 秒内不该结束');

console.log('\n✅ 全部通过');
