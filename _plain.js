// ============================================================
// 瘞港?撟喳??嚗hree.js嚗 3D嚗? p5.js嚗??Ｚ???嚗?// three.js 隞?importmap 頛 0.160 ??閬?index.html嚗?// ============================================================
const THREE = {}; // ?臬 three.js ?詨?

// ---------- ?典?霈 ----------
let renderer, scene, camera;          // three.js ?葡???胯?敶望?
let sunLight;                         // 銝餃?皞??孵???鞎痊???啣蔣嚗?const platforms = [];                 // ?脣? 5 憛像?啁?鞈?嚗?蝵株?憭批?嚗?let waterMesh;                        // 瘞湧蝬脫嚗?敺桀凝韏瑚???剁?
let waterBaseY = 0;                   // 瘞湧?皞?摨?
// p5 隞?函???let ui;                               // p5 ??2D ?惜嚗隞??嚗?let mode = '?賢予';                    // ?桀?璅∪?嚗憭?/ 暺? / 憭?
let spinOn = true;                    // ?臬?芸??啁????蔣璈?let spinAngle = 0;                    // ?蔣璈???啁?閫漲
let showHelp = true;                  // ?臬憿舐內??隤芣?

// ---------- ????three.js ?湔 ----------
function initThree() {
  // 撱箇? WebGL 皜脫??剁????啣蔣???賊?
  renderer = new THREE.WebGLRenderer({
    antialias: true,                                        // ?朣?    powerPreference: 'high-performance'                     // 雿輻擃???GPU
  });
  renderer.setSize(window.innerWidth, window.innerHeight);   // 憛急遛閬?
  renderer.setPixelRatio(Math.min(window.devicePixelRatio * 1.5, 3)); // ??閫??摨佗?頞?璅??嚗??楠?湧??  renderer.shadowMap.enabled = true;                        // ??啣蔣鞎澆?
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;         // ???啣蔣嚗CF 頠敶梧?
  renderer.toneMapping = THREE.ACESFilmicToneMapping;       // ?餃蔣?脰矽??嚗敶拇?芰
  renderer.toneMappingExposure = 1.15;                      // ??敺株矽
  document.getElementById('three-container').appendChild(renderer.domElement); // ?撣?脣捆??
  // 撱箇??湔?楛??扳除?
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1e3c);                        // 瘛梯??脣予蝛??
  scene.fog = new THREE.Fog(0x0a1e3c, 100, 260);                       // ???瘛梯??脤嚗???憭扯?堆?

  // 甇?漱?蔣璈?敺銝?膳閬??  const viewSize = 62;                                                 // ?航?蝭??之 ??摰寧??游之?雀撊潛黎
  const aspect = window.innerWidth / window.innerHeight;               // ?恍瘥?
  camera = new THREE.OrthographicCamera(
    -viewSize * aspect / 2, viewSize * aspect / 2,   // 撌血??
    viewSize / 2, -viewSize / 2,                      // 銝???
    0.1, 300                                          // 餈?鋆???  );
  updateCamera();                                     // 靘??摨行憟賣?敶望?

  // 銝餃?皞??孵???憭芷嚗??????啣蔣
  sunLight = new THREE.DirectionalLight(0xfff2dd, 2.2);               // ??脣云?賢?
  sunLight.position.set(20, 35, 15);                                  // 憭芷雿蔭
  sunLight.castShadow = true;                                         // ???蔣
  sunLight.shadow.mapSize.set(4096, 4096);                            // ???啣蔣鞎澆?閫??摨佗??啣蔣?楠?渡敦??  sunLight.shadow.camera.left = -95;                                  // ?啣蔣瘨菔?蝭?嚗椰嚗?憭?  sunLight.shadow.camera.right = 95;                                  // 嚗嚗?  sunLight.shadow.camera.top = 95;                                    // 嚗?嚗?  sunLight.shadow.camera.bottom = -95;                                // 嚗?嚗?  sunLight.shadow.bias = -0.0005;                                     // 皜??啣蔣璇?
  sunLight.shadow.radius = 4;                                         // ???啣蔣?楠嚗?擃圾?漲鞎澆?銝?蝟?嚗?  scene.add(sunLight);                                                // ??湔

  // ?啣???+ ????霈??Ｖ??單?券?
  scene.add(new THREE.AmbientLight(0x334466, 1.2));                   // ?瑁?啣???  scene.add(new THREE.HemisphereLight(0x88aaff, 0x0a1e3c, 0.8));      // 憭拍征/?圈鋆?

  buildWorld();                                                       // 撱箇?銝???隞?}

// ---------- 撱箇?銝? ----------
// 鈭漣??撜嗥?銝駁?閮剖?嚗??芥蝑亥?敶?鈭?蝺鈭箄??莎?
const ISLANDS = [
  { name: '璅?撠雀', x: 0, z: 0, theme: 'joy', ground: 0xffd54f, accent: 0xfff59d, sky: 0xffee88 }, // 璅?嚗?鈭桃?暺?賢???  { name: '??撠雀', x: 46, z: 0, theme: 'sad', ground: 0x4a6fa5, accent: 0x7fa8d9, sky: 0x2c4a72 }, // ??嚗??脤皛湔?
  { name: '??撜?, x: -46, z: 0, theme: 'anger', ground: 0xb3552e, accent: 0xd96c3f, sky: 0x7c2d12 }, // ??蝝?怎??  { name: '撽?撠雀', x: 0, z: 46, theme: 'fear', ground: 0x8e6bb3, accent: 0xb591d9, sky: 0x4a2d66 }, // 撽?嚗換?脫?瘥?
  { name: '?剖撠雀', x: 0, z: -46, theme: 'disgust', ground: 0x4caf50, accent: 0x81c784, sky: 0x1b5e20 } // ?剖嚗??脣??⊥?
];

const walkers = [];                                                    // 撜嗡?銵粥?隡荔?chibi嚗???
// ============================================================
// ??撠葫撽?韏啣瘥漣撜嗆?閫貊撠???憿?// ============================================================
const QUIZ = {                                                       // 瘥漣撜嗥?皜祇?憿
  joy:    { q: '?? 隞予????雿?', options: ['頞???嚗?, '???臬嚚?, '???∟???] },          // 璅?嚗???  sad:    { q: '? ?瑕????府?獐颲佗?', options: ['?曆犖隤芾牧閰?, '?凋??港?瘝?靽?, '?質?單?'] },  // ??嚗敹?  anger:  { q: '?? ?除?獐霈撌勗??', options: ['瘛勗?豢?啣?', '?駁???瘙?, '?ａ??曉?琿?'] }, // ???琿?
  fear:   { q: '? 雿?摰單?鈭?臭?暻潘?', options: ['暺?', '????, '銝隤芾店'] },              // 撽?嚗拿??  disgust: { q: '?丐 雿?閮???拇隞暻潘?', options: ['?衣?', '??', '擐?'] }                     // ?剖嚗??剔?憌
};
let quiz = null;                                                     // ?桀?憿舐內銝剔?皜祇?嚗ull嚗???
let quizRects = [];                                                  // 皜祇??賊?????Ｙ???暺??文??剁?
let quizDone = {};                                                   // 瘥漣撜嗥??瑕嚗?摰??銝?????
let currentIsland = null;                                             // ?拙振?桀???函?撜塚?theme ?迂嚗?
function buildWorld() {
  // --- 瘛梯??脫偌??---
  const waterGeo = new THREE.PlaneGeometry(360, 360, 60, 60);         // 瘞湧?之嚗敦??瘜Ｘ答?剁?
  const waterMat = new THREE.MeshStandardMaterial({                   // 璅??釭
    color: 0x123a6b,                                                 // 瘛梯???    roughness: 0.35, metalness: 0.15,                                // ?亙葆???偌??    flatShading: true                                                // 雿??耦憸冽
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);                     // 撱箇?瘞湧蝬脫
  waterMesh.rotation.x = -Math.PI / 2;                                // 撟單
  waterMesh.position.y = waterBaseY;                                  // 閮剖?擃漲
  waterMesh.receiveShadow = true;                                     // 瘞湧?亙??啣蔣
  scene.add(waterMesh);                                               // ??湔

  // --- 5 摨扳?蝺◢?澆雀撊潘???敶Ｘ????之?孵嚗?--
  ISLANDS.forEach(island => {                                         // ??撱箇?
    makePlatform(island.x, island.z, 24, island);                     // ??銝駁?撜塚?? 24嚗?  });

  // --- 撜嗅飲銋???嚗????賊嚗??琿???憭折?頝?---
  makeBridge(23, 0, 0);                                               // ?勗?璈?  makeBridge(-23, 0, 0);                                              // 镼踹?璈?  makeBridge(0, 23, Math.PI / 2);                                     // ??璈??? 90 摨佗?
  makeBridge(0, -23, Math.PI / 2);                                    // ??璈?}

// ---------- 撱箇??桐?銝駁?撜嗅飲 ----------
function makePlatform(cx, cz, size, island) {
  const group = new THREE.Group();                                    // 撟喳蝢斤?
  group.position.set(cx, 0, cz);                                      // ?曉??雿蔭
  const groundMat = new THREE.MeshStandardMaterial({                  // 撜嗅飲銝駁??唳?釭
    color: island ? island.ground : 0x8a7a66,                         // 銝駁??莎??∩蜓憿??堆?
    roughness: 0.9, flatShading: true                                 // 雿??耦憸冽
  });

  // 撟喳?祇?嚗憛
  const slab = new THREE.Mesh(                                        // 撟喳?
    new THREE.BoxGeometry(size, 2, size),                             // 撠箏站
    groundMat                                                         // 銝駁??脣??  );
  slab.position.y = 0.4;                                              // 敺桀凝擃瘞湧
  slab.castShadow = slab.receiveShadow = true;                        // ?蔣??敶?  group.add(slab);                                                    // ?蝢斤?

  // 撟喳?湧嚗?璇?嚗銝駁??脩頂???瑟憛票?典???ｇ?
  const stripeMat = new THREE.MeshStandardMaterial({                  // 璇??釭
    color: island ? island.accent : 0x8fd0e8,                         // 銝駁?鈭株嚗銝駁??函???
    roughness: 0.7, flatShading: true                                 // 雿??耦憸冽
  });
  const stripeGeo = new THREE.BoxGeometry(0.9, 0.55, 0.12);           // 蝝圈璇嗾雿?  const stripeCount = Math.floor(size / 1.1);                         // 靘雀撊澆之撠捱摰?蝝
  for (let i = -stripeCount; i <= stripeCount; i++) {                 // 瘝踹?Ｘ? 1.1 ?桐?銝璇?    for (let side = 0; side < 4; side++) {                            // ???      const s = new THREE.Mesh(stripeGeo, stripeMat);                 // 撱箇?璇?
      s.rotation.z = 0.5;                                             // ?暹???璇?
      const offset = size / 2 - 0.05;                                 // 鞎澆?湧憭楠
      if (side === 0) s.position.set(i * 1.1, -0.15, offset);         // ?
      if (side === 1) s.position.set(i * 1.1, -0.15, -offset);        // 敺
      if (side === 2) s.position.set(offset, -0.15, i * 1.1);         // ?喳
      if (side === 3) s.position.set(-offset, -0.15, i * 1.1);        // 撌血
      if (side === 2 || side === 3) s.rotation.y = Math.PI / 2;       // 撌血?渲? 90 摨?      s.castShadow = true;                                            // 璇??蔣
      group.add(s);                                                   // ?蝢斤?
    }
  }

  // 靘雀撊潔蜓憿蝵株?憌曇?韏啣???鈭?  if (island) {                                                       // ?蜓憿???    makeIslandTheme(group, island, size);                             // 銝駁?鋆ˇ + 銵犖
    makeIslandSign(group, island, size);                              // 撜嗅??內??  }

  scene.add(group);                                                   // 撟喳??湔
  platforms.push({ x: cx, z: cz, size: size });                       // 閮?撟喳鞈?
}

// ---------- 靘?蝺蜓憿?憌曉雀撊潔蒂?曆?韏啣???鈭?----------
function makeIslandTheme(parent, island, size) {
  const t = island.theme;                                             // 銝駁??迂
  const half = size / 2 - 3;                                          // ?舐??嚗???閬??

  if (t === 'joy') {                                                  // 璅?撜塚?暺?賢??蔗?寞??之璅?    makeTree(parent, half - 1, half - 1, 1.5);                        // 憭扳邦
    makeTree(parent, -half + 1, half - 1, 1.1);                       // 銝剜邦
    makeArch(parent, 0, half - 1, island.accent);                     // 敶抵?梢?
    makeBench(parent, -half + 2, -half + 2, Math.PI / 4);             // ?瑟?
    makeLamp(parent, half - 2, -half + 2, 3.4);                       // 頝舐?
  } else if (t === 'sad') {                                           // ??撜塚???冽輕嚗?嚗??    makeCloud(parent, half - 2, half - 2, 0x9bb8d3);                  // ?券
    makeCloud(parent, -half + 2, -half + 3, 0x88a8c8);                // ?虫??菟??    makeTree(parent, -half + 2, half - 2, 0.9);                       // 敺格飲?邦
    makeBench(parent, half - 3, -half + 2, 0);                        // ?瑟?
    makeLamp(parent, -half + 3, -half + 2, 2.6);                      // 頝舐?
  } else if (t === 'anger') {                                         // ?雀嚗撅梢???唳
    makeVolcano(parent, half - 3, half - 3);                          // 撠撅?    makeFlame(parent, -half + 2, half - 2, island.accent);            // ?怎??    makeFlame(parent, half - 2, -half + 2, 0xe07b39);                 // ?虫??寧?唳
    makeLamp(parent, -half + 3, -half + 3, 2.6);                      // 頝舐?
  } else if (t === 'fear') {                                          // 撽?撜塚??????郎蝷?    makeMushroom(parent, half - 2, half - 2, 0xc9a0dd);               // 憭扯???    makeMushroom(parent, -half + 2, half - 1, 0xb591d9);              // 撠???    makeTree(parent, -half + 2, -half + 2, 1.0);                      // 璅?    makeLamp(parent, half - 3, -half + 2, 2.6);                       // 頝舐?
  } else if (t === 'disgust') {                                       // ?剖撜塚?蝬璊???    makeTree(parent, half - 2, half - 2, 1.2);                        // 憭扳邦
    makeTree(parent, -half + 2, half - 2, 1.0);                       // 璅?    makePot(parent, -half + 3, -half + 3, island.accent);             // ?梁?
    makePot(parent, half - 3, -half + 3, 0xa5d6a7);                   // ?虫????    makeLamp(parent, 0, -half + 2, 2.6);                              // 頝舐?
  }

  // --- 撜嗡?韏啣???鈭綽?瘥漣撜?3 ??憿??銝駁?嚗?--
  const palette = {                                                   // ?蜓憿?銝﹝?
    joy:    0xffd54f, sad: 0x5b8dd9, anger: 0xd9402a,                  // 璅?????    fear:   0x9b6bb3, disgust: 0x66bb6a                                // 撽???  };
  for (let i = 0; i < 3; i++) {                                       // 瘥漣撜?3 ??鈭?    const px = (Math.random() - 0.5) * half * 1.4;                    // ?冽?韏瑕?雿蔭 X
    const pz = (Math.random() - 0.5) * half * 1.4;                    // ?冽?韏瑕?雿蔭 Z
    const w = makeChibi(parent, px, 1.42, pz, {                       // 撱箇? Q ??鈭?      shirt: palette[t],                                              // 銝﹝?其蜓憿
      hair: [0x2d2a26, 0x5d4037, 0x8d6e63][i % 3],                    // 擃株頛芣
      helmet: t === 'anger' && i === 0,                               // ?雀???摰撣賜?撌乩犖
      backpack: t === 'joy' && i === 1                                // 璅?撜嗆?銝??????摰?    });
    walkers.push(w);                                                  // 閮?韏瑚?靘??急??  }
}

// ---------- 撜嗅??內??Canvas ?怠?鞎澆? ----------
function makeIslandSign(parent, island, size) {
  const cv = document.createElement('canvas');                        // 撱箇??Ｗ??怠?
  cv.width = 512; cv.height = 160;                                    // ?怠?撠箏站嚗?摰票?圾?漲嚗?  const ctx = cv.getContext('2d');                                    // 2D 蝜芸??啣?
  ctx.fillStyle = 'rgba(15,25,45,0.82)';                              // 瘛梯???摨?  ctx.beginPath();                                                    // ?怠?閫敶?  ctx.roundRect(8, 8, 496, 144, 28);                                  // ??
  ctx.fill();                                                         // 憛怨
  ctx.strokeStyle = island.accent; ctx.lineWidth = 8;                 // 銝駁??脣?獢?  ctx.stroke();                                                       // ??
  ctx.fillStyle = '#ffffff';                                          // ?質??
  ctx.font = 'bold 76px "Microsoft JhengHei", sans-serif';            // 敺株?甇??擃?擃?  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';              // 蝵桐葉
  ctx.fillText(island.name, 256, 84);                                 // 撖思?撜嗅?

  const tex = new THREE.CanvasTexture(cv);                            // 頧?鞎澆?
  tex.anisotropy = 4;                                                 // ???皜
  const sign = new THREE.Mesh(                                        // ?
    new THREE.PlaneGeometry(8.5, 2.6),                                // 撠箏站
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })      // ?箸?釭嚗???嚗偶??璆?
  );
  sign.position.set(0, 5.2, size / 2 + 0.4);                          // 蝡撜嗅?蝺????  sign.castShadow = true;                                             // ?蔣
  parent.add(sign);                                                   // ?撜?
  const post = new THREE.Mesh(                                        // ?內??梧??
    new THREE.CylinderGeometry(0.14, 0.18, 4.6, 6),                   // 6 ??憭?敶?    new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.9, flatShading: true }) // 瘛望??  );
  post.position.set(0, 2.3, size / 2 + 0.4);                          // ?函??蹂???  post.castShadow = true;                                             // ?蔣
  parent.add(post);                                                   // ?
}

// ---------- 敶抵?梢?嚗?璅雀嚗?---------
function makeArch(parent, x, z, color) {
  const group = new THREE.Group();                                    // ?梢?蝢斤?
  group.position.set(x, 1.4, z);                                      // 雿蔭
  const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.7, flatShading: true }); // 銝駁?鈭株
  for (let i = 0; i < 5; i++) {                                       // 鈭?敶拙葆
    const r = 2.2 - i * 0.28;                                         // ???惜蝮桀?
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 6, 16, Math.PI), mat); // ????    band.position.y = 0.2;                                            // 蝡絲
    band.castShadow = true;                                           // ?蔣
    group.add(band);                                                  // ?
  }
  parent.add(group);                                                  // ?撜?}

// ---------- ?券嚗皛湛???撜塚?----------
function makeCloud(parent, x, z, color) {
  const group = new THREE.Group();                                    // ?脩黎蝯?  group.position.set(x, 4.6, z);                                      // 憌撜嗡?蝛?  const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.9, flatShading: true }); // ?脫?鞈?  [[0, 0, 0.9], [0.8, 0.2, 0.65], [-0.8, 0.1, 0.7]].forEach(([px, pz, r]) => { // 銝????
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat); // 雿??耦??    puff.position.set(px, 0, pz);                                     // 雿蔭
    puff.castShadow = true;                                           // ?蔣
    group.add(puff);                                                  // ?
  });
  const dropMat = new THREE.MeshStandardMaterial({ color: 0x5b8dd9, roughness: 0.4, flatShading: true }); // ??冽輕
  for (let i = 0; i < 4; i++) {                                       // ?????冽輕
    const drop = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 5), dropMat); // ??
    drop.rotation.x = Math.PI;                                        // 撠垢??
    drop.position.set(-0.9 + i * 0.6, -1.1 - (i % 2) * 0.4, 0);       // ???券銝?    group.add(drop);                                                  // ?
  }
  parent.add(group);                                                  // ?撜?}

// ---------- 撠撅梧??雀嚗?---------
function makeVolcano(parent, x, z) {
  const group = new THREE.Group();                                    // ?怠控蝢斤?
  group.position.set(x, 1.4, z);                                      // 雿蔭
  const cone = new THREE.Mesh(                                        // ?怠控?祇?嚗???    new THREE.ConeGeometry(2.2, 2.6, 7),                              // 7 ??憭?敶?    new THREE.MeshStandardMaterial({ color: 0x8a3b1e, roughness: 1, flatShading: true }) // ??撗拇撚撗?  );
  cone.position.y = 1.3;                                              // 蝡絲
  cone.castShadow = cone.receiveShadow = true;                        // ?啣蔣
  group.add(cone);                                                    // ?
  const lava = new THREE.Mesh(                                        // ?怠控????澆?撗拇撚
    new THREE.IcosahedronGeometry(0.55, 0),                           // 雿??耦??    new THREE.MeshStandardMaterial({ color: 0xff5722, emissive: 0xff3d00, emissiveIntensity: 1.2, flatShading: true }) // ?澆?蝝?  );
  lava.position.y = 2.55;                                             // ?函撅勗
  group.add(lava);                                                    // ?
  parent.add(group);                                                  // ?撜?}

// ---------- ?怎?梧??雀嚗?---------
function makeFlame(parent, x, z, color) {
  const group = new THREE.Group();                                    // ?怎蝢斤?
  group.position.set(x, 1.4, z);                                      // 雿蔭
  const mat = new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.6, roughness: 0.6, flatShading: true }); // ?澆??怎
  [[0, 0, 0.55, 1.3], [0.45, 0.35, 0.35, 0.85], [-0.4, -0.2, 0.3, 0.7]].forEach(([px, pz, r, h]) => { // 銝惜?怨?
    const fire = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat); // ?怨?嚗?
    fire.position.set(px, h / 2, pz);                                 // 蝡絲
    group.add(fire);                                                  // ?
  });
  const glow = new THREE.PointLight(0xff6d3a, 6, 7, 2);               // ??暺?
  glow.position.y = 1.2;                                              // ?怎銝剖?
  group.add(glow);                                                    // ?
  parent.add(group);                                                  // ?撜?}

// ---------- ????嚗?撽雀嚗?---------
function makeMushroom(parent, x, z, color) {
  const group = new THREE.Group();                                    // ??蝢斤?
  group.position.set(x, 1.4, z);                                      // 雿蔭
  const stem = new THREE.Mesh(                                        // ??嚗???    new THREE.CylinderGeometry(0.28, 0.38, 1.2, 6),                   // 6 ??憭?敶?    new THREE.MeshStandardMaterial({ color: 0xe8e0f0, roughness: 0.9, flatShading: true }) // 瘛∠換??  );
  stem.position.y = 0.6;                                              // 蝡絲
  stem.castShadow = true;                                             // ?蔣
  group.add(stem);                                                    // ?
  const cap = new THREE.Mesh(                                         // ??嚗???    new THREE.SphereGeometry(1.0, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), // ??
    new THREE.MeshStandardMaterial({ color: color, roughness: 0.85, flatShading: true }) // 銝駁?蝝怨
  );
  cap.position.y = 1.1;                                               // ?冽???  cap.castShadow = true;                                              // ?蔣
  group.add(cap);                                                     // ?
  parent.add(group);                                                  // ?撜?}

// ---------- ?梁?嚗?剖雀嚗?---------
function makePot(parent, x, z, color) {
  const group = new THREE.Group();                                    // ?梁?蝢斤?
  group.position.set(x, 1.4, z);                                      // 雿蔭
  const pot = new THREE.Mesh(                                         // ??嚗???    new THREE.CylinderGeometry(0.45, 0.35, 0.6, 7),                   // 7 ??憭?敶?    new THREE.MeshStandardMaterial({ color: 0xb56a45, roughness: 1, flatShading: true }) // ?嗉
  );
  pot.position.y = 0.3;                                               // 蝡絲
  pot.castShadow = pot.receiveShadow = true;                          // ?啣蔣
  group.add(pot);                                                     // ?
  const bush = new THREE.Mesh(                                        // ?嚗?憭?敶Ｙ?
    new THREE.IcosahedronGeometry(0.5, 0),                            // 雿??耦??    new THREE.MeshStandardMaterial({ color: color, roughness: 0.9, flatShading: true }) // 銝駁?蝬?  );
  bush.position.y = 0.95;                                             // ?函?銝?  bush.castShadow = true;                                             // ?蔣
  group.add(bush);                                                    // ?
  parent.add(group);                                                  // ?撜?}

// ============================================================
// Q ??鈭綽???准??頨恍????喉??剛澈瘥? 1:1.5嚗?// ============================================================
function makeChibi(parent, x, y, z, opt) {
  const o = Object.assign({                                           // ?身?
    shirt: 0xffd54f,                                                  // 銝﹝憿嚗?閮剝?嚗?    hair: 0x5d4037,                                                   // ?剝垣憿嚗?閮剜?嚗?    helmet: false,                                                    // ?臬?游??典蜇
    backpack: false                                                   // ?臬????  }, opt || {});                                                      // 憟憭?喳

  const group = new THREE.Group();                                    // 撠犖蝢斤?
  group.position.set(x, y, z);                                        // 蝡?唳銝?  group.scale.setScalar(2.0);                                         // ?曉之 2 ??鈭箇?湔?璆末暺

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf3c6a5, roughness: 0.85, flatShading: true }); // ?輯?株?
  const shirtMat = new THREE.MeshStandardMaterial({ color: o.shirt, roughness: 0.85, flatShading: true }); // 銝﹝
  const limbMat = new THREE.MeshStandardMaterial({ color: 0x39506e, roughness: 0.9, flatShading: true }); // ?嚗楛?脰仆嚗?
  // --- ?哨????剛澈瘥?1 : 1.5嚗?? 0.42 ??頨恍?擃? 1.26嚗?--
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), skinMat); // 雿??耦?
  head.position.y = 1.62;                                             // ?剖頨恍?銝
  head.castShadow = true;                                             // ?蔣
  group.add(head);                                                    // ?

  // --- ?剝垣嚗????券銝?---
  const hairMat = new THREE.MeshStandardMaterial({ color: o.hair, roughness: 0.95, flatShading: true }); // 擃株
  if (!o.helmet) {                                                    // 瘝摰撣賣??恍擃?    const hair = new THREE.Mesh(                                      // ?剝垣
      new THREE.SphereGeometry(0.44, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), // ??
      hairMat
    );
    hair.position.y = 1.63;                                           // ??剝?
    hair.castShadow = true;                                           // ?蔣
    group.add(hair);                                                  // ?
  } else {                                                            // ?摰撣?    const helmet = new THREE.Mesh(                                    // 摰撣?      new THREE.SphereGeometry(0.48, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), // ??
      new THREE.MeshStandardMaterial({ color: 0xffb300, roughness: 0.4, metalness: 0.3, flatShading: true }) // 暺撣賣挺
    );
    helmet.position.y = 1.66;                                         // 憟?凋?
    helmet.castShadow = true;                                         // ?蔣
    group.add(helmet);                                                // ?
    const brim = new THREE.Mesh(                                      // 撣賢?
      new THREE.CylinderGeometry(0.5, 0.5, 0.07, 10),                 // ????      helmet.material                                                 // ?蜇畾潭?鞈?    );
    brim.position.y = 1.6;                                            // ?典蜇瘝?    group.add(brim);                                                  // ?
  }

  // --- 頨恍?嚗???擃?1.26 ???剖?敺?0.42 ??1.5 ??? 2嚗?--
  const body = new THREE.Mesh(                                        // 頨恍?
    new THREE.CapsuleGeometry(0.32, 0.62, 4, 8),                      // ??
    shirtMat
  );
  body.position.y = 0.98;                                             // 頨恍?銝剖?
  body.castShadow = true;                                             // ?蔣
  group.add(body);                                                    // ?

  // --- ??嚗?賂?嚗??孵???? ---
  if (o.backpack) {                                                   // ?亥???
    const pack = new THREE.Mesh(                                      // ??
      new THREE.BoxGeometry(0.4, 0.5, 0.22),                          // ?孵?
      new THREE.MeshStandardMaterial({ color: 0xd95f43, roughness: 0.9, flatShading: true }) // 璈???    );
    pack.position.set(0, 1.05, -0.4);                                 // ?敺?
    pack.castShadow = true;                                           // ?蔣
    group.add(pack);                                                  // ?
  }

  // --- ?嚗??券?蝭蝢斤?銝??????喳?箏?嚗?--
  function makeLimb(side, isArm) {                                    // 撱箇?????    const joint = new THREE.Group();                                  // ??蝢斤?嚗?頧?
    const len = isArm ? 0.52 : 0.56;                                  // ???喲摨?    const limb = new THREE.Mesh(                                      // ???
      new THREE.CapsuleGeometry(isArm ? 0.09 : 0.11, len, 3, 6),      // ??
      limbMat
    );
    limb.position.y = -len / 2 - 0.05;                                // 敺?蝭敺銝?
    limb.castShadow = true;                                           // ?蔣
    joint.add(limb);                                                  // ?脤?蝭
    joint.position.set(                                               // ??雿蔭
      side * 0.4,                                                     // 撌血?宏
      isArm ? 1.28 : 0.62,                                            // ??押?刻?
      0
    );
    group.add(joint);                                                 // ????祇?
    return joint;                                                     // ???靘??怎
  }
  const armL = makeLimb(1, true);                                     // 撌行???
  const armR = makeLimb(-1, true);                                    // ?單???
  const legL = makeLimb(1, false);                                    // 撌西??
  const legR = makeLimb(-1, false);                                   // ?唾??

  // ?剛?嚗憿?暺??嗥??  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.4, flatShading: true }); // 暺
  for (const ex of [-0.14, 0.14]) {                                   // 撌血??    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), eyeMat); // 撠?
    eye.position.set(ex, 1.66, 0.38);                                 // ?刻?銝???+Z ?嚗?    group.add(eye);                                                   // ?
  }

  parent.add(group);                                                  // ??撅砍雀撊?
  // ?靘?animateWalk() 雿輻????  return {
    group: group,                                                     // ?祇?
    joints: { armL: armL, armR: armR, legL: legL, legR: legR },        // ??蝭
    phase: Math.random() * Math.PI * 2,                               // 韏瑕??訾?嚗??湧???嚗?    speed: 0.8 + Math.random() * 0.6,                                 // 甇仿
    dir: Math.random() * Math.PI * 2,                                 // 銵粥?孵?
    homeX: x, homeZ: z,                                               // 韏瑕?雿蔭
    radius: 0.45,                                                     // 頨恍???嚗?忽璅∠嚗?    scale: 2.0,                                                       // 閮?蝮格??嚗?暺?文??剁?
    walkPhase: 0,                                                     // 韏啗楝?訾?蝝航?嚗摰嗆?嗥嚗?    controlled: false                                                 // ?臬鋡怎摰園銝剜???  };
}

// ---------- 霈?鈭箄粥頝荔????sin ???箏? ----------
let selected = null;                                                  // ?桀?鋡怎摰園銝剔?撠犖
const keys = {};                                                      // ?萇????
// ?詨?璅?嚗◤?訾葉?犖?抵銝?銝?漁?脣???function updateSelectionRing(w) {
  if (w.ring) {                                                       // ?亙歇????    w.ring.visible = w.controlled;                                    // ?芸鋡恍銝剜?憿舐內
    return;                                                           // 蝯?
  }
  if (!w.controlled) return;                                          // ?芷銝凋??典遣蝡?  const ring = new THREE.Mesh(                                        // 撱箇??
    new THREE.TorusGeometry(0.85, 0.07, 6, 20),                       // ????    new THREE.MeshBasicMaterial({ color: 0x7dfaff })                  // 鈭桅??脰?澆?嚗???嚗?  );
  ring.rotation.x = -Math.PI / 2;                                     // 撟單?典??  ring.position.y = -1.35;                                            // ?喳?擃漲
  w.group.add(ring);                                                  // ?撠犖頨思?嚗??宏??
  w.ring = ring;                                                      // 閮?韏瑚?
}

function animateWalk(w, t, dt) {
  const swing = 0.65;                                                 // ?箏?撟漲嚗憫摨佗?
  let moving = false;                                                 // ??撟?臬?刻粥??
  if (w.controlled) {                                                 // 鋡怎摰嗆???    // --- ?萇?孵?嚗誑?蔣璈?閫?箸?嚗?銝?敺閬箏???ｇ?---
    const camDir = new THREE.Vector3();                               // ?蔣璈??寞?敶勗?圈???    camera.getWorldDirection(camDir);                                 // ???蔣璈???    camDir.y = 0; camDir.normalize();                                 // ?芸?瘞游像??
    const camRight = new THREE.Vector3(-camDir.z, 0, camDir.x);       // ?蔣璈?對???蝯?嚗?    const move = new THREE.Vector3();                                 // ??蝘餃???
    if (keys['ArrowUp'] || keys['w']) move.add(camDir);               // 銝???蔣璈?    if (keys['ArrowDown'] || keys['s']) move.sub(camDir);             // 銝????蔣璈?    if (keys['ArrowLeft'] || keys['a']) move.sub(camRight);           // 撌佗??恍撌?    if (keys['ArrowRight'] || keys['d']) move.add(camRight);          // ?喉??恍??    moving = move.lengthSq() > 0;                                     // ???菜?蝞??    if (moving) {                                                     // ?宏?撓??      move.normalize();                                               // 璅?????銝?敹恬?
      const spd = 0.14;                                               // ?拙振銵粥?漲
      w.group.position.x += move.x * spd;                             // X 蝘餃?
      w.group.position.z += move.z * spd;                             // Z 蝘餃?
      w.dir = Math.atan2(move.x, move.z);                             // ?宏???      w.walkPhase += dt * 11;                                         // 韏啗楝瘜Ｗ耦??    }
  } else {                                                            // ?芯蜓銵粥??鈭?    w.group.position.x += Math.sin(w.dir) * 0.02 * w.speed;           // X ??    w.group.position.z += Math.cos(w.dir) * 0.02 * w.speed;           // Z ??    const dx = w.group.position.x - w.homeX;                          // ?Ｚ絲暺? X 頝
    const dz = w.group.position.z - w.homeZ;                          // ?Ｚ絲暺? Z 頝
    if (Math.hypot(dx, dz) > 6) w.dir += Math.PI * (0.8 + Math.random() * 0.4); // 韏啣云?停頧?
    if (Math.random() < 0.004) w.dir += (Math.random() - 0.5) * 1.2;  // ?嗥?冽?頧?
    moving = true;                                                    // ?芯蜓撠犖銝?游韏?    w.walkPhase += dt * w.speed * 4;                                  // 韏啗楝瘜Ｗ耦??  }

  // --- ??箏?嚗 sin 瘜Ｗ耦嚗???綽?蝡?撠勗?甇??---
  const s = moving ? Math.sin(w.walkPhase + w.phase) : 0;             // 韏啗楝瘜Ｗ耦
  w.joints.armL.rotation.x = s * swing;                               // 撌行?????  w.joints.armR.rotation.x = -s * swing;                              // ?單????  w.joints.legL.rotation.x = -s * swing * 0.8;                        // 撌西??澆椰??  w.joints.legR.rotation.x = s * swing * 0.8;                         // ?唾??澆椰??
  w.group.rotation.y = w.dir;                                         // ?Ｘ?銵粥?孵?

  updateSelectionRing(w);                                             // ?湔?詨??

  // --- 撜嗅飲?菜葫?葫撽孛?潘??芷?撠摰嗆??抒?撠犖嚗?--
  if (w.controlled) {                                                 // ?芣炎?亥◤???鈭?    let onIsland = null;                                              // ??撟??函?撜?    for (const isl of ISLANDS) {                                      // ??瑼Ｘ鈭漣撜?      if (Math.abs(w.group.position.x - isl.x) < 12                   // X ?典雀蝭???        && Math.abs(w.group.position.z - isl.z) < 12) {               // Z 銋蝭???        onIsland = isl;                                               // 閮???典雀
        break;                                                        // ?曉撠梁???      }
    }
    const newTheme = onIsland ? onIsland.theme : null;                // ?怎?雀?蜓憿?
    if (newTheme !== currentIsland) {                                 // 撜嗅飲霈?嚗楊撜嗆??Ｗ雀嚗?      currentIsland = newTheme;                                       // ?湔?桀?撜?      if (newTheme && !quiz && !quizDone[newTheme]) {                 // ?雀??皜祇?銝准?蝑?
        quiz = { theme: newTheme, step: 'question' };                 // 敶皜祇?
        quizRects = [];                                               // ?蔭??蝭?
      }
    }
  }
}

// ---------- 皛?撌阡暺撠犖 ----------
const raycaster = new THREE.Raycaster();                              // 撠?????const pickPoint = new THREE.Vector2();                                // 皛?甇???漣璅?
function pickChibi(px, py) {                                          // 靘?Ｗ漣璅??詨?鈭?  pickPoint.x = (px / window.innerWidth) * 2 - 1;                     // 甇????X嚗?1~1嚗?  pickPoint.y = -(py / window.innerHeight) * 2 + 1;                   // 甇????Y嚗?1~1嚗?  raycaster.setFromCamera(pickPoint, camera);                         // 敺?敶望??澆?撠?
  const bodies = walkers.map(w => w.group);                           // ???鈭箇??寧黎蝯?  const hits = raycaster.intersectObjects(bodies, true);              // ?艘?菜葫蝣唳?
  if (hits.length === 0) return null;                                 // 瘝??唬犖
  let hitRoot = hits[0].object;                                       // 敺◤???暺?銝
  while (hitRoot.parent && !bodies.includes(hitRoot)) hitRoot = hitRoot.parent; // ?曉?寧黎蝯?  return walkers.find(w => w.group === hitRoot) || null;              // ?撠???鈭箄???}

// ---------- 撱箇?璈??怎?脫???----------
function makeBridge(x, z, rotY) {
  const group = new THREE.Group();                                    // 璈黎蝯?  group.position.set(x, 0, z);                                        // 雿蔭
  group.rotation.y = rotY;                                            // ???孵?

  // 璈嚗敦?瑟??  const deck = new THREE.Mesh(                                        // 璈
    new THREE.BoxGeometry(24, 0.5, 4.6),                              // ?瑟?敶ｇ????之?孵?楊頝?
    new THREE.MeshStandardMaterial({ color: 0xb08d5a, roughness: 0.85, flatShading: true }) // ?刻
  );
  deck.position.y = 0.4;                                              // 擃漲?像?圈?
  deck.castShadow = deck.receiveShadow = true;                        // ?啣蔣
  group.add(deck);                                                    // ?

  // ?質甈??釭
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.5, flatShading: true }); // ?質

  // ?拙甈?嚗?璈急▼ + ?渡???  for (const side of [-2.1, 2.1]) {                                   // 撌血?拙
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 0.18, 0.18), railMat); // 銝帖獢?    rail.position.set(0, 1.35, side);                                 // 璈急▼雿蔭
    rail.castShadow = true;                                           // ?蔣
    group.add(rail);                                                  // ?

    for (let i = -11; i <= 11; i++) {                                 // 瘝踵?瘥? 1 ?桐?銝?寞
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), railMat); // ?湔
      post.position.set(i * 1.0, 0.95, side);                         // ?曹?蝵?      post.castShadow = true;                                         // ?蔣
      group.add(post);                                                // ?
    }
  }

  // 璈??舀嚗?孵??望??冽偌銝?  for (const px of [-8, 8]) {                                         // ???舀
    const leg = new THREE.Mesh(                                       // ?
      new THREE.CylinderGeometry(0.35, 0.35, 3, 8),                   // 8 ??憭?敶Ｗ???      new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 0.9, flatShading: true }) // 瘛望??    );
    leg.position.set(px, -1.0, 0);                                    // ???交偌銝?    leg.castShadow = true;                                            // ?蔣
    group.add(leg);                                                   // ?
  }

  scene.add(group);                                                   // 璈??亙??}

// ---------- 雿??耦璅對??璅孵凳 + ???孵?璅孵? ----------
function makeTree(parent, x, z, scale) {
  const group = new THREE.Group();                                    // 璅寧黎蝯?  group.position.set(x, 1.4, z);                                      // 蝡撟喳銝?  group.scale.setScalar(scale);                                       // ?湧?蝮格

  const trunk = new THREE.Mesh(                                       // 璅孵凳嚗???    new THREE.CylinderGeometry(0.25, 0.35, 1.8, 7),                   // 7 ??憭?敶?    new THREE.MeshStandardMaterial({ color: 0x6e4b2a, roughness: 0.95, flatShading: true }) // 璉
  );
  trunk.position.y = 0.9;                                             // 璅孵凳擃漲
  trunk.castShadow = trunk.receiveShadow = true;                      // ?啣蔣
  group.add(trunk);                                                   // ?

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3e8f5a, roughness: 0.85, flatShading: true }); // 蝬??釭
  const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), leafMat);  // 銝餅邦??雿??耦??  crown1.position.y = 2.3;                                            // ?冽邦撟嫣???  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), leafMat);   // ?舀邦??  crown2.position.set(0.6, 1.7, 0.3);                                 // ????  const crown3 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), leafMat);    // ?孵?撠邦??  crown3.position.set(-0.6, 1.9, -0.2);                               // ?虫???  crown3.rotation.y = 0.6;                                            // 頧?摨?  [crown1, crown2, crown3].forEach(c => {                             // 銝邦?
    c.castShadow = true;                                              // ?蔣
    group.add(c);                                                     // ?蝢斤?
  });

  parent.add(group);                                                  // 璅孵??交?撅砍像??}

// ---------- 雿??耦?瑟?嚗憛???+ ?? + ???----------
function makeBench(parent, x, z, rotY) {
  const group = new THREE.Group();                                    // ?瑟?蝢斤?
  group.position.set(x, 1.4, z);                                      // 雿蔭
  group.rotation.y = rotY;                                            // ??

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa8712f, roughness: 0.9, flatShading: true }); // ?刻?釭
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.8), woodMat);   // ?
  seat.position.y = 0.5;                                              // ?擃漲
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.14), woodMat);   // ??
  back.position.set(0, 0.9, -0.35);                                   // ??雿蔭嚗?敺嚗?  back.rotation.x = -0.15;                                            // 敺桀凝敺
  [seat, back].forEach(m => { m.castShadow = m.receiveShadow = true; group.add(m); }); // ?抵???
  for (const px of [-1.1, 1.1]) {                                     // ?拚??    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 6), woodMat); // ???    leg.position.set(px, 0.25, 0);                                    // ?喃?蝵?    leg.castShadow = true;                                            // ?蔣
    group.add(leg);                                                   // ?
  }

  parent.add(group);                                                  // ?瑟??撟喳
}

// ---------- 雿??耦頝舐?嚗??梁???+ ?耦?蔗 ----------
function makeLamp(parent, x, z, height) {
  const group = new THREE.Group();                                    // 頝舐?蝢斤?
  group.position.set(x, 1.4, z);                                      // 雿蔭

  const pole = new THREE.Mesh(                                        // ?嚗???    new THREE.CylinderGeometry(0.09, 0.14, height, 6),                // 6 ??憭?敶?    new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.6, metalness: 0.4, flatShading: true }) // 瘛梁?惇
  );
  pole.position.y = height / 2;                                       // ?勗?蝡絲
  pole.castShadow = true;                                             // ?蔣
  group.add(pole);                                                    // ?

  const bulb = new THREE.Mesh(                                        // ?蔗嚗?
    new THREE.IcosahedronGeometry(0.35, 0),                           // 雿??耦??    new THREE.MeshStandardMaterial({                                  // ?芰??鞈?      color: 0xfff3c4, emissive: 0xffd977, emissiveIntensity: 0.9, roughness: 0.4, flatShading: true
    })
  );
  bulb.position.y = height + 0.25;                                    // ?冽??  group.add(bulb);                                                    // ?

  // ?蔗銝?撠???嚗?憭??????
  const glow = new THREE.PointLight(0xffd977, 8, 9, 2);               // ??暺?
  glow.position.y = height;                                           // ?函?蝵拇迤銝
  group.add(glow);                                                    // ?

  parent.add(group);                                                  // 頝舐??撟喳
}

// ---------- 靘芋撘???閫漲?湔?蔣璈?----------
function updateCamera() {
  const dist = 95;                                                    // ?蔣璈??ｇ??之?孵閬???
  camera.position.set(                                                // ?喃??寞?靽航?
    Math.sin(spinAngle) * dist * 0.9,                                 // ?啁? X
    68,                                                               // 擃漲嚗膳閬?
    Math.cos(spinAngle) * dist * 0.9                                  // ?啁? Z
  );
  camera.lookAt(0, 0, 0);                                             // ???湔銝剖?
  camera.updateProjectionMatrix();                                    // ?湔?蔣
}

// ---------- 靘芋撘矽?游???----------
function applyMode() {
  if (mode === '?賢予') {                                              // ?賢予嚗?鈭桅??    sunLight.color.set(0xfff2dd); sunLight.intensity = 2.2;
    sunLight.position.set(20, 35, 15);
    scene.background.set(0x0a1e3c); scene.fog.color.set(0x0a1e3c);
  } else if (mode === '暺?') {                                       // 暺?嚗??脖?閫漲??    sunLight.color.set(0xff9d5c); sunLight.intensity = 1.6;
    sunLight.position.set(35, 12, 10);
    scene.background.set(0x2a1a3e); scene.fog.color.set(0x2a1a3e);
  } else {                                                            // 憭?嚗????    sunLight.color.set(0x9db8ff); sunLight.intensity = 0.7;
    sunLight.position.set(-15, 30, -20);
    scene.background.set(0x050a18); scene.fog.color.set(0x050a18);
  }
}

// ============================================================
// p5.js ?典?嚗??Ｚ???
// ============================================================
function setup() {
  const c = createCanvas(windowWidth, windowHeight);                  // p5 ?刻?蝒撣???閬?撅歹?
  pixelDensity(window.devicePixelRatio);                              // 靘撟祕??DPI 蝜芾ˊ嚗I ???湧??  ui = createGraphics(windowWidth, windowHeight);                     // 撱箇? 2D ?惜?思???  ui.pixelDensity(window.devicePixelRatio);                           // ?惜銋?銝?DPI
  initThree();                                                        // ????three.js
  applyMode();                                                        // 憟???
}

function draw() {
  clear();                                                            // 皜 p5 ?怠?嚗???????3D嚗?
  if (spinOn) {                                                       // ?仿????頧?    spinAngle += 0.002;                                               // 蝺拇?啁?
    updateCamera();                                                   // ?湔?蔣璈?  }

  // --- 瘞湧敺桀?瘜Ｘ答? ---
  const pos = waterMesh.geometry.attributes.position;                 // ????
  for (let i = 0; i < pos.count; i++) {                               // ????
    const x = pos.getX(i), y = pos.getY(i);                           // 撟喲摨扳?
    pos.setZ(i, Math.sin(x * 0.25 + frameCount * 0.03) * 0.35
      + Math.cos(y * 0.2 + frameCount * 0.02) * 0.3);         // ??郭
  }
  pos.needsUpdate = true;                                             // ??湔
  waterMesh.geometry.computeVertexNormals();                          // ??瘜?霈?敶望迤蝣?
  // --- 撜嗡?撠犖韏啗楝? ---
  const t = frameCount / 60;                                          // ?桀???嚗?嚗?  const dt = deltaTime / 1000;                                        // 瘥???嚗?嚗?  walkers.forEach(w => animateWalk(w, t, dt));                        // ??啗粥頝臬尿??雿蔭嚗?拙振?嚗?
  renderer.render(scene, camera);                                     // 皜脫? three.js ?湔

  drawUI();                                                           // 蝜芾ˊ p5 隞
}

// ---------- 蝜芾ˊ隞 ----------
function drawUI() {
  ui.clear();                                                         // 皜征?惜
  ui.scale(ui.pixelDensity());                                        // 靘?DPI 蝮格摨扳?蝟鳴???雿蔭銝?

  // 璅???  ui.noStroke();                                                      // 銝?憭?
  ui.fill(10, 30, 60, 190);                                           // ??瘛梯?摨?  ui.rect(12, 12, 240, 46, 10);                                       // 璅?摨
  ui.fill(255); ui.textSize(19); ui.textStyle(BOLD);                  // ?質蝎?摮?  ui.textFont('Microsoft JhengHei');                                  // 敺株?甇??擃?  ui.text('?? ??瘚瑚?撜嗅飲', 28, 41);                                 // 璅???
  ui.textStyle(NORMAL);                                               // ??摮?蝎敦

  // 璅∪?????嚗???
  const modes = ['?賢予', '暺?', '憭?'];                             // ?舫璅∪?
  ui.textSize(14);                                                    // ????憭批?
  modes.forEach((m, i) => {                                           // ??蝜芾ˊ
    const bx = 12, by = 70 + i * 44;                                  // ??雿蔭
    const active = (m === mode);                                      // ?臬?箇?芋撘?    ui.fill(active ? 255 : color(10, 30, 60, 170));                   // ?訾葉?漁韏?    ui.rect(bx, by, 110, 34, 8);                                      // ??摨?    ui.fill(active ? 20 : 235);                                       // ?訾葉?冽楛?脣?
    ui.text(m + '璅∪?', bx + 18, by + 22);                            // ????
  });

  // ?芸?????
  const spinBtn = { x: 12, y: 212, w: 110, h: 34 };                   // ????蝭?
  ui.fill(spinOn ? color(120, 200, 140) : color(10, 30, 60, 170));    // ??????  ui.rect(spinBtn.x, spinBtn.y, spinBtn.w, spinBtn.h, 8);             // 摨?  ui.fill(spinOn ? 20 : 235);                                         // 摮
  ui.text(spinOn ? '????嚗?' : '????嚗?', spinBtn.x + 16, spinBtn.y + 22); // ??

  // ?桀??銝剔?鈭箇?內
  if (selected) {                                                     // ?銝凋犖?＊蝷?    ui.fill(10, 30, 60, 190);                                         // ??摨?    ui.rect(12, 258, 160, 34, 8);                                     // ?內摨
    ui.fill(125, 250, 255);                                           // 鈭桅??脣?嚗???莎?
    ui.text('? ?銝哨?Esc ?暸?嚗?, 22, 280);                        // ?內??
  }

  drawQuiz();                                                         // 蝜芾ˊ??撠葫撽?}

// ---------- 蝜芾ˊ皜祇??Ｘ ----------
function drawQuiz() {
  if (!quiz) return;                                                  // 瘝?皜祇?撠梁?仿??  const data = QUIZ[quiz.theme];                                      // ???漣撜嗥?憿
  const w = 420, h = 240;                                             // ?Ｘ撠箏站
  const x = (width - w) / 2, y = height - h - 40;                     // 蝵桐葉????  quizRects = [];                                                     // ?蔭??蝭?

  ui.fill(10, 25, 50, 225);                                           // 瘛梯???摨?  ui.rect(x, y, w, h, 14);                                            // ?Ｘ
  ui.fill(255); ui.textSize(17); ui.textStyle(BOLD);                  // ?質蝎???  ui.textFont('Microsoft JhengHei');                                  // 敺株?甇??擃?  ui.text(data.q, x + 22, y + 36);                                    // 憿??
  ui.textStyle(NORMAL);                                               // ??摮?

  data.options.forEach((opt, i) => {                                  // 銝????    const bx = x + 22, by = y + 62 + i * 52;                          // ??雿蔭
    ui.fill(color(60, 110, 180, 220));                                // ???
    ui.rect(bx, by, w - 44, 42, 10);                                  // 摨?    ui.fill(255); ui.textSize(15);                                    // ?質摮?    ui.text(opt, bx + 16, by + 27);                                   // ?賊???
    quizRects.push({ x: bx, y: by, w: w - 44, h: 42, idx: i });       // 閮?蝭?靘???  });
  ui.fill(180); ui.textSize(12);                                      // ?啗撠?蝷?  ui.text('暺銝??獢??? Esc 頝喲?', x + 22, y + h - 14);        // ?內??
}

// ---------- 暺?皜祇??賊? ----------
function clickQuiz(mx, my) {                                          // ?喳皛?摨扳?
  if (!quiz) return false;                                            // 瘝葫撽??刻???  for (const r of quizRects) {                                        // ??瑼Ｘ??蝭?
    if (mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h) {   // 暺鈭?      const data = QUIZ[quiz.theme];                                  // 撠?憿
      const islName = ISLANDS.find(i => i.theme === quiz.theme).name; // 撜嗅?
      quiz = { theme: quiz.theme, step: 'done', answer: data.options[r.idx], isl: islName }; // 閮?蝑?
      quizRects = [];                                                 // 皜征??
      setTimeout(() => {                                              // 3 蝘??芸???
        if (quiz && quiz.step === 'done') {                           // ?摰??????          quizDone[quiz.theme] = true;                                // 璅?甇文雀撌脩???          quiz = null;                                                // ??皜祇?
        }
      }, 3000);
      return true;                                                    // ????    }
  }
  return false;                                                       // 瘝??唬遙雿???}

  // 隤芣??Ｘ
  if (showHelp) {                                                     // 憿舐內??隤芣?
    ui.fill(10, 30, 60, 180);                                         // ??摨?    ui.rect(width - 232, 12, 220, 158, 10);                           // ?Ｘ摨嚗?擃捆蝝隤芣?嚗?    ui.fill(235); ui.textSize(13);                                    // ?質撠?
    ui.text('??隤芣?', width - 214, 34);                             // 璅?
    ui.text('撌阡暺犖?抬??詨??', width - 214, 56);                 // ??銝
    ui.text('???? ??WASD嚗粥??, width - 214, 76);                   // ??鈭?    ui.text('Esc嚗????, width - 214, 96);                        // ??銝?    ui.text('皛??嚗蝜?閫?, width - 214, 116);                  // ????    ui.text('皛曇憚嚗葬??R嚗?閮?H嚗牧??, width - 214, 136);          // ??鈭?  } else {                                                            // ?嗅??＊蝷箸?蝷粹
    ui.fill(10, 30, 60, 180);
    ui.rect(width - 108, 12, 96, 30, 8);
    ui.fill(235); ui.text('H嚗牧??, width - 92, 32);
  }

  image(ui, 0, 0);                                                    // ??撅方票?唬蜓?怠?
}

// ---------- 皛???嚗??喟蝜遝頛芰葬??----------
let dragging = false;                                                 // ?臬甇??
let lastX = 0;                                                        // 銝活皛? X

function mousePressed() {
  // ??暺??文?
  for (let i = 0; i < 3; i++) {                                       // 銝芋撘???    if (mouseX > 12 && mouseX < 122 && mouseY > 70 + i * 44 && mouseY < 104 + i * 44) {
      mode = ['?賢予', '暺?', '憭?'][i];                             // ??璅∪?
      applyMode();                                                    // 憟?
      return;                                                         // 蝯?
    }
  }
  if (mouseX > 12 && mouseX < 122 && mouseY > 212 && mouseY < 246) {  // ????
    spinOn = !spinOn;                                                 // ????
    return;
  }
  if (mouseX > width - 108 && mouseY < 42) {                          // 隤芣??Ｘ
    showHelp = !showHelp;                                             // ??憿舐內
    return;
  }
  if (clickQuiz(mouseX, mouseY)) return;                              // 皜祇????芸???
  // --- 皛?撌阡暺撠犖嚗?撌阡嚗?--
  if (mouseButton === LEFT) {                                         // 撌阡
    const hit = pickChibi(mouseX, mouseY);                            // ?岫?撠犖
    if (hit) {                                                        // ???唬犖
      if (selected) selected.controlled = false;                      // ??瘨?銝???批甈?      selected = hit;                                                 // 閮剖??圈銝凋犖
      selected.controlled = true;                                     // 璅??箏???      spinOn = false;                                                 // ?迫?芸???嚗靘踵???      return;                                                         // 銝脣?璅∪?
    }
  }
  dragging = true;                                                    // ?園???????
  lastX = mouseX;                                                     // 閮?韏琿?
  spinOn = false;                                                     // ???甇Ｚ??頧?}

function mouseReleased() { dragging = false; }                        // ?暸?嚗?????
function mouseDragged() {
  if (dragging) {                                                     // ?銝?    spinAngle -= (mouseX - lastX) * 0.005;                            // 靘偌撟喃?蝘餉?閫漲
    lastX = mouseX;                                                   // ?湔韏琿?
    updateCamera();                                                   // ?湔?蔣璈?  }
}

function mouseWheel(e) {                                              // 皛曇憚蝮格
  const z = e.delta * 0.001;                                          // 蝮格靽
  camera.zoom = Math.max(0.4, Math.min(2.2, camera.zoom - z));        // ?蝭?
  camera.updateProjectionMatrix();                                    // ?湔?蔣
  return false;                                                       // ?餅迫??脣?
}

function keyPressed() {
  keys[key] = true;                                                   // 閮???嚗???韏啣?嚗?  if (key === 'Escape' && quiz) {                                     // Esc嚗歲?葫撽?    quizDone[quiz.theme] = true;                                      // 璅?撌脩???    quiz = null;                                                      // ??
  }
  if (key === 'r' || key === 'R') {                                   // R嚗?閮剛?閫?    spinAngle = 0; camera.zoom = 1;                                   // 甇賊
    camera.updateProjectionMatrix();
    updateCamera();
  }
  if (key === 'h' || key === 'H') showHelp = !showHelp;               // H嚗??牧??  if ((key === 'Escape' || key === 'q' || key === 'Q') && selected) { // Esc/Q嚗?瘨???    selected.controlled = false;                                      // ??璅?
    selected = null;                                                  // 皜征?訾葉
  }
}

function keyReleased() { keys[key] = false; }                          // ?暸??嚗??斤???
function windowResized() {                                            // 閬?憭批??寡?
  resizeCanvas(windowWidth, windowHeight);                            // p5 ?怠??身
  ui.resizeCanvas(windowWidth, windowHeight);                         // ?惜?身
  renderer.setSize(windowWidth, windowHeight);                        // 3D ?怠??身
  const aspect = windowWidth / windowHeight;                          // ?閮?瘥?
  const v = 42;                                                       // ?航?蝭?
  camera.left = -v * aspect / 2; camera.right = v * aspect / 2;       // ?湔撌血??
  camera.updateProjectionMatrix();                                    // ?湔?蔣
}

// ---------- ??p5 ?閬??賢???典?嚗S module ?抒?摰??銝??芸?霈?? ----------
window.setup = setup;                    // p5 ??憪??賢?
window.draw = draw;                      // p5 ??撟蝜芸??賢?
window.mousePressed = mousePressed;      // 皛???
window.mouseReleased = mouseReleased;    // 皛??暸?
window.mouseDragged = mouseDragged;      // 皛??
window.mouseWheel = mouseWheel;          // 皛曇憚
window.keyPressed = keyPressed;          // ?萇??
window.keyReleased = keyReleased;        // ?萇?暸?
window.windowResized = windowResized;    // 閬?蝮格

