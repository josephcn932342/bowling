/* 保齡球，大螢幕這一邊：輪流、丟球、計分表。ctx 是外殼給的工具，見 README.md。 */
Daji.tv.bowling = ctx => {
  const { LANE, PIN, Sim } = Physics, { players, padOf, opts, phoneless } = ctx, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  ctx.root.innerHTML = `
  <header id="board"><div id="rows"></div><div id="chips"></div></header>
  <div id="call" role="status" hidden></div>
  <section id="turn"><svg id="deck" viewBox="0 0 64 56" role="img" aria-label="場上的球瓶">${dots(16, 15, 32, 50, 6)}</svg><h2 id="tn"></h2><p id="tf"></p><p id="hint"></p></section>
  <form id="manual" hidden onsubmit="return false">
    <label for="mx">站位<input id="mx" type="range" min="-1" max="1" step="0.01" value="0"></label>
    <label for="ma">角度<input id="ma" type="range" min="-1" max="1" step="0.01" value="0"></label>
    <label for="ms">曲球<input id="ms" type="range" min="-1" max="1" step="0.05" value="0"></label>
    <progress id="power" max="1" value="0" aria-label="力道"></progress><button id="charge" type="button">蓄力，放開出手（空白鍵）</button>
  </form>`;
  function dots(sx, sy, ox, oy, r) { return Physics.SPOTS.map(([x, z]) => `<circle cx="${ox + x / 0.3048 * sx}" cy="${oy + (z + LANE.L) / 0.264 * sy}" r="${r}"/>`).join(''); }
  const V = bowlingScene(), sim = new Sim(), seen = {};
  // ph：aim 瞄準 → swing 播揮臂動畫（滑動或鍵盤）→ roll 球在滾 → result 結果 → sweep 整理球瓶 → over 結束
  const S = { players, ph: 'aim', cur: -1, bump: !!opts.bump, res: null, stand: null, aim: [0, 0], t: 0, turn: 0, changed: true, let: 0 };
  const P = () => S.players[S.cur], ranks = () => players.map(p => ({ name: p.name, c: p.c, score: Rules.score(p.card) })).sort((a, b) => b.score - a.score);

  // ── 手機來的資料 ──
  const throwOf = q => { const g = q.presence.g; return g && g.th && typeof g.th === 'object' ? g.th : {}; }, holding = q => !!(q.presence.g && q.presence.g.hold);
  // 自己的手機在線上就只收自己的；斷線或共用手機時，任何一支都能代打
  const allowed = id => { const p = P(); return !!p && (p.pad === id || !padOf(p)); };
  function sync(pads) {
    for (const q of pads) {
      const th = throwOf(q); if (seen[q.peer] === undefined) seen[q.peer] = th.id || 0; if (!th.id || th.id === seen[q.peer]) continue; seen[q.peer] = th.id;
      if (S.ph === 'aim' && allowed(q.peer)) fire({ v: num(th.v, 3, 12, 7), s: num(th.s, -1, 1), a: num(th.a, -0.06, 0.06), m: text(th.m, 12) }, !!th.live);
    }
    ui();
  }
  function follow() { // 每一格都讀最新的姿態與瞄準
    const pads = Net.pads().filter(q => allowed(q.peer)), q = padOf(P()) || pads.find(holding) || pads[0]; S.o = null; if (!q) { if (!phoneless()) S.hold = false; return; }
    const l = q.presence.l || {}, h = holding(q); if (Array.isArray(l.aim)) S.aim = [num(l.aim[0], -1, 1), num(l.aim[1], -1, 1)]; if (h !== S.hold) { S.hold = h; drawTurn(); } S.phi = num(l.phi, -180, 180, 60); S.o = attitude(q.presence);
  }
  function phone(p, q) { // 大螢幕上那支立體手機要顯示什麼
    const cur = S.ph === 'over' ? null : P(), me = cur === p || (cur && !padOf(cur)), hold = holding(q), l = q.presence.l || {}, a = Array.isArray(l.aim) ? [num(l.aim[0], -1, 1), num(l.aim[1], -1, 1)] : [0, 0], turn = me && S.ph === 'aim';
    return {
      big: !!me, hold, pw: hold ? l.pw : 0, label: S.let > 0 && cur === p ? '放！' : hold ? '揮！' : turn ? '按住' : '等待', key: a.join(),
      st: hold ? '按住了，揮！' : S.ph === 'roll' && cur === p ? `出手 ${S.spd} 公里` : q.presence.m === 'ask' ? '還沒開體感' : turn ? (q.presence.m === 'no' ? '用滑動丟球' : '瞄準中') : '等待中',
      draw(g, w, h, f) { g.fillStyle = '#14235c'; g.beginPath(); g.roundRect(20, 126, w - 40, 98, 16); g.fill(); const x = w / 2 + a[0] * 62; g.strokeStyle = '#ee4326'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, 208); g.lineTo(x + a[1] * 60, 146); g.stroke(); g.fillStyle = f.c; g.beginPath(); g.arc(x, 206, 11, 0, 7); g.fill(); }
    };
  }

  // ── 流程 ──
  function nextTurn() {
    let best = -1, bi = 99;
    S.players.forEach((p, i) => { const f = Rules.current(p.card); if (f >= 0 && f < bi) { bi = f; best = i; } });
    // 同一局第二球要接著打
    if (S.cur >= 0 && P() && P().card && !S.changed) { const f = Rules.current(P().card); if (f >= 0 && P().card[f].length) { best = S.cur; bi = f; } }
    if (best < 0) return over();
    S.cur = best; const p = P();
    sim.rack(S.stand || undefined);
    S.stand = sim.pins.map(q => !q.dead); S.ph = 'aim'; S.t = 0; S.lab = `第 ${bi + 1} 局，第 ${p.card[bi].length + 1} 球`; S.turn = (S.turn || 0) + 1; S.hold = false; S.phi = 60; S.aim = [0, 0]; S.auto = 0;
    for (const q of Net.pads()) seen[q.peer] = throwOf(q).id || 0; // 之前丟的不算
    V.setBall(p.c); $('mx').value = $('ma').value = 0; Sound.turn(); keep(); ui();
  }
  function fire(o, live) {
    if (S.ph !== 'aim') return; S.shot = o; S.t = 0;
    if (live) launch(); else { S.ph = 'swing'; ui(); }
  }
  function launch() {
    const o = S.shot, x = S.aim[0] * 0.44, a = S.aim[1] * 0.06 + (o.a || 0);
    sim.bumpers = S.bump; sim.launch({ x, a, v: o.v, s: o.s || 0 }); S.ph = 'roll'; S.t = 0; S.let = 0.9; S.spd = Math.round(o.v * 3.6);
    S.from = V.ball.position.clone(); Sound.whoosh(); setTimeout(() => Sound.drop(), 120); ui();
  }
  function settled() {
    const p = P(), f = Rules.current(p.card), before = Rules.pinsUp(p.card, f);
    const k = Math.min(sim.knocked, before); p.card[f].push(k);
    const mark = Rules.marks(p.card, f).pop();
    let t, kind;
    if (mark === 'X') { p.streak = (p.streak || 0) + 1; kind = 'strike'; t = p.streak >= 3 ? p.streak === 3 ? '火雞！' : p.streak + ' 連全倒！' : p.streak === 2 ? '連兩次全倒！' : '全倒！'; }
    else {
      p.streak = 0;
      if (mark === '/') { kind = 'spare'; t = '補中！'; } else if (!k) { kind = 'zero'; t = sim.gutter ? '洗溝' : '沒碰到'; } else { kind = 'some'; t = k + ' 支'; }
    }
    const keepUp = !Rules.frameDone(p.card, f) && Rules.pinsUp(p.card, f) < 10 || (k === 0 && !Rules.frameDone(p.card, f));
    S.stand = keepUp ? sim.standing.slice() : null;
    S.res = { id: (S.res ? S.res.id : 0) + 1, t, k: kind }; S.ph = 'result'; S.t = 0;
    if (kind === 'strike') { Sound.strike(); if (!calm) V.confetti(0, 1.1, -17.2); } else if (kind === 'spare') { Sound.good(); if (!calm) V.confetti(0, 0.9, -17.2); } else if (kind === 'zero') Sound.sad();
    keep(); ui();
  }
  function over() { S.ph = 'over'; S.t = 0; ui(); ctx.finish(ranks()); }
  const keep = () => { if (players.some(p => p.card[0].length)) ctx.save({ cards: players.map(p => p.card), cur: S.cur, stand: S.stand }); };

  // ── 每一格畫面 ──
  function tick(dt, port) {
    S.t += dt; const p = P(), who = V.folk[p.c];
    let stiff = 4; S.let = Math.max(0, S.let - dt);
    V.bump.visible = S.bump; if (S.ph === 'aim') follow();
    V.folk.forEach((f, i) => { f.g.visible = f === who; });
    {
      const x = S.aim[0] * 0.44, a = S.aim[1] * 0.06; S.bx = S.bx === undefined ? x : lerp(S.bx, x, 1 - Math.exp(-14 * dt));
      who.g.position.set(S.bx - 0.225, 0, 0.62); who.g.rotation.set(0, Math.PI, 0); who.hip.rotation.set(0.12, 0, 0); who.g.position.y = 0; who.head.rotation.set(-0.08, 0, 0);
      who.leg[0].rotation.x = 0; who.leg[1].rotation.x = 0; who.arm[1].rotation.set(0.2, 0, 0.5);
      V.aim.visible = S.ph === 'aim' || S.ph === 'swing'; V.aim.position.x = S.bx; V.aim.rotation.y = -a;
      let tgt = 58;
      if (S.ph === 'aim') { if (S.hold) tgt = Math.max(-115, Math.min(150, S.phi)); else if (S.o) { const t = tipOf(S.o); tgt = Math.max(-100, Math.min(125, Math.atan2(-t[2], -t[1]) * 180 / Math.PI)); S.side = lerp(S.side || 0, Math.max(-0.7, Math.min(0.7, t[0])), 0.2); } else tgt = 58 + Math.sin(S.t * 2) * 4; if (S.auto) tgt = 58 - S.auto * 118; }
      if (S.ph === 'swing') { const u = S.t; tgt = u < 0.42 ? lerp(58, -72, ease(u / 0.42)) : lerp(-72, 40, ((u - 0.42) / 0.17) ** 1.4); if (u > 0.57) launch(); }
      if (S.ph === 'roll' || S.ph === 'result') tgt = S.t < 0.3 && S.ph === 'roll' ? 135 : 70;
      S.arm = lerp(S.arm === undefined ? 58 : S.arm, tgt, S.ph === 'swing' ? 1 : 1 - Math.exp(-22 * dt));
      if (S.ph !== 'aim' || S.hold || !S.o) S.side = (S.side || 0) * 0.8; who.arm[0].rotation.set(-S.arm * Math.PI / 180 - 0.12, 0, -S.side);
      const lunge = S.ph === 'roll' ? Math.max(0, 1 - S.t * 0.8) : S.ph === 'swing' ? ease((S.t - 0.35) / 0.2) : 0;
      who.leg[0].rotation.x = 0.55 * lunge; who.leg[1].rotation.x = -0.6 * lunge; who.g.position.y = -0.05 * lunge; who.hip.rotation.x = 0.12 + 0.35 * lunge;
      if (S.ph === 'aim' || S.ph === 'swing') {
        who.g.updateWorldMatrix(true, true); const v = V.ball.position.set(0, -0.5, 0); who.arm[0].localToWorld(v); V.ball.visible = true; V.ball.rotation.set(S.arm / 60, 0.4, 0);
        const wide = port ? 0.4 : 0; V.look(S.bx * 0.45 + 0.28, 1.62 + wide * 0.5, 3.25 + wide, S.bx * 0.25 + 0.05, 0.42, -6, 36, 0, port && phoneless() ? 0.17 : 0);
        if (S.t < 0.05) stiff = 1.5;
      } else ballCam(dt, port);
      if (S.ph === 'sweep') sweep();
      if (S.ph === 'over') {
        const w = ranks()[0], f = V.folk[w.c]; V.folk.forEach(q => q.g.visible = q === f); f.g.position.set(0.1, Math.abs(Math.sin(S.t * 5)) * 0.14, 0.9); f.g.rotation.y = Math.sin(S.t * 2) * 0.35;
        f.arm[0].rotation.set(0, 0, -2.6 + Math.sin(S.t * 10) * 0.2); f.arm[1].rotation.set(0, 0, 2.6 - Math.sin(S.t * 10) * 0.2); f.hip.rotation.x = 0; V.ball.visible = false; V.aim.visible = false;
        V.look(0.1, 1.05, 3.9, 0.1, 0.8, 0.5, 36, port ? 0 : 0.24);
        if (!calm && S.t % 3 < dt) V.confetti(0.1, 1.5, 0.7);
      }
    }
    if (S.ph === 'roll') { sim.advance(dt); sounds(); if (sim.phase === 'done') { Sound.roll(0, 0); settled(); } }
    else if (S.ph === 'result' && S.t > (S.res.k === 'strike' ? 2.5 : 1.8)) { S.ph = 'sweep'; S.t = 0; S.down = sim.pins.map((q, i) => q.up && !sim.standing[i]); const f = Rules.current(P().card); S.changed = f < 0 || !P().card[f].length; if (S.changed) S.stand = null; ui(); }
    if (S.ph !== 'sweep') V.pins.forEach((m, i) => { const q = sim.pins[i]; m.visible = q.up && q.py > LANE.PIT_Y + 0.05; m.position.set(q.px, q.py, q.pz); m.quaternion.set(q.qx, q.qy, q.qz, q.qw); });
    if (S.auto && S.ph === 'aim') { S.auto = Math.min(1, S.auto + dt / 1.1); $('power').value = S.auto; }
    V.frame(dt, stiff);
  }
  function ballCam(dt, port) {
    const b = sim.ball, B = V.ball;
    if (S.ph === 'roll') {
      B.visible = !b.dead; const k = Math.min(1, S.t / 0.16);
      B.position.set(b.px, b.py, b.pz); if (k < 1 && S.from) B.position.lerpVectors(S.from, B.position, k);
      B.quaternion.set(b.qx, b.qy, b.qz, b.qw);
    }
    if (S.ph === 'over') return;
    const z = b.dead ? -20 : b.pz, end = Math.max(-15.3, Math.min(3.1, z + 2.9)), k = ease((3.1 - end) / 9);
    if (S.ph === 'sweep') V.look(0, 1.0, -15.1, 0, 0.2, -18.7, 40);
    else V.look(lerp(0.28, 0.12, k), lerp(1.6, 1.02, k), S.t < 0.45 && S.ph === 'roll' ? 3.2 : end, b.dead ? 0 : b.px * 0.4, lerp(0.4, 0.14, k), Math.max(-18.8, end - 5), port ? 44 : 40);
  }
  function sweep() {
    // 夾起還站著的 → 掃掉倒瓶 → 放回（或擺新的十支）
    const t = S.t, up = ease(t / 0.4) - ease((t - 1.35) / 0.45), z = lerp(-17.95, -19.9, ease((t - 0.45) / 0.65)), keepUp = !!S.stand;
    V.bar.visible = t > 0.2 && t < 1.3; V.bar.position.set(0, lerp(0.7, 0, ease((t - 0.2) / 0.22)), z);
    V.ball.visible = false;
    V.pins.forEach((m, i) => {
      const q = sim.pins[i], stand = keepUp && S.stand[i];
      if (stand) { m.visible = true; m.position.set(q.px, PIN.COM + up * 0.75, q.pz); m.quaternion.set(0, 0, 0, 1); }
      else if (t < 1.25) { m.visible = q.up && q.py > LANE.PIT_Y + 0.05 && z > -19.4; m.position.set(q.px, q.py, Math.min(q.pz, z - 0.08)); m.quaternion.set(q.qx, q.qy, q.qz, q.qw); }
      else if (!keepUp) { const s = Physics.SPOTS[i]; m.visible = true; m.position.set(s[0], PIN.COM + (1 - ease((t - 1.3) / 0.5)) * 0.9, s[1]); m.quaternion.set(0, 0, 0, 1); }
      else m.visible = false;
    });
    if (t > 1.95) { V.bar.visible = false; nextTurn(); }
  }
  function sounds() {
    const b = sim.ball, ev = sim.events.splice(0); let n = 0;
    Sound.roll(b.dead ? 0 : (sim.gutter ? 0.5 : 0.32), Math.abs(b.vz));
    for (const e of ev) { if (e.k === 'gutter') Sound.gutter(); else if (e.k === 'first') Sound.crash(e.v); else if ((e.k === 'pin' || e.k === 'ball') && n++ < 4) Sound.pin(e.f); else if (e.k === 'bump') Sound.pin(2); }
  }

  // ── 介面 ──
  function ui() {
    const playing = S.ph !== 'over'; $('board').hidden = $('turn').hidden = !playing; if (!playing) { $('manual').hidden = $('call').hidden = true; } else { drawBoard(); drawTurn(); ctx.top($('board').offsetHeight); }
    const c = $('call'); if (playing) { c.hidden = S.ph !== 'result'; if (S.ph === 'result') { c.textContent = S.res.t; c.dataset.k = S.res.k; } }
    const p = P(), f = Rules.current(p.card); ctx.say({ ph: S.ph, cur: { n: p.name, c: p.c, pad: padOf(p) ? p.pad : null, f: f + 1, b: (p.card[f] || []).length + 1, up: S.stand }, res: S.res, turn: S.turn });
  }
  function drawBoard() {
    const wide = innerWidth >= 900 && innerHeight >= 560, rows = wide ? S.players : [P()];
    $('rows').replaceChildren(...rows.map(p => {
      const f = Rules.current(p.card), t = Rules.totals(p.card), r = el('div', 'row' + (p === P() ? ' on' : '')); r.style.setProperty('--c', FRUITS[p.c].c); r.style.setProperty('--n', p.card.length);
      r.append(el('b', 'who', p.name));
      p.card.forEach((_, i) => { const c = el('div', 'fr' + (i === f && p === P() ? ' now' : '')), m = Rules.marks(p.card, i), s = el('i'); const n = i === p.card.length - 1 ? 3 : 2; for (let k = 0; k < n; k++) s.append(el('em', '', (n === 2 && m[0] === 'X' ? ['', 'X'][k] : m[k]) || '')); c.append(s, el('span', '', t[i] === null ? '' : t[i])); r.append(c); });
      r.append(el('strong', 'sum', Rules.score(p.card))); return r;
    }));
    $('chips').hidden = wide || S.players.length < 2;
    $('chips').replaceChildren(...S.players.map(p => { const c = el('span', p === P() ? 'on' : '', p.name + ' ' + Rules.score(p.card)); c.style.setProperty('--c', FRUITS[p.c].c); return c; }));
  }
  function drawTurn() {
    const p = P(), own = padOf(p), any = Net.pads().length, manual = phoneless();
    $('turn').style.setProperty('--c', FRUITS[p.c].c); $('tn').textContent = p.name;
    $('tf').textContent = S.lab || '';
    $('deck').querySelectorAll('circle').forEach((c, i) => c.setAttribute('class', !S.stand || S.stand[i] ? 'up' : ''));
    $('hint').textContent = S.ph === 'roll' || S.ph === 'result' ? `球速 ${S.spd} 公里${S.shot && S.shot.m ? '，' + S.shot.m : ''}${S.shot && Math.abs(S.shot.s) > 0.12 ? (S.shot.s < 0 ? '，左曲球' : '，右曲球') : ''}` :
      S.ph === 'sweep' ? '整理球瓶…' : own || any ? (S.hold ? '往後擺，再往前揮，放開出手' : own ? '看你的手機，按住大按鈕揮臂' : `把手機交給${p.name}`) : '用滑桿瞄準，按住「蓄力」再放開';
    $('manual').hidden = !manual || S.ph !== 'aim';
  }
  // ── 沒有手機時：滑桿、鍵盤 ──
  $('mx').oninput = e => { S.aim[0] = +e.target.value; }; $('ma').oninput = e => { S.aim[1] = +e.target.value; }; $('ms').oninput = e => { S.spin = +e.target.value; };
  const down = () => { if (S.ph === 'aim' && !S.auto && phoneless()) S.auto = 0.01; }, up = () => { if (S.auto && S.ph === 'aim') { const v = 5 + S.auto * 5.8; S.auto = 0; $('power').value = 0; fire({ v, s: S.spin || 0, a: (Math.random() + Math.random() - 1) * 0.006 }, false); } };
  $('charge').addEventListener('pointerdown', down); $('charge').addEventListener('contextmenu', e => e.preventDefault()); ctx.listen(window, 'pointerup', up); ctx.listen(window, 'pointercancel', up); ctx.listen(window, 'resize', ui);
  ctx.listen(window, 'keydown', e => {
    if (S.ph !== 'aim' || !phoneless() || /INPUT|BUTTON/.test(e.target.tagName) && e.code !== 'Space') return;
    const st = (i, d, el) => { S.aim[i] = clamp(S.aim[i] + d, -1, 1); el.value = S.aim[i]; e.preventDefault(); };
    if (e.code === 'ArrowLeft') st(0, -0.05, $('mx')); else if (e.code === 'ArrowRight') st(0, 0.05, $('mx')); else if (e.code === 'KeyA') st(1, -0.05, $('ma')); else if (e.code === 'KeyD') st(1, 0.05, $('ma')); else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { Sound.unlock(); down(); } }
  });
  ctx.listen(window, 'keyup', e => { if (e.code === 'Space' && S.auto) { e.preventDefault(); up(); } });

  const R = ctx.resume; players.forEach((p, i) => { p.card = R ? R.cards[i] : Rules.newCard(opts.len); p.streak = 0; });
  if (R) Object.assign(S, { cur: R.cur, stand: R.stand, changed: false }); nextTurn();
  return { tick, sync, phone, stop: () => { V.dispose(); }, S, sim, V, fire };
};
