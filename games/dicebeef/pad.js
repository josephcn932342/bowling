/* 骰子牛，手機這一邊：顯示六面熟度。倒手機翻肉；沒有體感時改用滑的。 */
Daji.pad.dicebeef = ctx => {
  let g = {}, was = 0, n0 = 0; const DOT = ['右', '左', '前', '後', '上面'];
  ctx.root.innerHTML = `
  <div class="pp"><div class="row"><h2 id="bt">準備</h2><span class="pts" id="bp">0</span></div>
    <div class="big" id="bb"><i class="fc u" data-i="2"></i><i class="fc l" data-i="1"></i><div class="fc m"><b id="bl">煎著</b><span id="bs"></span></div><i class="fc r" data-i="0"></i><i class="fc d" data-i="3"></i></div>
    <p id="bh"></p><div class="row"><button class="link" id="bz" type="button">重新置中</button><button class="link" id="bm" type="button">開啟體感</button></div></div>`;
  const box = $('bb'), ui = () => { const m = Motion.state; $('bm').hidden = m !== 'ask'; $('bz').hidden = m !== 'ok'; $('bh').textContent = m === 'ok' ? '往哪邊倒，那一邊的面就會貼到鐵板。' : '往哪邊滑，肉就往哪邊翻。'; $('bt').textContent = g.ph === 'ready' ? '手機拿平' : g.ph === 'end' ? '時間到' : '六面都要熟'; };
  const color = c => c > BURN ? '#2a1f1f' : c >= OK ? '#9b5a2c' : c > 0.35 ? '#d98a6a' : '#ee7f90', OK = 0.8, BURN = 1.35, word = c => c > BURN ? '焦了' : c >= OK ? '熟了' : c > 0.35 ? '快了' : '生的';
  $('bz').onclick = () => { ctx.say({ zero: Date.now() }); ctx.buzz(25); }; $('bm').onclick = () => { Sound.unlock(); Motion.enable(); }; ctx.own(Motion.onChange(ui));
  // 滑動：送出一個短短的傾斜
  let p = null, back = 0; const push = (x, y) => { ctx.light({ joy: [x, y] }); clearTimeout(back); back = setTimeout(() => ctx.light({ joy: [0, 0] }), 190); }; push(0, 0);
  box.addEventListener('pointerdown', e => { Sound.unlock(); p = [e.clientX, e.clientY]; try { box.setPointerCapture(e.pointerId); } catch {} }); box.addEventListener('pointermove', e => { if (!p) return; const x = e.clientX - p[0], y = p[1] - e.clientY; if (Math.max(Math.abs(x), Math.abs(y)) < 34) return; Math.abs(x) > Math.abs(y) ? push(Math.sign(x), 0) : push(0, Math.sign(y)); ctx.buzz(15); p = null; }); for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, () => { p = null; });
  const timer = setInterval(() => {
    const me = (ctx.peek().me || {})[ctx.me]; if (!me || !Array.isArray(me.f)) return; const f = me.f.map(c => num(c, 0, 2)), c = f[5]; $('bp').textContent = num(me.s, 0, 9999);
    box.querySelectorAll('i').forEach(e => { const v = f[+e.dataset.i]; e.style.background = color(v); e.textContent = DOT[+e.dataset.i] + '：' + word(v); }); const m = box.querySelector('.m'); m.style.background = color(c); m.classList.toggle('hot', !!me.w); m.classList.toggle('done', c >= OK && c <= BURN); m.style.setProperty('--k', Math.min(1, c / OK));
    $('bl').textContent = c > BURN ? '焦了！' : c >= OK ? '翻面！' : '煎著…'; $('bs').textContent = me.w === 2 ? '大火' : me.w ? '有火' : '沒火，比較慢'; if (was < OK && c >= OK) ctx.buzz([40, 30, 40]); was = c; const n = num(me.n, 0, 99); if (n > n0) ctx.buzz([60, 40, 160]); n0 = n;
  }, 90);
  ui(); return { view(v) { g = v; ui(); }, stop() { clearInterval(timer); clearTimeout(back); } };
};
