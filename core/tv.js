/* 大螢幕的外殼：連線、選人、選遊戲、結算。遊戲本身在 games/，選到才下載。 */
const TV = (() => {
  const S = { ph: 'lobby', players: [], pick: store.get('pick', GAMES[0].id), opts: store.get('opts', {}), n: 0, busy: '' };
  let lobby = null, game = null, gid = '', raf = 0, last = 0, saved = null, off = [], gsay = null, confirm = 0;
  if (!GAMES.some(g => g.id === S.pick)) S.pick = GAMES[0].id;
  const G = id => GAMES.find(g => g.id === id), padOf = p => p && p.pad ? Net.pads().find(q => q.peer === p.pad) : undefined;
  const optsOf = g => Object.fromEntries((g.opts || []).map(o => { const v = (S.opts[g.id] || {})[o.id]; return [o.id, v === undefined ? o.def : v]; }));

  document.body.insertAdjacentHTML('beforeend', `
<main id="tv">
  <canvas id="c" aria-label="遊戲畫面"></canvas>
  <p id="loading">夜市開張中…</p>
  <section id="lobby">
    <h1>大吉夜市</h1>
    <div class="join">
      <svg id="qr" role="img" aria-label="手機加入的 QR 碼"><path fill="#14235c"/></svg>
      <div><b>用手機掃碼，密碼 <span id="code"></span></b><small>不用帳號，朋友也掃同一個碼，最多四支。（第 ${VER} 版）</small><p id="net" role="status">正在開啟連線…</p></div>
    </div>
    <ul id="folks" aria-label="球員"></ul>
    <div id="games" role="group" aria-label="選遊戲"></div>
    <p id="line"></p>
    <div id="opts"></div>
    <div class="go"><button id="go" type="button"></button><button id="resume" type="button" hidden>接續上一場</button></div>
  </section>
  <ul id="phones" aria-label="手機狀態"></ul>
  <div id="game"></div>
  <section id="over" hidden><h2 id="winner"></h2><ol id="ranks"></ol><button id="again" type="button">再來一場</button><button id="home" type="button">回到大廳</button></section>
  <canvas id="hud" aria-hidden="true"></canvas>
  <nav id="tools"><button id="quit" type="button" hidden>回到大廳</button><button id="mute" type="button">開聲音</button><button id="full" type="button">全螢幕</button></nav>
</main>`);

  async function start() {
    document.body.dataset.role = 'tv'; $('code').textContent = PASSWORD; qr(); bind();
    saved = store.get('save', null); if (saved && (Date.now() - saved.at > 3 * 36e5 || !G(saved.game))) saved = null;
    Net.say({ r: 'tv' }); Net.on(sync); Net.init('tv'); sync();
    if (document.fonts) await Promise.race([document.fonts.load('900 40px "Dela Gothic One"', '大吉夜市準備中保齡球').catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    try { Stage.init($('c')); Phones.init(); lobby = lobbyScene(); } catch (e) { console.error(e); $('loading').textContent = '這台裝置畫不出 3D，換一個瀏覽器試試。'; return; }
    $('loading').hidden = true; raf = requestAnimationFrame(loop);
  }
  function qr() { // 這一頁的網址加 #pad
    const e = $('qr'); if (!/^https?:$/.test(location.protocol)) { e.style.display = 'none'; return; }
    const q = qrcode(0, 'M'); q.addData(location.origin + location.pathname + '#pad'); q.make(); const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; e.setAttribute('viewBox', `-1 -1 ${n + 2} ${n + 2}`); e.firstElementChild.setAttribute('d', d);
  }

  // ── 手機 → 球員 ──
  const seen = {};
  function sync() {
    const pads = Net.pads();
    for (const q of pads) {
      const d = q.presence, id = q.peer, c = Math.round(num(d.c, 0, 3)); let p = S.players.find(p => p.pad === id);
      if (!p) { // 大廳可以加人；遊戲中只補回斷線的位子
        p = S.players.find(p => p.pad ? !pads.some(x => x.peer === p.pad) : S.ph === 'lobby');
        if (p) p.pad = id; else if (S.ph === 'lobby' && S.players.length < 4) S.players.push(p = { pad: id, c, name: '' });
        if (p) Sound.good();
      }
      if (p) { p.c = c; p.name = text(d.n, 8) || FRUITS[c].n; }
      const cm = d.cmd && typeof d.cmd === 'object' ? d.cmd : {}; if (seen[id] === undefined) seen[id] = cm.id || 0;
      if (cm.id && cm.id !== seen[id]) { seen[id] = cm.id; if (cm.k === 'pick' && S.ph === 'lobby' && G(cm.g)) pick(cm.g); if (cm.k === 'go' && S.ph !== 'play') launch(S.ph === 'over' ? gid : G(cm.g) ? cm.g : S.pick); if (cm.k === 'home' && S.ph !== 'lobby') home(); }
    }
    if (game && game.sync) game.sync(pads); ui();
  }

  // ── 進出遊戲 ──
  async function launch(id, resume) {
    const g = G(id); if (!g || S.busy) return; S.busy = id; ui();
    if (resume) { // 用名字和水果認人，手機重連的順序不一定一樣
      const now = S.players.filter(p => p.pad), take = f => { const i = now.findIndex(f); return i < 0 ? null : now.splice(i, 1)[0].pad; };
      const list = resume.players.map(p => ({ ...p, pad: take(q => q.name === p.name && q.c === p.c) })); for (const p of list) if (!p.pad) p.pad = take(() => true); S.players = list;
    }
    if (!S.players.length) S.players.push({ pad: null, c: 0, name: FRUITS[0].n });
    try { await loadGame(g, 'tv'); } catch (e) { console.error(e); S.busy = ''; $('net').textContent = '遊戲下載失敗，檢查網路後再按一次。'; return; }
    leave(); if (lobby) { lobby.dispose(); lobby = null; }
    gid = id; gsay = {}; S.ph = 'play'; S.n++; S.busy = ''; saved = null; const root = $('game'); root.replaceChildren(); $('tv').dataset.ph = 'play'; root.hidden = false; $('lobby').hidden = $('over').hidden = true;
    game = Daji.tv[id]({
      root, players: S.players, opts: optsOf(g), padOf, resume: resume && resume.data,
      phoneless: () => !Net.pads().length,                                      // 沒有任何手機，要用滑鼠鍵盤玩
      say(o) { gsay = o; say(); },                                              // 給手機看的重要狀態（整包換掉）
      live(o) { Net.say({ l: o }); },                                           // 給手機看的即時數字，一秒最多送十次左右
      layout(m) { $('tv').dataset.lay = m; },                                   // 'sides'：立體手機排在左右兩邊，給大家同時玩的遊戲
      save(data) { store.set('save', { at: Date.now(), game: id, players: S.players.map(p => ({ name: p.name, c: p.c })), data }); },
      listen(t, k, f, o) { t.addEventListener(k, f, o); off.push(() => t.removeEventListener(k, f, o)); }, // 離開遊戲時自動移除
      top(px) { $('phones').style.setProperty('--bt', px + 'px'); },            // 上方計分表多高，立體手機要讓開
      finish(ranks) { S.ph = 'over'; S.ranks = ranks; store.set('save', null); Sound.strike(); ui(); } // [{ name, c, score, unit }]，名次高的在前
    });
    if (S.ph === 'play') ui();
  }
  function leave() { for (const f of off) f(); off = []; if (game && game.stop) game.stop(); game = null; gid = ''; gsay = null; $('game').replaceChildren(); delete $('tv').dataset.lay; Net.say({ l: {} }); Sound.roll(0, 0); Sound.sizzle(0); }
  function home() { leave(); store.set('save', null); saved = null; S.ph = 'lobby'; if (!lobby) lobby = lobbyScene(); sync(); }
  function pick(id) { S.pick = id; store.set('pick', id); Sound.click(); ui(); }

  // ── 每一格畫面 ──
  function loop(now) { raf = requestAnimationFrame(loop); tick(Math.min(0.05, (now - last) / 1000 || 0.016)); last = now; }
  function tick(dt) {
    const port = innerWidth <= innerHeight;
    if (S.ph === 'lobby') { if (lobby) lobby.tick(dt, S.players, S.pick, padOf, port); } else if (game) game.tick(dt, port);
    Phones.update(dt, S.players.filter(p => p.pad).map(p => {
      const q = padOf(p), d = q ? q.presence : {}, base = { id: p.pad, name: p.name, c: p.c, pad: q, label: S.ph === 'lobby' ? '嗨！' : '等待', st: !q ? '斷線了，等它回來' : d.vis === 0 ? '手機螢幕關了' : d.m === 'ask' ? '還沒開體感' : S.ph !== 'lobby' ? '等待中' : d.m === 'no' ? '沒有體感，用滑的' : Array.isArray(d.tp) ? '手指按著' : '體感已開，動動看' };
      return q && d.vis !== 0 && S.ph === 'play' && game && game.phone ? Object.assign(base, game.phone(p, q)) : base;
    }));
  }

  // ── 介面 ──
  let lastSay = '';
  function say() {
    const o = { ph: S.ph, game: S.ph === 'lobby' ? '' : gid, pick: S.pick, run: S.n, np: S.players.length, busy: S.busy ? 1 : 0, g: gsay || {} }, j = JSON.stringify(o); if (j !== lastSay) { lastSay = j; Net.say(o); }
  }
  function ui() {
    const L = S.ph === 'lobby', g = G(S.pick); $('tv').dataset.ph = S.ph; $('lobby').hidden = !L; $('over').hidden = S.ph !== 'over'; $('quit').hidden = S.ph !== 'play'; $('game').hidden = L;
    if (L) {
      const n = Net.pads().length, st = Net.state; $('net').dataset.on = n ? 1 : '';
      $('net').textContent = st === 'off' ? Net.why + '也可以先用滑鼠或鍵盤玩。' : st === 'wait' ? '正在開啟連線…' : Net.taken() ? '手機連到另一個比較新的大螢幕了，重新整理這頁可以搶回來。' : n ? n + ' 支手機已連上' : '等手機連進來…';
      const rows = S.players.map((q, i) => { const li = el('li'); li.style.setProperty('--c', FRUITS[q.c].c); li.append(el('b', '', q.name), el('span', '', padOf(q) ? '自己的手機' : g.together ? (!n && !i ? '用鍵盤玩' : '電腦代打') : n ? '共用手機' : '用這台玩')); if (!padOf(q)) { const x = el('button', '', '×'); x.type = 'button'; x.setAttribute('aria-label', '移除 ' + q.name); x.onclick = () => { S.players.splice(i, 1); ui(); }; li.append(x); } return li; });
      if (S.players.length < 4) { const li = el('li', 'add'), b = el('button', '', '加一位'); b.type = 'button'; b.onclick = add; li.append(b); rows.push(li); } $('folks').replaceChildren(...rows);
      $('games').replaceChildren(...GAMES.map(x => { const b = el('button', '', x.name); b.type = 'button'; b.setAttribute('aria-pressed', x.id === S.pick); b.onclick = () => pick(x.id); return b; })); $('line').textContent = g.line;
      const v = optsOf(g), set = (k, val) => { S.opts[g.id] = { ...v, [k]: val }; store.set('opts', S.opts); Sound.click(); ui(); };
      $('opts').replaceChildren(...(g.opts || []).map(o => {
        if (o.pick) { const d = el('div', 'pick'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', o.label); for (const [val, t] of o.pick) { const b = el('button', '', t); b.type = 'button'; b.value = val; b.setAttribute('aria-pressed', val === v[o.id]); b.onclick = () => set(o.id, val); d.append(b); } return d; }
        const l = el('label'), c = el('input'); c.type = 'checkbox'; c.id = 'opt-' + o.id; c.checked = !!v[o.id]; c.onchange = () => set(o.id, c.checked); l.append(c, o.label); return l;
      }));
      $('go').textContent = S.busy ? '準備中…' : '開始' + g.name; $('resume').hidden = !saved;
    }
    if (S.ph === 'over') {
      const r = S.ranks, u = x => x.score + (x.unit || ''); $('winner').textContent = r.length > 1 ? r[0].score === r[1].score ? '平手！' : r[0].name + '獲勝' : '結束了，' + u(r[0]) + (r[0].unit ? '' : ' 分');
      $('ranks').replaceChildren(...r.map(q => { const li = el('li'); li.style.setProperty('--c', FRUITS[q.c].c); li.append(el('b', '', q.name), el('strong', '', u(q))); return li; }));
    }
    $('mute').textContent = Sound.muted || !Sound.ready() ? '開聲音' : '關聲音'; say();
  }
  function add() { const used = S.players.map(p => p.c), c = [0, 1, 2, 3].find(i => !used.includes(i)) || 0; S.players.push({ pad: null, c, name: FRUITS[c].n }); Sound.click(); ui(); }
  function bind() {
    addEventListener('pointerdown', () => { Sound.unlock(); setTimeout(() => { $('mute').textContent = Sound.muted || !Sound.ready() ? '開聲音' : '關聲音'; }, 120); });
    $('go').onclick = () => launch(S.pick); $('again').onclick = () => launch(gid); $('home').onclick = home; $('resume').onclick = () => launch(saved.game, saved);
    $('quit').onclick = () => { if (confirm) { clearTimeout(confirm); confirm = 0; $('quit').textContent = '回到大廳'; return home(); } $('quit').textContent = '確定離開？'; confirm = setTimeout(() => { confirm = 0; $('quit').textContent = '回到大廳'; }, 2500); };
    $('mute').onclick = () => { if (Sound.ready()) Sound.muted = !Sound.muted; ui(); };
    $('full').onclick = () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); } catch {} }; if (!document.documentElement.requestFullscreen) $('full').hidden = true;
  }
  return { start, tick, launch, home, S, get game() { return game; }, get ready() { return !!(lobby || game); }, stop: () => cancelAnimationFrame(raf) };
})();
