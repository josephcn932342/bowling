/* 手機的動作感應：要權限、換算姿態、固定頻率送給大螢幕。遊戲用 Motion.on 聽原始資料。 */
const Rot = (() => {
  const D = Math.PI / 180;
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const inv = q => [-q[0], -q[1], -q[2], q[3]];
  const fromEuler = (al, be, ga) => mul(mul([0, 0, Math.sin(al * D / 2), Math.cos(al * D / 2)], [Math.sin(be * D / 2), 0, 0, Math.cos(be * D / 2)]), [0, Math.sin(ga * D / 2), 0, Math.cos(ga * D / 2)]);
  const tip = q => { const [x, y, z, w] = q; return [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)]; }; // 手機頂端在世界座標的方向，z 朝上
  return { mul, inv, fromEuler, tip };
})();
const Motion = (() => {
  let state = 'ask', q = null, yaw = 0, got = 0, sent = 0, on = false, waiting = false; // state：ask 還沒開、ok 正常、no 讀不到
  const turn = new Set(), shake = new Set(), change = new Set();
  const M = {
    extra: null, // 遊戲可以掛一個函式，回傳的東西會跟姿態一起送（放在 l）
    get state() { return state; }, get waiting() { return waiting; }, get q() { return q; },
    on(f) { turn.add(f); return () => turn.delete(f); },        // f(時間, alpha, beta, gamma)
    onShake(f) { shake.add(f); return () => shake.delete(f); }, // f(時間, 總角速度 度/秒, 加速度大小)
    onChange(f) { change.add(f); return () => change.delete(f); },
    async enable() { // 一定要從按鈕呼叫，iPhone 才會跳詢問
      const ask = [window.DeviceMotionEvent, window.DeviceOrientationEvent].filter(e => e && typeof e.requestPermission === 'function').map(e => e.requestPermission());
      try { if ((await Promise.all(ask)).some(v => v !== 'granted')) return set('no'); } catch {}
      listen();
    },
    auto() { const E = window.DeviceMotionEvent; if (E && typeof E.requestPermission !== 'function') listen(); }, // 不用問的瀏覽器直接開
    face(tipOnly) { // 把手機現在朝的方向當成大螢幕方向
      if (!q) return; const [x, y, z, w] = q, u = Rot.tip(q), k = tipOnly ? 0 : 1, fx = u[0] - 2 * (x * z + w * y) * k, fy = u[1] - 2 * (y * z - w * x) * k; if (Math.hypot(fx, fy) > 0.2) yaw = Math.atan2(-fx, fy);
    },
    pose() { return Rot.mul([-Math.SQRT1_2, 0, 0, Math.SQRT1_2], Rot.mul([0, 0, Math.sin(-yaw / 2), Math.cos(-yaw / 2)], q)).map(v => Math.round(v * 1000) / 1000); }
  };
  function set(s) { waiting = false; if (s !== state) { state = s; Net.say({ m: s }); } for (const f of change) f(s); }
  function listen() {
    if (!on) {
      on = true;
      addEventListener('deviceorientation', e => {
        if (e.alpha === null && e.beta === null) return; const t = e.timeStamp || performance.now(), a = e.alpha || 0, b = e.beta || 0, g = e.gamma || 0;
        q = Rot.fromEuler(a, b, g); if (++got === 12) M.face(); if (state !== 'ok') set('ok'); // 剛開啟時，先假設正對著大螢幕
        for (const f of turn) f(t, a, b, g);
        const now = performance.now(); if (now - sent < 32) return; sent = now; const p = { o: M.pose() }, x = M.extra && M.extra(); if (x) p.l = x; Net.say(p);
      });
      addEventListener('devicemotion', e => { const r = e.rotationRate, a = e.acceleration, t = e.timeStamp || performance.now(); if (r && r.alpha !== null) for (const f of shake) f(t, Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0), a ? Math.hypot(a.x || 0, a.y || 0, a.z || 0) : 0); });
    }
    if (state === 'ok') return; waiting = true; for (const f of change) f(state); setTimeout(() => { if (!got) set('no'); }, 1400);
  }
  return M;
})();
