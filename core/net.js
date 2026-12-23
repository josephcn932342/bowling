/* 連線（獨立版），不需要帳號。全站共用一個密碼，密碼對了就進同一個房間。
   兩條路同時走，哪條先到就用哪條：
   1. WebRTC 直連（PeerJS 牽線），延遲最低。
   2. 公用 MQTT 伺服器轉送，手機和電腦不能直連時也能玩。
   每則訊息都是完整的「目前狀態」加流水號，所以重複、掉包、斷線重連都不影響。 */
/* 夠用就好的 MQTT 3.1.1 用戶端：只有連線、訂閱、QoS 0 發送 */
class Relay {
  constructor(url, sub, onMsg, onState) { Object.assign(this, { url, sub, onMsg, onState, ready: false, wait: 1500 }); this.open(); }
  open() {
    clearTimeout(this.t); let w; try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch { return this.later(); }
    w.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const give = setTimeout(() => { if (!this.ready && this.w === w) w.close(); }, 9000);
    w.onopen = () => w.send(this.pack(0x10, [0, 4, 77, 81, 84, 84, 4, 2, 0, 30, ...this.str('daji' + Math.random().toString(36).slice(2, 12))]));
    w.onmessage = e => { if (this.w === w) this.read(new Uint8Array(e.data)); };
    w.onclose = () => { clearTimeout(give); if (this.w === w) { this.ready = false; this.onState(); this.later(); } };
    w.onerror = () => {};
  }
  later() { clearTimeout(this.t); if (this.dead) return; this.t = setTimeout(() => this.open(), this.wait); this.wait = Math.min(12000, this.wait * 1.7); }
  str(s) { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  pack(h, body) { const n = []; let l = body.length; do { let d = l % 128; l = l >> 7; n.push(l ? d | 128 : d); } while (l); return new Uint8Array([h, ...n, ...body]); }
  read(d) {
    const b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); let i = 0;
    while (i + 1 < b.length) {
      let l = 0, m = 1, k = i + 1, c; do { if (k >= b.length) { this.buf = b.slice(i); return; } c = b[k++]; l += (c & 127) * m; m *= 128; } while (c & 128);
      if (k + l > b.length) break;
      const type = b[i] >> 4, p = b.subarray(k, k + l); i = k + l;
      if (type === 2) { if (p[1]) { this.w.close(); return; } this.w.send(this.pack(0x82, [0, 1, ...this.str(this.sub), 0])); }
      else if (type === 9) { this.ready = true; this.wait = 1500; this.onState(); }
      else if (type === 3) { const t = p[0] << 8 | p[1]; if (p.length < 4096) try { this.onMsg(JSON.parse(new TextDecoder().decode(p.subarray(2 + t)))); } catch {} }
    }
    this.buf = b.slice(i);
  }
  pub(topic, s) { if (this.ready && this.w.readyState === 1) this.w.send(this.pack(0x30, [...this.str(topic), ...new TextEncoder().encode(s)])); }
  ping() { if (this.ready && this.w.readyState === 1) this.w.send(new Uint8Array([0xC0, 0])); }
  end() { this.dead = true; clearTimeout(this.t); const w = this.w; this.w = null; this.ready = false; try { w.close(); } catch {} }
}

const RELAYS = window.RELAYS || ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const PASSWORD = 'joseph'; // 先固定用這個密碼；寫在網頁裡，看得懂程式的人找得到，不是真的防護
const ROOM = (() => { let h = 2166136261; for (const c of 'daji4:' + PASSWORD) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); })();
// 送出的欄位分兩種。LIGHT 每秒更新很多次、不觸發重畫：o 姿態、tp 手指、l 遊戲自己的即時資料、pt/po 測延遲。
// 其他都是「重要變化」，會觸發重畫；遊戲自己的重要資料放在 g。
const LIGHT = ['o', 'tp', 'l', 'pt', 'po'], SLOTS = 3;
const heavy = s => JSON.stringify(s, (k, v) => LIGHT.includes(k) ? undefined : v);
const Net = {
  me: Math.random().toString(36).slice(2, 12), born: Date.now(), q: 0, state: 'wait', why: '', role: '', fns: [], last: {}, all: new Map(), relays: [], peer: null, slot: 0, tries: [], t0: 0, lastRelay: 0,
  init(role) {
    this.role = role; this.last.ver = VER; this.t0 = Date.now(); if (role === 'tv') this.last.born = this.born;
    setInterval(() => this.beat(), 1000);
    document.addEventListener('visibilitychange', () => { this.say({ vis: document.hidden ? 0 : 1 }); if (!document.hidden) { for (const r of this.relays) if (!r.ready) { r.wait = 1500; r.open(); } this.beat(); } });
    const other = role === 'tv' ? 'pad' : 'tv';
    this.relays = RELAYS.map(u => new Relay(u, this.topic(other), m => this.got(m, null), () => { this.send(); this.check(); }));
    this.rtc();
  },
  topic: who => `daji-v4/${ROOM}/${who}`,
  // ── WebRTC 直連。大螢幕佔一個位子（最多三個，舊分頁沒關也不會卡住），手機三個位子都找 ──
  rtc() {
    if (this.peer) { const p = this.peer; this.peer = null; try { p.destroy(); } catch {} }
    if (!window.RTCPeerConnection || !window.Peer) return;
    const o = window.PEER_OPTS || {}, tv = this.role === 'tv', id = n => `daji-v4-${ROOM}-${n}`; let p; this.tries = []; this.pt0 = Date.now();
    try { p = this.peer = tv ? new Peer(id(this.slot), o) : new Peer(o); } catch { return; }
    p.on('open', () => { this.check(); if (!tv) this.scan(); });
    p.on('connection', c => { if (tv && this.all.size < 8) this.wire(c); else c.close(); });
    p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 2000));
    p.on('error', e => {
      if (this.peer !== p) return;
      if (e.type === 'unavailable-id') { this.slot = (this.slot + 1) % SLOTS; setTimeout(() => { if (this.peer === p) this.rtc(); }, this.slot ? 50 : 4000); }
      else if (p.destroyed) setTimeout(() => { if (this.peer === p) this.rtc(); }, 5000);
    });
    this.rid = id;
  },
  scan() { // 手機：沒連上的位子每 12 秒再找一次，正在連的不去打斷
    const p = this.peer; if (!p || !p.open || p.disconnected) return;
    for (let n = 0; n < SLOTS; n++) { const t = this.tries[n]; if (t && (t.c.open || Date.now() - t.at < 12000)) continue; if (t) try { t.c.close(); } catch {} const c = p.connect(this.rid(n), { reliable: true, serialization: 'json' }); if (c) { this.tries[n] = { c, at: Date.now() }; this.wire(c); } }
  },
  wire(c) {
    c.on('open', () => this.push(c)); c.on('data', m => this.got(m, c)); c.on('error', () => {});
    c.on('close', () => { for (const e of this.all.values()) if (e.c === c) e.c = null; });
  },
  push(c) { try { if (c.open) c.send({ u: this.me, q: ++this.q, s: this.last }); } catch {} },
  // ── 收發 ──
  got(m, c) {
    if (!m || typeof m !== 'object' || typeof m.u !== 'string' || m.u.length > 16 || !m.s || typeof m.s !== 'object' || !isFinite(m.q)) return;
    if (c && JSON.stringify(m).length > 4000) return;
    if (m.s.r !== (this.role === 'tv' ? 'pad' : 'tv')) return;
    let e = this.all.get(m.u);
    if (!e) { if (this.all.size >= 8) return; this.all.set(m.u, e = { peer: m.u, presence: {}, q: 0, c: null, rtt: 0 }); setTimeout(() => this.send(), 0); }
    e.seen = Date.now(); if (c) { e.c = c; e.cs = e.seen; } if (m.q <= e.q) return; e.q = m.q;
    const old = e.presence; e.presence = m.s;
    if (this.role === 'pad') { if (m.s.pt && m.s.pt !== old.pt) this.say({ po: m.s.pt }); this.state = 'on'; }
    else if (m.s.po && m.s.po !== old.po) { const t = Date.now() - m.s.po; if (t >= 0 && t < 5000) e.rtt = e.rtt ? e.rtt * 0.6 + t * 0.4 : t; }
    const j = heavy(m.s); if (j !== e.j) { e.j = j; this.fire(); }
  },
  live(e) { return !!(e && e.c && e.c.open && Date.now() - (e.cs || 0) < 5000); },
  say(p) { Object.assign(this.last, p); this.send(Object.keys(p).every(k => LIGHT.includes(k))); },
  send(light) { // 直連通了，輕量更新就不必再走轉送
    if (!this.role) return; const m = { u: this.me, q: ++this.q, s: this.last };
    let need = !this.all.size || !light; for (const e of this.all.values()) { if (e.c && e.c.open) try { e.c.send(m); } catch {} if (!this.live(e)) need = true; }
    if (!need) return; const now = Date.now();
    if (light && now - this.lastRelay < 100) { if (!this.late) this.late = setTimeout(() => { this.late = 0; this.send(true); }, 100); return; }
    this.lastRelay = now; const s = JSON.stringify(m), t = this.topic(this.role); for (const r of this.relays) r.pub(t, s);
  },
  beat() {
    this.n = (this.n || 0) + 1; if (this.role === 'tv' && this.n % 2 === 0) this.last.pt = Date.now();
    if (this.n % 2 === 0 || !this.all.size) this.send(); if (this.n % 15 === 0) this.relays.forEach(r => r.ping()); if (this.role === 'pad') this.scan();
    let gone = 0; for (const [k, e] of this.all) if (Date.now() - e.seen > 7000) { this.all.delete(k); gone = 1; } if (gone) { this.t0 = Date.now(); if (this.role === 'pad' && !this.all.size) this.state = 'wait'; this.fire(); }
    this.check();
  },
  check() {
    const up = this.relays.some(r => r.ready) || !!(this.peer && this.peer.open), age = Date.now() - this.t0; let s, w = this.why;
    const v = document.getElementById('ver'), e = this.tvs()[0]; if (v && this.role === 'pad') v.textContent = '第 ' + VER + ' 版 ' + (e ? (this.live(e) ? '直連' : '轉送') : `P${this.peer && this.peer.open ? 1 : 0} R${this.relays.map(r => +r.ready).join('')}`);
    if (this.role === 'tv') { s = up ? 'on' : age > 12000 ? 'off' : 'wait'; w = '連不上網路伺服器，換個網路試試。'; }
    else if (this.all.size) s = 'on';
    else if (age > 7000) { s = 'off'; w = up ? '還沒看到大螢幕。請在電腦打開同一個網址，輸入一樣的密碼，會自動接上。' : '這支手機連不上網路伺服器，換個網路（例如關掉 Wi-Fi 用行動網路）試試。'; }
    else s = 'wait';
    if (s !== this.state || w !== this.why) { this.state = s; this.why = w; this.fire(); }
  },
  fire() { for (const f of this.fns) f(); },
  on(f) { this.fns.push(f); },
  tvs() { return this.role === 'pad' ? [...this.all.values()].sort((a, b) => (b.presence.born || 0) - (a.presence.born || 0)).slice(0, 1) : []; }, // 同時開兩個大螢幕時，認最新開的
  pads() { return this.role === 'tv' ? [...this.all.values()].filter(e => !e.presence.to || e.presence.to === this.me) : []; },
  taken() { return this.role === 'tv' && [...this.all.values()].some(e => e.presence.to && e.presence.to !== this.me); }
};
