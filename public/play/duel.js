// Browser combat rules. AIR time and the simulation both run at 60 Hz.
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const moves = [200, 210, 220, 230, 1000, 3000];
const combo = (id) => id === 1000 || id === 3100;
const loose = (id) => [0, 11, 20, 21, 130].includes(id);
function pose(p) {
  const frames = p.a[p.action].frames;
  return frames[
    loose(p.action) && p.action !== 130 && p.action !== 11
      ? p.t % frames.length
      : Math.min(p.t, frames.length - 1)
  ];
}
function enter(p, action) {
  p.action = action;
  p.t = 0;
  p.landed = 0;
  p.last = -1;
}
function body(def, i) {
  return {
    def,
    a: def.a,
    side: i,
    face: i ? -1 : 1,
    x: i ? 925 : 355,
    y: 0,
    vy: 0,
    vx: 0,
    scale: def.scale,
    life: 1000,
    trail: 1000,
    power: 0,
    boost: 0,
    action: 0,
    t: 0,
    stun: 0,
    locked: false,
    flash: 0,
    guard: 0,
    landed: 0,
    last: -1,
    buffer: 0,
    queued: -1,
    hits: 0,
    display: 0,
    aiTicks: 0,
    dir: 0,
  };
}
function overlap(p, q) {
  const f = pose(p);
  if (!f.box) return false;
  const [l, t, r, b] = f.box;
  return pose(q).hurt.some(([a, c, d, e]) => {
    const dist = Math.abs(q.x - p.x);
    return (
      dist <= r * p.scale + d * q.scale &&
      dist >= l * p.scale + a * q.scale &&
      p.y + t * p.scale <= q.y + e * q.scale &&
      p.y + b * p.scale >= q.y + c * q.scale
    );
  });
}
function cpu(p, q, rand = Math.random) {
  const gap = Math.abs(p.x - q.x),
    forward = p.face,
    threat = q.a[q.action].hits.length && q.landed === 0;
  let button = -1;
  if (--p.aiTicks <= 0) {
    p.aiTicks = 6 + Math.floor(rand() * 11);
    p.dir = 0;
    if (threat && gap < 330 && rand() < 0.56) {
      if (p.def.counter && rand() < 0.68) button = 4;
      else p.dir = -forward;
    } else if (p.power === 3000 && !p.boost && gap > 210) button = 5;
    else if (gap > 310) {
      if (gap < 490 && rand() < 0.4) button = 3;
      else p.dir = forward;
    } else if (gap < 245 && rand() < 0.17) p.dir = -forward;
    else if (!p.def.counter && (p.boost || rand() < 0.28)) button = 4;
    else if (p.def.counter && rand() < (p.boost ? 0.55 : 0.15)) button = 4;
    else button = gap > 226 ? 3 : Math.floor(rand() * 3);
  }
  return { dir: p.dir, button };
}
class Duel {
  constructor(pair, emit = () => {}) {
    this.players = pair.map(body);
    this.emit = emit;
    this.time = 99 * 60;
    this.freeze = 0;
    this.done = false;
  }
  other(p) {
    return this.players[1 - p.side];
  }
  move(p, input) {
    const q = this.other(p),
      id = p.action,
      m = p.a[id],
      dir = input.dir || 0,
      rel = dir * p.face;
    p.flash = Math.max(0, p.flash - 1);
    if (p.display > 0 && !--p.display) p.hits = 0;
    if (p.guard) p.guard--;
    if (p.boost && id !== 3000) p.boost--;
    if (input.button >= 0) {
      p.buffer = 7;
      p.queued = input.button;
    } else if (p.buffer) p.buffer--;
    if (p.locked) return;
    if (p.stun > 0) {
      p.x += p.vx;
      p.vx *= 0.88;
      if (id === 5050) {
        p.y = Math.min(0, p.y + p.vy);
        p.vy += 1.5;
        if (p.y === 0 && p.vy > 0) {
          enter(p, 5110);
          p.stun = 26;
        }
      } else if (id === 5110 && p.stun === 17) enter(p, 5120);
      if (!--p.stun) {
        p.vx = p.vy = p.y = 0;
        enter(p, 0);
      }
      return;
    }
    if (id === 41 || id === 44) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 1.17;
      if (p.y >= 0) {
        p.vx = p.vy = p.y = 0;
        enter(p, 0);
      } else if (p.vy >= 0 && id === 41) enter(p, 44);
      return;
    }
    if (loose(id)) {
      if (p.buffer) {
        const button = p.queued;
        p.buffer = 0;
        if (button === 5 && (p.power < 3000 || p.boost)) {
          this.emit('empty', p);
        } else {
          const next = button === 4 ? (p.def.counter ? 900 : p.boost ? 3100 : 1000) : moves[button];
          if (next === 3100) p.boost = 0;
          if (next === 3000) p.power = 0;
          enter(p, next);
          this.emit('move', p);
          return;
        }
      }
      if (input.up) {
        enter(p, 41);
        p.vy = -21.2;
        p.vx = dir * 8;
        return;
      }
      const next = input.down
        ? 11
        : rel < 0 && q.a[q.action].hits.length && Math.abs(p.x - q.x) < 360
          ? 130
          : rel > 0
            ? 20
            : rel < 0
              ? 21
              : 0;
      if (id !== next) enter(p, next);
      if (next === 20 || next === 21) p.x += dir * (rel > 0 ? 8.4 : 7);
      return;
    }
    if (id === 3000 && p.t === 18) {
      p.boost = 360;
      p.life = Math.min(1000, p.life + p.def.heal);
      this.emit('powered', p);
    }
    if (id === 900 && p.t >= 30) {
      enter(p, 0);
      return;
    }
    if (m.hits.length) {
      const first = m.hits[0][0];
      if (m.vel && p.t < first && Math.abs(q.x - p.x) > m.vel[0] * 4) p.x += p.face * m.vel[1] * 4;
      if (combo(id) && !p.landed && p.t >= first + 6) {
        enter(p, 0);
        return;
      }
      if (combo(id) && p.landed && q.locked) {
        if (m.bind) {
          const [a, b] = m.bind;
          q.y = -140 * clamp(Math.min((p.t - a) / 7, (b - p.t) / 11), 0, 1);
        }
        q.x = p.x + p.face * 199;
      }
    }
    if (p.t >= m.frames.length) {
      if (q.locked) {
        q.locked = false;
        q.y = 0;
        q.stun = 5;
      }
      enter(p, 0);
    }
  }
  damage(p, q, hit) {
    const [t, damage] = hit,
      id = p.action,
      chain = combo(id),
      final = t === p.a[id].hits.at(-1)[0];
    const blocked = q.action === 130;
    p.last = t;
    if (blocked) {
      q.guard = 10;
      q.stun = 9;
      q.vx = p.face * 6;
      q.power += 110;
      p.power += 100;
    } else {
      q.life = Math.max(0, q.life - damage);
      p.landed++;
      p.hits = chain ? p.landed : 1;
      p.display = 65;
      p.power += chain ? 86 : 370;
      q.power += chain ? 120 : 390;
      if (chain) q.power -= p.def.drain;
      q.flash = 5;
      q.stun = final ? 14 : 38;
      q.vx = final ? p.face * (chain ? 12 : 9) : 0;
      q.locked = chain && !final;
      if (final && (chain || q.y < 0)) {
        q.vy = -15;
        q.stun = 68;
        enter(q, 5050);
      } else enter(q, 5000);
    }
    for (const f of [p, q]) f.power = clamp(f.power, 0, 3000);
    this.freeze = blocked ? 4 : final ? 7 : 3;
    this.emit(blocked ? 'block' : 'hit', p, q, final);
  }
  tick(inputs) {
    if (this.done) return;
    if (this.freeze > 0) {
      this.freeze--;
      inputs.forEach((input, i) => {
        if (input.button >= 0) {
          this.players[i].queued = input.button;
          this.players[i].buffer = 7;
        }
      });
      return;
    }
    this.time--;
    const [l, r] = this.players;
    for (const p of this.players) {
      p.t++;
      p.trail = Math.max(p.life, p.trail - 3);
      this.move(p, inputs[p.side] || {});
    }
    if (r.x - l.x < 155) {
      const mid = clamp((l.x + r.x) / 2, 173, 1107);
      l.x = mid - 77.5;
      r.x = mid + 77.5;
    }
    l.x = clamp(l.x, 95, 1030);
    r.x = clamp(r.x, 250, 1185);
    const incoming = [];
    for (const p of this.players) {
      const q = this.other(p),
        m = p.a[p.action];
      if (!m.hits.length || p.stun || p.locked) continue;
      const hit = m.hits.find(([t]) => p.t >= t && p.t < t + 3 && p.last !== t);
      if (!hit) continue;
      if (!q.locked && !overlap(p, q)) continue;
      if (q.action === 900 && q.t >= 2 && q.t < 26) {
        enter(q, q.boost ? 3100 : 1000);
        q.boost = 0;
        enter(p, 5000);
        p.stun = 23;
        p.vx = 0;
        this.freeze = 5;
        this.emit('counter', q, p);
        continue;
      }
      if (q.action === 3000 && q.t >= 10 && q.t < 36) continue;
      incoming.push([p, q, hit]);
    }
    // Simultaneous strikes trade. Neither fighter acquires a combo lock.
    if (incoming.length === 2) {
      for (const [p, q, hit] of incoming) {
        q.life = Math.max(0, q.life - hit[1]);
        q.power = Math.min(3000, q.power + 370);
        q.vx = p.face * 9;
        q.stun = 16;
        q.flash = 5;
        enter(q, 5000);
        this.emit('hit', p, q, true);
      }
      this.freeze = 7;
    } else if (incoming.length) this.damage(...incoming[0]);
    if (!l.life || !r.life || !this.time) {
      this.done = true;
      this.winner = l.life === r.life ? -1 : l.life > r.life ? 0 : 1;
      this.emit('over', this.winner);
    }
  }
}
if (typeof module !== 'undefined') module.exports = { Duel, cpu, enter, pose };
