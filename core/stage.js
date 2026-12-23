/* 3D 舞台：整個網站共用一個繪圖器，大廳和每個遊戲各自建一個 world，離開時 dispose。 */
const Stage = (() => {
  const C = { BLUE: '#2450bd', NAVY: '#14235c', CREAM: '#fff3d9', RED: '#ee4326', GOLD: '#f5b71c', PLUM: '#3a1d5c' };
  let T, R, cv, cw = 0, ch = 0;
  function init(canvas) {
    T = THREE; cv = canvas; R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  }
  /* bg 背景色、fog [近, 遠]、fov 視角、sky/ground/hemi 環境光、sun 主燈顏色與強度 */
  function world({ bg, fog, fov = 40, sky = '#fff6e4', ground = '#7a5a86', hemi = 1.75, sunColor = '#fff1d2', sunPower = 2.1 }) {
    const S = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, 0.05, 80); S.background = new T.Color(bg); if (fog) S.fog = new T.Fog(bg, fog[0], fog[1]);
    S.add(new T.HemisphereLight(sky, ground, hemi));
    const sun = new T.DirectionalLight(sunColor, sunPower); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 12 }); S.add(sun, sun.target); sun.position.set(1.7, 5, 3.2);
    const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0 }, o));
    const mesh = (g, m, x = 0, y = 0, z = 0, p = S) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
    const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t; };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // 彩帶
    const N = 150, conf = new T.InstancedMesh(new T.PlaneGeometry(0.045, 0.028), new T.MeshBasicMaterial({ side: T.DoubleSide }), N), cp = []; conf.visible = false; conf.frustumCulled = false; S.add(conf);
    for (let i = 0; i < N; i++) conf.setColorAt(i, new T.Color([C.RED, C.BLUE, C.GOLD, '#fff', '#e5407f', '#93c74c'][i % 6]));
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1); let left = 0;
    function confetti(x, y, z) { left = 3.2; conf.visible = true; for (let i = 0; i < N; i++) cp[i] = { x, y, z, vx: (Math.random() - 0.5) * 3.4, vy: 1.6 + Math.random() * 2.6, vz: (Math.random() - 0.5) * 2.6, r: Math.random() * 6, w: 3 + Math.random() * 8 }; }
    function fall(dt) {
      if (left <= 0) return; left -= dt; if (left <= 0) { conf.visible = false; return; }
      cp.forEach((p, i) => { p.vy = Math.max(-0.9, p.vy - 3.2 * dt); const d = 1 - 1.5 * dt; p.vx *= d; p.vz *= d; p.x += p.vx * dt; p.y = Math.max(0.01, p.y + p.vy * dt); p.z += p.vz * dt; p.r += p.w * dt; conf.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r, p.r * 0.7, i)), ONE)); });
      conf.instanceMatrix.needsUpdate = true;
    }

    // 鏡頭：look 設定目標，frame 平滑靠過去。sx、sy 把畫面往旁邊推，讓出面板的位置
    const cur = { p: new T.Vector3(0, 1.4, 4.4), l: new T.Vector3(0, 0.8, 0), f: fov, sx: 0, sy: 0 }, goal = { p: new T.Vector3(), l: new T.Vector3(), f: fov, sx: 0, sy: 0 }; let first = true;
    function look(px, py, pz, lx, ly, lz, f = fov, sx = 0, sy = 0) { goal.p.set(px, py, pz); goal.l.set(lx, ly, lz); Object.assign(goal, { f, sx, sy }); }
    function frame(dt, stiff = 4, before) {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      if (w !== cw || h !== ch) { cw = w; ch = h; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); }
      const k = first || stiff === Infinity ? 1 : 1 - Math.exp(-stiff * dt); first = false;
      cur.p.lerp(goal.p, k); cur.l.lerp(goal.l, k); for (const q of ['f', 'sx', 'sy']) cur[q] += (goal[q] - cur[q]) * k;
      const asp = w / h; cam.aspect = asp; // 畫面太窄就把視角放寬，內容才不會被切掉
      cam.fov = asp >= 1.2 ? cur.f : 2 * Math.atan(Math.tan(cur.f * Math.PI / 360) * Math.min(1.75, 1.2 / asp)) * 180 / Math.PI;
      cam.position.copy(cur.p); cam.lookAt(cur.l);
      if (Math.abs(cur.sx) + Math.abs(cur.sy) > 0.002) cam.setViewOffset(w, h, cur.sx * w, cur.sy * h, w, h); else cam.clearViewOffset();
      cam.updateProjectionMatrix(); if (before) before(cur); fall(dt); R.render(S, cam);
    }
    function dispose() {
      S.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
      if (sun.shadow.map) sun.shadow.map.dispose();
    }
    return { T, S, R, C, cam, sun, mat, mesh, paint, rnd, look, frame, confetti, dispose };
  }
  return { init, world, C };
})();
