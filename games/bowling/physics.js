/* 保齡球物理。單位：公尺、公斤、秒。x 往右、y 往上、-z 往球瓶。
   球瓶是一串沿中軸排列的球體，加上瓶底一圈接觸點；用循序衝量法解碰撞。 */
(function (root) {
  const LANE = {
    W: 1.0541, L: 18.288, GUT: 0.235, GUT_Y: -0.1,
    DECK_END: -19.26, BACK: -20.15, WALL: 0.79, PIT_Y: -0.55,
    OIL_END: -11.5
  };
  const BALL = { R: 0.108, M: 6.4 };
  const PIN = {
    H: 0.381, M: 1.55, COM: 0.147, BASE: 0.0286,
    IT: 0.0145, IA: 0.0019,
    // [離瓶底高度, 半徑]
    S: [[0.05, 0.047], [0.085, 0.0565], [0.115, 0.0605], [0.15, 0.055],
        [0.19, 0.045], [0.235, 0.03], [0.285, 0.0255], [0.345, 0.0325]]
  };
  const RING = [];
  for (let i = 0; i < 8; i++) RING.push([Math.cos(i * Math.PI / 4) * PIN.BASE, Math.sin(i * Math.PI / 4) * PIN.BASE]);

  // 1 號瓶在最前面，往後依序 2-3、4-5-6、7-8-9-10
  const SPOTS = [];
  for (let r = 0; r < 4; r++)
    for (let i = 0; i <= r; i++)
      SPOTS.push([(i - r / 2) * 0.3048, -LANE.L - r * 0.26396]);

  const half = LANE.W / 2;
  function floorY(x, z) {
    if (z < LANE.DECK_END) return LANE.PIT_Y;
    return Math.abs(x) <= half ? 0 : LANE.GUT_Y;
  }

  function body(m, it, ia) {
    return { px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0,
      qx: 0, qy: 0, qz: 0, qw: 1, ax: 0, ay: 1, az: 0,
      im: 1 / m, it: 1 / it, ia: 1 / ia, awake: false, dead: false, calm: 0 };
  }
  function axis(b) { // 本體 y 軸在世界座標的方向
    b.ax = 2 * (b.qx * b.qy - b.qw * b.qz);
    b.ay = 1 - 2 * (b.qx * b.qx + b.qz * b.qz);
    b.az = 2 * (b.qy * b.qz + b.qw * b.qx);
  }
  function rot(b, x, y, z) {
    const { qx, qy, qz, qw } = b;
    const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
    return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
  }
  function impulse(b, jx, jy, jz, rx, ry, rz, s) {
    b.vx += s * jx * b.im; b.vy += s * jy * b.im; b.vz += s * jz * b.im;
    const tx = s * (ry * jz - rz * jy), ty = s * (rz * jx - rx * jz), tz = s * (rx * jy - ry * jx);
    const d = (b.ia - b.it) * (b.ax * tx + b.ay * ty + b.az * tz);
    b.wx += b.it * tx + d * b.ax; b.wy += b.it * ty + d * b.ay; b.wz += b.it * tz + d * b.az;
  }
  function invMass(b, rx, ry, rz, nx, ny, nz) {
    const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx;
    const a = b.ax * cx + b.ay * cy + b.az * cz;
    return b.im + b.it * (cx * cx + cy * cy + cz * cz) + (b.ia - b.it) * a * a;
  }

  class Sim {
    constructor() {
      this.ball = body(BALL.M, 0.4 * BALL.M * BALL.R ** 2, 0.4 * BALL.M * BALL.R ** 2);
      this.pins = SPOTS.map((s, i) => Object.assign(body(PIN.M, PIN.IT, PIN.IA), { id: i }));
      this.events = [];
      this.bumpers = false;
      this.rack();
    }
    /* 全部擺好；keep 是長度 10 的布林陣列，表示哪些瓶子還在場上 */
    rack(keep) {
      this.pins.forEach((p, i) => {
        const on = !keep || keep[i];
        const x = keep && on ? p.px : SPOTS[i][0], z = keep && on ? p.pz : SPOTS[i][1];
        Object.assign(p, { px: x, py: PIN.COM, pz: z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0,
          qx: 0, qy: 0, qz: 0, qw: 1, awake: false, dead: !on, calm: 0, up: on });
        axis(p);
      });
      this.phase = 'idle'; this.t = 0; this.hitT = 0; this.gutter = 0; this.acc = 0;
      const b = this.ball;
      Object.assign(b, { px: 0, py: BALL.R, pz: 0.3, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, awake: false, dead: true });
    }
    /* x 站位(公尺)、a 角度(弧度，正為右)、v 球速(m/s)、s 側旋(-1 左曲 … 1 右曲) */
    launch({ x, a, v, s }) {
      const b = this.ball;
      Object.assign(b, {
        px: x, py: BALL.R, pz: 0, vx: v * Math.sin(a), vy: 0, vz: -v * Math.cos(a),
        wx: -0.45 * v / BALL.R, wy: 0, wz: -s * 11, awake: true, dead: false
      });
      this.phase = 'roll'; this.t = 0; this.hitT = 0; this.gutter = 0; this.acc = 0; this.events.length = 0;
    }
    advance(dt) {
      if (this.phase === 'idle' || this.phase === 'done') return;
      this.acc += Math.min(dt, 0.05);
      const h = 1 / 480;
      while (this.acc >= h && this.phase !== 'done') { this.acc -= h; this.step(h); }
    }
    step(h) {
      const b = this.ball; this.t += h;
      if (!b.dead) this.gutterCheck(b, h);
      const near = b.dead || b.pz < -LANE.L + 0.6;
      const live = [];
      if (!b.dead) live.push(b);
      if (near) for (const p of this.pins) if (!p.dead && p.awake) live.push(p);
      for (const o of live) if (o !== b || !this.gutter) o.vy -= 9.81 * h;

      const C = this.C = [];
      if (!b.dead && !this.gutter) this.ballFloor(b);
      if (near) this.pinContacts(b);
      this.solve(C, h);

      for (const o of live) this.integrate(o, h);
      if (near) for (const p of this.pins) if (p.awake && !p.dead) this.rest(p, h);

      if (!b.dead && b.pz < LANE.BACK + BALL.R) { b.dead = true; this.events.push({ k: 'pit' }); if (!this.hitT) this.hitT = this.t; }
      if (!b.dead && this.t > 14) { b.dead = true; if (!this.hitT) this.hitT = this.t; }
      if (this.hitT) {
        const e = this.t - this.hitT;
        // 還站著的在搖、或倒瓶還在檯面上滾，就再等一下
        const busy = !b.dead || this.pins.some(p => p.awake && !p.dead &&
          (!this.isDown(p) || (p.pz > LANE.DECK_END && Math.hypot(p.vx, p.vz) > 0.3)));
        if (e > 5 || (e > 1.3 && !busy)) this.finish();
      }
    }
    gutterCheck(b, h) {
      if (this.gutter) {
        const gx = this.gutter * (half + LANE.GUT / 2);
        b.vx = (gx - b.px) * 14; b.vy = (LANE.GUT_Y + BALL.R - 0.02 - b.py) * 12;
        b.vz = Math.min(b.vz * (1 - 0.12 * h), -3.2);
        b.wx = b.vz / BALL.R; b.wy = 0; b.wz *= 0.98;
        return;
      }
      const lim = this.bumpers ? half - BALL.R * 0.6 : half;
      if (Math.abs(b.px) > lim && b.pz > LANE.DECK_END) {
        const s = Math.sign(b.px);
        if (this.bumpers) {
          b.px = s * lim;
          if (b.vx * s > 0) { this.events.push({ k: 'bump', f: Math.abs(b.vx) }); b.vx *= -0.75; b.wz *= -0.4; }
        } else if (b.pz > -LANE.L + 0.25) { this.gutter = s; this.events.push({ k: 'gutter' }); }
      }
    }
    ballFloor(b) {
      const f = floorY(b.px, b.pz), pen = f + BALL.R - b.py;
      if (pen > -0.002 && pen < 0.09)
        this.add(b, null, 0, 1, 0, 0, -BALL.R, 0, 0, 0, 0, pen, 0, b.pz > LANE.OIL_END ? 0.045 : 0.21);
    }
    pinContacts(b) {
      const P = this.pins;
      for (let i = 0; i < 10; i++) {
        const p = P[i]; if (p.dead) continue;
        // 球對瓶
        if (!b.dead && !this.gutter) {
          const dx = p.px - b.px, dy = p.py - b.py, dz = p.pz - b.pz;
          if (dx * dx + dy * dy + dz * dz < 0.135) {
            let best = 0, bn;
            for (const [hh, r] of PIN.S) {
              const k = hh - PIN.COM, cx = p.px + p.ax * k, cy = p.py + p.ay * k, cz = p.pz + p.az * k;
              const ex = cx - b.px, ey = cy - b.py, ez = cz - b.pz, d = Math.hypot(ex, ey, ez), pen = r + BALL.R - d;
              if (pen > best && d > 1e-6) { best = pen; bn = [ex / d, ey / d, ez / d, cx, cy, cz, r]; }
            }
            if (bn) {
              const [nx, ny, nz, cx, cy, cz, r] = bn;
              const qx = cx - nx * r, qy = cy - ny * r, qz = cz - nz * r;
              this.wake(p);
              this.add(p, b, nx, ny, nz, qx - p.px, qy - p.py, qz - p.pz, qx - b.px, qy - b.py, qz - b.pz, best, 0.62, 0.12, 'ball');
              if (!this.hitT) { this.hitT = this.t; this.events.push({ k: 'first', v: Math.hypot(b.vx, b.vz) }); }
            }
          }
        }
        // 瓶對瓶
        for (let j = i + 1; j < 10; j++) {
          const q = P[j]; if (q.dead || (!p.awake && !q.awake)) continue;
          const dx = p.px - q.px, dy = p.py - q.py, dz = p.pz - q.pz;
          if (dx * dx + dy * dy + dz * dz > 0.24) continue;
          let best = 0, bn;
          for (const [h1, r1] of PIN.S) {
            const k = h1 - PIN.COM, ax = p.px + p.ax * k, ay = p.py + p.ay * k, az = p.pz + p.az * k;
            for (const [h2, r2] of PIN.S) {
              const m = h2 - PIN.COM, ex = ax - q.px - q.ax * m, ey = ay - q.py - q.ay * m, ez = az - q.pz - q.az * m;
              const rr = r1 + r2, d2 = ex * ex + ey * ey + ez * ez;
              if (d2 < rr * rr) {
                const d = Math.sqrt(d2), pen = rr - d;
                if (pen > best && d > 1e-6) { best = pen; bn = [ex / d, ey / d, ez / d, ax, ay, az, r1]; }
              }
            }
          }
          if (bn) {
            const [nx, ny, nz, cx, cy, cz, r] = bn;
            const qx = cx - nx * r, qy = cy - ny * r, qz = cz - nz * r;
            this.wake(p); this.wake(q);
            this.add(p, q, nx, ny, nz, qx - p.px, qy - p.py, qz - p.pz, qx - q.px, qy - q.py, qz - q.pz, best, 0.6, 0.16, 'pin');
          }
        }
        if (!p.awake) continue;
        // 瓶對地板、側板、後簾
        for (const [cx, cz] of RING) {
          const r = rot(p, cx, -PIN.COM, cz), y = p.py + r[1], f = floorY(p.px + r[0], p.pz + r[2]), pen = f - y;
          if (pen > 0 && pen < 0.05) this.add(p, null, 0, 1, 0, r[0], r[1], r[2], 0, 0, 0, pen, 0.25, 0.32);
        }
        for (const [hh, r] of PIN.S) {
          const k = hh - PIN.COM, rx = p.ax * k, ry = p.ay * k, rz = p.az * k;
          const x = p.px + rx, y = p.py + ry, z = p.pz + rz, f = floorY(x, z), pen = f + r - y;
          if (pen > 0) {
            if (pen < r + 0.02) this.add(p, null, 0, 1, 0, rx, ry - r, rz, 0, 0, 0, pen, 0.35, 0.3);
            else if (f === 0 && Math.abs(x) > half - 0.12) { const s = Math.sign(x); this.add(p, null, s, 0, 0, rx - s * r, ry, rz, 0, 0, 0, Math.min(r, half - Math.abs(x) + r), 0.2, 0.2); }
          }
          const wall = Math.abs(x) + r - LANE.WALL;
          if (wall > 0) { const s = -Math.sign(x); this.add(p, null, s, 0, 0, rx - s * r, ry, rz, 0, 0, 0, wall, 0.55, 0.2); }
          const back = LANE.BACK - (z - r);
          if (back > 0) this.add(p, null, 0, 0, 1, rx, ry, rz - r, 0, 0, 0, back, 0.05, 0.4);
        }
      }
    }
    wake(p) { if (!p.awake) { p.awake = true; p.calm = 0; } }
    add(A, B, nx, ny, nz, rax, ray, raz, rbx, rby, rbz, pen, e, mu, k) {
      const c = { A, B, nx, ny, nz, rax, ray, raz, rbx, rby, rbz, pen, mu, k, j: 0, tx: 0, ty: 0, tz: 0, target: 0 };
      const v = this.rel(c), vn = v[0] * nx + v[1] * ny + v[2] * nz;
      if (vn < -0.35) c.target = -e * vn;
      c.vn0 = vn;
      c.kn = invMass(A, rax, ray, raz, nx, ny, nz) + (B ? invMass(B, rbx, rby, rbz, nx, ny, nz) : 0);
      this.C.push(c);
    }
    rel(c) {
      const { A, B } = c;
      let x = A.vx + A.wy * c.raz - A.wz * c.ray, y = A.vy + A.wz * c.rax - A.wx * c.raz, z = A.vz + A.wx * c.ray - A.wy * c.rax;
      if (B) {
        x -= B.vx + B.wy * c.rbz - B.wz * c.rby; y -= B.vy + B.wz * c.rbx - B.wx * c.rbz; z -= B.vz + B.wx * c.rby - B.wy * c.rbx;
      }
      return [x, y, z];
    }
    solve(C, h) {
      for (const c of C) c.bias = Math.min(0.5, Math.max(0, c.pen - 0.0015) * 0.12 / h);
      for (let it = 0; it < 8; it++) for (const c of C) {
        const { A, B, nx, ny, nz } = c;
        let v = this.rel(c), vn = v[0] * nx + v[1] * ny + v[2] * nz;
        const old = c.j; c.j = Math.max(0, old + (Math.max(c.target, c.bias) - vn) / c.kn);
        const d = c.j - old;
        if (d) { impulse(A, nx, ny, nz, c.rax, c.ray, c.raz, d); if (B) impulse(B, nx, ny, nz, c.rbx, c.rby, c.rbz, -d); }
        if (!c.mu) continue;
        v = this.rel(c); vn = v[0] * nx + v[1] * ny + v[2] * nz;
        const ux = v[0] - vn * nx, uy = v[1] - vn * ny, uz = v[2] - vn * nz, u = Math.hypot(ux, uy, uz);
        if (u < 1e-5) continue;
        const tx = ux / u, ty = uy / u, tz = uz / u;
        const kt = invMass(A, c.rax, c.ray, c.raz, tx, ty, tz) + (B ? invMass(B, c.rbx, c.rby, c.rbz, tx, ty, tz) : 0);
        let gx = c.tx - tx * u / kt, gy = c.ty - ty * u / kt, gz = c.tz - tz * u / kt;
        const g = Math.hypot(gx, gy, gz), max = c.mu * c.j;
        if (g > max) { const s = max / (g || 1); gx *= s; gy *= s; gz *= s; }
        const dx = gx - c.tx, dy = gy - c.ty, dz = gz - c.tz; c.tx = gx; c.ty = gy; c.tz = gz;
        impulse(A, dx, dy, dz, c.rax, c.ray, c.raz, 1); if (B) impulse(B, dx, dy, dz, c.rbx, c.rby, c.rbz, -1);
      }
      for (const c of C) if (c.k && c.vn0 < -0.6) this.events.push({ k: c.k, f: -c.vn0, x: c.A.px });
    }
    integrate(o, h) {
      o.px += o.vx * h; o.py += o.vy * h; o.pz += o.vz * h;
      const { qx, qy, qz, qw, wx, wy, wz } = o, s = h / 2;
      let x = qx + s * (wx * qw + wy * qz - wz * qy), y = qy + s * (wy * qw + wz * qx - wx * qz),
        z = qz + s * (wz * qw + wx * qy - wy * qx), w = qw - s * (wx * qx + wy * qy + wz * qz);
      const n = 1 / Math.hypot(x, y, z, w);
      o.qx = x * n; o.qy = y * n; o.qz = z * n; o.qw = w * n;
      axis(o);
    }
    rest(p, h) {
      const damp = 1 - 0.35 * h; p.wx *= damp; p.wy *= 1 - 0.9 * h; p.wz *= damp;
      if (p.py < LANE.PIT_Y + 0.2) { p.vx *= 1 - 5 * h; p.vz *= 1 - 5 * h; p.wx *= 1 - 5 * h; p.wz *= 1 - 5 * h; }
      const slow = p.vx ** 2 + p.vy ** 2 + p.vz ** 2 < 0.0025 && p.wx ** 2 + p.wy ** 2 + p.wz ** 2 < 0.05;
      p.calm = slow ? p.calm + h : 0;
      if (p.calm > 0.35) { p.awake = false; p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; }
    }
    isDown(p) { return p.dead || p.ay < 0.85 || p.py < PIN.COM - 0.04 || p.pz < LANE.DECK_END || Math.abs(p.px) > half; }
    finish() {
      this.phase = 'done';
      this.standing = this.pins.map(p => p.up && !this.isDown(p));
      this.knocked = this.pins.filter((p, i) => p.up && !this.standing[i]).length;
      this.events.push({ k: 'done' });
    }
  }

  root.Physics = { LANE, BALL, PIN, SPOTS, Sim };
  if (typeof module !== 'undefined') module.exports = root.Physics;
})(typeof window !== 'undefined' ? window : globalThis);
