/* 手機端共用的小零件 */
const PartyPad = {
  // 沒有體感時的替代搖桿：在 node 上拖，回傳 -1~1。結束時歸零（keep=true 就停在原地）
  joy(node, ctx, keep) {
    let id = null, cx = 0, cy = 0; const send = (x, y) => { const k = v => Math.round(clamp(v, -1, 1) * 100) / 100; ctx.light({ joy: [k(x), k(y)] }); node.style.setProperty('--jx', clamp(x, -1, 1)); node.style.setProperty('--jy', -clamp(y, -1, 1)); };
    const at = e => { const r = node.getBoundingClientRect(); if (keep) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; } const R = Math.min(r.width, r.height) * 0.42; send((e.clientX - cx) / R, -(e.clientY - cy) / R); };
    node.addEventListener('pointerdown', e => { id = e.pointerId; node.setPointerCapture(id); cx = e.clientX; cy = e.clientY; at(e); }); node.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); });
    for (const k of ['pointerup', 'pointercancel']) node.addEventListener(k, e => { if (e.pointerId === id) { id = null; if (!keep) send(0, 0); } }); send(0, 0);
  },
  hold(node, on) { // 按住、放開
    let id = null; node.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { node.setPointerCapture(id); } catch {} Sound.unlock(); on(true); });
    for (const k of ['pointerup', 'pointercancel']) node.addEventListener(k, e => { if (e.pointerId === id) { id = null; on(false); } });
  }
};
