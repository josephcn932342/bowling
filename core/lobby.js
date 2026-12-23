/* 大廳場景：夜市街。每個遊戲一個攤位，還沒做的攤位拉下布簾。 */
function lobbyScene() {
  const W = Stage.world({ bg: '#241447', fog: [13, 34], fov: 36, sky: '#ffe3c0', ground: '#54307a', hemi: 1.5, sunColor: '#ffdca8', sunPower: 1.9 });
  const { T, S, C, mat, mesh, paint, rnd } = W, BIG = '"Dela Gothic One","Noto Sans TC","Noto Sans CJK TC",sans-serif';
  // 地磚
  const tile = paint(512, 512, (g, w) => { g.fillStyle = '#8d6a8f'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `hsl(${292 + rnd() * 22} ${16 + rnd() * 8}% ${46 + rnd() * 9}%)`; g.beginPath(); g.roundRect(x * 64 + (y % 2) * 32 - 32 + 2, y * 64 + 2, 60, 60, 7); g.fill(); if (x === 7) { g.beginPath(); g.roundRect(x * 64 + (y % 2) * 32 + 34, y * 64 + 2, 60, 60, 7); g.fill(); } } });
  tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.repeat.set(9, 9); const floor = mesh(new T.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), mat('#fff', { map: tile, roughness: 0.75 }), 0, 0, -6); floor.receiveShadow = true;
  // 遠處的樓房和月亮
  for (let i = 0; i < 17; i++) {
    const w = 1.5 + rnd() * 1.6, h = 3.2 + rnd() * 4.6, x = -16 + i * 2 + rnd(), win = paint(64, 128, (g, a, b) => { g.fillStyle = i % 2 ? '#35205f' : '#3f2670'; g.fillRect(0, 0, a, b); for (let y = 0; y < 9; y++) for (let k = 0; k < 4; k++) { g.fillStyle = rnd() > 0.55 ? '#ffcf7a' : '#2a1850'; g.fillRect(7 + k * 14, 8 + y * 13, 8, 7); } });
    mesh(new T.BoxGeometry(w, h, 1), new T.MeshBasicMaterial({ map: win }), x, h / 2, -12.5 - rnd() * 3);
  }
  mesh(new T.CircleGeometry(1.15, 40), new T.MeshBasicMaterial({ color: '#ffe9b8', fog: false }), 4.6, 7.4, -17);
  // 攤位
  const stalls = [], total = Math.max(4, GAMES.length), order = [1, 2, 0, 3]; // 第一個遊戲放中間
  for (let n = 0; n < total; n++) {
    const G = GAMES[n], g = new T.Group(), slot = order[n] !== undefined ? order[n] : n, x = (slot - (total - 1) / 2) * 2.15; g.position.set(x, 0, -2.4 - Math.abs(x) * -0.1); g.rotation.y = -x * 0.075; S.add(g);
    const col = G ? G.color : '#6d5a8c', wood = mat(G ? '#c98a4b' : '#7b6288'), pole = mat(C.CREAM);
    mesh(new T.BoxGeometry(1.84, 0.82, 0.62), wood, 0, 0.41, 0, g).castShadow = true; mesh(new T.BoxGeometry(1.94, 0.07, 0.74), mat(G ? C.CREAM : '#a393ad'), 0, 0.85, 0, g);
    const skirt = paint(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff3d9' : col; c.fillRect(i * 32, 0, 32, h); } }); mesh(new T.PlaneGeometry(1.84, 0.34), mat('#fff', { map: skirt }), 0, 0.64, 0.316, g);
    for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) mesh(new T.CylinderGeometry(0.028, 0.028, 1.5, 10), pole, s * 0.88, 1.6, z, g);
    // 條紋棚子
    const awn = new T.PlaneGeometry(2.1, 1.05, 16, 6), P = awn.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getY(i) / 1.05 + 0.5, k = P.getX(i); P.setXYZ(i, k, u * 0.46 - (1 - u) * (1 - u) * 0.1 - (u < 0.01 ? Math.abs(Math.sin((k / 2.1 + 0.5) * Math.PI * 8)) * 0.05 : 0), (1 - u) * 0.95); } awn.computeVertexNormals();
    const a = mesh(awn, mat('#fff', { map: skirt.clone(), side: T.DoubleSide }), 0, 2.18, -0.42, g); a.castShadow = true;
    const sign = paint(512, 150, (c, w, h) => { c.fillStyle = G ? '#14235c' : '#4a3a66'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill(); c.lineWidth = 9; c.strokeStyle = G ? '#ffd23f' : '#8b7aa3'; c.stroke(); c.fillStyle = G ? '#fff3d9' : '#b5a6c4'; c.font = `900 84px ${BIG}`; c.textAlign = 'center'; c.fillText(G ? G.name : '準備中', w / 2, 106, w - 50); });
    const board = mesh(new T.PlaneGeometry(1.7, 0.5), new T.MeshBasicMaterial({ map: sign, transparent: true }), 0, 2.86, -0.38, g);
    const top = new T.Group(); top.position.set(0, 0.89, 0.04); g.add(top); const glow = new T.PointLight('#ffd9a0', G ? 1.6 : 0, 3, 1.4); glow.position.set(0, 1.9, 0.35); g.add(glow);
    if (G) { if (G.prop) G.prop(W, top); mesh(new T.PlaneGeometry(1.8, 1.32), mat('#c9562c', { roughness: 1, emissive: '#7a2a16', emissiveIntensity: 0.5 }), 0, 1.52, -0.31, g); for (let i = -2; i <= 2; i++) mesh(new T.SphereGeometry(0.045, 12, 10), new T.MeshBasicMaterial({ color: '#fff1c2' }), i * 0.4, 2.02 - Math.abs(i % 2) * 0.03, 0.46, g); }
    else mesh(new T.PlaneGeometry(1.8, 1.34, 24, 1), mat('#5c4a7d', { roughness: 1 }), 0, 1.52, 0.29, g);
    stalls.push({ id: G && G.id, g, board, glow, x });
  }
  // 燈籠串
  const bulbs = [], lan = new T.SphereGeometry(0.15, 18, 14), cap = new T.CylinderGeometry(0.07, 0.07, 0.04, 12);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) {
    const u = i / 10, x = (u - 0.5) * 11, y = 3.55 - Math.sin(u * Math.PI) * 0.55 + r * 0.25, z = -0.7 - r * 1.9, c = [C.RED, '#ffb52e', '#e5407f'][(i + r) % 3], o = mesh(lan, new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.75, roughness: 0.6 }), x, y, z); o.scale.y = 1.16;
    for (const s of [-1, 1]) mesh(cap, mat('#ffd98a'), x, y + s * 0.17, z); bulbs.push(o);
  }
  const folk = makeFolk(W); let t = 0, qa, va, vb;
  const point = (arm, d) => { qa = qa || new T.Quaternion(); va = va || new T.Vector3(0, -1, 0); vb = vb || new T.Vector3(); arm.rotation.set(0, 0, 0); arm.quaternion.copy(qa.setFromUnitVectors(va, vb.set(Math.max(d[0], -0.25), d[1], d[2]).normalize())); };
  /* players 目前的球員、pick 選到的遊戲、padOf 找球員的手機 */
  function tick(dt, players, pick, padOf, port) {
    t += dt;
    folk.forEach((f, i) => {
      const on = players.some(p => p.c === i), k = t * (on ? 5 : 1.6) + i * 1.3;
      f.g.position.set((i - 1.5) * 0.66, on ? Math.abs(Math.sin(k)) * 0.1 : 0, 0.9 - (i % 2) * 0.18); f.g.rotation.set(0, Math.sin(k * 0.5) * 0.18, 0); f.hip.rotation.set(0, 0, Math.sin(k * 0.5) * 0.04); f.head.rotation.set(0, 0, Math.sin(k * 0.5 + 1) * 0.08);
      f.arm[0].rotation.set(0, 0, on ? -2.5 + Math.sin(k * 2) * 0.25 : -0.16); f.arm[1].rotation.set(0, 0, 0.16);
      const p = players.find(p => p.c === i && padOf(p)), o = p && attitude(padOf(p).presence); if (o) { const d = tipOf(o); point(f.arm[1], [d[0], d[1], -d[2]]); f.arm[0].rotation.set(0, 0, -0.16); } // 手跟著手機指
    });
    for (const s of stalls) { const on = s.id === pick; s.board.scale.setScalar(on ? 1.06 + Math.sin(t * 3) * 0.03 : 1); s.glow.intensity = s.id ? (on ? 2 : 1) : 0; }
    bulbs.forEach((b, i) => { b.position.x += Math.sin(t * 1.3 + i) * 0.0006; b.material.emissiveIntensity = 0.7 + Math.sin(t * 2 + i * 1.7) * 0.12; });
    const got = !port && players.some(p => p.pad); W.look(0, 1.5, got ? 7.7 : 6.3, 0, port ? 1.2 : 1.3, 0, port ? 34 : 38, port ? 0 : -0.225, got ? 0.15 : 0);
    W.frame(dt, 4);
  }
  return { tick, dispose: W.dispose };
}
