/* 骰子牛，大螢幕這一邊。手機往哪倒，肉就往哪翻；貼著鐵板的那一面才會熟。
   面的編號跟 BoxGeometry 的材質順序一樣：0 +x、1 -x、2 +y、3 -y、4 +z、5 -z（肉自己的座標）。 */
Daji.tv.dicebeef = ctx => {
  const party = Party(ctx, { secs: ctx.opts.secs, how: '手機往哪邊倒，肉就往哪邊翻，每一面都要熟', unit: ' 分' }), V = dicebeefScene(party.list.length), T = V.T, { P, S, OK, BURN } = BEEF, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a), v3 = new T.Vector3(), qi = new T.Quaternion(), qa = new T.Quaternion(), ax = new T.Vector3(), DIR = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
  const faceAt = (q, x, y, z) => { v3.set(x, y, z).applyQuaternion(qi.copy(q).invert()); const a = [v3.x, -v3.x, v3.y, -v3.y, v3.z, -v3.z]; return a.indexOf(Math.max(...a)); }; // 現在朝那個方向的是哪一面
  let t = 0, flare = 0, next = rand(11, 15), warned = false, won = null;
  const fresh = q => { q.cook = [0, 0, 0, 0, 0, 0]; q.cx = 1; q.cz = 1; q.rot = new T.Quaternion(); q.mv = null; q.drop = 1; q.m = V.cube(); };
  const place = q => { const free = []; for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) if (!q.hot.some(h => h[0] === x && h[1] === z)) free.push([x, z]); return free[Math.floor(Math.random() * free.length)]; };
  for (const q of party.list) { Object.assign(q, { grill: V.grill(q.i, q.p.c), hot: [[0, 1], [2, 0]], ht: rand(5, 8), wait: 0, n: 0, sm: 0, tool: V.tool(q.p.c), bot: { t: 1 }, fly: [] }); fresh(q); V.folk[q.p.c].arm[1].add(q.tool); }

  function roll(q, k) {
    if (q.mv || q.drop > 0 || q.out) return; const [dx, dz] = DIR[k], x = q.cx + dx, z = q.cz + dz; if (x < 0 || x > 2 || z < 0 || z > 2) { q.bump = [dx, dz, 0.18]; q.wait = 0.3; return; }
    q.mv = { dx, dz, u: 0, x0: q.cx, z0: q.cz, r0: q.rot.clone() }; q.cx = x; q.cz = z; q.wait = 0.42; Sound.flip();
  }
  const at = (q, y = 0.75) => q.m.getWorldPosition(v3).setY(y);
  function cooked(q, was, now) { // 每一面剛好熟就 +10，煎過頭扣 5
    if (was < OK && now >= OK) { party.add(q, 10); Sound.pop(1); party.float(at(q), V.cam, '+10', '#fff3d9'); }
    if (was <= BURN && now > BURN) { party.add(q, -5); party.float(at(q), V.cam, '焦了 -5', '#ff9d8a'); }
  }
  function serve(q) { // 六面都熟就上桌：沒有焦的多 30，有焦的多 10
    const bad = q.cook.some(c => c > BURN), s = bad ? 10 : 30; party.add(q, s); q.n++; Sound.ding(); Sound.pop(4); party.float(at(q, 1.05), V.cam, (bad ? '上桌 +' : '完美上桌 +') + s, bad ? '#fff3d9' : '#ffd23f'); q.out = { m: q.m, u: 0, from: q.m.position.clone(), k: q.n }; for (let i = 0; i < 5; i++) V.puff(v3.x, 0.4, v3.z, false);
  }
  // 電腦代打：往前想三步，找最快能煎到生面的路；反應時間和失誤讓它不會太強
  const turn = (f, k) => { const [px, nx, py, ny, pz, nz] = f; return k === 'r' ? [py, ny, nx, px, pz, nz] : k === 'l' ? [ny, py, px, nx, pz, nz] : k === 'd' ? [px, nx, nz, pz, py, ny] : [px, nx, pz, nz, ny, py]; }; // [右 左 上 下 前 後] 各是哪一面
  function plan(q) {
    let best = null; const go = (f, x, z, n, cost, first) => { for (const k in DIR) { const X = x + DIR[k][0], Z = z + DIR[k][1]; if (X < 0 || X > 2 || Z < 0 || Z > 2) continue; const g = turn(f, k), c = q.cook[g[3]], hot = q.hot.some(h => h[0] === X && h[1] === Z), w = cost + 0.45 + (c >= OK ? (c > 1.1 ? 0.9 : 0.25) + (hot ? 0.3 : 0) : 0); if (c < OK) { const v = w + (OK - c) / (hot ? 0.78 : 0.3) * 0.6; if (!best || v < best.v) best = { v, k: first || k }; } else if (n < 3) go(g, X, Z, n + 1, w, first || k); } };
    go([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(d => faceAt(q.rot, ...d)), q.cx, q.cz, 1, 0, ''); return best && best.k;
  }
  function bot(q, dt) {
    const b = q.bot; b.t -= dt; if (b.t > 0 || q.mv || q.out || q.drop > 0) return; const now = q.cook[faceAt(q.rot, 0, -1, 0)]; if (now < OK) { b.t = 0.1; b.late = 0; return; }
    if (!b.late) { b.late = 1; b.t = rand(0.15, 0.95); return; } roll(q, Math.random() < 0.14 ? 'rlud'[Math.floor(Math.random() * 4)] : plan(q) || 'r'); b.late = 0; b.t = rand(0.3, 0.5);
  }
  function step(q, dt, play) {
    q.wait -= dt; const g = q.grill, gx = V.gx(q.i), gz = 0.2;
    if (play) {
      if (q.cpu) bot(q, dt); else { const big = Math.max(Math.abs(q.x), Math.abs(q.y)), k = Math.abs(q.x) > Math.abs(q.y) ? (q.x > 0 ? 'r' : 'l') : q.y > 0 ? 'u' : 'd'; if (big < 0.26) { q.arm = ''; } else if (big > 0.48 && (q.arm !== k || q.wait <= 0)) { if (q.wait <= 0 || q.arm !== k && !q.mv) { q.arm = k; roll(q, k); } } } // 倒過去翻一次，一直倒著就繼續翻
      q.ht -= dt; if (q.ht < 0) { q.ht = rand(5, 8); const i = Math.floor(Math.random() * 2); q.hot[i] = place(q); }
    }
    g.spots.forEach((s, i) => { s.position.x = lerp(s.position.x, (q.hot[i][0] - 1) * P, 1 - Math.exp(-6 * dt)); s.position.z = lerp(s.position.z, (q.hot[i][1] - 1) * P, 1 - Math.exp(-6 * dt)); }); V.burn(g, dt, flare > 0 ? 1 : 0);
    const f = V.folk[q.p.c]; f.g.visible = true; f.g.position.set(gx + 0.1, -0.52, -1.62); f.g.rotation.set(0, 0, 0); f.hip.rotation.set(0.14, 0, 0); f.head.rotation.set(0.26, clamp((q.cx - 1) * 0.18, -0.3, 0.3), Math.sin(t * 2 + q.i) * 0.04); f.arm[0].rotation.set(-0.2, 0, -0.25); f.arm[1].rotation.set(-1.1 + (q.mv ? Math.sin(q.mv.u * Math.PI) * 0.6 : Math.sin(t * 3 + q.i) * 0.05), 0, 0.15 + (q.cx - 1) * 0.12);
    if (q.out) { const o = q.out; o.u += dt / 0.6; const d = g.dish.position, u = ease(o.u), k = (o.k - 1) % 6; o.m.position.set(lerp(o.from.x, d.x + (k % 3 - 1) * 0.2, u), lerp(o.from.y, 0.02 + Math.floor(k / 3) * 0.17, u) + Math.sin(u * Math.PI) * 0.8, lerp(o.from.z, d.z + 0.04, u)); o.m.scale.setScalar(1 - 0.6 * u); o.m.rotation.y += dt * 9 * (1 - u); if (o.u >= 1) { if (o.k > 6) V.S.remove(q.fly.shift()); q.fly.push(o.m); q.out = null; fresh(q); } return; }
    const m = q.m; let y = S / 2, x = (q.cx - 1) * P, z = (q.cz - 1) * P, flying = false;
    if (q.drop > 0) { q.drop -= dt * 2.4; y += Math.max(0, q.drop) ** 2 * 2.2; flying = q.drop > 0; if (!flying) { Sound.flip(); V.puff(gx + x, 0.1, gz + z, false); } }
    if (q.mv) { // 沿著底邊翻 90 度
      const v = q.mv; v.u = Math.min(1, v.u + dt / 0.2); const a = v.u * Math.PI / 2, k = (1 - Math.cos(a) + Math.sin(a)) / 2; y = S / 2 * (Math.cos(a) + Math.sin(a)); x = (v.x0 - 1 + v.dx * k) * P; z = (v.z0 - 1 + v.dz * k) * P; q.rot.copy(v.r0).premultiply(qa.setFromAxisAngle(ax.set(v.dz, 0, -v.dx), a)); flying = true; if (v.u >= 1) { q.mv = null; flying = false; V.puff(gx + x, 0.08, gz + z, false, 0.8); }
    }
    if (q.bump) { q.bump[2] -= dt; const k = Math.sin(Math.max(0, q.bump[2]) / 0.18 * Math.PI) * 0.06; x += q.bump[0] * k; z += q.bump[1] * k; if (q.bump[2] <= 0) q.bump = null; }
    m.position.set(gx + x, y, gz + z); m.quaternion.copy(q.rot); m.scale.setScalar(1);
    const face = faceAt(q.rot, 0, -1, 0), hot = q.hot.some(h => h[0] === q.cx && h[1] === q.cz); q.face = face; q.isHot = hot;
    if (play && !flying) { const was = q.cook[face]; q.cook[face] = Math.min(2, was + dt * (was >= OK ? 0.5 : 1) * (hot ? (flare > 0 ? 1.35 : 0.78) : 0.3)); q.sm -= dt; if (q.sm < 0) { q.sm = q.cook[face] > BURN ? 0.12 : hot ? 0.3 : 0.8; V.puff(gx + x, 0.12, gz + z, q.cook[face] > BURN); } cooked(q, was, q.cook[face]); if (q.cook.every(c => c >= OK)) serve(q); }
    for (let i = 0; i < 6; i++) V.tint(m.material[i], i, q.cook[i]);
  }
  return {
    tick(dt, port) {
      t += dt; const ph = party.tick(dt), play = ph === 'play'; V.folk.forEach(f => { f.g.visible = false; }); for (const q of party.list) step(q, dt, play);
      if (play) { // 老闆噴火：先預告，再噴三秒
        next -= dt; if (flare > 0) { flare -= dt; if (flare <= 0) party.say(''); } if (next < 1.6 && !warned && party.left > 5) { warned = true; party.say('老闆要噴火了！', 'top'); Sound.beep(); } if (next < 0) { next = rand(13, 18); if (warned) { flare = 3; party.say('大火！', 'top'); Sound.fire(); } warned = false; }
        Sound.sizzle(flare > 0 ? 0.13 : party.list.some(q => q.isHot) ? 0.06 : 0.025);
        const r2 = c => Math.round(c * 100) / 100; party.live(q => q.m ? { f: [[1, 0, 0], [-1, 0, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, -1, 0]].map(d => r2(q.cook[faceAt(q.rot, ...d)])), n: q.n, w: flare > 0 ? 2 : q.isHot ? 1 : 0 } : {}); // 右、左、上（往前倒）、下、朝天、貼鐵板
      } else Sound.sizzle(0);
      if (party.done) { won = won || party.best(); const f = V.folk[won.p.c]; V.folk.forEach(k => { k.g.visible = k === f; }); f.g.position.set(0, 0.02 + Math.abs(Math.sin(t * 5)) * 0.16, 1.1); f.g.rotation.set(0, Math.sin(t * 2) * 0.35, 0); f.hip.rotation.set(0, 0, 0); f.head.rotation.set(0, 0, 0); f.arm[0].rotation.set(0, 0, -2.6 + Math.sin(t * 10) * 0.2); f.arm[1].rotation.set(0, 0, 2.6 - Math.sin(t * 10) * 0.2); V.look(0, 1.35, 4.9, 0, 0.82, 0.9, 36, port ? 0 : 0.24); if (!calm && t % 3 < dt) V.confetti(0, 1.8, 1.1); }
      else { const d = [0.8, 0.92, 1.13, 1.27][party.list.length - 1], ty = party.list.length > 1 ? 0.42 : 0.28; party.look(V, 0, ty + 2.75 * d, -0.3 + 4.6 * d, 0, ty, -0.3, 38); }
      V.frame(dt, 4);
    },
    phone(p) { const q = party.list.find(q => q.p === p), c = q.cook ? q.cook[q.face || 0] : 0, k = q.x > 0.48 ? '往右' : q.x < -0.48 ? '往左' : q.y > 0.48 ? '往前' : q.y < -0.48 ? '往後' : ''; return { label: k || (c > BURN ? '焦了' : c >= OK ? '翻面！' : '煎著'), hold: c >= OK, pw: Math.min(1, c / OK), st: `${q.cook ? q.cook.filter(c => c >= OK).length : 0} 面熟了` }; },
    stop() { V.dispose(); }, party, roll
  };
};
