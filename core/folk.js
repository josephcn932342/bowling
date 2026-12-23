/* 四個水果頭球員，所有遊戲共用。makeFolk(world) 會在那個場景裡放四個人，順序跟 FRUITS 一樣。
   每個人：g 整個人、hip 上半身、head 頭、arm [左, 右]、leg [左, 右]；面向 +z。 */
function makeFolk(W) {
  const { T, S, mat, mesh, paint } = W, { NAVY, CREAM, RED } = W.C;
  const dark = mat('#1d1433', { roughness: 0.35 }), white = mat('#fff9ec'), shoe = mat(RED), sole = mat(CREAM), pants = mat(NAVY);
  const sph = new T.SphereGeometry(1, 28, 20), cone = new T.ConeGeometry(1, 1, 8);
  function fruitHead(i, h) {
    const f = FRUITS[i], skin = mat(f.c, { roughness: 0.5 }), leaf = mat(i === 3 ? '#8fcf4f' : '#4d9a2a');
    const add = (g, m, x, y, z, sx, sy, sz, rx = 0, rz = 0, ry = 0) => { const o = mesh(g, m, x, y, z, h); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; return o; };
    if (i === 0) {
      skin.map = paint(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(168,93,0,.55)'; g.lineWidth = 5; for (let k = -8; k < 17; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + 128, w); g.moveTo(k * 32, 0); g.lineTo(k * 32 - 128, w); g.stroke(); } });
      add(sph, skin, 0, 0.02, 0, 0.235, 0.29, 0.235);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 7 - r * 2; k++) { const a = k / (7 - r * 2) * 6.283 + r; add(cone, leaf, Math.cos(a) * (0.09 - r * 0.035), 0.36 + r * 0.06, Math.sin(a) * (0.09 - r * 0.035), 0.045, 0.24, 0.02, Math.sin(a) * (0.65 - r * 0.25), -Math.cos(a) * (0.65 - r * 0.25)); }
    } else if (i === 1) {
      add(sph, skin, 0, 0, 0, 0.29, 0.235, 0.28);
      for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; add(sph, leaf, Math.cos(a) * 0.105, 0.222, Math.sin(a) * 0.105, 0.115, 0.022, 0.075, 0, 0, -a).rotation.order = 'YXZ'; }
      add(new T.CylinderGeometry(1, 1.3, 1, 8), mat('#6b4423'), 0, 0.26, 0, 0.022, 0.09, 0.022);
    } else if (i === 2) {
      const g = new T.SphereGeometry(1, 48, 32), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), s = 1 + 0.028 * Math.sin(x * 7 + y * 4) * Math.sin(y * 6 + z * 7); p.setXYZ(k, x * s, y * s, z * s); } g.computeVertexNormals();
      add(g, skin, 0, 0, 0, 0.265, 0.26, 0.26); add(new T.CylinderGeometry(1, 1.3, 1, 8), mat('#6b4423'), 0, 0.28, 0, 0.018, 0.08, 0.018);
      add(sph, leaf, 0.1, 0.31, 0, 0.12, 0.016, 0.055, 0.1, 0.35); add(sph, leaf, -0.09, 0.3, 0.02, 0.1, 0.016, 0.05, 0, -0.4);
    } else {
      add(sph, skin, 0, 0, 0, 0.245, 0.275, 0.245);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const a = (k + r * 0.5) / 6 * 6.283 + 0.52, y = [0.17, 0.02, -0.12][r], q = [0.2, 0.25, 0.225][r]; if (r && Math.abs(a % 6.283 - 1.571) < 0.75) continue; add(cone, leaf, Math.cos(a) * q, y + 0.05, Math.sin(a) * q, 0.045, 0.17, 0.018, Math.sin(a) * 0.55, -Math.cos(a) * 0.55, -a + 1.571).rotation.order = 'XZY'; }
      for (let k = 0; k < 5; k++) { const a = k * 1.257; add(cone, leaf, Math.cos(a) * 0.05, 0.31, Math.sin(a) * 0.05, 0.035, 0.18, 0.02, Math.sin(a) * 0.4, -Math.cos(a) * 0.4); }
    }
    const fz = [0.215, 0.262, 0.245, 0.23][i];
    for (const s of [-1, 1]) { add(sph, white, s * 0.088, 0.03, fz - 0.02, 0.048, 0.058, 0.026); add(sph, dark, s * 0.083, 0.026, fz + 0.002, 0.026, 0.036, 0.014); add(sph, mat('#ff9d8a'), s * 0.155, -0.045, fz - 0.05, 0.034, 0.022, 0.014); }
    const m = add(new T.TorusGeometry(0.045, 0.012, 8, 16, Math.PI), dark, 0, -0.045, fz - 0.002, 1, 1, 1); m.rotation.z = Math.PI;
  }
  function person(i) {
    const f = FRUITS[i], g = new T.Group(), skin = mat(f.c), P = { g };
    const shirt = mat(CREAM), trim = mat(f.d); S.add(g);
    P.hip = new T.Group(); P.hip.position.y = 0.34; g.add(P.hip);
    const body = mesh(new T.LatheGeometry([[0, 0], [0.17, 0.0], [0.205, 0.08], [0.2, 0.22], [0.165, 0.36], [0.1, 0.44], [0, 0.46]].map(p => new T.Vector2(...p)), 28), shirt, 0, 0, 0, P.hip); body.castShadow = true;
    const belt = mesh(new T.CylinderGeometry(0.203, 0.2, 0.055, 28), trim, 0, 0.1, 0, P.hip); belt.castShadow = true;
    const badge = mesh(new T.CircleGeometry(0.062, 24), skin, 0, 0.26, -0.193, P.hip); badge.rotation.y = Math.PI; badge.rotation.x = 0.2;
    P.head = new T.Group(); P.head.position.y = 0.66; P.hip.add(P.head); fruitHead(i, P.head);
    P.leg = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * 0.095, 0.36, 0); g.add(l); mesh(new T.CylinderGeometry(0.075, 0.065, 0.3, 14), pants, 0, -0.16, 0, l).castShadow = true; const a = mesh(sph, shoe, 0, -0.315, 0.03, l); a.scale.set(0.072, 0.05, 0.115); a.castShadow = true; mesh(sph, sole, 0, -0.345, 0.03, l).scale.set(0.076, 0.018, 0.12); return l; });
    P.arm = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * 0.215, 0.36, 0); P.hip.add(a); const sl = mesh(sph, shirt, 0, -0.03, 0, a); sl.scale.set(0.075, 0.1, 0.075); const u = mesh(new T.CylinderGeometry(0.045, 0.04, 0.34, 12), skin, 0, -0.2, 0, a); u.castShadow = true; mesh(sph, skin, 0, -0.38, 0, a).scale.setScalar(0.057); a.rotation.z = s * 0.12; return a; });
    return P;
  }
  return FRUITS.map((_, i) => person(i));
}
