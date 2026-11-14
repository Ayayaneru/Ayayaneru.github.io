// 声音全部现场合成：Web Audio 振荡器 + 噪声，没有 wav/mp3 文件。
// 音效走 master，BGM 单独一条 bus，方便整体压低。

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 4 小节循环：Am - F - C - G
const CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
];
const ARP = [0, 1, 2, 1, 2, 1, 0, 2, 0, 1, 2, 1, 2, 0, 1, 2];
const BPM = 138;
const STEP_T = 60 / BPM / 4;

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let noiseBuf = null;
  let muted = false;
  let musicTimer = null;
  let stepIdx = 0;
  let nextTime = 0;
  const lastPlay = new Map();

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.5;
      musicBus.connect(master);
      // 复用的白噪声缓冲
      const len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone({ type = 'square', f0 = 440, f1 = f0, dur = 0.1, vol = 0.12, when = 0, bus = null, attack = 0.004 }) {
    if (!ctx || muted) return;
    const t = when > 0 ? when : ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(bus || master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise({ dur = 0.3, vol = 0.2, f0 = 2400, f1 = 160, when = 0, bus = null }) {
    if (!ctx || muted || !noiseBuf) return;
    const t = when > 0 ? when : ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(bus || master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  const SFX = {
    shot: () => tone({ type: 'square', f0: 1600, f1: 980, dur: 0.045, vol: 0.022 }),
    enemyshot: () => tone({ type: 'sawtooth', f0: 320, f1: 210, dur: 0.06, vol: 0.016 }),
    hit: () => tone({ type: 'square', f0: 700, f1: 500, dur: 0.04, vol: 0.03 }),
    explode: () => {
      noise({ dur: 0.26, vol: 0.14, f0: 2600, f1: 200 });
      tone({ type: 'triangle', f0: 180, f1: 60, dur: 0.22, vol: 0.08 });
    },
    graze: () => tone({ type: 'sine', f0: 2400, f1: 1800, dur: 0.06, vol: 0.045 }),
    item: () => {
      tone({ type: 'sine', f0: 1040, f1: 1040, dur: 0.05, vol: 0.05 });
      tone({ type: 'sine', f0: 1560, f1: 1560, dur: 0.07, vol: 0.04, when: ctx ? ctx.currentTime + 0.05 : 0 });
    },
    death: () => {
      noise({ dur: 0.4, vol: 0.2, f0: 1800, f1: 90 });
      tone({ type: 'sawtooth', f0: 420, f1: 55, dur: 0.5, vol: 0.12 });
    },
    bomb: () => {
      noise({ dur: 0.7, vol: 0.22, f0: 5200, f1: 120 });
      tone({ type: 'sine', f0: 220, f1: 40, dur: 0.7, vol: 0.16 });
    },
    warning: () => {
      tone({ type: 'square', f0: 300, f1: 300, dur: 0.14, vol: 0.07 });
      tone({ type: 'square', f0: 450, f1: 450, dur: 0.14, vol: 0.07, when: ctx ? ctx.currentTime + 0.18 : 0 });
    },
    phase: () => {
      noise({ dur: 0.5, vol: 0.14, f0: 4000, f1: 300 });
      tone({ type: 'triangle', f0: 880, f1: 220, dur: 0.45, vol: 0.09 });
    },
    bossdown: () => {
      noise({ dur: 1.1, vol: 0.24, f0: 6000, f1: 60 });
      [0, 4, 7, 12].forEach((n, i) =>
        tone({ type: 'triangle', f0: midi(69 + n), dur: 0.5, vol: 0.08, when: ctx ? ctx.currentTime + i * 0.09 : 0 })
      );
    },
    gameover: () => {
      [0, -3, -7, -12].forEach((n, i) =>
        tone({ type: 'triangle', f0: midi(69 + n), dur: 0.4, vol: 0.09, when: ctx ? ctx.currentTime + i * 0.14 : 0 })
      );
    },
  };

  const THROTTLE = { shot: 0.05, enemyshot: 0.1, graze: 0.07, item: 0.05, hit: 0.05 };

  function play(name) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const gap = THROTTLE[name] || 0;
    if (gap && now - (lastPlay.get(name) ?? -9) < gap) return;
    lastPlay.set(name, now);
    const fn = SFX[name];
    if (fn) fn();
  }

  function scheduleStep(i, when) {
    const bar = Math.floor(i / 16) % 4;
    const chord = CHORDS[bar];
    const k = ARP[i % 16];
    tone({
      type: 'triangle',
      f0: midi(chord[k] + 12),
      dur: STEP_T * 1.5,
      vol: 0.05,
      when,
      bus: musicBus,
    });
    if (i % 16 === 0) {
      tone({ type: 'sine', f0: midi(chord[0] - 12), dur: STEP_T * 10, vol: 0.11, when, bus: musicBus });
      tone({ type: 'triangle', f0: midi(chord[0] - 5), dur: STEP_T * 6, vol: 0.05, when, bus: musicBus });
    }
    if (i % 8 === 4) noise({ dur: 0.05, vol: 0.03, f0: 8000, f1: 5000, when, bus: musicBus });
  }

  function tickMusic() {
    if (!ctx || muted) return;
    while (nextTime < ctx.currentTime + 0.3) {
      scheduleStep(stepIdx, nextTime);
      stepIdx++;
      nextTime += STEP_T;
    }
  }

  function startMusic() {
    if (!ensure() || muted || musicTimer) return;
    nextTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(tickMusic, 60);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setMuted(v) {
    muted = !!v;
    if (muted) stopMusic();
    else if (ctx) startMusic();
  }

  return {
    ensure,
    play,
    startMusic,
    stopMusic,
    toggleMute: () => {
      setMuted(!muted);
      return muted;
    },
    isMuted: () => muted,
  };
}
