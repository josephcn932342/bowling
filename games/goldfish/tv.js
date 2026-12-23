/* 撈金魚，大螢幕這一邊。按住＝網子下水，放開＝撈起來；泡越久、在水裡動越快，紙越容易破。 */
Daji.tv.goldfish = ctx => {
  const party = Party(ctx, { secs: ctx.opts.secs, how: '倒手機移動紙網，按住下水，放開撈起來', unit: ' 分' }), V = goldfishScene(party.list.length), { HX, HZ } = V, v3 = new V.T.Vector3(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fish = [], rand = (a, b) => a + Math.random() * (b - a); let t = 0, poured = false, gold = rand(9, 15), won = null;
  function spawn(kind, x = rand(-HX + 0.3, HX - 0.3), z = rand(-HZ + 0.3, HZ - 0.3), y = -0.24) { const g = V.fish(kind); fish.push({ g, kind, K: KINDS[kind], x, y, z, a: rand(0, 6.28), v: 0.3, turn: 0, fear: 0, by: null, ph: rand(0, 6) }); }
  const mix = () => Math.random() < 0.16 ? 2 : Math.random() < 0.45 ? 1 : 0; for (let i = 0; i < 14 + party.list.length * 2; i++) spawn(i % 7 === 6 ? 2 : i % 2);
  for (const q of party.list) Object.assign(q, { net: V.net(q.p.c), nx: V.px(q.i) * 0.7, nz: 0, h: 0.42, dur: 1, broke: 0, spd: 0, got: 0, bot: { t: rand(0.2, 1), goal: null, hold: 0 } });

  function bot(q, dt) { // 電腦代打：追最近的魚，靠近才下網，不會太準
    const b = q.bot; b.t -= dt; if (q.broke > 0) return party.edge(q, false);
    if (!b.goal || b.goal.by || b.t < -3.5) { const list = fish.filter(f => !f.by); b.goal = list.sort((a, c) => Math.hypot(a.x - q.nx, a.z - q.nz) / a.K.pts - Math.hypot(c.x - q.nx, c.z - q.nz) / c.K.pts)[Math.floor(Math.random() * Math.min(3, list.length))]; b.t = rand(0.45, 1.2); b.ox = rand(-0.16, 0.16); b.oz = rand(-0.16, 0.16); }
    const g = b.goal; if (!g) return; const tx = (g.x + b.ox) / (HX - 0.1), tz = -(g.z + b.oz) / (HZ - 0.1); q.x = lerp(q.x, clamp(tx, -1, 1), 1 - Math.exp(-2.6 * dt)); q.y = lerp(q.y, clamp(tz, -1, 1), 1 - Math.exp(-2.6 * dt));
    const d = Math.hypot(g.x - q.nx, g.z - q.nz); if (b.hold > 0) { b.hold -= dt; if (b.hold <= 0) { party.edge(q, false); b.goal = null; } else party.edge(q, true); } else if (b.t < 0 && d < 0.24) { b.hold = rand(0.32, 0.62); party.edge(q, true); } else party.edge(q, false);
  }
  function tear(q) { q.broke = 1.7; q.dur = 0; Sound.tear(); V.ripple(q.nx, q.nz, 0.8); for (const f of fish) if (f.by === q) { f.by = null; f.y = -0.2; f.fear = 1; } party.float(v3.set(q.nx, 0.5, q.nz), V.cam, '破了！', '#ff9d8a'); }
  function scoop(q) { // 撈起來：網子範圍裡的魚都上來，越重越傷紙
    const list = fish.filter(f => !f.by && Math.hypot(f.x - q.nx, f.z - q.nz) < R_NET * 0.92); Sound.splash(0.8); V.ripple(q.nx, q.nz, 0.7); if (!list.length) return;
    q.dur -= list.reduce((s, f) => s + f.K.w, 0) * (1 + Math.max(0, q.spd - 1.2) * 0.35); if (q.dur <= 0) return tear(q);
    let n = 0; for (const f of list) { f.by = q; f.to = 0; f.sx = f.x - q.nx; f.sz = f.z - q.nz; n += f.K.pts; } party.add(q, n); q.got += list.length; Sound.pop(n); if (n >= 5) Sound.ding(); party.float(v3.set(q.nx, 0.55, q.nz), V.cam, '+' + n, n >= 5 ? '#ffd23f' : '#fff3d9');
  }
  function moveNet(q, dt, play) {
    if (q.cpu) { if (play) bot(q, dt); else party.edge(q, false); }
    const ox = q.nx, oz = q.nz, k = 1 - Math.exp(-(q.hold ? 7 : 11) * dt); q.nx = lerp(q.nx, clamp(q.x, -1, 1) * (HX - 0.12), k); q.nz = lerp(q.nz, -clamp(q.y, -1, 1) * (HZ - 0.12), k); q.spd = lerp(q.spd, Math.hypot(q.nx - ox, q.nz - oz) / Math.max(dt, 0.004), 0.3);
    if (q.broke > 0) { q.broke -= dt; if (q.broke <= 0) q.dur = 1; } const wet = play && q.hold && q.broke <= 0;
    if (play && q.broke <= 0) { if (q.down) { Sound.splash(0.5); V.ripple(q.nx, q.nz, 0.55); for (const f of fish) if (!f.by && Math.random() < 0.45 && Math.hypot(f.x - q.nx, f.z - q.nz) < 0.55) f.fear = 0.7; } if (wet) { q.dur -= dt * (0.1 + Math.max(0, q.spd - 0.35) * 0.3); if (q.dur <= 0) tear(q); } if (q.up && q.dur > 0) scoop(q); }
    q.h = lerp(q.h, q.broke > 0 ? 0.8 : wet ? -0.3 : 0.36, 1 - Math.exp(-13 * dt));
    const { g, paper, torn, mark } = q.net; g.position.set(q.nx, q.h, q.nz); const hx = V.px(q.i) + 0.12, hz = -HZ - 0.5; g.rotation.set(0, Math.atan2(q.nx - hx, q.nz - hz), 0); g.rotateX(q.h > 0 ? 0.1 : 0); paper.visible = q.dur > 0; torn.visible = !paper.visible; paper.material.opacity = 0.35 + 0.5 * Math.max(0, q.dur); paper.material.color.set(q.dur > 0.55 ? '#fffdf4' : q.dur > 0.28 ? '#ffe3b0' : '#ffb39c'); mark.position.set(q.nx, 0.03, q.nz); mark.visible = !wet; mark.material.opacity = q.broke > 0 ? 0.25 : 0.75;
    // 球員：手伸向網子、頭看著網子
    const f = V.folk[q.p.c], dx = q.nx - hx, dz = q.nz - hz; f.g.visible = true; f.g.position.set(V.px(q.i), -0.36, -HZ - 0.72); f.g.rotation.set(0, clamp(dx * 0.22, -0.5, 0.5), 0); f.hip.rotation.set(0.16 + clamp(dz * 0.09, 0, 0.3), 0, 0); f.head.rotation.set(0.24, clamp(dx * 0.2, -0.5, 0.5), 0); f.arm[0].rotation.set(-0.35, 0, -0.3); f.arm[1].rotation.set(-1.15 + (wet ? 0.2 : 0), 0, clamp(dx * 0.35, -0.6, 0.8));
  }
  function swim(f, dt) {
    f.ph += dt * (5 + f.v * 16); f.g.tail.rotation.y = Math.sin(f.ph) * (0.28 + f.v * 0.3);
    if (f.by) { // 飛進碗裡
      f.to += dt / 0.75; const q = f.by, b = V.bowls[q.i].position, u = ease(f.to), x0 = q.nx + f.sx * 0.5, z0 = q.nz + f.sz * 0.5; if (f.x0 === undefined) { f.x0 = x0; f.z0 = z0; }
      f.g.position.set(lerp(f.x0, b.x, u), 0.35 + Math.sin(u * Math.PI) * 0.9 - (1 - u) * 0.1 - u * 0.08, lerp(f.z0, b.z, u)); f.g.rotation.set(Math.sin(f.ph * 2) * 0.3, f.a + f.to * 7, Math.sin(f.ph * 3) * 0.4);
      if (f.to >= 1) { V.S.remove(f.g); fish.splice(fish.indexOf(f), 1); const i = q.got; if (V.bowls[q.i].children.length < 9) { const m = V.fish(f.kind); V.S.remove(m); m.scale.multiplyScalar(0.62); m.position.set(Math.cos(i * 2.4) * 0.11, 0.15, Math.sin(i * 2.4) * 0.11); m.rotation.y = i * 2; V.bowls[q.i].add(m); } if (party.ph === 'play' && f.kind !== 3) { const s = Math.random() < 0.5 ? -1 : 1; spawn(mix(), s * (HX - 0.12), rand(-HZ + 0.3, HZ - 0.3)); } } return;
    }
    f.fear = Math.max(0, f.fear - dt); f.turn -= dt; if (f.turn < 0) { f.turn = rand(0.5, 1.8); f.w = rand(-1.3, 1.3); } let ax = Math.sin(f.a) * 0.6, az = Math.cos(f.a) * 0.6, run = 0;
    for (const q of party.list) { if (q.broke > 0 || !q.hold) continue; const dx = f.x - q.nx, dz = f.z - q.nz, d = Math.hypot(dx, dz) || 0.01, r = 0.2 + Math.min(0.75, q.spd * 0.34); if (d < r + 0.12 && q.spd > 0.45) { run = 1; ax += dx / d * 2.4; az += dz / d * 2.4; } } // 網子動得快，魚就跑
    const e = 0.34; if (f.x > HX - e) ax -= (f.x - HX + e) * 7; if (f.x < e - HX) ax -= (f.x + HX - e) * 7; if (f.z > HZ - e) az -= (f.z - HZ + e) * 7; if (f.z < e - HZ) az -= (f.z + HZ - e) * 7;
    let da = Math.atan2(ax, az) - f.a; da = Math.atan2(Math.sin(da), Math.cos(da)); f.a += clamp(da * (run ? 8 : 2.6) + f.w * (run ? 0 : 0.7), -7, 7) * dt; const goal = f.K.v * (run || f.fear > 0 ? 3 : 0.75 + 0.35 * Math.sin(f.ph * 0.11)); f.v = lerp(f.v, goal, 1 - Math.exp(-(goal > f.v ? 9 : 1.8) * dt));
    f.x = clamp(f.x + Math.sin(f.a) * f.v * dt, -HX + 0.1, HX - 0.1); f.z = clamp(f.z + Math.cos(f.a) * f.v * dt, -HZ + 0.1, HZ - 0.1); f.y = lerp(f.y, -0.2 - (f.kind === 2 ? 0.08 : 0) + Math.sin(f.ph * 0.13) * 0.04, 0.05); f.g.position.set(f.x, f.y, f.z); f.g.rotation.set(0, f.a + Math.sin(f.ph) * 0.07, 0);
  }
  return {
    tick(dt, port) {
      t += dt; const ph = party.tick(dt), play = ph === 'play'; V.folk.forEach(f => { f.g.visible = false; });
      for (const q of party.list) moveNet(q, dt, play); for (const f of [...fish]) swim(f, dt);
      if (play) {
        gold -= dt; if (gold < 0) { gold = rand(13, 20); if (!fish.some(f => f.kind === 3)) { spawn(3); Sound.ding(); } }
        if (!poured && party.left < 15) { poured = true; party.say('老闆倒魚啦！', 'top'); setTimeout(() => party.ph === 'play' && party.left < 14 && party.say(''), 1500); Sound.splash(1.4); for (let i = 0; i < 9; i++) { const x = rand(-1, 1), z = rand(-0.6, 0.6); spawn(i === 0 ? 3 : mix(), x, z, 0.8); fish[fish.length - 1].fear = 0.8; V.ripple(x, z, 0.8); } }
        party.live(q => ({ d: Math.round(Math.max(0, q.dur) * 100) / 100, b: q.broke > 0 ? 1 : 0 }));
      }
      if (party.done) { // 冠軍跳起來
        won = won || party.best(); const f = V.folk[won.p.c]; V.folk.forEach(k => { k.g.visible = k === f; }); f.g.position.set(0, 0.3 + Math.abs(Math.sin(t * 5)) * 0.16, 0.4); f.g.rotation.set(0, Math.sin(t * 2) * 0.35, 0); f.hip.rotation.set(0, 0, 0); f.head.rotation.set(0, 0, 0); f.arm[0].rotation.set(0, 0, -2.6 + Math.sin(t * 10) * 0.2); f.arm[1].rotation.set(0, 0, 2.6 - Math.sin(t * 10) * 0.2); for (const q of party.list) q.net.g.visible = q.net.mark.visible = false;
        V.look(0, 1.6, 4.2, 0, 1.05, 0.3, 36, port ? 0 : 0.24); if (!calm && t % 3 < dt) V.confetti(0, 2, 0.6);
      } else party.look(V, 0, 4.7, 3.55, 0, 0.02, -0.42, 37);
      V.frame(dt, 4);
    },
    phone(p) { const q = party.list.find(q => q.p === p); return { hold: q.hold, pw: Math.max(0, q.dur), label: q.broke > 0 ? '破了' : q.hold ? '撈！' : '按住', st: q.broke > 0 ? '換新的網子…' : q.hold ? '網子在水裡' : '紙網 ' + Math.round(Math.max(0, q.dur) * 100) + '%' }; },
    stop() { V.dispose(); }, party, fish
  };
};
