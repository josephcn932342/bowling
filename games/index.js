/* 遊戲清單。要加新遊戲：在 games/ 開一個資料夾，然後在這裡加一筆。詳細說明看 README.md。
   prop(W, g)：大廳攤位上擺的東西，W 是場景工具、g 是檯面（原點在檯面中央，寬約 1.5、深約 0.5）。 */
const GAMES = [
  {
    id: 'bowling', name: '保齡球', line: '揮手臂丟球，轉手腕會彎。輪流玩。', color: '#ee4326',
    css: 'style.css', tv: ['physics.js', 'rules.js', 'scene.js', 'tv.js'], pad: ['swing.js', 'pad.js'],
    opts: [
      { id: 'len', label: '局數', def: 10, pick: [[3, '3 局'], [5, '5 局'], [10, '10 局']] },
      { id: 'bump', label: '開護欄，不洗溝', def: false }
    ],
    prop(W, g) {
      const pin = new W.T.LatheGeometry([[0, 0], [0.04, 0], [0.075, 0.13], [0.032, 0.27], [0.042, 0.37], [0.03, 0.42], [0, 0.43]].map(p => new W.T.Vector2(...p)), 18), m = W.mat('#fffaf0', { roughness: 0.3 });
      for (const [x, z] of [[-0.28, 0], [-0.42, -0.14], [-0.14, -0.14]]) { W.mesh(pin, m, x, 0, z, g); const r = W.mesh(new W.T.TorusGeometry(0.036, 0.009, 8, 20).rotateX(Math.PI / 2), W.mat(W.C.BLUE), x, 0.28, z, g); r.castShadow = false; }
      W.mesh(new W.T.SphereGeometry(0.15, 24, 18), W.mat(W.C.RED, { roughness: 0.18 }), 0.34, 0.15, 0, g);
    }
  },
  {
    id: 'goldfish', name: '撈金魚', line: '手機當紙網，大家一起撈。太快會破。', color: '#1f8fbe', together: true,
    css: 'style.css', tv: ['scene.js', 'tv.js'], pad: ['pad.js'],
    opts: [{ id: 'secs', label: '時間', def: 60, pick: [[45, '45 秒'], [60, '60 秒'], [90, '90 秒']] }],
    prop(W, g) {
      const T = W.T, bowl = W.mesh(new T.SphereGeometry(0.26, 24, 16, 0, 6.3, 0.75, 2.4), W.mat('#bfefff', { transparent: true, opacity: 0.45, side: T.DoubleSide }), 0.3, 0.24, 0, g); bowl.castShadow = false; W.mesh(new T.CircleGeometry(0.24, 24).rotateX(-Math.PI / 2), W.mat('#4cc1e6', { transparent: true, opacity: 0.8 }), 0.3, 0.3, 0, g);
      for (const [x, y, z, c] of [[0.26, 0.2, 0.08, '#ff6b2c'], [0.38, 0.26, 0.02, '#ff6b2c']]) { const f = W.mesh(new T.SphereGeometry(1, 14, 10), W.mat(c), x, y, z, g); f.scale.set(0.075, 0.045, 0.035); const t = W.mesh(new T.ConeGeometry(0.045, 0.08, 4).rotateZ(-Math.PI / 2), W.mat('#ffb07a'), x - 0.1, y, z, g); t.scale.z = 0.3; }
      const n = new T.Group(); n.position.set(-0.32, 0.3, 0.05); n.rotation.set(1.25, 0, 0.3); g.add(n); W.mesh(new T.TorusGeometry(0.17, 0.018, 8, 28).rotateX(Math.PI / 2), W.mat(W.C.RED), 0, 0, 0, n); W.mesh(new T.CircleGeometry(0.17, 24).rotateX(-Math.PI / 2), W.mat('#fffdf4', { side: T.DoubleSide }), 0, 0, 0, n); W.mesh(new T.CylinderGeometry(0.016, 0.02, 0.3, 8).rotateX(Math.PI / 2), W.mat(W.C.RED), 0, 0, 0.31, n);
    }
  },
  {
    id: 'dicebeef', name: '骰子牛', line: '倒手機翻肉，六面都要熟。小心大火。', color: '#8a3b2a', together: true,
    css: 'style.css', tv: ['scene.js', 'tv.js'], pad: ['pad.js'],
    opts: [{ id: 'secs', label: '時間', def: 60, pick: [[45, '45 秒'], [60, '60 秒'], [90, '90 秒']] }],
    prop(W, g) {
      const T = W.T; W.mesh(new T.BoxGeometry(1.2, 0.05, 0.46), W.mat('#3a3d4c', { metalness: 0.4 }), 0, 0.03, 0, g);
      for (const [x, c, r] of [[-0.36, '#e8556a', 0.3], [0, '#a8683c', -0.2], [0.36, '#7c4526', 0.5]]) { const b = W.mesh(new T.BoxGeometry(0.22, 0.22, 0.22), W.mat(c), x, 0.17, 0, g); b.rotation.y = r; for (const [a, q] of [[-0.05, 0.05], [0.05, -0.05]]) W.mesh(new T.CircleGeometry(0.022, 12), W.mat('#fff6ea'), a, q, 0.112, b); }
    }
  }
];
