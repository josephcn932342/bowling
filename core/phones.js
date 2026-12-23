/* 大螢幕上的立體手機：每支連線的手機一張卡，姿態、手指、按住、力道、連線狀態都即時反映。
   卡片是 HTML，手機本體畫在最上層的透明畫布 #hud，位置跟著卡片裡的 .slot 走。 */
const Phones = (() => {
  const BIG = '"Dela Gothic One","Noto Sans TC","Noto Sans CJK TC",sans-serif', cards = new Map();
  let T, R, S, cam, cv, box, W = 0, H = 0, geo, LOOK;
  function init() {
    T = THREE; LOOK = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.5); cv = document.getElementById('hud'); box = document.getElementById('phones');
    R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); S = new T.Scene(); cam = new T.PerspectiveCamera(20, 1, 100, 9000);
    S.add(new T.HemisphereLight('#ffffff', '#8a86b0', 2.1)); const d = new T.DirectionalLight('#fff4de', 2.2); d.position.set(-500, 900, 1400); S.add(d);
    const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
    const body = new T.ExtrudeGeometry(rr(0.48, 0.98, 0.07), { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 10 }); body.translate(0, 0, -0.02);
    const glass = new T.ShapeGeometry(rr(0.455, 0.955, 0.058), 10); { const p = glass.attributes.position, uv = glass.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.455 + 0.5, p.getY(i) / 0.955 + 0.5); } glass.translate(0, 0, 0.0335);
    const lens = new T.CylinderGeometry(0.036, 0.036, 0.022, 20).rotateX(Math.PI / 2), bump = new T.ExtrudeGeometry(rr(0.2, 0.2, 0.045), { depth: 0.014, bevelEnabled: false }); bump.translate(0, 0, -0.046);
    geo = { body, glass, lens, bump };
  }
  function make(id) {
    const li = document.createElement('li'); li.className = 'ph'; li.innerHTML = '<div class="slot"></div><div class="tx"><b></b><span class="st"></span><i class="bar"><u></u></i><small></small></div>'; box.append(li);
    const g = new T.Group(), inner = new T.Group(); g.add(inner); S.add(g); inner.position.y = 0.16; // 繞著手握的地方轉
    const c = document.createElement('canvas'); c.width = 230; c.height = 480; const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    const shell = new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.1 }), dark = new T.MeshStandardMaterial({ color: '#1b1c2e', roughness: 0.25 }), scr = new T.MeshBasicMaterial({ map: tx, transparent: true });
    inner.add(new T.Mesh(geo.body, shell), new T.Mesh(geo.glass, scr)); const b = new T.Mesh(geo.bump, dark); b.position.set(-0.11, 0.35, 0); inner.add(b);
    for (const [x, y] of [[-0.15, 0.39], [-0.07, 0.31]]) { const l = new T.Mesh(geo.lens, new T.MeshStandardMaterial({ color: '#53608f', roughness: 0.1, metalness: 0.6 })); l.position.set(x, y, -0.052); inner.add(l); }
    // 揮動的殘影
    const N = 26, tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 6), 3)); tg.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 8), 4)); const ix = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } tg.setIndex(ix);
    const trail = new T.Mesh(tg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); trail.frustumCulled = false; S.add(trail);
    const ring = new T.Mesh(new T.RingGeometry(0.62, 0.68, 48), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); S.add(ring);
    return { li, slot: li.firstChild, name: li.querySelector('b'), st: li.querySelector('.st'), bar: li.querySelector('u'), sm: li.querySelector('small'), g, inner, c, tx, shell, scr, trail, ring, N, hist: [], q: new T.Quaternion(), goal: new T.Quaternion(), pop: 9, key: '', w: 0 };
  }
  function kill(id) { const k = cards.get(id); k.li.remove(); S.remove(k.g, k.trail, k.ring); k.tx.dispose(); k.trail.geometry.dispose(); cards.delete(id); }
  function paint(k, l, f, d, label, on) { // 手機螢幕上的畫面：遊戲可以用 l.draw 自己畫中間
    const g = k.c.getContext('2d'), w = 230, h = 480, tp = d.tp; g.fillStyle = on ? f.c : '#5b5f78'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(20,35,92,.9)'; g.beginPath(); g.roundRect(77, 14, 76, 20, 10); g.fill();
    g.fillStyle = '#1a1a3a'; g.textAlign = 'center'; g.font = `900 38px ${BIG}`; g.fillText(l.name, w / 2, 98, w - 24);
    const top = l.draw ? 238 : 150;
    g.fillStyle = l.hold ? '#b92a12' : '#ee4326'; g.beginPath(); g.roundRect(20, top, w - 40, 450 - top, 30); g.fill(); if (l.hold) { g.lineWidth = 9; g.strokeStyle = '#ffd23f'; g.stroke(); }
    g.fillStyle = '#fff3d9'; g.font = `900 46px ${BIG}`; g.fillText(label, w / 2, (top + 450) / 2 + 17, w - 60);
    if (l.draw) l.draw(g, w, h, f);
    if (Array.isArray(tp)) { const X = num(tp[0], 0, 1) * w, Y = num(tp[1], 0, 1) * h; g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(X, Y, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, 19, 0, 7); g.fill(); }
    k.tx.needsUpdate = true;
  }
  /* list: [{ id, name, c, pad(連線資料或 null), st(狀態文字), big(放大), label(手機螢幕上的大字), hold(按住中), pw(力道 0~1), draw(自己畫), key(draw 內容有變才重畫) }] */
  function update(dt, list) {
    for (const id of [...cards.keys()]) if (!list.some(l => l.id === id)) kill(id);
    const lb = document.getElementById('lobby'), ht = !lb.hidden && innerWidth <= innerHeight ? lb.offsetTop + 'px' : ''; if (cv.style.height !== ht) cv.style.height = ht;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); const D = 2600; cam.fov = 2 * Math.atan(h / 2 / D) * 180 / Math.PI; cam.aspect = w / h; cam.position.z = D; cam.updateProjectionMatrix(); }
    const base = cv.getBoundingClientRect(), V = new T.Vector3(), Z = new T.Vector3();
    for (const l of list) {
      let k = cards.get(l.id); if (!k) { cards.set(l.id, k = make(l.id)); k.pop = 0; }
      const d = l.pad ? l.pad.presence : {}, f = FRUITS[l.c], on = !!l.pad && d.vis !== 0, sensor = Array.isArray(d.o) && d.o.length === 4 && d.m === 'ok'; 
      if (box.children[list.indexOf(l)] !== k.li) box.insertBefore(k.li, box.children[list.indexOf(l)] || null);
      // 文字（有變才寫）
      const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
      set(k.name, l.name); set(k.st, l.st); k.li.style.setProperty('--c', f.c); const cls = 'ph' + (l.big ? ' big' : '') + (on ? '' : ' off') + (l.hold ? ' hold' : ''); if (k.li.className !== cls) k.li.className = cls;
      set(k.sm, !l.pad ? '沒有訊號' : `${Net.live(l.pad) ? '直連' : '轉送'}${l.pad.rtt ? ' ' + Math.round(l.pad.rtt) + ' 毫秒' : ''}`);
      const pw = num(l.pw, 0, 1); k.w += (pw - k.w) * (pw > k.w ? 1 : 1 - Math.exp(-3 * dt)); k.bar.style.transform = `scaleX(${k.w.toFixed(3)})`;
      if (!!l.hold !== !!k.held) k.pop = 0; k.held = !!l.hold;
      const label = !on ? '離線' : l.label || '等待', key = [label, on, l.c, l.name, l.hold, JSON.stringify(d.tp), l.key].join(); if (key !== k.key) { k.key = key; k.shell.color.set(on ? f.c : '#777b92'); paint(k, l, f, d, label, on); }
      // 姿態
      if (sensor && on) k.goal.set(num(d.o[0], -1, 1), num(d.o[1], -1, 1), num(d.o[2], -1, 1), num(d.o[3], -1, 1)).normalize(); else k.goal.setFromEuler(new T.Euler(on ? -0.15 : -0.9, on ? Math.sin(performance.now() / 900) * 0.25 : 0, on ? 0 : 0.5));
      k.goal.premultiply(LOOK); // 稍微從上往下看，手機平放時才看得到螢幕
      k.q.slerp(k.goal, 1 - Math.exp(-24 * dt));
      const r = k.slot.getBoundingClientRect(), x = r.left - base.left + r.width / 2 - W / 2, y = H / 2 - (r.top - base.top + r.height / 2), size = Math.min(r.height * 0.9, r.width * 1.25); k.pop += dt;
      const bounce = 1 + 0.16 * Math.exp(-k.pop * 5) * Math.cos(k.pop * 16); k.g.visible = r.height > 8; k.g.position.set(x, y - size * 0.1, 0); k.g.scale.setScalar(size * bounce); k.g.quaternion.copy(k.q); k.scr.opacity = 1;
      // 殘影：揮得夠快才出現
      V.set(0, 0.62, 0).applyQuaternion(k.q).multiplyScalar(size).add(k.g.position); Z.set(0, 0.18, 0).applyQuaternion(k.q).multiplyScalar(size).add(k.g.position);
      const last = k.hist[0], sp = last ? Math.hypot(V.x - last[0], V.y - last[1], V.z - last[2]) / size / Math.max(dt, 0.004) : 0; k.hist.unshift([V.x, V.y, V.z, Z.x, Z.y, Z.z, Math.min(1, Math.max(0, sp - 1.6) / 4)]); k.hist.length = Math.min(k.hist.length, k.N);
      const P = k.trail.geometry.attributes.position.array, C = k.trail.geometry.attributes.color.array, col = new T.Color(l.hold ? '#ffd23f' : '#ffffff');
      for (let i = 0; i < k.N; i++) { const s = k.hist[Math.min(i, k.hist.length - 1)], a = s[6] * (1 - i / k.N) * 0.75; for (let j = 0; j < 6; j++) P[i * 6 + j] = s[j]; for (let j = 0; j < 2; j++) { C[i * 8 + j * 4] = col.r; C[i * 8 + j * 4 + 1] = col.g; C[i * 8 + j * 4 + 2] = col.b; C[i * 8 + j * 4 + 3] = a * (j ? 0.15 : 1); } }
      k.trail.geometry.attributes.position.needsUpdate = k.trail.geometry.attributes.color.needsUpdate = true; k.trail.visible = k.g.visible;
      const u = Math.min(1, k.pop / 0.5); k.ring.visible = u < 1 && k.g.visible; k.ring.position.set(x, y, -size); k.ring.scale.setScalar(size * (0.5 + u * 0.6)); k.ring.material.opacity = (1 - u) * 0.9; k.ring.material.color.set(f.c);
    }
    R.render(S, cam);
  }
  return { init, update, cards };
})();
