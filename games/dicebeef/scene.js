/* 骰子牛的攤位：每人一塊 3×3 的鐵板。鐵板中心是各自的原點，板面 y = 0，x 往右、-z 往後。 */
const BEEF = { P: 0.46, S: 0.43, RAW: 0.35, OK: 0.8, BURN: 1.35 }; // 格距、肉塊邊長；熟度到 OK 剛好，超過 BURN 就焦
function dicebeefScene(n) {
  const W = Stage.world({ bg: '#2a1230', fog: [12, 30], fov: 36, sky: '#ffe9cf', ground: '#7a3b4a', hemi: 1.55, sunPower: 2 }), { T, S, C, mat, mesh, paint, rnd } = W, GAP = n > 3 ? 1.95 : 2.15, gx = i => (i - (n - 1) / 2) * GAP;
  W.sun.position.set(1.2, 5.5, 3); Object.assign(W.sun.shadow.camera, { left: -4.6, right: 4.6, top: 3, bottom: -3 });
  // 檯面
  const wood = paint(1024, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${18 + rnd() * 6} 48% ${34 + rnd() * 7}%)`; g.fillRect(0, i * h / 8, w, h / 8); g.fillStyle = 'rgba(30,10,5,.35)'; g.fillRect(0, i * h / 8, w, 2); } });
  mesh(new T.BoxGeometry(Math.max(7, n * GAP + 1.6), 0.24, 3.1), mat('#fff', { map: wood, roughness: 0.7 }), 0, -0.24, 0.12).receiveShadow = true;
  const cloth = paint(1024, 64, (g, w, h) => { for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? C.CREAM : C.RED; g.fillRect(i * 32, 0, 32, h); } }); mesh(new T.PlaneGeometry(Math.max(7, n * GAP + 1.6), 0.5), mat('#fff', { map: cloth }), 0, -0.6, 1.68);
  mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), mat('#4b2a55', { roughness: 1 }), 0, -1.6, 0);
  // 鐵板
  const iron = paint(256, 256, (g, w) => { g.fillStyle = '#4a4e5e'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.07})`; g.fillRect(rnd() * w, rnd() * w, 20 + rnd() * 60, 1.5); } g.strokeStyle = 'rgba(15,16,24,.65)'; g.lineWidth = 4; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(i * w / 3, 6); g.lineTo(i * w / 3, w - 6); g.moveTo(6, i * w / 3); g.lineTo(w - 6, i * w / 3); g.stroke(); } });
  const heat = paint(128, 128, (g, w) => { const k = g.createRadialGradient(64, 64, 6, 64, 64, 64); k.addColorStop(0, 'rgba(255,236,150,1)'); k.addColorStop(0.45, 'rgba(255,130,30,.9)'); k.addColorStop(1, 'rgba(230,40,10,0)'); g.fillStyle = k; g.fillRect(0, 0, w, w); });
  const cone = new T.ConeGeometry(0.055, 0.26, 8).translate(0, 0.13, 0), flameM = [['#ff8a1f', 0.85], ['#ffd84a', 0.9]].map(([c, o]) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }));
  function grill(i, c) {
    const g = new T.Group(); g.position.set(gx(i), 0, 0.2); S.add(g); const w = BEEF.P * 3 + 0.1;
    const base = mesh(new T.BoxGeometry(w + 0.16, 0.13, w + 0.16), mat(FRUITS[c].c, { roughness: 0.4 }), 0, -0.075, 0, g), top = mesh(new T.BoxGeometry(w, 0.06, w), mat('#fff', { map: iron, roughness: 0.42, metalness: 0.35 }), 0, -0.03, 0, g); base.castShadow = true; top.receiveShadow = true;
    for (const s of [-1, 1]) mesh(new T.BoxGeometry(0.2, 0.05, 0.34), mat('#2b2d3a'), s * (w / 2 + 0.15), -0.05, 0, g);
    const spots = [0, 1].map(k => { const s = new T.Group(); g.add(s); s.gl = mesh(new T.PlaneGeometry(BEEF.P * 1.12, BEEF.P * 1.12).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: heat, transparent: true, depthWrite: false }), 0, 0.006, 0, s); s.fl = Array.from({ length: 8 }, (_, j) => { const a = j / 8 * 6.283, f = mesh(cone, flameM[j % 2], Math.cos(a) * 0.235, 0, Math.sin(a) * 0.235, s); f.ph = rnd() * 6; return f; }); return s; });
    // 上菜的木盤
    const dish = new T.Group(); dish.position.set(gx(i) - 0.02, -0.12, -1.12); S.add(dish); mesh(new T.CylinderGeometry(0.42, 0.38, 0.06, 28), mat('#e0a565'), 0, 0.03, 0, dish).castShadow = true;
    return { g, spots, dish };
  }
  // 肉：大理石油花，六面各有骰子的點數
  const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  // 四種熟度各一套貼圖：生、半熟、剛好、焦。正在煎的面朝下看不到，換貼圖不會被發現
  const LOOKS = [['#e8556a', 'rgba(255,226,220,.75)', '#fff6ea'], ['#c67d68', 'rgba(240,205,184,.7)', '#fff1df'], ['#96502f', 'rgba(226,168,130,.3)', '#ffedc9'], ['#231917', 'rgba(74,56,50,.8)', '#75635b']];
  const skins = LOOKS.map(([base, fat, dot], L) => [3, 4, 1, 6, 2, 5].map(v => paint(160, 160, (g, w) => { g.fillStyle = base; g.fillRect(0, 0, w, w); g.strokeStyle = fat; for (let i = 0; i < 9; i++) { g.lineWidth = 2 + rnd() * 5; g.beginPath(); const y = rnd() * w; g.moveTo(-5, y); g.bezierCurveTo(w * 0.3, y + 50 * (rnd() - 0.5), w * 0.6, y + 70 * (rnd() - 0.5), w + 5, y + 30 * (rnd() - 0.5)); g.stroke(); } if (L === 2) { g.strokeStyle = 'rgba(46,18,8,.8)'; g.lineWidth = 12; for (const y of [-60, 0, 60, 120, 180]) { g.beginPath(); g.moveTo(-10, y + 60); g.lineTo(w + 10, y - 40); g.stroke(); } } g.fillStyle = dot; for (const [a, b] of PIP[v]) { g.beginPath(); g.arc(w / 2 + a * 42, w / 2 + b * 42, v === 1 ? 25 : 15, 0, 7); g.fill(); } })));
  const s = BEEF.S / 2, rb = new T.BoxGeometry(BEEF.S, BEEF.S, BEEF.S, 6, 6, 6), P = rb.attributes.position; for (let i = 0; i < P.count; i++) { const v = new T.Vector3().fromBufferAttribute(P, i), k = v.clone().clampScalar(-s + 0.05, s - 0.05); v.sub(k); if (v.length() > 0) v.normalize().multiplyScalar(0.05); v.add(k); P.setXYZ(i, v.x, v.y, v.z); } rb.computeVertexNormals();
  const cube = () => { const m = new T.Mesh(rb, skins[0].map(t => mat('#fff', { map: t, roughness: 0.45 }))); m.castShadow = true; S.add(m); return m; };
  const tint = (m, i, d) => { const L = d > BEEF.BURN ? 3 : d >= BEEF.OK ? 2 : d > BEEF.RAW ? 1 : 0; m.map = skins[L][i]; m.color.setScalar(L === 2 ? 1 - (d - BEEF.OK) * 0.5 : 1); };
  // 煙
  const puffT = paint(64, 64, (g, w) => { const k = g.createRadialGradient(32, 32, 2, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.9)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, w, w); }), puffs = Array.from({ length: 40 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0 })); p.t = 9; S.add(p); return p; }); let pi = 0;
  const puff = (x, y, z, dark, big = 1) => { const p = puffs[pi++ % puffs.length]; p.position.set(x + (rnd() - 0.5) * 0.24, y, z + (rnd() - 0.5) * 0.24); p.t = 0; p.k = big; p.material.color.set(dark ? '#4a4048' : '#ffffff'); };
  const folk = makeFolk(W), lan = new T.SphereGeometry(0.17, 18, 14); for (let i = 0; i < 11; i++) { const c = [C.RED, '#ffb52e', '#e5407f'][i % 3], o = mesh(lan, new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8 }), (i - 5) * 1.05, 2.75 - Math.cos((i - 5) * 0.35) * 0.25, -3.2); o.scale.y = 1.15; }
  // 鏟子
  const tool = c => { const g = new T.Group(); mesh(new T.CylinderGeometry(0.022, 0.022, 0.5, 8), mat(FRUITS[c].d), 0, -0.55, 0, g); mesh(new T.BoxGeometry(0.17, 0.2, 0.02), mat('#cfd6e4', { metalness: 0.5, roughness: 0.3 }), 0, -0.88, 0, g); return g; };
  let t = 0;
  function frame(dt, stiff) { t += dt; for (const p of puffs) { p.t += dt; const u = p.t / 1.3; p.visible = u < 1; if (p.visible) { p.position.y += dt * 0.55; p.scale.setScalar((0.14 + u * 0.4) * p.k); p.material.opacity = (1 - u) * 0.3; } } W.frame(dt, stiff); }
  const burn = (g, dt, power) => { for (const s of g.spots) { s.gl.material.opacity = Math.min(1, 0.75 + power * 0.25 + Math.sin(t * 9 + s.position.x * 5) * 0.12); for (const f of s.fl) { const k = (0.55 + 0.45 * Math.abs(Math.sin(t * 8 + f.ph))) * (0.75 + power * 1.9); f.scale.set(0.8 + power * 0.5, k, 0.8 + power * 0.5); } } };
  return { ...W, frame, grill, cube, tint, puff, burn, folk, tool, gx };
}
