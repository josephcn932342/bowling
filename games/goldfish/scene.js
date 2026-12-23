/* 撈金魚的攤位：一個大水池，球員站在靠近鏡頭的這一側，背對我們，跟玩的人面向同一邊。池子中心是原點，水面 y = 0，x 往右、-z 往後。 */
function goldfishScene(n) {
  const W = Stage.world({ bg: '#1b1440', fog: [12, 30], fov: 38, sky: '#fff0d6', ground: '#3d5f8f', hemi: 1.7, sunPower: 1.8 }), { T, S, C, mat, mesh, paint, rnd } = W, HX = 2.35, HZ = 1.4;
  W.sun.position.set(1.4, 5.5, 2.6); Object.assign(W.sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.4, bottom: -3.4 });
  // 桌子、池子
  const wood = paint(512, 256, (g, w, h) => { for (let i = 0; i < 9; i++) { g.fillStyle = `hsl(${26 + rnd() * 6} 55% ${50 + rnd() * 8}%)`; g.fillRect(0, i * h / 9, w, h / 9); g.fillStyle = 'rgba(80,40,10,.25)'; g.fillRect(0, i * h / 9, w, 2); } });
  mesh(new T.BoxGeometry(6.6, 0.2, 4.2), mat('#fff', { map: wood }), 0, -0.62, 0).receiveShadow = true; mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), mat('#4a3a78', { roughness: 1 }), 0, -1.6, 0);
  const floor = paint(512, 320, (g, w, h) => { const k = g.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w * 0.6); k.addColorStop(0, '#9fe6ef'); k.addColorStop(1, '#4fb7d6'); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  mesh(new T.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2), mat('#fff', { map: floor, roughness: 0.9 }), 0, -0.48, 0).receiveShadow = true;
  const rim = mat('#2f7de1', { roughness: 0.35 }), lip = mat('#fff3d9', { roughness: 0.4 });
  for (const s of [-1, 1]) { mesh(new T.BoxGeometry(HX * 2 + 0.4, 0.66, 0.2), rim, 0, -0.2, s * (HZ + 0.1)).castShadow = true; mesh(new T.BoxGeometry(0.2, 0.66, HZ * 2 + 0.4), rim, s * (HX + 0.1), -0.2, 0).castShadow = true; mesh(new T.CylinderGeometry(0.06, 0.06, HX * 2 + 0.5, 12).rotateZ(Math.PI / 2), lip, 0, 0.14, s * (HZ + 0.1)); mesh(new T.CylinderGeometry(0.06, 0.06, HZ * 2 + 0.4, 12).rotateX(Math.PI / 2), lip, s * (HX + 0.1), 0.14, 0); }
  // 水底的光紋，兩層慢慢錯開
  const light = paint(512, 512, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(190,245,255,.55)'; for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * w, r = 26 + rnd() * 34; g.lineWidth = 2 + rnd() * 3; for (const [a, b] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) { g.beginPath(); for (let k = 0; k <= 9; k++) { const t = k / 9 * 6.283, q = r * (1 + 0.22 * Math.sin(k * 5 + i)); g.lineTo(x + a + Math.cos(t) * q, y + b + Math.sin(t) * q * 0.8); } g.stroke(); } } });
  light.wrapS = light.wrapT = T.RepeatWrapping; const glow = [0, 1].map(i => { const m = light.clone(); m.repeat.set(1.7 + i * 0.6, 1 + i * 0.4); return mesh(new T.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: m, blending: T.AdditiveBlending, transparent: true, opacity: 0.35, depthWrite: false }), 0, -0.46 + i * 0.01, 0); });
  const water = mesh(new T.PlaneGeometry(HX * 2, HZ * 2, 40, 24).rotateX(-Math.PI / 2), mat('#38b4dd', { transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.1, depthWrite: false })); water.renderOrder = 2;
  // 水波圈
  const rg = new T.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), rings = Array.from({ length: 14 }, () => { const r = mesh(rg, new T.MeshBasicMaterial({ color: '#eaffff', transparent: true, opacity: 0, depthWrite: false }), 0, 0.02, 0); r.renderOrder = 3; r.t = 9; return r; }); let ri = 0;
  const ripple = (x, z, s = 0.6) => { const r = rings[ri++ % rings.length]; r.position.set(x, 0.02, z); r.t = 0; r.s = s; };

  // 金魚：從上面看，身體加兩片大尾巴
  const sph = new T.SphereGeometry(1, 18, 14), lobe = new T.Shape(); lobe.moveTo(0, 0); lobe.quadraticCurveTo(0.09, -0.07, 0.13, -0.2); lobe.quadraticCurveTo(0.06, -0.16, 0, -0.13); lobe.closePath(); const tail = new T.ShapeGeometry(lobe, 8).rotateX(-Math.PI / 2).rotateY(Math.PI);
  const fin = new T.CircleGeometry(0.045, 10).rotateX(-Math.PI / 2), eyeW = mat('#fff'), eyeB = mat('#1a1030');
  function fish(kind) {
    const K = KINDS[kind], g = new T.Group(), a = mat(K.a, { roughness: 0.35, emissive: K.a, emissiveIntensity: K.glow || 0.08 }), b = mat(K.b, { side: T.DoubleSide, transparent: true, opacity: 0.88, emissive: K.b, emissiveIntensity: 0.1 }); S.add(g);
    const body = mesh(sph, a, 0, 0, 0, g); body.scale.set(0.066, 0.058, 0.115); if (K.spot) { const s = mesh(sph, mat(K.spot, { roughness: 0.35 }), 0, 0.022, -0.02, g); s.scale.set(0.05, 0.043, 0.06); }
    const tl = new T.Group(); tl.position.z = -0.095; g.add(tl); for (const s of [-1, 1]) { const t = mesh(tail, b, 0, 0, 0, tl); t.scale.x = s; t.scale.z = 1.15; t.rotation.y = s * 0.12; }
    for (const s of [-1, 1]) { const f = mesh(fin, b, s * 0.075, -0.01, 0.03, g); f.scale.x = 1.5; const e = mesh(sph, eyeW, s * 0.047, 0.026, 0.07, g); e.scale.setScalar(0.021); const p = mesh(sph, eyeB, s * 0.055, 0.034, 0.078, g); p.scale.setScalar(0.013); }
    g.scale.setScalar(K.size); g.tail = tl; return g;
  }
  // 紙網
  const hoop = new T.TorusGeometry(R_NET, 0.022, 10, 40).rotateX(Math.PI / 2), disc = new T.CircleGeometry(R_NET, 36).rotateX(-Math.PI / 2), stick = new T.CylinderGeometry(0.02, 0.026, 0.72, 10).rotateX(Math.PI / 2).translate(0, 0.02, -R_NET - 0.36);
  const hole = paint(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (let i = 0; i < 18; i++) { const t = i / 18 * 6.283, r = w * (i % 2 ? 0.24 : 0.41); g.lineTo(w / 2 + Math.cos(t) * r, w / 2 + Math.sin(t) * r); } g.fill(); });
  function net(c) {
    const g = new T.Group(), f = FRUITS[c], k = mat(f.c, { roughness: 0.4 }); S.add(g); const h = mesh(hoop, k, 0, 0, 0, g), s = mesh(stick, k, 0, 0, 0, g); h.castShadow = s.castShadow = true;
    const paper = mesh(disc, new T.MeshStandardMaterial({ color: '#fffdf4', transparent: true, opacity: 0.8, side: T.DoubleSide, roughness: 0.9 }), 0, 0, 0, g), torn = mesh(disc, new T.MeshStandardMaterial({ map: hole, transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9 }), 0, 0, 0, g); torn.visible = false; paper.castShadow = true; g.renderOrder = 4;
    // 水面上的影子圈，看得出網子在哪裡
    const mark = mesh(new T.RingGeometry(R_NET * 0.94, R_NET * 1.06, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: f.c, transparent: true, opacity: 0.75, depthWrite: false }), 0, 0.03, 0); mark.renderOrder = 4;
    return { g, paper, torn, mark };
  }
  // 球員和他面前的小碗
  const folk = makeFolk(W), bowlG = new T.LatheGeometry([[0, 0], [0.17, 0], [0.25, 0.1], [0.27, 0.2], [0.255, 0.2], [0.235, 0.1], [0.16, 0.02], [0, 0.02]].map(p => new T.Vector2(...p)), 30), px = i => (i - (n - 1) / 2) * (n > 3 ? 1.22 : 1.4);
  const bowls = Array.from({ length: n }, (_, i) => { const g = new T.Group(); g.position.set(px(i) - 0.57, -0.12, HZ + 0.5); S.add(g); mesh(bowlG, mat('#fff', { roughness: 0.3 }), 0, 0, 0, g).castShadow = true; mesh(new T.CircleGeometry(0.235, 28).rotateX(-Math.PI / 2), mat('#6fd0ea', { transparent: true, opacity: 0.85 }), 0, 0.14, 0, g); return g; });
  const lan = new T.SphereGeometry(0.17, 18, 14); for (let i = 0; i < 9; i++) { const c = [C.RED, '#ffb52e', '#e5407f'][i % 3], o = mesh(lan, new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8 }), (i - 4) * 1.05, 2.6 - Math.cos((i - 4) * 0.4) * 0.25, -3.1); o.scale.y = 1.15; }
  let t = 0;
  function frame(dt, stiff) {
    t += dt; glow[0].material.map.offset.set(t * 0.013, t * 0.02); glow[1].material.map.offset.set(-t * 0.017, t * 0.011);
    const P = water.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, Math.sin(P.getX(i) * 3.1 + t * 1.7) * 0.007 + Math.sin(P.getZ(i) * 4.3 - t * 1.3) * 0.007); P.needsUpdate = true; water.geometry.computeVertexNormals();
    for (const r of rings) { r.t += dt; const u = r.t / 0.9; r.visible = u < 1; if (r.visible) { r.scale.setScalar(0.12 + u * r.s); r.material.opacity = (1 - u) * 0.8; } }
    W.frame(dt, stiff);
  }
  return { ...W, frame, HX, HZ, fish, net, folk, bowls, px, ripple };
}
const R_NET = 0.27; // 紙網半徑
// w 撈起來時對紙的負擔、v 游泳速度
const KINDS = [
  { a: '#ff6b2c', b: '#ff9a5c', size: 1, pts: 1, w: 0.13, v: 0.42 },
  { a: '#fff4e6', b: '#ffd9c2', spot: '#ef3b2d', size: 1.08, pts: 1, w: 0.15, v: 0.36 },
  { a: '#2c2542', b: '#51456f', size: 1.55, pts: 3, w: 0.4, v: 0.26 },
  { a: '#ffd23f', b: '#ffe892', size: 0.95, pts: 5, w: 0.2, v: 0.95, glow: 0.45 }
];
