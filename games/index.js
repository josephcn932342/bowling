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
  }
];
