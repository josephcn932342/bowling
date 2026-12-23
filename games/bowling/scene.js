/* 保齡球館的場景。全部用程式畫，沒有外部模型或圖片。 */
function bowlingScene() {
  const { LANE, BALL, PIN, SPOTS } = Physics, half = LANE.W / 2, W = Stage.world({ bg: '#14235c', fog: [22, 46], fov: 40 });
  const { T, S, mat, mesh, paint, rnd, R } = W, { BLUE, NAVY, CREAM, RED } = W.C;

  // ── 球道 ──
  const planks = (g, w, h, n, tone) => {
    for (let i = 0; i < n; i++) {
      const l = tone + (rnd() - 0.5) * 9; g.fillStyle = `hsl(${30 + rnd() * 5} 62% ${l}%)`;
      g.fillRect(Math.floor(i * w / n), 0, Math.ceil(w / n) + 1, h);
      for (let k = 0; k < 7; k++) { g.fillStyle = `hsla(26,60%,34%,${0.05 + rnd() * 0.06})`; g.fillRect(i * w / n + rnd() * w / n, rnd() * h, 1.2, h * (0.05 + rnd() * 0.25)); }
      g.fillStyle = 'rgba(90,45,15,.16)'; g.fillRect(Math.floor(i * w / n), 0, 1, h);
    }
  };
  const laneLen = -LANE.DECK_END;
  const laneTex = paint(512, 4096, (g, w, h) => {
    planks(g, w, h, 26, 65);
    const Y = z => h + z / laneLen * h, X = x => (x + half) / LANE.W * w;
    g.fillStyle = NAVY; for (const x of [-0.42, -0.31, -0.2, 0.2, 0.31, 0.42]) { g.beginPath(); g.ellipse(X(x), Y(-2.1), 7, 14 * laneLen / 19, 0, 0, 7); g.fill(); }
    g.fillStyle = RED; for (let i = -3; i <= 3; i++) { const x = X(i * 0.135), y = Y(-4.9 + Math.abs(i) * 0.32); g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x + 13, y + 14); g.lineTo(x, y + 2); g.lineTo(x - 13, y + 14); g.fill(); }
    g.fillStyle = 'rgba(20,35,92,.10)'; g.fillRect(0, 0, w, h * 0.07);
  });
  const laneGeo = new T.PlaneGeometry(LANE.W, laneLen).rotateX(-Math.PI / 2);
  const laneMat = mat('#ffffff', { map: laneTex, roughness: 0.32, transparent: true, opacity: 0.86 });
  const pitch = 1.86, capW = pitch - LANE.W - 2 * LANE.GUT;
  const gutGeo = new T.CylinderGeometry(LANE.GUT / 2, LANE.GUT / 2, laneLen, 14, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  const gutMat = mat('#4a5578', { side: T.DoubleSide, roughness: 0.4 });
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch, L = mesh(laneGeo, laneMat, x, 0, LANE.DECK_END / 2); L.receiveShadow = i === 0; L.renderOrder = 2;
    for (const s of [-1, 1]) mesh(gutGeo, gutMat, x + s * (half + LANE.GUT / 2), 0, LANE.DECK_END / 2);
    mesh(new T.BoxGeometry(capW, 0.12, laneLen), mat(i % 2 ? RED : BLUE), x + pitch / 2, -0.03, LANE.DECK_END / 2);
  }
  mesh(new T.PlaneGeometry(16, laneLen).rotateX(-Math.PI / 2), mat('#5a2c12'), 0, -0.48, LANE.DECK_END / 2);
  // 助走區
  const app = paint(1024, 512, (g, w, h) => { planks(g, w, h, 60, 72); g.fillStyle = NAVY; for (let r of [0.3, 0.62]) for (let i = 0; i < 28; i++) { g.beginPath(); g.arc((i + 0.5) * w / 28, h * r, 3, 0, 7); g.fill(); } });
  app.wrapS = T.RepeatWrapping;
  const ap = mesh(new T.PlaneGeometry(14, 6).rotateX(-Math.PI / 2), mat('#fff', { map: app, roughness: 0.4 }), 0, 0.001, 3); ap.receiveShadow = true;
  mesh(new T.BoxGeometry(14, 0.012, 0.05), mat(NAVY), 0, 0.003, 0.02);

  // ── 牆、天花板、球瓶上方的壁畫 ──
  const wall = paint(1024, 256, (g, w, h) => {
    g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
    g.lineWidth = 15; [[CREAM, 150], [RED, 170], [CREAM, 190]].forEach(([c, y]) => { g.strokeStyle = c; g.beginPath(); g.moveTo(0, y); g.lineTo(w * 0.42, y); g.lineTo(w * 0.56, y - 88); g.lineTo(w, y - 88); g.stroke(); });
  });
  for (const s of [-1, 1]) { const m = mesh(new T.PlaneGeometry(27, 4.2), mat('#fff', { map: wall, roughness: 0.8 }), s * 6.4, 1.9, -7.5); m.rotation.y = -s * Math.PI / 2; if (s > 0) m.scale.x = -1, m.material = m.material.clone(), m.material.side = T.DoubleSide; }
  mesh(new T.PlaneGeometry(13, 27).rotateX(Math.PI / 2), mat('#1b2f7c', { roughness: 1 }), 0, 4, -7.5);
  const lamp = new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.42, 0.08, 28), new T.MeshBasicMaterial({ color: '#fff0c4' }), 18);
  const M = new T.Matrix4(); for (let i = 0; i < 18; i++) lamp.setMatrixAt(i, M.makeTranslation((i % 3 - 1) * 3.6, 3.95, 1 - Math.floor(i / 3) * 3.4)); S.add(lamp);
  const mural = paint(2048, 512, (g, w, h) => {
    g.fillStyle = '#ffd98a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i += 2) { g.fillStyle = '#ffcb66'; g.beginPath(); g.moveTo(w / 2, h * 1.05); const a = Math.PI + i * Math.PI / 40, b = a + Math.PI / 40; g.lineTo(w / 2 + Math.cos(a) * 1700, h * 1.05 + Math.sin(a) * 1700); g.lineTo(w / 2 + Math.cos(b) * 1700, h * 1.05 + Math.sin(b) * 1700); g.fill(); }
    g.fillStyle = RED; g.beginPath(); g.arc(w / 2, h * 1.02, 330, 0, 7); g.fill();
    const hill = (c, y, a, f, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + p) * a + Math.sin(x * f * 2.3 + p) * a * 0.4); g.lineTo(w, h); g.fill(); };
    hill('#4f7be0', 380, 46, 0.0042, 0.6); hill(BLUE, 440, 34, 0.006, 2.4); hill(NAVY, 486, 16, 0.009, 1);
    g.fillStyle = CREAM; g.font = '900 190px "Dela Gothic One","Noto Sans TC","Noto Sans CJK TC",sans-serif'; g.textAlign = 'center'; g.fillText('大吉球館', w / 2, 390);
    const f = (x, y, r, c, leaf) => { g.fillStyle = 'rgba(20,35,92,.25)'; g.beginPath(); g.ellipse(x + r * 0.16, y + r * 0.12, r, r * 0.94, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.92, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - r * 0.4, y - r * 0.35, r * 0.24, r * 0.15, -0.6, 0, 7); g.fill(); g.fillStyle = leaf; for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(x + k * r * 0.34, y - r * 0.92, r * 0.36, r * 0.15, k * 0.6, 0, 7); g.fill(); } };
    f(230, 300, 120, '#f26a2e', '#3f7a1f'); f(470, 395, 84, '#93c74c', '#3f7a1f'); f(1810, 300, 124, '#e5407f', '#5f9c33'); f(1580, 398, 80, '#f5b71c', '#3f7a1f');
  });
  mesh(new T.PlaneGeometry(12.8, 3.2), new T.MeshStandardMaterial({ map: mural, roughness: 0.8, emissive: '#fff', emissiveMap: mural, emissiveIntensity: 0.28 }), 0, 2.35, -17.75);
  mesh(new T.BoxGeometry(12.8, 0.07, 0.12), mat(RED), 0, 0.76, -17.72);
  mesh(new T.PlaneGeometry(12.8, 2), mat('#0b1231', { roughness: 1 }), 0, 0.2, LANE.BACK - 0.1);
  const side = new T.BoxGeometry(0.1, 0.9, 2.6); for (let i = -3; i <= 4; i++) mesh(side, mat(CREAM), (i - 0.5) * pitch, 0.32, -18.9);
  const deckL = new T.PointLight('#fff8ee', 1.5, 3, 1.4); deckL.position.set(0, 0.85, -18.35); S.add(deckL);

  // ── 球瓶 ──
  const prof = new T.SplineCurve([[0.0286, 0], [0.036, 0.02], [0.0496, 0.057], [0.0605, 0.114], [0.047, 0.184], [0.0265, 0.235], [0.0232, 0.262], [0.0266, 0.298], [0.0325, 0.343], [0.0255, 0.368], [0.0002, 0.381]].map(p => new T.Vector2(...p))).getPoints(70);
  prof.unshift(new T.Vector2(0.0001, 0));
  const pinGeo = new T.LatheGeometry(prof, 26); {
    const p = pinGeo.attributes.position, col = [], a = new T.Color('#fffaf0'), b = new T.Color(BLUE);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (y > 0.243 && y < 0.257) || (y > 0.27 && y < 0.284) ? b : a; col.push(k.r, k.g, k.b); }
    pinGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); pinGeo.translate(0, -PIN.COM, 0);
  }
  const pinMat = mat('#fff', { vertexColors: true, roughness: 0.28 });
  const mirror = new T.Group(); mirror.scale.y = -1; S.add(mirror); // 球道上的倒影
  const twin = (g, m) => { const o = mesh(g, m), r = mesh(g, m, 0, 0, 0, mirror); o.castShadow = true; o.userData.r = r; return o; };
  const sync = o => { const r = o.userData.r; r.position.copy(o.position); r.quaternion.copy(o.quaternion); r.visible = o.visible && o.position.y > 0 && o.position.z > LANE.DECK_END && Math.abs(o.position.x) < half; };
  const pins = SPOTS.map(() => twin(pinGeo, pinMat));
  const extra = new T.InstancedMesh(pinGeo, pinMat, 60); let n = 0;
  for (let i = -3; i <= 3; i++) if (i) for (const [x, z] of SPOTS) extra.setMatrixAt(n++, M.makeTranslation(x + i * pitch, PIN.COM, z)); S.add(extra);
  const bar = new T.Group(); S.add(bar); bar.visible = false;
  mesh(new T.BoxGeometry(LANE.W + 0.3, 0.17, 0.05), mat(RED), 0, 0.1, 0, bar); mesh(new T.BoxGeometry(LANE.W + 0.3, 0.05, 0.055), mat(CREAM), 0, 0.1, 0, bar);
  for (const s of [-1, 1]) mesh(new T.BoxGeometry(0.05, 0.9, 0.05), mat(NAVY), s * (half + 0.12), 0.5, 0, bar);
  const bump = new T.Group(); S.add(bump); bump.visible = false;
  for (const s of [-1, 1]) mesh(new T.CylinderGeometry(0.045, 0.045, 18, 10).rotateX(Math.PI / 2), mat('#f5b71c'), s * (half + 0.03), 0.09, -9, bump);

  // ── 球 ──
  const ballTex = {}; const ballSkin = i => ballTex[i] || (ballTex[i] = paint(512, 256, (g, w, h) => {
    g.fillStyle = FRUITS[i].c; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) { g.strokeStyle = k % 2 ? FRUITS[i].d : 'rgba(255,255,255,.55)'; g.lineWidth = 7 + rnd() * 16; g.beginPath(); const y = rnd() * h; g.moveTo(-20, y); g.bezierCurveTo(w * 0.3, y + 150 * (rnd() - 0.5), w * 0.6, y + 220 * (rnd() - 0.5), w + 20, y); g.stroke(); }
    g.fillStyle = '#1a1030'; [[236, 74], [268, 74], [252, 104]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 10, 9, 0, 0, 7); g.fill(); });
  }));
  const ball = twin(new T.SphereGeometry(BALL.R, 36, 24), mat('#fff', { roughness: 0.16 }));

  // ── 瞄準線 ──
  const aimTex = paint(32, 512, (g, w, h) => { for (let y = 0; y < h; y += 64) { const a = 0.25 + 0.75 * y / h; g.fillStyle = `rgba(238,67,38,${a})`; g.beginPath(); g.moveTo(w / 2, y + 8); g.lineTo(w - 3, y + 44); g.lineTo(w / 2, y + 34); g.lineTo(3, y + 44); g.fill(); } });
  const aim = mesh(new T.PlaneGeometry(0.17, 7.5).rotateX(-Math.PI / 2).translate(0, 0, -3.95), new T.MeshBasicMaterial({ map: aimTex, transparent: true, depthWrite: false }), 0, 0.006, 0); aim.renderOrder = 3; aim.visible = false;

  const folk = makeFolk(W);
  function frame(dt, stiff) {
    W.frame(dt, stiff, cur => { const z = clamp(cur.l.z, -18.4, 0.6); W.sun.target.position.set(0, 0, z); W.sun.position.set(1.7, 5, z + 2.6); pins.forEach(sync); sync(ball); });
  }
  return { T, pins, ball, folk, aim, bar, bump, look: W.look, frame, confetti: W.confetti, dispose: W.dispose, setBall: i => { ball.material.map = ballSkin(i); ball.material.needsUpdate = true; } };
}
