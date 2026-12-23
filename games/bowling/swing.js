/* 把手機的方向感應資料變成一次出球。
   假設：手機像手把一樣握著，頂端朝外；手臂垂下時手機頂端指向地面。
   只用 deviceorientation 算角速度（各瀏覽器的 rotationRate 軸向定義不一致），
   devicemotion 只拿總角速度大小來補足快速揮動的峰值。 */
(function (root) {
  const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const { mul, inv, fromEuler, tip } = Rot;

  class Swing {
    constructor() { this.gain = 1; this.auto = false; this.armed = false; this.buf = []; this.phi = 0; this.onAuto = null; }
    press() {
      this.armed = true; this.buf = []; this.fwd = null; this.pk = 0; this.mot = [];
      if (this.q) { const u = tip(this.q), h = Math.hypot(u[0], u[1]); if (h > 0.5) this.fwd = [u[0] / h, u[1] / h]; }
    }
    motion(t, mag) { if (this.armed) { this.mot.push([t, mag]); if (this.mot.length > 90) this.mot.shift(); } }
    orient(t, al, be, ga) {
      const q = fromEuler(al, be, ga), p = this.q, dt = (t - this.t) / 1000;
      this.q = q; this.t = t;
      const u = tip(q), h = Math.hypot(u[0], u[1]);
      // 手臂角度：0 垂下、正為往前、負為往後
      if (this.armed && !this.fwd && h > 0.35) this.fwd = [-u[0] / h, -u[1] / h]; // 從垂下開始，先動的方向視為後擺
      const side = this.fwd ? Math.sign(u[0] * this.fwd[0] + u[1] * this.fwd[1]) || 1 : 1;
      this.phi = side * Math.acos(clamp(-u[2], -1, 1)) / D;
      if (!p || !(dt > 0.002 && dt < 0.2)) return;
      const d = mul(inv(p), q), g = mul(q, inv(p)), s = d[3] < 0 ? -1 : 1, k = 2 * s / dt / D;
      const perp = Math.hypot(d[0], d[2]) * k * s, axial = d[1] * k, yaw = g[2] * k;
      const pu = tip(p), dir = this.fwd ? ((u[0] - pu[0]) * this.fwd[0] + (u[1] - pu[1]) * this.fwd[1]) : 0;
      if (!this.armed) return;
      this.buf.push({ t, dt, perp: Math.abs(perp), axial, yaw, dir, phi: this.phi });
      if (this.buf.length > 90) this.buf.shift();
      if (this.auto) {
        const w = this.smooth();
        // 往前揮、已過最低點附近、速度開始掉下來，就是出手
        if (dir > 0 && this.phi > -35) this.pk = Math.max(this.pk, w); else if (dir < 0) this.pk = 0;
        if (this.pk * this.gain > 200 && w < this.pk * 0.82) { const o = this.release(t); if (o && !o.weak && this.onAuto) this.onAuto(o); }
      }
    }
    smooth() { const b = this.buf.slice(-3); return b.reduce((s, x) => s + x.perp, 0) / (b.length || 1); }
    release(t) {
      if (!this.armed) return null;
      this.armed = false;
      const B = this.buf, last = B[B.length - 1]; if (!last) return { weak: true, none: true };
      t = Math.max(t || 0, last.t);
      const win = B.filter(b => t - b.t < 320); if (win.length < 2) return { weak: true };
      let pk = 0;
      win.forEach((b, i) => { const n = win[i + 1] || b; pk = Math.max(pk, (b.perp + n.perp) / 2); });
      let tw = 0, yaw = 0, wt = 0;
      for (const b of win) if (t - b.t < 260) { tw += b.axial * b.dt; yaw += b.yaw * b.dt; wt += b.perp * b.dt; }
      const m = Math.max(0, ...this.mot.filter(b => t - b[0] < 320).map(b => b[1]));
      const ax = Math.max(...win.map(b => Math.abs(b.axial)));
      const mp = Math.sqrt(Math.max(0, m * m - ax * ax)); if (mp > pk && mp < pk * 1.8) pk = mp;
      const w = pk * this.gain;
      if (w < 130) return { weak: true, w };
      const now = this.phi, early = !this.auto && now < -30, late = !this.auto && now > 75;
      let v = 4.8 + 6.2 * Math.pow(clamp((w - 130) / 620, 0, 1), 0.85); if (early || late) v *= 0.92;
      const dz = (x, d, f) => Math.sign(x) * clamp((Math.abs(x) - d) / (f - d), 0, 1);
      return {
        v, s: dz(tw, 14, 75),                               // 手腕向右轉為正，球往右彎
        a: -dz(yaw / (wt || 1), 0.16, 0.75) * 1.5 * D,       // 手臂橫甩會讓球偏掉
        m: early ? '太早放' : late ? '太晚放' : '出手漂亮', w
      };
    }
  }
  root.Swing = Swing;
})(typeof window !== 'undefined' ? window : globalThis);
