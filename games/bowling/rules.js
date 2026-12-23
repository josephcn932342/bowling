/* 標準保齡球計分。局數可以是 3、5、10；最後一局照正式規則有補球。 */
(function (root) {
  const newCard = n => Array.from({ length: n }, () => []);

  // 這一局打完了沒
  function frameDone(card, i) {
    const f = card[i], last = i === card.length - 1;
    if (!last) return f[0] === 10 || f.length === 2;
    if (f.length < 2) return false;
    return f.length === 3 || f[0] + f[1] < 10;
  }
  const current = card => { for (let i = 0; i < card.length; i++) if (!frameDone(card, i)) return i; return -1; };

  // 下一球面對幾支瓶
  function pinsUp(card, i) {
    const f = card[i]; let up = 10;
    for (const r of f) { up -= r; if (up === 0) up = 10; }
    return up;
  }

  // 每局累計分；補球還沒打出來就是 null
  function totals(card) {
    const flat = [], start = [];
    card.forEach((f, i) => { start[i] = flat.length; flat.push(...f); });
    let sum = 0, open = true;
    return card.map((f, i) => {
      if (!open || !frameDone(card, i)) { open = false; return null; }
      const s = start[i], last = i === card.length - 1;
      const need = last ? f.length : (flat[s] === 10 || flat[s] + flat[s + 1] === 10) ? 3 : 2;
      if (flat.length < s + need) { open = false; return null; }
      for (let k = 0; k < need; k++) sum += flat[s + k];
      return sum;
    });
  }
  // 目前已入帳的分數（含未完成的局，只算已倒的瓶數）
  function score(card) {
    const t = totals(card); let base = 0, i = 0;
    while (i < t.length && t[i] !== null) base = t[i++];
    for (; i < card.length; i++) for (const r of card[i]) base += r;
    return base;
  }

  // 計分表上的符號
  function marks(card, i) {
    const f = card[i], out = []; let up = 10, fresh = true; // fresh：面對剛擺好的十支瓶
    for (const r of f) {
      if (r === 10 && fresh) out.push('X');
      else if (r === up) out.push('/');
      else out.push(r === 0 ? '–' : String(r));
      up -= r; fresh = up === 0 || !fresh; if (up === 0) up = 10;
    }
    return out;
  }
  root.Rules = { newCard, frameDone, current, pinsUp, totals, score, marks };
  if (typeof module !== 'undefined') module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
