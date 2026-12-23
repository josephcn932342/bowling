# 大吉夜市

手機當手把、電腦當大螢幕的派對遊戲。角色、場景、音效都是原創。

網址：<https://josephcn932342.github.io/bowling/>

## 檔案怎麼分

```
index.html        初始頁面：密碼、選這台要當大螢幕還是手把
core/             所有遊戲共用
  net.js          連線（密碼在這裡：PASSWORD）
  tv.js           大螢幕外殼：大廳、選人、選遊戲、結算
  pad.js          手機外殼：選人、開體感
  motion.js       手機動作感應
  phones.js       大螢幕上的立體手機
  stage.js        3D 舞台、鏡頭、彩帶
  folk.js         四個水果頭球員
  lobby.js        夜市大廳場景
  audio.js        即時合成的音效
  party.js        「大家同時玩」共用：倒數、計時、分數、電腦代打（大螢幕）
  partypad.js     同上，手機的拖曳區和按住鈕
  util.js         小工具
games/
  index.js        遊戲清單
  bowling/        保齡球（只有選到才會下載）
  goldfish/       撈金魚：倒手機移動紙網，按住下水，放開撈
  dicebeef/       骰子牛：往哪邊倒就往哪邊翻，六面都要熟
lib/              別人寫好的函式庫（three.js、PeerJS、qrcode-generator，都是 MIT 授權）
```

整場遊戲都在同一頁，換遊戲只是換掉中間那一塊。手機不會斷線，iPhone 也不用重新允許體感。

## 加一個新遊戲

1. 開資料夾 `games/我的遊戲/`，放 `tv.js`、`pad.js`、`style.css`。
2. 在 `games/index.js` 的 `GAMES` 加一筆，`id` 要跟資料夾同名。大廳會自動多一個攤位。
3. 把 `index.html` 裡的 `VER` 加一，大家才不會拿到舊檔案。

`tv.js`（大螢幕）：

```js
Daji.tv.我的遊戲 = ctx => {
  // ctx.root 放畫面的容器      ctx.players 球員 [{ name, c, pad }]，c 是 FRUITS 的編號
  // ctx.padOf(p) 球員的手機，.presence.g / .l 是 pad.js 送來的資料
  // ctx.say(o) 告訴手機現在的狀態（整包換掉）
  // ctx.finish([{ name, c, score }]) 結束並顯示名次，高的在前
  // ctx.opts 大廳選的設定      ctx.save(data) / ctx.resume 中途重整後接續
  // ctx.listen(對象, 事件, 函式) 離開時會自動移除
  const W = Stage.world({ bg: '#14235c' }), folk = makeFolk(W);
  return {
    tick(dt, 直式) { W.look(0, 1.4, 5, 0, 0.8, 0); W.frame(dt); }, // 每一格
    sync(pads) {},          // 手機有重要變化時
    phone(p, q) { return { st: '玩耍中', label: '搖！', big: true }; }, // 立體手機要顯示什麼
    stop() { W.dispose(); } // 離開時清掉
  };
};
```

`pad.js`（手機）：

```js
Daji.pad.我的遊戲 = ctx => {
  // ctx.root 放畫面的容器      ctx.say({...}) 重要動作      ctx.light({...}) 一直變的資料
  // ctx.stream(() => ({...})) 跟姿態一起每秒送約 30 次      ctx.own(取消函式) 離開時自動呼叫
  // Motion.on((t, a, b, g) => {}) 聽動作感應               Motion.q 現在的姿態
  ctx.root.innerHTML = '<h2>搖手機</h2>';
  return { view(g) { /* g 是 tv.js 用 ctx.say 送來的 */ }, stop() {} };
};
```

## 大家同時玩的遊戲

`games/index.js` 那一筆加上 `together: true`，沒有手機的球員就會標成「電腦代打」。`tv.js` 用 `Party`：

```js
const party = Party(ctx, { secs: 60, how: '一句話玩法', unit: ' 分' });
// 每一格：const ph = party.tick(dt)           'ready' 倒數 | 'play' 進行中 | 'end' 結束
// party.list[i]：x 往右、y 往前（-1~1，拿平是 0）、hold 按住、down / up 剛按下 / 剛放開、score
// q.cpu 是 true 時，自己填 x、y，再呼叫 party.edge(q, 要不要按住)
// party.add(q, 分數)   party.float(位置, 鏡頭, 文字)   party.say('大字', 'top')
// party.live(q => ({...})) 給每支手機自己的即時數字，手機用 ctx.peek().me[ctx.me] 讀
// party.look(W, ...) 跟 W.look 一樣，但會自動退到全部人都看得到
```

別台裝置傳來的數字和文字，用 `num()`、`text()` 檢查過再用。
