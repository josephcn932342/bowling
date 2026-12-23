/* 大家都會用到的小工具，還有四個球員 */
const FRUITS = [
  { n: '鳳梨', c: '#f5b71c', d: '#a85d00' },
  { n: '柿子', c: '#f26a2e', d: '#9c2f0c' },
  { n: '芭樂', c: '#93c74c', d: '#3f7a1f' },
  { n: '火龍果', c: '#e5407f', d: '#8e1450' }
];
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
const store = {
  get(k, d) { try { const v = localStorage.getItem('daji.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('daji.' + k, JSON.stringify(v)); } catch {} }
};
// 別台裝置傳來的東西一律先檢查再用
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
const text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n) : '';
// 手機姿態（四元數）與手機頂端朝的方向：x 右、y 上、-z 往大螢幕
const attitude = d => d && d.m === 'ok' && Array.isArray(d.o) && d.o.length === 4 ? d.o.map(v => num(v, -1, 1)) : null;
const tipOf = o => { const [x, y, z, w] = o; return [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)]; };
// 手機往哪邊倒，跟人面向哪裡無關：[往右, 往前]，平放是 0，傾斜 30 度大約 0.5。往前用角度算，手機拿到直立也不會前後混在一起
const tiltOf = o => { const [x, y, z, w] = o; return [-2 * (x * y + w * z), -Math.atan2(1 - 2 * (x * x + z * z), 2 * (y * z - w * x))]; };
// 註冊遊戲用：Daji.tv.xxx、Daji.pad.xxx
const Daji = { tv: {}, pad: {} };
