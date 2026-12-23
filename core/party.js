/* 「大家同時玩」的遊戲共用：說明 → 倒數 → 計時 → 結算，還有把手機、鍵盤、電腦代打統一成同一種輸入。
   const party = Party(ctx, { secs: 60, how: '一句話玩法', unit: ' 條' });
   party.list[i]：{ p 球員, score, x 往右 -1~1, y 往前 -1~1, hold 按住, down 剛按下, up 剛放開, cpu 要不要自己幫他動 }
   每一格先呼叫 party.tick(dt)，回傳 'ready' | 'play' | 'end' */
function Party(ctx, o) {
  const box = el('div', 'party'); box.innerHTML = '<div class="ptop"><div class="pscore"></div><b class="ptime"></b></div><div class="pmsg" role="status"></div>'; ctx.root.append(box);
  const chips = box.querySelector('.pscore'), clock = box.querySelector('.ptime'), msg = box.querySelector('.pmsg'), keys = {};
  const list = ctx.players.map((p, i) => ({ p, i, score: 0, x: 0, y: 0, hold: false, down: false, up: false, cpu: false, zero: null, zid: undefined }));
  for (const q of list) { const c = el('span'); c.style.setProperty('--c', FRUITS[q.p.c].c); q.nm = el('b', '', q.p.name); q.sc = el('strong', '', '0'); c.append(q.nm, q.sc); chips.append(c); }
  ctx.layout('sides'); let ph = 'ready', t = 0, left = o.secs, last = '', sent = 0;
  const say = (s, at) => { if (s !== last) { last = s; msg.textContent = s; msg.className = 'pmsg' + (at ? ' ' + at : s.length > 6 ? ' long' : ''); msg.style.animation = 'none'; void msg.offsetWidth; msg.style.animation = ''; } };
  const tell = () => ctx.say({ ph, how: o.how }); tell();
  ctx.listen(window, 'keydown', e => { if (/^(Arrow|Space)/.test(e.code) && ctx.phoneless()) { keys[e.code] = 1; e.preventDefault(); } }); ctx.listen(window, 'keyup', e => { delete keys[e.code]; });

  function read(q, dt) {
    const pad = ctx.padOf(q.p), was = q.hold; q.cpu = false;
    if (pad) {
      const d = pad.presence, g = d.g || {}, l = d.l || {}, a = attitude(d);
      if (a) {
        const u = tiltOf(a); if (q.zid !== g.zero) { q.zid = g.zero; q.zero = null; } // 手機按了「重新置中」
        if (!q.zero) q.zero = u; else if (ph === 'ready') q.zero = [lerp(q.zero[0], u[0], 1 - Math.exp(-6 * dt)), lerp(q.zero[1], u[1], 1 - Math.exp(-6 * dt))]; // 倒數時拿的角度就是「平」
        q.x = clamp((u[0] - q.zero[0]) / 0.5, -1, 1); const f = u[1] - q.zero[1]; q.y = clamp(Math.atan2(Math.sin(f), Math.cos(f)) / 0.52, -1, 1) * (g.fy ? -1 : 1); // fy：手機上按了「上下反過來」
      } else { const j = Array.isArray(l.joy) ? l.joy : [0, 0]; q.x = num(j[0], -1, 1); q.y = num(j[1], -1, 1); }
      q.hold = !!g.hold;
    } else if (ctx.phoneless() && q.i === 0) {
      const k = 1 - Math.exp(-7 * dt); q.x = lerp(q.x, (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), k); q.y = lerp(q.y, (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), k); q.hold = !!keys.Space; q.keys = true;
    } else { q.cpu = true; return; } // 電腦代打：由遊戲自己填 x、y、hold，再呼叫 edge
    q.down = q.hold && !was; q.up = !q.hold && was;
  }
  const self = {
    list, get left() { return left; }, get ph() { return ph; }, say,
    edge(q, hold) { q.down = hold && !q.hold; q.up = !hold && q.hold; q.hold = hold; },
    add(q, n) { if (ph !== 'play') return; q.score = Math.max(0, q.score + n); q.sc.textContent = q.score; q.sc.parentNode.animate && q.sc.parentNode.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], 220); },
    float(v, cam, s, color) { // 在 3D 位置冒出一行字
      const w = v.clone().project(cam), f = el('i', 'pfly', s); f.style.cssText = `left:${(w.x + 1) * 50}%;top:${(1 - w.y) * 50}%;color:${color || '#fff3d9'}`; box.append(f); setTimeout(() => f.remove(), 1100);
    },
    ranks: () => list.map(q => ({ name: q.p.name, c: q.p.c, score: q.score, unit: o.unit })).sort((a, b) => b.score - a.score),
    look(V, x, y, z, tx, ty, tz, fov) { // 畫面不夠寬就把鏡頭往後拉，兩邊的人才不會被切掉
      const a = innerWidth / innerHeight, need = Math.tan(fov * Math.PI / 360) * (a < 1 ? 1.12 : 1.72) / a, f = a < 1 ? 52 : fov, k = Math.max(1, need / Math.tan(f * Math.PI / 360)); V.look(tx + (x - tx) * k, ty + (y - ty) * k, tz + (z - tz) * k, tx, ty, tz, f);
    },
    best: () => list.reduce((a, b) => b.score > a.score ? b : a),
    live(f) { const n = performance.now(); if (n - sent < 95) return; sent = n; const r = {}; for (const q of list) if (q.p.pad) r[q.p.pad] = { s: q.score, ...f(q) }; ctx.live({ me: r, left: Math.ceil(left) }); }, // 每支手機各自的即時數字
    tick(dt) {
      t += dt; for (const q of list) { q.nm.textContent = q.p.name; read(q, dt); }
      if (ph === 'ready') {
        const n = Math.ceil(5.2 - t); clock.textContent = o.secs; if (n > 3) say(o.how); else if (n > 0) { if (last !== String(n)) Sound.beep(); say(String(n)); }
        else { ph = 'play'; t = 0; say('開始！'); Sound.beep(true); tell(); }
      } else if (ph === 'play') {
        const b = Math.ceil(left); left -= dt; const n = Math.max(0, Math.ceil(left)); if (t > 1 && last === '開始！') say(''); clock.textContent = n; clock.classList.toggle('hot', n <= 10); if (n !== b && n <= 5 && n > 0) Sound.beep();
        if (left <= 0) { ph = 'end'; t = 0; say('時間到！'); Sound.beep(true); tell(); }
      } else if (t > 1.8 && !self.done) { self.done = true; say(''); box.hidden = true; ctx.finish(self.ranks()); }
      return ph;
    }
  };
  return self;
}
