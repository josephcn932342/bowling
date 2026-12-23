/* 撈金魚，手機這一邊：倒手機移動，按住下網，放開撈起來。沒有體感時多一個拖曳區。 */
Daji.pad.goldfish = ctx => {
  let g = {}, last = 0, fy = store.get('fy', 0) ? 1 : 0; ctx.root.innerHTML = `
  <div class="pp"><div class="row"><h2 id="gt">準備</h2><span class="pts" id="gp">0</span></div>
    <div class="stick" id="gs" hidden>拖著移動</div>
    <button class="big" id="gn" type="button"><i id="gd"></i><b id="gl">按住下網</b><span id="gh">放開就撈起來</span></button>
    <div class="row"><button class="link" id="gz" type="button">重新置中</button><button class="link" id="gy" type="button">上下反過來</button><button class="link" id="gm" type="button">開啟體感</button></div></div>`;
  const ui = () => { const m = Motion.state; $('gs').hidden = m === 'ok'; $('gm').hidden = m !== 'ask'; $('gz').hidden = $('gy').hidden = m !== 'ok'; $('gy').setAttribute('aria-pressed', !!fy); $('gt').textContent = g.ph === 'ready' ? '手機拿平' : g.ph === 'end' ? '時間到' : '撈！'; };
  PartyPad.joy($('gs'), ctx, true); PartyPad.hold($('gn'), on => { ctx.say({ hold: on ? 1 : 0 }); ctx.buzz(on ? 15 : 30); $('gn').classList.toggle('dip', on); });
  $('gz').onclick = () => { ctx.say({ zero: Date.now() }); ctx.buzz(25); }; $('gy').onclick = () => { fy = fy ? 0 : 1; store.set('fy', fy); ctx.say({ fy }); ctx.buzz(25); ui(); }; ctx.say({ fy }); $('gm').onclick = () => { Sound.unlock(); Motion.enable(); }; ctx.own(Motion.onChange(ui));
  const timer = setInterval(() => { // 紙網的狀況
    const me = (ctx.peek().me || {})[ctx.me]; if (!me) return; const d = num(me.d, 0, 1, 1), s = num(me.s, 0, 9999), b = !!me.b; $('gp').textContent = s; if (s > last) ctx.buzz([25, 30, 60]); last = s; if (b && !ui.b) { ctx.buzz([80, 40, 80]); Sound.tear(); } ui.b = b;
    $('gd').style.setProperty('--d', d); $('gn').classList.toggle('torn', b); $('gh').textContent = b ? '等一下就好' : $('gn').classList.contains('dip') ? '泡太久紙會破' : '放開就撈起來'; $('gl').textContent = b ? '破了，換網子' : $('gn').classList.contains('dip') ? '放開撈起來' : '按住下網';
  }, 90);
  ui(); return { view(v) { g = v; ui(); }, stop() { clearInterval(timer); } };
};
