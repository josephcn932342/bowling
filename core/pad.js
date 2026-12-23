/* 手機的外殼：連線、選人、開體感、選遊戲。遊戲的操作畫面在 games/，開始時才下載。 */
const Pad = (() => {
  let tv = null, c = store.get('c', Math.floor(Math.random() * 4)), name = store.get('name', ''), pick = '', game = null, key = '', loading = '', off = [], fail = '';
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} }, show = (id, on) => { $(id).hidden = !on; };

  document.body.insertAdjacentHTML('beforeend', `
<main id="pad">
  <p id="top"><b id="plane"></b><small id="ver">第 ${VER} 版</small></p>
  <section id="p-join"><h2 id="jt">找大螢幕</h2><p id="jmsg" role="status">連線中…</p></section>
  <section id="p-setup" hidden>
    <h2>選你的球員</h2>
    <div id="fruit" role="group" aria-label="球員"></div>
    <div class="fld"><label for="name">名字</label><input id="name" maxlength="8" autocomplete="off" placeholder="不填就用水果名"></div>
    <div class="box"><p id="mmsg" role="status"></p><button id="men" type="button">開啟體感</button><button id="aimtv" type="button" hidden>手機指著大螢幕，按這裡對正</button></div>
    <div id="pgames" role="group" aria-label="遊戲"></div>
    <button id="pgo" type="button"></button>
    <p>揮之前先看看四周，手機握緊，最好套上腕繩。</p>
  </section>
  <section id="pgame" hidden></section>
</main>`);

  function start() {
    document.body.dataset.role = 'pad'; try { history.replaceState(null, '', '#pad'); } catch {} $('name').value = name;
    bind(); Net.say({ r: 'pad', c, n: name, m: Motion.state, vis: 1, g: {}, l: {} }); Net.on(sync); Motion.onChange(ui); Net.init('pad'); Motion.auto(); ui();
  }
  const view = () => { const t = Net.tvs().find(p => p.peer === tv); return t ? t.presence : null; };
  function sync() { const all = Net.tvs(); if (!all.some(p => p.peer === tv)) { tv = all[0] ? all[0].peer : null; if (tv) { Net.say({ to: tv }); buzz(30); } } ui(); }

  // ── 換遊戲：連線和體感授權都留著，只換 #pgame 裡的東西 ──
  function leave() { for (const f of off) f(); off = []; if (game && game.stop) game.stop(); game = null; key = ''; Motion.extra = null; $('pgame').replaceChildren(); }
  async function enter(g, k) {
    if (loading === k) return; loading = k; leave(); $('pgame').replaceChildren(el('h2', '', g.name + '準備中…'));
    try { await loadGame(g, 'pad'); } catch { loading = ''; fail = k; ui(); return; } if (loading !== k) return; loading = ''; fail = '';
    Net.last.g = {}; Net.last.l = {}; key = k; $('pgame').replaceChildren(); let mine = {};
    game = Daji.pad[g.id]({
      root: $('pgame'), me: Net.me, buzz, color: () => FRUITS[c],
      say(o) { mine = { ...mine, ...o }; Net.say({ g: mine }); },     // 重要動作：會觸發大螢幕反應
      light(o) { Net.say({ l: { ...Net.last.l, ...o } }); },          // 即時資料：瞄準、力道這類一直變的
      stream(f) { Motion.extra = () => ({ ...Net.last.l, ...f() }); }, // 跟姿態一起每秒送 30 次
      peek() { const v = view(); return (v && v.l) || {}; },          // 大螢幕用 ctx.live 送來的即時數字
      listen(t, e, f, o) { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); }, own(f) { off.push(f); }
    });
    ui();
  }

  function ui() {
    const d = view(), f = FRUITS[c], old = d && d.ver !== VER, st = Motion.state; $('pad').style.setProperty('--c', f.c); $('pad').style.setProperty('--d', f.d);
    const play = !!d && !old && d.ph === 'play'; show('p-join', !d || old); show('p-setup', !!d && !old && !play); show('pgame', play); $('plane').textContent = d && !old ? '已連上大螢幕' : '';
    if (!d || old) { $('jt').textContent = old ? '版本不一樣' : '找大螢幕'; $('jmsg').textContent = old ? '手機和大螢幕的版本不同，兩邊都重新整理一次。' : Net.state === 'off' ? Net.why : '連線中…'; return; }
    if (play) {
      const g = GAMES.find(g => g.id === d.game); if (!g) return; const k = g.id + d.run;
      if (key !== k) { if (fail === k) { if (!$('retry')) { const b = el('button', '', '下載失敗，再試一次'); b.id = 'retry'; b.type = 'button'; b.onclick = () => { fail = ''; ui(); }; $('pgame').replaceChildren(b); } } else enter(g, k); } else game.view(d.g || {});
      return;
    }
    if (game) leave(); if (!pick || !GAMES.some(g => g.id === pick) || d.pick !== ui.pick) pick = ui.pick = GAMES.some(g => g.id === d.pick) ? d.pick : GAMES[0].id;
    [...$('fruit').children].forEach((b, i) => b.setAttribute('aria-pressed', i === c));
    show('men', st !== 'ok'); show('aimtv', st === 'ok'); $('mmsg').textContent = st === 'ok' ? '體感已開啟，轉轉看，大螢幕會跟著動。' : Motion.waiting ? '偵測感應器…' : st === 'no' ? '這裡讀不到動作感應，先用滑動玩。iPhone 若剛才按了「不允許」，關掉分頁重新掃碼就能再選一次。' : '第一次使用需要允許動作感應。';
    show('pgames', GAMES.length > 1 && d.ph === 'lobby'); $('pgames').replaceChildren(...GAMES.map(g => { const b = el('button', '', g.name); b.type = 'button'; b.setAttribute('aria-pressed', g.id === pick); b.onclick = () => { pick = g.id; cmd('pick'); ui(); }; return b; }));
    $('pgo').textContent = d.busy ? '準備中…' : d.ph === 'over' ? '再來一場' : '開始' + GAMES.find(g => g.id === pick).name;
  }
  const cmd = k => Net.say({ cmd: { id: Date.now(), k, g: pick } });
  function bind() {
    $('fruit').replaceChildren(...FRUITS.map((f, i) => { const b = el('button', '', f.n); b.type = 'button'; b.style.setProperty('--c', f.c); b.onclick = () => { c = i; store.set('c', c); Net.say({ c }); ui(); }; return b; }));
    $('name').oninput = e => { name = text(e.target.value, 8); store.set('name', name); Net.say({ n: name }); };
    $('men').onclick = () => { Sound.unlock(); Motion.enable(); }; $('aimtv').onclick = () => { Motion.face(); buzz(30); $('mmsg').textContent = '對正了。'; }; $('pgo').onclick = () => { Sound.unlock(); cmd('go'); };
    for (const k of ['contextmenu', 'selectstart']) $('pad').addEventListener(k, e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    // 手指在手機螢幕上的位置（0~1）
    let t = 0; const at = e => { const n = performance.now(); if (e.type === 'pointermove' && (n - t < 45 || !Net.last.tp)) return; t = n; Net.say({ tp: [Math.round(e.clientX / innerWidth * 100) / 100, Math.round(e.clientY / innerHeight * 100) / 100] }); };
    addEventListener('pointerdown', at, true); addEventListener('pointermove', at, true); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => Net.say({ tp: null }), true);
    const wake = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch {} }; addEventListener('pointerdown', wake, { once: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  }
  return { start, get game() { return game; } };
})();
