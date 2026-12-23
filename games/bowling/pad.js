/* 保齡球，手機這一邊：瞄準、按住揮臂放開、或滑動出手。ctx 是外殼給的工具，見 README.md。 */
Daji.pad.bowling = ctx => {
  const { root, buzz } = ctx, sw = new Swing(); let x = 0, tx = 0, mode = 'swing', chose = false, held = false, d = {}, lastRes = null, lastTurn = 0, note = '', noteT = 0;
  const show = (id, on) => { $(id).hidden = !on; }, r4 = n => Math.round(n * 1e4) / 1e4;
  root.innerHTML = `
  <div><p id="pstat" role="status"></p><p id="psub"></p></div>
  <svg id="aimer" viewBox="0 0 300 200" role="img" aria-label="拖下面的球換站位，拖上面的靶換方向">
    <path d="M98 26H202L262 200H38Z" fill="#dda160"/><path d="M98 26L38 200M202 26L262 200" stroke="#fff3d9" stroke-width="3"/>
    <g id="ap">${[[0, 0], [-0.5, -1], [0.5, -1], [-1, -2], [0, -2], [1, -2], [-1.5, -3], [-0.5, -3], [0.5, -3], [1.5, -3]].map(([a, b]) => `<circle cx="${150 + a * 22}" cy="${46 + b * 9}" r="5.5"/>`).join('')}</g><path id="al" stroke="#ee4326" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round" fill="none"/>
    <g id="at"><circle r="17" fill="none" stroke="#ee4326" stroke-width="5"/><circle r="4" fill="#ee4326"/></g><circle id="ab" cy="172" r="21" fill="var(--c)" stroke="#14235c" stroke-width="4"/>
    <text x="291" y="22" text-anchor="end" fill="#fff3d9" font-size="13">拖靶瞄準</text><text x="291" y="192" text-anchor="end" fill="#fff3d9" font-size="13" stroke="#14235c" stroke-width="3" paint-order="stroke">拖球換站位</text>
  </svg>
  <button id="men2" type="button" hidden>開啟體感</button>
  <button id="hold" type="button"><b>按住</b><small>手臂垂下往後擺，再往前揮</small></button>
  <div id="slide" hidden><span>按住球，往上滑出去</span><span id="sb"></span></div>
  <details id="feel"><summary>手感設定</summary><label for="auto"><input id="auto" type="checkbox">自動出手，不用放開（手機比較不會飛出去）</label><label for="gain"><span style="flex:none">靈敏度</span><input id="gain" type="range" min="0.6" max="1.8" step="0.05"></label></details>
  <div class="foot"><button id="mode" type="button"></button><button id="aimtv2" type="button">對正螢幕</button></div>`;
  sw.auto = store.get('auto', false); sw.gain = store.get('gain', 1); $('auto').checked = sw.auto; $('gain').value = sw.gain; sw.onAuto = out;
  const mine = () => d.ph === 'aim' && d.cur && (d.cur.pad === null || d.cur.pad === ctx.me);

  // ── 出手 ──
  function press() { if (!mine() || held) return; held = true; Sound.unlock(); buzz(25); if (Motion.q && Math.abs(Rot.tip(Motion.q)[2]) < 0.8) Motion.face(true); sw.press(); ctx.say({ hold: 1 }); ui(); }
  function letGo() { if (!held) return; const o = sw.release(performance.now()); if (o) out(o); else { held = false; ctx.say({ hold: 0 }); ui(); } }
  function out(o) {
    held = false; $('hold').style.setProperty('--w', 0);
    if (o.weak) { ctx.say({ hold: 0 }); say2(o.none ? '沒讀到動作，再試一次' : '揮大力一點，再來一次'); buzz([20, 40, 20]); return ui(); }
    shoot(o, 1); say2(`${Math.round(o.v * 3.6)} 公里，${o.m}`);
  }
  function shoot(o, live) { ctx.say({ hold: 0, th: { id: Date.now(), v: r4(o.v), s: r4(o.s), a: r4(o.a), m: o.m || '', live } }); Sound.whoosh(); buzz(70); ui(); }
  function say2(t) { note = t; clearTimeout(noteT); noteT = setTimeout(() => { note = ''; ui(); }, 2600); }
  function aim() {
    const a = clamp((tx - x * 0.44) / (18.3 * 0.06), -1, 1); ctx.light({ aim: [r4(x), r4(a)] });
    const bx = 150 + x * 0.44 * 210, hx = 150 + tx * 96; // 近端寬、遠端窄
    $('ab').setAttribute('cx', bx); $('at').setAttribute('transform', `translate(${hx} 44)`); $('al').setAttribute('d', `M${bx} 178L${hx} 44`);
  }

  // ── 介面 ──
  function ui() {
    const st = Motion.state; if (st === 'no') mode = 'slide'; else if (st === 'ok' && !chose) mode = 'swing';
    const me = mine(), cur = d.cur || {}, nm = text(cur.n, 8), res = d.res && typeof d.res === 'object' ? d.res : null;
    if (d.turn !== lastTurn) { lastTurn = d.turn; if (me) buzz([40, 60, 40]); }
    if (res && res.id !== lastRes) { if (lastRes !== null || d.ph === 'result') buzz(res.k === 'strike' ? [60, 40, 60, 40, 180] : res.k === 'spare' ? [60, 40, 120] : 30); lastRes = res.id; }
    $('pstat').textContent = note && d.ph === 'aim' ? note : d.ph === 'result' && res ? text(res.t, 12) : me ? (held ? '揮！' : `${nm}，輪到你`) : d.ph === 'aim' ? `換${nm}丟` : d.ph === 'sweep' ? '整理球瓶' : d.ph ? '球滾出去了' : '準備中…';
    $('psub').textContent = me ? `第 ${num(cur.f, 0, 10)} 局，第 ${num(cur.b, 0, 3)} 球` : note || '';
    root.dataset.on = me ? 1 : ''; root.dataset.held = held ? 1 : '';
    show('hold', mode === 'swing'); show('slide', mode === 'slide'); show('men2', mode === 'swing' && st === 'ask'); show('mode', st !== 'no'); show('aimtv2', st === 'ok' && mode === 'swing'); show('feel', mode === 'swing' && !me);
    $('hold').firstElementChild.textContent = held ? (sw.auto ? '往前揮' : '揮，放開出手') : '按住'; $('mode').textContent = mode === 'swing' ? '改用滑動' : '改用體感';
    const up = Array.isArray(cur.up) ? cur.up : null; $('ap').querySelectorAll('circle').forEach((e, i) => e.setAttribute('class', !up || up[i] ? 'up' : ''));
  }
  $('men2').onclick = () => { Sound.unlock(); Motion.enable(); }; $('aimtv2').onclick = () => { Motion.face(); buzz(30); say2('對正了'); ui(); };
  $('auto').onchange = e => { sw.auto = e.target.checked; store.set('auto', sw.auto); }; $('gain').oninput = e => { sw.gain = +e.target.value; store.set('gain', sw.gain); };
  $('mode').onclick = () => { chose = true; mode = mode === 'swing' ? 'slide' : 'swing'; ui(); };
  const H = $('hold'); H.addEventListener('pointerdown', e => { e.preventDefault(); try { H.setPointerCapture(e.pointerId); } catch {} press(); }); for (const k of ['pointerup', 'pointercancel']) H.addEventListener(k, letGo);
  // 滑動出手
  const Z = $('slide'); let pts = null;
  Z.addEventListener('pointerdown', e => { if (!mine()) return; Z.setPointerCapture(e.pointerId); pts = [[e.timeStamp, e.clientX, e.clientY]]; Sound.unlock(); });
  Z.addEventListener('pointermove', e => { if (!pts) return; pts.push([e.timeStamp, e.clientX, e.clientY]); const [, ax, ay] = pts[0]; $('sb').style.transform = `translate(${e.clientX - ax}px,${e.clientY - ay}px)`; });
  const end = e => {
    if (!pts) return; pts.push([e.timeStamp, e.clientX, e.clientY]); const all = pts; pts = null; $('sb').style.transform = '';
    const z = all[all.length - 1], w = all.filter(p => z[0] - p[0] < 260), s = w[0], dt = Math.max(16, z[0] - s[0]), dy = s[2] - z[2], dx = z[1] - s[1];
    if (dy < 45 || dy / dt < 0.25) { say2('往上快速滑，再放開'); return ui(); }
    const mid = w.reduce((m, p) => Math.abs(p[2] - (s[2] + z[2]) / 2) < Math.abs(m[2] - (s[2] + z[2]) / 2) ? p : m, s), bend = (z[1] - mid[1]) - (mid[1] - s[1]);
    shoot({ v: 5 + 6 * clamp((dy / dt - 0.25) / 2.3, 0, 1) ** 0.8, a: clamp(Math.atan2(dx - bend / 2, dy), -0.6, 0.6) * 0.05, s: Math.sign(bend) * clamp((Math.abs(bend) - 10) / 70, 0, 1), m: '' }, 0);
  };
  Z.addEventListener('pointerup', end); Z.addEventListener('pointercancel', () => { pts = null; $('sb').style.transform = ''; });
  // 拖球換站位、拖靶換方向
  const A = $('aimer'); let drag = 0;
  const mv = e => { const r = A.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * 300; if (drag === 1) x = clamp((px - 150) / (0.44 * 210), -1, 1); else tx = clamp((px - 150) / 96, -0.6, 0.6); aim(); };
  A.addEventListener('pointerdown', e => { const r = A.getBoundingClientRect(); drag = (e.clientY - r.top) / r.height > 0.52 ? 1 : 2; A.setPointerCapture(e.pointerId); mv(e); });
  A.addEventListener('pointermove', e => { if (drag) mv(e); }); for (const k of ['pointerup', 'pointercancel']) A.addEventListener(k, () => { drag = 0; });
  ctx.listen(document, 'visibilitychange', () => { if (document.hidden && held) { held = false; sw.armed = false; ctx.say({ hold: 0 }); ui(); } });
  ctx.own(Motion.on((t, a, b, g) => sw.orient(t, a, b, g))); ctx.own(Motion.onShake((t, w) => sw.motion(t, w))); ctx.own(Motion.onChange(ui));
  ctx.stream(() => { if (!held) return { pw: 0 }; const pw = Math.round(clamp(sw.smooth() / 700, 0, 1) * 100) / 100; $('hold').style.setProperty('--w', pw); return { phi: Math.round(sw.phi), pw }; });
  aim(); ui();
  return { view(g) { d = g; ui(); }, stop() { clearTimeout(noteT); }, sw };
};
