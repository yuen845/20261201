// ============================================================
// 水上平台城市：three.js（畫 3D）＋ p5.js（介面與操作）
// three.js 以 importmap 載入 0.160 版（見 index.html）
// ============================================================
import * as THREE from 'three'; // 匯入 three.js 核心

// ---------- 全域變數 ----------
let renderer, scene, camera;          // three.js 的渲染器、場景、攝影機
let sunLight;                         // 主光源（方向光，負責柔和陰影）
const platforms = [];                 // 儲存 5 塊平台的資訊（位置與大小）
let waterMesh;                        // 水面網格（做微微起伏動畫用）
let waterBaseY = 0;                   // 水面的基準高度

// p5 介面用狀態
let ui;                               // p5 的 2D 圖層（畫介面按鈕）
let mode = '白天';                    // 目前模式：白天 / 黃昏 / 夜晚
let spinOn = true;                    // 是否自動環繞旋轉攝影機
let spinAngle = 0;                    // 攝影機目前的環繞角度
let showHelp = true;                  // 是否顯示操作說明
let introOn = true;                   // 是否在開頭畫面（還沒按進入）
let introBtn = null;                  // 進入按鈕的畫面範圍（點擊判定）
let introHover = false;               // 滑鼠是否停在進入按鈕上
let introFade = 0;                    // 淡出轉場（0=沒在淡出，>0 遞減到 0）
const introBubbles = [];              // 開頭畫面的漂浮泡泡

// ---------- 初始化 three.js 場景 ----------
function initThree() {
  // 建立 WebGL 渲染器，開啟陰影與抗鋸齒
  renderer = new THREE.WebGLRenderer({
    antialias: true,                                        // 抗鋸齒
    powerPreference: 'high-performance'                     // 使用高效能 GPU
  });
  renderer.setSize(window.innerWidth, window.innerHeight);   // 填滿視窗
  renderer.setPixelRatio(Math.min(window.devicePixelRatio * 1.5, 3)); // 提高解析度（超取樣），讓邊緣更銳利
  renderer.shadowMap.enabled = true;                        // 啟用陰影貼圖
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;         // 柔和陰影（PCF 軟陰影）
  renderer.toneMapping = THREE.ACESFilmicToneMapping;       // 電影色調映射，色彩更自然
  renderer.toneMappingExposure = 1.15;                      // 曝光微調
  document.getElementById('three-container').appendChild(renderer.domElement); // 把畫布放進容器

  // 建立場景與深藍色霧氣背景
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1e3c);                        // 深藍色天空/背景
  scene.fog = new THREE.Fog(0x0a1e3c, 100, 260);                       // 遠處融入深藍色霧（配合加大腹地）

  // 正交攝影機：從右上方斜俯視場景
  const viewSize = 62;                                                 // 可視範圍加大 → 容納更大的島嶼群
  const aspect = window.innerWidth / window.innerHeight;               // 畫面比例
  camera = new THREE.OrthographicCamera(
    -viewSize * aspect / 2, viewSize * aspect / 2,   // 左右邊界
    viewSize / 2, -viewSize / 2,                      // 上下邊界
    0.1, 300                                          // 近遠裁切面
  );
  updateCamera();                                     // 依目前角度擺好攝影機

  // 主光源：方向光（太陽），投射柔和陰影
  sunLight = new THREE.DirectionalLight(0xfff2dd, 2.2);               // 暖白色太陽光
  sunLight.position.set(20, 35, 15);                                  // 太陽位置
  sunLight.castShadow = true;                                         // 開啟投影
  sunLight.shadow.mapSize.set(4096, 4096);                            // 提高陰影貼圖解析度，陰影邊緣更細膩
  sunLight.shadow.camera.left = -95;                                  // 陰影涵蓋範圍（左）加大
  sunLight.shadow.camera.right = 95;                                  // （右）
  sunLight.shadow.camera.top = 95;                                    // （上）
  sunLight.shadow.camera.bottom = -95;                                // （下）
  sunLight.shadow.bias = -0.0005;                                     // 減少陰影條紋
  sunLight.shadow.radius = 4;                                         // 柔化陰影邊緣（配高解析度貼圖不會糊掉）
  scene.add(sunLight);                                                // 加入場景

  // 環境光 + 半球光：讓暗面不至於全黑
  scene.add(new THREE.AmbientLight(0x334466, 1.2));                   // 冷色環境光
  scene.add(new THREE.HemisphereLight(0x88aaff, 0x0a1e3c, 0.8));      // 天空/地面補光

  buildWorld();                                                       // 建立世界所有物件
}

// ---------- 建立世界 ----------
// 五座情緒島的主題設定（取自《腦筋急轉彎》的五個情緒擬人角色）
const ISLANDS = [
  { name: '樂樂小島', x: 0, z: 0, theme: 'joy', ground: 0xffd54f, accent: 0xfff59d, sky: 0xffee88 }, // 樂樂：明亮的黄色陽光感
  { name: '憂憂小島', x: 46, z: 0, theme: 'sad', ground: 0x4a6fa5, accent: 0x7fa8d9, sky: 0x2c4a72 }, // 憂憂：藍色雨滴感
  { name: '怒怒小島', x: -46, z: 0, theme: 'anger', ground: 0xb3552e, accent: 0xd96c3f, sky: 0x7c2d12 }, // 怒怒：紅色火焰感
  { name: '驚驚小島', x: 0, z: 46, theme: 'fear', ground: 0x8e6bb3, accent: 0xb591d9, sky: 0x4a2d66 }, // 驚驚：紫色毛毛感
  { name: '厭厭小島', x: 0, z: -46, theme: 'disgust', ground: 0x4caf50, accent: 0x81c784, sky: 0x1b5e20 } // 厭厭：綠色嫌惡感
];

const walkers = [];                                                    // 島上行走的阿伯（chibi）清單

// ============================================================
// 情緒小測驗：走到每座島會觸發對應的問題
// ============================================================
const QUIZ = {                                                       // 每座島的測驗題目
  joy:    { q: '😊 今天的心情如何？', options: ['超級開心！', '還不錯啦～', '有點無聊…'] },          // 樂樂：心情
  sad:    { q: '😢 傷心的時候該怎麼辦？', options: ['找人說說話', '哭一場也沒關係', '聽聽音樂'] },  // 憂憂：傷心
  anger:  { q: '😠 生氣時怎麼讓自己冷靜？', options: ['深呼吸數到十', '去運動流汗', '離開現場冷靜'] }, // 怒怒：冷靜
  fear:   { q: '😱 你最害怕的事物是什麼？', options: ['黑暗', '蛇和蟲', '上台說話'] },              // 驚驚：害怕
  disgust: { q: '🤢 你最討厭的食物是什麼？', options: ['苦瓜', '青椒', '香菜'] }                     // 厭厭：討厭的食物
};
let quiz = null;                                                     // 目前顯示中的測驗（null＝沒有）
let quizRects = [];                                                  // 測驗選項按鈕的畫面範圍（點擊判定用）
let quizDone = {};                                                   // 每座島的冷卻（答完離開前不再重複問）
let currentIsland = null;                                             // 玩家目前所在的島（theme 名稱）
const quizPads = {};                                                  // 每座島的答題踏板座標（theme -> {x,z}）

function buildWorld() {
  // --- 深藍色水面 ---
  const waterGeo = new THREE.PlaneGeometry(360, 360, 60, 60);         // 水面加大（細分供波浪用）
  const waterMat = new THREE.MeshStandardMaterial({                   // 標準材質
    color: 0x123a6b,                                                 // 深藍色
    roughness: 0.35, metalness: 0.15,                                // 略帶反光的水感
    flatShading: true                                                // 低多邊形風格
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);                     // 建立水面網格
  waterMesh.rotation.x = -Math.PI / 2;                                // 平放
  waterMesh.position.y = waterBaseY;                                  // 設定高度
  waterMesh.receiveShadow = true;                                     // 水面接受陰影
  scene.add(waterMesh);                                               // 加入場景

  // --- 5 座情緒風格島嶼（十字形排列，加大腹地）---
  ISLANDS.forEach(island => {                                         // 逐一建立
    makePlatform(island.x, island.z, 24, island);                     // 生成主題島（邊長 24）
  });

  // --- 每座島放一個「答題踏板」 ---
  ISLANDS.forEach(island => {                                         // 逐一建立
    const px = island.x + 7, pz = island.z - 7;                       // 踏板位置（島的右前角落）
    quizPads[island.theme] = { x: px, z: pz };                        // 記錄世界座標供碰撞判定
    makeQuizPad(px, pz, island);                                      // 建立 3D 踏板
  });

  // --- 島嶼之間的橋（連接十字相鄰，橋長配合加大間距）---
  makeBridge(23, 0, 0);                                               // 東向橋
  makeBridge(-23, 0, 0);                                              // 西向橋
  makeBridge(0, 23, Math.PI / 2);                                     // 南向橋（旋轉 90 度）
  makeBridge(0, -23, Math.PI / 2);                                    // 北向橋
}

// ---------- 答題踏板：發光圓柱底座＋告示小牌 ----------
function makeQuizPad(px, pz, island) {
  const group = new THREE.Group();                                    // 踏板群組
  group.position.set(px, 0, pz);                                      // 放到指定位置

  // 發光圓形踏板
  const pad = new THREE.Mesh(                                         // 圓柱踏板
    new THREE.CylinderGeometry(1.4, 1.6, 0.35, 20),                   // 上小下大的圓柱
    new THREE.MeshStandardMaterial({                                  // 標準材質
      color: island.accent,                                           // 主題亮色
      emissive: island.accent,                                        // 自發光
      emissiveIntensity: 0.55,                                        // 發光強度
      roughness: 0.4, flatShading: true                               // 低多邊形風格
    })
  );
  pad.position.y = 1.62;                                              // 站在島面上（島面高約 1.4）
  pad.castShadow = pad.receiveShadow = true;                          // 投影與受影
  group.add(pad);                                                     // 加入群組

  // 踏板上方浮動的「?」問號牌（Canvas 畫字貼圖）
  const cv = document.createElement('canvas');                        // 離屏畫布
  cv.width = cv.height = 128;                                         // 正方形
  const c = cv.getContext('2d');                                      // 取得畫筆
  c.fillStyle = '#0a1e3c';                                            // 深藍底
  c.fillRect(0, 0, 128, 128);                                         // 填滿
  c.strokeStyle = '#7dfaff'; c.lineWidth = 8;                         // 亮青色框
  c.strokeRect(6, 6, 116, 116);                                       // 畫框
  c.fillStyle = '#7dfaff';                                            // 問號顏色
  c.font = 'bold 88px "Microsoft JhengHei", sans-serif';              // 粗體
  c.textAlign = 'center'; c.textBaseline = 'middle';                  // 置中
  c.fillText('?', 64, 70);                                            // 畫問號
  const tex = new THREE.CanvasTexture(cv);                            // 轉成貼圖
  tex.colorSpace = THREE.SRGBColorSpace;                              // 色彩空間
  const sign = new THREE.Mesh(                                        // 問號小牌
    new THREE.PlaneGeometry(1.3, 1.3),                                // 正方形板
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }) // 雙面顯示
  );
  sign.position.y = 3.6;                                              // 浮在踏板上方
  group.add(sign);                                                    // 加入群組
  group.userData.sign = sign;                                         // 記錄供浮動動畫
  scene.add(group);                                                   // 加入場景
  quizPadMeshes.push({ group: group, sign: sign, theme: island.theme }); // 記錄供動畫更新
}

const quizPadMeshes = [];                                               // 所有答題踏板的清單

// ---------- 建立單一主題島嶼 ----------
function makePlatform(cx, cz, size, island) {
  const group = new THREE.Group();                                    // 平台群組
  group.position.set(cx, 0, cz);                                      // 放到指定位置
  const groundMat = new THREE.MeshStandardMaterial({                  // 島嶼主題地板材質
    color: island ? island.ground : 0x8a7a66,                         // 主題色（無主題用原木灰）
    roughness: 0.9, flatShading: true                                 // 低多邊形風格
  });

  // 平台本體：方塊柱
  const slab = new THREE.Mesh(                                        // 平台頂板
    new THREE.BoxGeometry(size, 2, size),                             // 尺寸
    groundMat                                                         // 主題色地板
  );
  slab.position.y = 0.4;                                              // 微微高於水面
  slab.castShadow = slab.receiveShadow = true;                        // 投影與受影
  group.add(slab);                                                    // 加入群組

  // 平台側面：斜條紋（用主題色系的斜長方塊貼在四個側面）
  const stripeMat = new THREE.MeshStandardMaterial({                  // 條紋材質
    color: island ? island.accent : 0x8fd0e8,                         // 主題亮色（無主題用粉藍）
    roughness: 0.7, flatShading: true                                 // 低多邊形風格
  });
  const stripeGeo = new THREE.BoxGeometry(0.9, 0.55, 0.12);           // 細長條幾何
  const stripeCount = Math.floor(size / 1.1);                         // 依島嶼大小決定條紋數
  for (let i = -stripeCount; i <= stripeCount; i++) {                 // 沿側面每 1.1 單位一條
    for (let side = 0; side < 4; side++) {                            // 四個側面
      const s = new THREE.Mesh(stripeGeo, stripeMat);                 // 建立條紋
      s.rotation.z = 0.5;                                             // 傾斜成斜條紋
      const offset = size / 2 - 0.05;                                 // 貼在側面外緣
      if (side === 0) s.position.set(i * 1.1, -0.15, offset);         // 前側
      if (side === 1) s.position.set(i * 1.1, -0.15, -offset);        // 後側
      if (side === 2) s.position.set(offset, -0.15, i * 1.1);         // 右側
      if (side === 3) s.position.set(-offset, -0.15, i * 1.1);        // 左側
      if (side === 2 || side === 3) s.rotation.y = Math.PI / 2;       // 左右側轉 90 度
      s.castShadow = true;                                            // 條紋投影
      group.add(s);                                                   // 加入群組
    }
  }

  // 依島嶼主題放置裝飾與走動的小人
  if (island) {                                                       // 有主題才做
    makeIslandTheme(group, island, size);                             // 主題裝飾 + 行人
    makeIslandSign(group, island, size);                              // 島名告示牌
  }

  scene.add(group);                                                   // 平台加入場景
  platforms.push({ x: cx, z: cz, size: size });                       // 記錄平台資訊
}

// ---------- 依情緒主題裝飾島嶼並放上走動的小人 ----------
function makeIslandTheme(parent, island, size) {
  const t = island.theme;                                             // 主題名稱
  const half = size / 2 - 3;                                          // 可用半徑（留邊不要出界）

  if (t === 'joy') {                                                  // 樂樂島：黃色陽光、彩虹拱門、大樹
    makeTree(parent, half - 1, half - 1, 1.5);                        // 大樹
    makeTree(parent, -half + 1, half - 1, 1.1);                       // 中樹
    makeArch(parent, 0, half - 1, island.accent);                     // 彩虹拱門
    makeBench(parent, -half + 2, -half + 2, Math.PI / 4);             // 長椅
    makeLamp(parent, half - 2, -half + 2, 3.4);                       // 路燈
  } else if (t === 'sad') {                                           // 憂憂島：藍色雨滴（倒錐）雲朵
    makeCloud(parent, half - 2, half - 2, 0x9bb8d3);                  // 雨雲
    makeCloud(parent, -half + 2, -half + 3, 0x88a8c8);                // 另一朵雨雲
    makeTree(parent, -half + 2, half - 2, 0.9);                       // 微涼的樹
    makeBench(parent, half - 3, -half + 2, 0);                        // 長椅
    makeLamp(parent, -half + 3, -half + 2, 2.6);                      // 路燈
  } else if (t === 'anger') {                                         // 怒怒島：火山錐與火焰柱
    makeVolcano(parent, half - 3, half - 3);                          // 小火山
    makeFlame(parent, -half + 2, half - 2, island.accent);            // 火焰柱
    makeFlame(parent, half - 2, -half + 2, 0xe07b39);                 // 另一根火焰柱
    makeLamp(parent, -half + 3, -half + 3, 2.6);                      // 路燈
  } else if (t === 'fear') {                                          // 驚驚島：蕈狀蘑菇與警示
    makeMushroom(parent, half - 2, half - 2, 0xc9a0dd);               // 大蘑菇
    makeMushroom(parent, -half + 2, half - 1, 0xb591d9);              // 小蘑菇
    makeTree(parent, -half + 2, -half + 2, 1.0);                      // 樹
    makeLamp(parent, half - 3, -half + 2, 2.6);                       // 路燈
  } else if (t === 'disgust') {                                       // 厭厭島：綠色植物與花盆
    makeTree(parent, half - 2, half - 2, 1.2);                        // 大樹
    makeTree(parent, -half + 2, half - 2, 1.0);                       // 樹
    makePot(parent, -half + 3, -half + 3, island.accent);             // 花盆
    makePot(parent, half - 3, -half + 3, 0xa5d6a7);                   // 另一個花盆
    makeLamp(parent, 0, -half + 2, 2.6);                              // 路燈
  }

  // --- 島上走動的小人（每座島 3 個，顏色配合主題）---
  const palette = {                                                   // 各主題的上衣配色
    joy:    0xffd54f, sad: 0x5b8dd9, anger: 0xd9402a,                  // 樂/憂/怒
    fear:   0x9b6bb3, disgust: 0x66bb6a                                // 驚/厭
  };
  for (let i = 0; i < 3; i++) {                                       // 每座島 3 個小人
    const px = (Math.random() - 0.5) * half * 1.4;                    // 隨機起始位置 X
    const pz = (Math.random() - 0.5) * half * 1.4;                    // 隨機起始位置 Z
    const w = makeChibi(parent, px, 1.42, pz, {                       // 建立 Q 版小人
      shirt: palette[t],                                              // 上衣用主題色
      hair: [0x2d2a26, 0x5d4037, 0x8d6e63][i % 3],                    // 髮色輪替
      helmet: t === 'anger' && i === 0,                               // 怒怒島有一個戴安全帽的工人
      backpack: t === 'joy' && i === 1                                // 樂樂島有一個背背包的旅客
    });
    walkers.push(w);                                                  // 記錄起來供動畫更新
  }
}

// ---------- 島名告示牌：Canvas 畫字貼到看板 ----------
function makeIslandSign(parent, island, size) {
  const cv = document.createElement('canvas');                        // 建立離屏畫布
  cv.width = 512; cv.height = 160;                                    // 畫布尺寸（文宗貼圖解析度）
  const ctx = cv.getContext('2d');                                    // 2D 繪圖環境
  ctx.fillStyle = 'rgba(15,25,45,0.82)';                              // 深藍半透明底
  ctx.beginPath();                                                    // 畫圓角矩形
  ctx.roundRect(8, 8, 496, 144, 28);                                  // 圓角
  ctx.fill();                                                         // 填色
  ctx.strokeStyle = island.accent; ctx.lineWidth = 8;                 // 主題色外框
  ctx.stroke();                                                       // 描邊
  ctx.fillStyle = '#ffffff';                                          // 白色文字
  ctx.font = 'bold 76px "Microsoft JhengHei", sans-serif';            // 微軟正黑體粗體
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';              // 置中
  ctx.fillText(island.name, 256, 84);                                 // 寫上島名

  const tex = new THREE.CanvasTexture(cv);                            // 轉成貼圖
  tex.anisotropy = 4;                                                 // 斜角看更清晰
  const sign = new THREE.Mesh(                                        // 看板
    new THREE.PlaneGeometry(8.5, 2.6),                                // 尺寸
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })      // 基本材質（不受光，永遠清楚）
  );
  sign.position.set(0, 5.2, size / 2 + 0.4);                          // 立在島前緣上方
  sign.castShadow = true;                                             // 投影
  parent.add(sign);                                                   // 加入島

  const post = new THREE.Mesh(                                        // 告示牌支柱：圓柱
    new THREE.CylinderGeometry(0.14, 0.18, 4.6, 6),                   // 6 邊低多邊形
    new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.9, flatShading: true }) // 深木色
  );
  post.position.set(0, 2.3, size / 2 + 0.4);                          // 在看板下方
  post.castShadow = true;                                             // 投影
  parent.add(post);                                                   // 加入
}

// ---------- 彩虹拱門（樂樂島）----------
function makeArch(parent, x, z, color) {
  const group = new THREE.Group();                                    // 拱門群組
  group.position.set(x, 1.4, z);                                      // 位置
  const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.7, flatShading: true }); // 主題亮色
  for (let i = 0; i < 5; i++) {                                       // 五道彩帶
    const r = 2.2 - i * 0.28;                                         // 半徑逐層縮小
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 6, 16, Math.PI), mat); // 半圓拱
    band.position.y = 0.2;                                            // 立起
    band.castShadow = true;                                           // 投影
    group.add(band);                                                  // 加入
  }
  parent.add(group);                                                  // 加入島
}

// ---------- 雨雲＋雨滴（憂憂島）----------
function makeCloud(parent, x, z, color) {
  const group = new THREE.Group();                                    // 雲群組
  group.position.set(x, 4.6, z);                                      // 飘在島上空
  const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.9, flatShading: true }); // 雲材質
  [[0, 0, 0.9], [0.8, 0.2, 0.65], [-0.8, 0.1, 0.7]].forEach(([px, pz, r]) => { // 三顆球組成雲
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat); // 低多邊形球
    puff.position.set(px, 0, pz);                                     // 位置
    puff.castShadow = true;                                           // 投影
    group.add(puff);                                                  // 加入
  });
  const dropMat = new THREE.MeshStandardMaterial({ color: 0x5b8dd9, roughness: 0.4, flatShading: true }); // 藍色雨滴
  for (let i = 0; i < 4; i++) {                                       // 四顆倒錐雨滴
    const drop = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 5), dropMat); // 倒錐
    drop.rotation.x = Math.PI;                                        // 尖端朝下
    drop.position.set(-0.9 + i * 0.6, -1.1 - (i % 2) * 0.4, 0);       // 排列在雲下
    group.add(drop);                                                  // 加入
  }
  parent.add(group);                                                  // 加入島
}

// ---------- 小火山（怒怒島）----------
function makeVolcano(parent, x, z) {
  const group = new THREE.Group();                                    // 火山群組
  group.position.set(x, 1.4, z);                                      // 位置
  const cone = new THREE.Mesh(                                        // 火山本體：鈍錐
    new THREE.ConeGeometry(2.2, 2.6, 7),                              // 7 邊低多邊形
    new THREE.MeshStandardMaterial({ color: 0x8a3b1e, roughness: 1, flatShading: true }) // 暗紅岩漿岩
  );
  cone.position.y = 1.3;                                              // 立起
  cone.castShadow = cone.receiveShadow = true;                        // 陰影
  group.add(cone);                                                    // 加入
  const lava = new THREE.Mesh(                                        // 火山口：發光岩漿
    new THREE.IcosahedronGeometry(0.55, 0),                           // 低多邊形球
    new THREE.MeshStandardMaterial({ color: 0xff5722, emissive: 0xff3d00, emissiveIntensity: 1.2, flatShading: true }) // 發光紅
  );
  lava.position.y = 2.55;                                             // 在火山口
  group.add(lava);                                                    // 加入
  parent.add(group);                                                  // 加入島
}

// ---------- 火焰柱（怒怒島）----------
function makeFlame(parent, x, z, color) {
  const group = new THREE.Group();                                    // 火焰群組
  group.position.set(x, 1.4, z);                                      // 位置
  const mat = new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.6, roughness: 0.6, flatShading: true }); // 發光火焰
  [[0, 0, 0.55, 1.3], [0.45, 0.35, 0.35, 0.85], [-0.4, -0.2, 0.3, 0.7]].forEach(([px, pz, r, h]) => { // 三層火舌
    const fire = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat); // 火舌：錐
    fire.position.set(px, h / 2, pz);                                 // 立起
    group.add(fire);                                                  // 加入
  });
  const glow = new THREE.PointLight(0xff6d3a, 6, 7, 2);               // 暖紅點光
  glow.position.y = 1.2;                                              // 火焰中心
  group.add(glow);                                                    // 加入
  parent.add(group);                                                  // 加入島
}

// ---------- 蕈狀蘑菇（驚驚島）----------
function makeMushroom(parent, x, z, color) {
  const group = new THREE.Group();                                    // 蘑菇群組
  group.position.set(x, 1.4, z);                                      // 位置
  const stem = new THREE.Mesh(                                        // 菇柄：圓柱
    new THREE.CylinderGeometry(0.28, 0.38, 1.2, 6),                   // 6 邊低多邊形
    new THREE.MeshStandardMaterial({ color: 0xe8e0f0, roughness: 0.9, flatShading: true }) // 淡紫白
  );
  stem.position.y = 0.6;                                              // 立起
  stem.castShadow = true;                                             // 投影
  group.add(stem);                                                    // 加入
  const cap = new THREE.Mesh(                                         // 菇傘：半球
    new THREE.SphereGeometry(1.0, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), // 半球
    new THREE.MeshStandardMaterial({ color: color, roughness: 0.85, flatShading: true }) // 主題紫色
  );
  cap.position.y = 1.1;                                               // 在柄頂
  cap.castShadow = true;                                              // 投影
  group.add(cap);                                                     // 加入
  parent.add(group);                                                  // 加入島
}

// ---------- 花盆（厭厭島）----------
function makePot(parent, x, z, color) {
  const group = new THREE.Group();                                    // 花盆群組
  group.position.set(x, 1.4, z);                                      // 位置
  const pot = new THREE.Mesh(                                         // 盆體：圓柱
    new THREE.CylinderGeometry(0.45, 0.35, 0.6, 7),                   // 7 邊低多邊形
    new THREE.MeshStandardMaterial({ color: 0xb56a45, roughness: 1, flatShading: true }) // 陶色
  );
  pot.position.y = 0.3;                                               // 立起
  pot.castShadow = pot.receiveShadow = true;                          // 陰影
  group.add(pot);                                                     // 加入
  const bush = new THREE.Mesh(                                        // 盆栽：低多邊形球
    new THREE.IcosahedronGeometry(0.5, 0),                            // 低多邊形球
    new THREE.MeshStandardMaterial({ color: color, roughness: 0.9, flatShading: true }) // 主題綠
  );
  bush.position.y = 0.95;                                             // 在盆上
  bush.castShadow = true;                                             // 投影
  group.add(bush);                                                    // 加入
  parent.add(group);                                                  // 加入島
}

// ============================================================
// Q 版小人：球當頭、膠囊當身體和手腳（頭身比約 1:1.5）
// ============================================================
function makeChibi(parent, x, y, z, opt) {
  const o = Object.assign({                                           // 預設參數
    shirt: 0xffd54f,                                                  // 上衣顏色（預設黃）
    hair: 0x5d4037,                                                   // 頭髮顏色（預設棕）
    helmet: false,                                                    // 是否戴安全帽
    backpack: false                                                   // 是否背背包
  }, opt || {});                                                      // 套用外部傳入

  const group = new THREE.Group();                                    // 小人群組
  group.position.set(x, y, z);                                        // 站在地板上
  group.scale.setScalar(2.0);                                         // 放大 2 倍，人物更清楚好點選

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf3c6a5, roughness: 0.85, flatShading: true }); // 膿色皮膚
  const shirtMat = new THREE.MeshStandardMaterial({ color: o.shirt, roughness: 0.85, flatShading: true }); // 上衣
  const limbMat = new THREE.MeshStandardMaterial({ color: 0x39506e, roughness: 0.9, flatShading: true }); // 手腳（深色褲）

  // --- 頭：球（頭身比 1 : 1.5，頭半徑 0.42 → 身體高約 1.26）---
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), skinMat); // 低多邊形球頭
  head.position.y = 1.62;                                             // 頭在身體上方
  head.castShadow = true;                                             // 投影
  group.add(head);                                                    // 加入

  // --- 頭髮：半球蓋在頭上 ---
  const hairMat = new THREE.MeshStandardMaterial({ color: o.hair, roughness: 0.95, flatShading: true }); // 髮色
  if (!o.helmet) {                                                    // 沒戴安全帽才畫頭髮
    const hair = new THREE.Mesh(                                      // 頭髮
      new THREE.SphereGeometry(0.44, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), // 半球
      hairMat
    );
    hair.position.y = 1.63;                                           // 蓋在頭頂
    hair.castShadow = true;                                           // 投影
    group.add(hair);                                                  // 加入
  } else {                                                            // 有戴安全帽
    const helmet = new THREE.Mesh(                                    // 安全帽
      new THREE.SphereGeometry(0.48, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), // 半球
      new THREE.MeshStandardMaterial({ color: 0xffb300, roughness: 0.4, metalness: 0.3, flatShading: true }) // 黃色帽殼
    );
    helmet.position.y = 1.66;                                         // 套在頭上
    helmet.castShadow = true;                                         // 投影
    group.add(helmet);                                                // 加入
    const brim = new THREE.Mesh(                                      // 帽塞
      new THREE.CylinderGeometry(0.5, 0.5, 0.07, 10),                 // 薄圓柱
      helmet.material                                                 // 同帽殼材質
    );
    brim.position.y = 1.6;                                            // 在帽沿
    group.add(brim);                                                  // 加入
  }

  // --- 身體：膠囊（高 1.26 ≈ 頭半徑 0.42 的 1.5 倍 × 2）---
  const body = new THREE.Mesh(                                        // 身體
    new THREE.CapsuleGeometry(0.32, 0.62, 4, 8),                      // 膠囊
    shirtMat
  );
  body.position.y = 0.98;                                             // 身體中心
  body.castShadow = true;                                             // 投影
  group.add(body);                                                    // 加入

  // --- 背包（可選）：小方塊背在背後 ---
  if (o.backpack) {                                                   // 若要背包
    const pack = new THREE.Mesh(                                      // 背包
      new THREE.BoxGeometry(0.4, 0.5, 0.22),                          // 方塊
      new THREE.MeshStandardMaterial({ color: 0xd95f43, roughness: 0.9, flatShading: true }) // 橘紅色
    );
    pack.position.set(0, 1.05, -0.4);                                 // 背在後背
    pack.castShadow = true;                                           // 投影
    group.add(pack);                                                  // 加入
  }

  // --- 手腳：掛在關節群組上（旋轉關節即可擺動）---
  function makeLimb(side, isArm) {                                    // 建立手或腳
    const joint = new THREE.Group();                                  // 關節群組（旋轉這個）
    const len = isArm ? 0.52 : 0.56;                                  // 手/腳長度
    const limb = new THREE.Mesh(                                      // 膠囊四肢
      new THREE.CapsuleGeometry(isArm ? 0.09 : 0.11, len, 3, 6),      // 膠囊
      limbMat
    );
    limb.position.y = -len / 2 - 0.05;                                // 從關節往下垂
    limb.castShadow = true;                                           // 投影
    joint.add(limb);                                                  // 掛進關節
    joint.position.set(                                               // 關節位置
      side * 0.4,                                                     // 左右偏移
      isArm ? 1.28 : 0.62,                                            // 手在肩、腳在臀
      0
    );
    group.add(joint);                                                 // 關節加入本體
    return joint;                                                     // 回傳關節供動畫用
  }
  const armL = makeLimb(1, true);                                     // 左手關節
  const armR = makeLimb(-1, true);                                    // 右手關節
  const legL = makeLimb(1, false);                                    // 左腳關節
  const legR = makeLimb(-1, false);                                   // 右腳關節

  // 頭臉：兩顆小黑球當眼睛
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.4, flatShading: true }); // 黑眼
  for (const ex of [-0.14, 0.14]) {                                   // 左右眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), eyeMat); // 小球
    eye.position.set(ex, 1.66, 0.38);                                 // 在臉上（朝 +Z 前方）
    group.add(eye);                                                   // 加入
  }

  parent.add(group);                                                  // 加入所屬島嶼

  // 回傳供 animateWalk() 使用的資料
  return {
    group: group,                                                     // 本體
    joints: { armL: armL, armR: armR, legL: legL, legR: legR },        // 四個關節
    phase: Math.random() * Math.PI * 2,                               // 起始相位（不整齊劃一）
    speed: 0.8 + Math.random() * 0.6,                                 // 步頻
    dir: Math.random() * Math.PI * 2,                                 // 行走方向
    homeX: x, homeZ: z,                                               // 起始位置
    radius: 0.45,                                                     // 身體半徑（避免穿模用）
    scale: 2.0,                                                       // 記住縮放倍率（供點選判定用）
    walkPhase: 0,                                                     // 走路相位累計（玩家控制用）
    controlled: false                                                 // 是否被玩家選中操控
  };
}

// ---------- 讓小人走路：手腳用 sin 前後擺動 ----------
let selected = null;                                                  // 目前被玩家選中的小人
const keys = {};                                                      // 鍵盤按鍵狀態

// 選取標記：被選中的人物腳下有一個亮色圓環
function updateSelectionRing(w) {
  if (w.ring) {                                                       // 若已有圓環
    w.ring.visible = w.controlled;                                    // 只在被選中時顯示
    return;                                                           // 結束
  }
  if (!w.controlled) return;                                          // 未選中不用建立
  const ring = new THREE.Mesh(                                        // 建立圓環
    new THREE.TorusGeometry(0.85, 0.07, 6, 20),                       // 薄圓環
    new THREE.MeshBasicMaterial({ color: 0x7dfaff })                  // 亮青色自發光（不受光）
  );
  ring.rotation.x = -Math.PI / 2;                                     // 平放在地面
  ring.position.y = -1.35;                                            // 腳底高度
  w.group.add(ring);                                                  // 掛在小人身上（跟著移動）
  w.ring = ring;                                                      // 記錄起來
}

function animateWalk(w, t, dt) {
  const swing = 0.65;                                                 // 擺動幅度（弧度）
  let moving = false;                                                 // 這一幀是否在走動

  if (w.controlled) {                                                 // 被玩家操控
    // --- 鍵盤方向：以攝影機視角為基準（上下前後直覺對應畫面）---
    const camDir = new THREE.Vector3();                               // 攝影機前方投影到地面的方向
    camera.getWorldDirection(camDir);                                 // 取得攝影機朝向
    camDir.y = 0; camDir.normalize();                                 // 只取水平分量
    const camRight = new THREE.Vector3(-camDir.z, 0, camDir.x);       // 攝影機右方（叉積結果）
    const move = new THREE.Vector3();                                 // 合成移動向量
    if (keys['ArrowUp'] || keys['w']) move.add(camDir);               // 上：遠離攝影機
    if (keys['ArrowDown'] || keys['s']) move.sub(camDir);             // 下：靠近攝影機
    if (keys['ArrowLeft'] || keys['a']) move.sub(camRight);           // 左：畫面左
    if (keys['ArrowRight'] || keys['d']) move.add(camRight);          // 右：畫面右
    moving = move.lengthSq() > 0;                                     // 有按鍵才算在動
    if (moving) {                                                     // 有移動輸入
      move.normalize();                                               // 標準化（斜向不變快）
      const spd = 0.14;                                               // 玩家行走速度
      w.group.position.x += move.x * spd;                             // X 移動
      w.group.position.z += move.z * spd;                             // Z 移動
      w.dir = Math.atan2(move.x, move.z);                             // 朝移動方向
      w.walkPhase += dt * 11;                                         // 走路波形前進
    }
  } else {                                                            // 自主行走的小人
    w.group.position.x += Math.sin(w.dir) * 0.02 * w.speed;           // X 前進
    w.group.position.z += Math.cos(w.dir) * 0.02 * w.speed;           // Z 前進
    const dx = w.group.position.x - w.homeX;                          // 離起點的 X 距離
    const dz = w.group.position.z - w.homeZ;                          // 離起點的 Z 距離
    if (Math.hypot(dx, dz) > 6) w.dir += Math.PI * (0.8 + Math.random() * 0.4); // 走太遠就轉向
    if (Math.random() < 0.004) w.dir += (Math.random() - 0.5) * 1.2;  // 偶爾隨機轉彎
    moving = true;                                                    // 自主小人一直在走
    w.walkPhase += dt * w.speed * 4;                                  // 走路波形前進
  }

  // --- 手腳擺動：用 sin 波形（在動才擺，站著就回正）---
  const s = moving ? Math.sin(w.walkPhase + w.phase) : 0;             // 走路波形
  w.joints.armL.rotation.x = s * swing;                               // 左手前後擺
  w.joints.armR.rotation.x = -s * swing;                              // 右手反相擺
  w.joints.legL.rotation.x = -s * swing * 0.8;                        // 左腳反相於左手
  w.joints.legR.rotation.x = s * swing * 0.8;                         // 右腳同相於左手

  w.group.rotation.y = w.dir;                                         // 面朝行走方向

  updateSelectionRing(w);                                             // 更新選取圓環

  // --- 島嶼偵測與測驗觸發（只針對玩家操控的小人）---
  if (w.controlled) {                                                 // 只檢查被操控的小人
    const wp = new THREE.Vector3();                                   // 小人的世界座標
    w.group.getWorldPosition(wp);                                     // （group 是相對島中心的區域座標，要轉世界）
    let onIsland = null;                                              // 這一幀所在的島
    for (const isl of ISLANDS) {                                      // 逐一檢查五座島
      if (Math.abs(wp.x - isl.x) < 12                                 // X 在島範圍內
        && Math.abs(wp.z - isl.z) < 12) {                             // Z 也在範圍內
        onIsland = isl;                                               // 記下所在島
        break;                                                        // 找到就結束
      }
    }
    const newTheme = onIsland ? onIsland.theme : null;                // 畫目前島的主題名
    currentIsland = newTheme;                                         // 更新目前島

    // --- 踩到答題踏板才觸發測驗 ---
    if (newTheme && !quiz && !quizDone[newTheme]) {                   // 在島上、沒測驗中、沒答過
      const pad = quizPads[newTheme];                                 // 這座島的踏板區域座標（相對島中心）
      if (pad) {                                                      // 有踏板
        const d = Math.hypot(wp.x - pad.x, wp.z - pad.z);             // 與踏板的距離（世界座標）
        if (d < 2.2) {                                                // 踩到踏板範圍內
          quiz = { theme: newTheme, step: 'question' };               // 彈出測驗
          quizRects = [];                                             // 重置按鈕範圍
        }
      }
    }
  }
}

// ---------- 滑鼠左鍵點選小人 ----------
const raycaster = new THREE.Raycaster();                              // 射線投射器
const pickPoint = new THREE.Vector2();                                // 滑鼠正規化座標

function pickChibi(px, py) {                                          // 依畫面座標挑選小人
  pickPoint.x = (px / window.innerWidth) * 2 - 1;                     // 正規化 X（-1~1）
  pickPoint.y = -(py / window.innerHeight) * 2 + 1;                   // 正規化 Y（-1~1）
  raycaster.setFromCamera(pickPoint, camera);                         // 從攝影機發射射線
  const bodies = walkers.map(w => w.group);                           // 所有小人的根群組
  const hits = raycaster.intersectObjects(bodies, true);              // 遞迴偵測碰撞
  if (hits.length === 0) return null;                                 // 沒打到人
  let hitRoot = hits[0].object;                                       // 從被打到的節點往上找
  while (hitRoot.parent && !bodies.includes(hitRoot)) hitRoot = hitRoot.parent; // 找到根群組
  return walkers.find(w => w.group === hitRoot) || null;              // 回傳對應的小人資料
}

// ---------- 建立橋（含白色欄杆）----------
function makeBridge(x, z, rotY) {
  const group = new THREE.Group();                                    // 橋群組
  group.position.set(x, 0, z);                                        // 位置
  group.rotation.y = rotY;                                            // 旋轉方向

  // 橋面：細長木板
  const deck = new THREE.Mesh(                                        // 橋面
    new THREE.BoxGeometry(24, 0.5, 4.6),                              // 長條形（配合加大腹地的跨距）
    new THREE.MeshStandardMaterial({ color: 0xb08d5a, roughness: 0.85, flatShading: true }) // 木色
  );
  deck.position.y = 0.4;                                              // 高度與平台齊
  deck.castShadow = deck.receiveShadow = true;                        // 陰影
  group.add(deck);                                                    // 加入

  // 白色欄杆材質
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.5, flatShading: true }); // 白色

  // 兩側欄杆：上橫桿 + 直立柱
  for (const side of [-2.1, 2.1]) {                                   // 左右兩側
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 0.18, 0.18), railMat); // 上橫桿
    rail.position.set(0, 1.35, side);                                 // 橫桿位置
    rail.castShadow = true;                                           // 投影
    group.add(rail);                                                  // 加入

    for (let i = -11; i <= 11; i++) {                                 // 沿橋每隔 1 單位一根柱
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), railMat); // 直柱
      post.position.set(i * 1.0, 0.95, side);                         // 柱位置
      post.castShadow = true;                                         // 投影
      group.add(post);                                                // 加入
    }
  }

  // 橋下支柱：兩根圓柱撐在水中
  for (const px of [-8, 8]) {                                         // 前後支柱
    const leg = new THREE.Mesh(                                       // 圓柱
      new THREE.CylinderGeometry(0.35, 0.35, 3, 8),                   // 8 邊低多邊形圓柱
      new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 0.9, flatShading: true }) // 深木色
    );
    leg.position.set(px, -1.0, 0);                                    // 半沉入水中
    leg.castShadow = true;                                            // 投影
    group.add(leg);                                                   // 加入
  }

  scene.add(group);                                                   // 橋加入場景
}

// ---------- 低多邊形樹：圓柱樹幹 + 球/方塊樹冠 ----------
function makeTree(parent, x, z, scale) {
  const group = new THREE.Group();                                    // 樹群組
  group.position.set(x, 1.4, z);                                      // 站在平台上
  group.scale.setScalar(scale);                                       // 整體縮放

  const trunk = new THREE.Mesh(                                       // 樹幹：圓柱
    new THREE.CylinderGeometry(0.25, 0.35, 1.8, 7),                   // 7 邊低多邊形
    new THREE.MeshStandardMaterial({ color: 0x6e4b2a, roughness: 0.95, flatShading: true }) // 棕色
  );
  trunk.position.y = 0.9;                                             // 樹幹高度
  trunk.castShadow = trunk.receiveShadow = true;                      // 陰影
  group.add(trunk);                                                   // 加入

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3e8f5a, roughness: 0.85, flatShading: true }); // 綠葉材質
  const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), leafMat);  // 主樹冠：低多邊形球
  crown1.position.y = 2.3;                                            // 在樹幹上方
  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), leafMat);   // 副樹冠
  crown2.position.set(0.6, 1.7, 0.3);                                 // 偏一側
  const crown3 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), leafMat);    // 方塊小樹冠
  crown3.position.set(-0.6, 1.9, -0.2);                               // 另一側
  crown3.rotation.y = 0.6;                                            // 轉個角度
  [crown1, crown2, crown3].forEach(c => {                             // 三個樹冠都
    c.castShadow = true;                                              // 投影
    group.add(c);                                                     // 加入群組
  });

  parent.add(group);                                                  // 樹加入所屬平台
}

// ---------- 低多邊形長椅：方塊坐板 + 靠背 + 圓柱腳 ----------
function makeBench(parent, x, z, rotY) {
  const group = new THREE.Group();                                    // 長椅群組
  group.position.set(x, 1.4, z);                                      // 位置
  group.rotation.y = rotY;                                            // 朝向

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa8712f, roughness: 0.9, flatShading: true }); // 木色材質
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.8), woodMat);   // 坐板
  seat.position.y = 0.5;                                              // 坐板高度
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.14), woodMat);   // 靠背
  back.position.set(0, 0.9, -0.35);                                   // 靠背位置（稍後傾）
  back.rotation.x = -0.15;                                            // 微微後傾
  [seat, back].forEach(m => { m.castShadow = m.receiveShadow = true; group.add(m); }); // 兩者加入

  for (const px of [-1.1, 1.1]) {                                     // 兩隻腳
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 6), woodMat); // 圓柱腳
    leg.position.set(px, 0.25, 0);                                    // 腳位置
    leg.castShadow = true;                                            // 投影
    group.add(leg);                                                   // 加入
  }

  parent.add(group);                                                  // 長椅加入平台
}

// ---------- 低多邊形路燈：圓柱燈柱 + 球形燈罩 ----------
function makeLamp(parent, x, z, height) {
  const group = new THREE.Group();                                    // 路燈群組
  group.position.set(x, 1.4, z);                                      // 位置

  const pole = new THREE.Mesh(                                        // 燈柱：圓柱
    new THREE.CylinderGeometry(0.09, 0.14, height, 6),                // 6 邊低多邊形
    new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.6, metalness: 0.4, flatShading: true }) // 深灰金屬
  );
  pole.position.y = height / 2;                                       // 柱子立起
  pole.castShadow = true;                                             // 投影
  group.add(pole);                                                    // 加入

  const bulb = new THREE.Mesh(                                        // 燈罩：球
    new THREE.IcosahedronGeometry(0.35, 0),                           // 低多邊形球
    new THREE.MeshStandardMaterial({                                  // 自發光材質
      color: 0xfff3c4, emissive: 0xffd977, emissiveIntensity: 0.9, roughness: 0.4, flatShading: true
    })
  );
  bulb.position.y = height + 0.25;                                    // 在柱頂
  group.add(bulb);                                                    // 加入

  // 燈罩下的小點光源：讓夜晚真的有照明感
  const glow = new THREE.PointLight(0xffd977, 8, 9, 2);               // 暖黃點光
  glow.position.y = height;                                           // 在燈罩正下方
  group.add(glow);                                                    // 加入

  parent.add(group);                                                  // 路燈加入平台
}

// ---------- 依模式與旋轉角度更新攝影機 ----------
function updateCamera() {
  const dist = 95;                                                    // 攝影機距離（加大腹地要拉遠）
  camera.position.set(                                                // 右上方斜俯視
    Math.sin(spinAngle) * dist * 0.9,                                 // 環繞 X
    68,                                                               // 高度（俯視）
    Math.cos(spinAngle) * dist * 0.9                                  // 環繞 Z
  );
  camera.lookAt(0, 0, 0);                                             // 看向場景中心
  camera.updateProjectionMatrix();                                    // 更新投影
}

// ---------- 依模式調整光照 ----------
function applyMode() {
  if (mode === '白天') {                                              // 白天：暖亮陽光
    sunLight.color.set(0xfff2dd); sunLight.intensity = 2.2;
    sunLight.position.set(20, 35, 15);
    scene.background.set(0x0a1e3c); scene.fog.color.set(0x0a1e3c);
  } else if (mode === '黃昏') {                                       // 黃昏：橘色低角度光
    sunLight.color.set(0xff9d5c); sunLight.intensity = 1.6;
    sunLight.position.set(35, 12, 10);
    scene.background.set(0x2a1a3e); scene.fog.color.set(0x2a1a3e);
  } else {                                                            // 夜晚：冷藍月光
    sunLight.color.set(0x9db8ff); sunLight.intensity = 0.7;
    sunLight.position.set(-15, 30, -20);
    scene.background.set(0x050a18); scene.fog.color.set(0x050a18);
  }
}

// ============================================================
// p5.js 部分：介面與操作
// ============================================================
function setup() {
  const c = createCanvas(windowWidth, windowHeight);                  // p5 全視窗畫布（透明覆蓋層）
  pixelDensity(window.devicePixelRatio);                              // 依螢幕實際 DPI 繪製，UI 文字更銳利
  ui = createGraphics(windowWidth, windowHeight);                     // 建立 2D 圖層畫介面
  ui.pixelDensity(window.devicePixelRatio);                           // 圖層也跟上 DPI
  initThree();                                                        // 初始化 three.js
  applyMode();                                                        // 套用初始光照
}

function draw() {
  clear();                                                            // 清除 p5 畫布（保持透明看得到 3D）

  if (spinOn) {                                                       // 若開啟自動旋轉
    spinAngle += 0.002;                                               // 緩慢環繞
    updateCamera();                                                   // 更新攝影機
  }

  // --- 水面微幅波浪動畫 ---
  const pos = waterMesh.geometry.attributes.position;                 // 取得頂點
  for (let i = 0; i < pos.count; i++) {                               // 逐一頂點
    const x = pos.getX(i), y = pos.getY(i);                           // 平面座標
    pos.setZ(i, Math.sin(x * 0.25 + frameCount * 0.03) * 0.35
      + Math.cos(y * 0.2 + frameCount * 0.02) * 0.3);         // 疊兩個波
  }
  pos.needsUpdate = true;                                             // 通知更新
  waterMesh.geometry.computeVertexNormals();                          // 重算法線讓光影正確

  // --- 島上小人走路動畫 ---
  const t = frameCount / 60;                                          // 目前時間（秒）
  const dt = deltaTime / 1000;                                        // 每幀間隔（秒）
  walkers.forEach(w => animateWalk(w, t, dt));                        // 逐個更新走路姿態與位置（含玩家操控）

  // --- 答題踏板的浮動動畫 ---
  quizPadMeshes.forEach(p => {                                        // 逐個踏板
    p.sign.position.y = 3.6 + Math.sin(frameCount * 0.04) * 0.25;     // 上下浮動
    p.sign.rotation.y = frameCount * 0.01;                            // 緩慢旋轉
  });

  renderer.render(scene, camera);                                     // 渲染 three.js 場景

  drawUI();                                                           // 繪製 p5 介面
  if (introOn) drawIntro();                                           // 開頭畫面蓋在最上層
  if (introFade > 0) {                                                // 進入遊戲的淡出轉場
    ui.push();                                                        // 保存圖層狀態
    ui.scale(ui.pixelDensity() / window.devicePixelRatio);            // 只補 DPI 差值
    ui.noStroke();                                                    // 不要外框
    ui.fill(8, 25, 55, 235 * introFade);                              // 深藍遮罩隨時間變透明
    ui.rect(0, 0, width, height);                                     // 覆蓋全螢幕
    ui.pop();                                                         // 還原
    introFade -= 0.02;                                                // 每幀遞減（約 0.8 秒淡完）
    if (introFade < 0) introFade = 0;                                 // 不越界
  }
  image(ui, 0, 0);                                                    // 把介面圖層貼到主畫布（含開頭畫面）
}

// ---------- 開頭畫面 ----------
// 五座情緒島的介紹（名稱、表情、代表色）
const INTRO_ISLANDS = [
  { icon: '😊', name: '樂樂小島', desc: '快樂',   col: [255, 213, 79] },
  { icon: '😢', name: '憂憂小島', desc: '傷心',   col: [91, 141, 217] },
  { icon: '😠', name: '怒怒小島', desc: '生氣',   col: [217, 64, 42] },
  { icon: '😱', name: '驚驚小島', desc: '害怕',   col: [155, 107, 179] },
  { icon: '🤢', name: '厭厭小島', desc: '討厭',   col: [102, 187, 106] }
];

function drawIntro() {
  ui.push();                                                          // 保存圖層狀態
  ui.scale(ui.pixelDensity() / window.devicePixelRatio);              // 只補 DPI 差值（重覆乘會爆大）
  ui.noStroke();                                                      // 不要外框

  // 全屏深藍底（盖住下面的 3D 場景，營造「還沒進入」的氛圍）
  ui.fill(8, 25, 55, 245);                                            // 深藍色遮罩
  ui.rect(0, 0, width, height);                                       // 覆蓋全螢幕

  // 標題：大字浮動效果
  ui.textFont('Microsoft JhengHei');                                  // 微軟正黑體
  const bob = Math.sin(frameCount * 0.04) * 6;                        // 上下浮動量
  ui.fill(125, 250, 255);                                             // 亮青色
  ui.textStyle(BOLD); ui.textSize(44);                                // 大標題（縮小一點）
  ui.textAlign(CENTER, CENTER);                                       // 置中
  ui.text('🌊 情緒海上島嶼 🌊', width / 2, height * 0.15 + bob);       // 標題文字

  // 主說明：這座島是關於情緒的地方
  ui.fill(255); ui.textSize(21);                                      // 白色副標
  ui.text('這是一座藏在你心情裡的海上群島', width / 2, height * 0.30 + bob * 0.7);      // 說明一
  ui.fill(225); ui.textSize(16);                                      // 灰白說明字
  ui.text('島上住著快樂、傷心、生氣、害怕、討厭五種情緒小精靈。', width / 2, height * 0.35 + bob * 0.7); // 說明二
  ui.text('操控小人走進每座島，回答屬於你心情的小問題，', width / 2, height * 0.39 + bob * 0.7);         // 說明三
  ui.text('認識自己的情緒，也學會和它們相處！', width / 2, height * 0.43 + bob * 0.7);                   // 說明四

  // 五座島介紹卡：一排五張，各用情緒代表色
  const cardW = 150, cardH = 118, gap = 22;                           // 卡片尺寸與間距
  const totalW = cardW * 5 + gap * 4;                                 // 整排寬度
  const startX = width / 2 - totalW / 2;                              // 整排左緣
  const cardY = height * 0.48;                                        // 卡片上緣
  INTRO_ISLANDS.forEach((isl, i) => {                                 // 逐一畫卡片
    const cx = startX + i * (cardW + gap);                            // 卡片左緣
    const fc = Math.sin(frameCount * 0.05 + i * 0.9) * 3;             // 每張卡錯開的浮動
    ui.fill(15, 35, 70, 220);                                         // 卡片深藍底
    ui.rect(cx, cardY + fc, cardW, cardH, 14);                        // 圓角卡片
    ui.stroke(isl.col[0], isl.col[1], isl.col[2]); ui.strokeWeight(2);// 情緒色外框
    ui.noFill();                                                      // 只描邊
    ui.rect(cx, cardY + fc, cardW, cardH, 14);                        // 外框
    ui.noStroke();                                                    // 還原
    ui.fill(255); ui.textSize(34);                                    // 白色（才看得見）表情符號
    ui.text(isl.icon, cx + cardW / 2, cardY + fc + 34);               // 畫表情
    ui.fill(isl.col[0], isl.col[1], isl.col[2]); ui.textSize(16); ui.textStyle(BOLD); // 情緒色島名
    ui.text(isl.name, cx + cardW / 2, cardY + fc + 70);               // 島名
    ui.fill(220); ui.textSize(13); ui.textStyle(NORMAL);              // 白色情緒名
    ui.text(isl.desc, cx + cardW / 2, cardY + fc + 95);               // 代表情緒
  });

  // 進入按鈕（呼吸燈效果）— 必須按這裡才能進入島嶼
  const pulse = 1 + Math.sin(frameCount * 0.08) * 0.04;               // 呼吸縮放
  const bw = 240 * pulse, bh = 62 * pulse;                            // 按鈕尺寸
  const bx = width / 2 - bw / 2, by = height * 0.72 - bh / 2;         // 按鈕位置（卡片下方）
  introHover = (mouseX > bx && mouseX < bx + bw && mouseY > by && mouseY < by + bh); // 偵測滑鼠停在按鈕上
  if (introHover) ui.fill(color(120, 180, 255, 245));                 // 停在上面：亮藍色
  else ui.fill(color(60, 130, 246, 235));                             // 平常：藍色按鈕
  if (introHover) {                                                   // 停在上面時外圈發光
    ui.noFill();                                                      // 不填色
    ui.stroke(160, 220, 255, 200); ui.strokeWeight(3);                // 亮色描邊
    ui.rect(bx - 5, by - 5, bw + 10, bh + 10, 20);                    // 光圈
    ui.noStroke();                                                    // 還原
  }
  ui.rect(bx, by, bw, bh, 16);                                        // 圓角按鈕
  ui.fill(255); ui.textSize(24); ui.textStyle(BOLD);                  // 白色粗字
  ui.text('🚢 進入島嶼', width / 2, height * 0.72 + bob * 0.3);       // 按鈕文字
  ui.fill(200); ui.textSize(14); ui.textStyle(NORMAL);                // 小提示字
  ui.text('（按按鈕或 Enter 進入）', width / 2, height * 0.72 + 55);   // 鍵盤提示
  ui.textStyle(NORMAL);                                               // 還原字重
  ui.textAlign(LEFT, BASELINE);                                       // 還原對齊
  introBtn = { x: width / 2 - 130, y: height * 0.72 - 31, w: 260, h: 62 }; // 記錄固定點擊範圍

  drawIntroBubbles();                                                 // 漂浮泡泡裝飾
  ui.pop();                                                           // 還原圖層狀態（含縮放）
}

// ---------- 開頭畫面泡泡粒子 ----------
function drawIntroBubbles() {
  if (introBubbles.length < 26 && frameCount % 6 === 0) {             // 泡泡不夠時定期補
    introBubbles.push({                                               // 新泡泡
      x: Math.random() * width,                                       // 隨機 X
      y: height + 20,                                                 // 從畫面底下冒上來
      r: 4 + Math.random() * 12,                                      // 半徑
      spd: 0.5 + Math.random() * 1.2,                                 // 上升速度
      sway: Math.random() * Math.PI * 2                               // 左右搖晃相位
    });
  }
  for (let i = introBubbles.length - 1; i >= 0; i--) {                // 逐顆更新（倒序好刪除）
    const b = introBubbles[i];                                        // 取出泡泡
    b.y -= b.spd;                                                     // 上升
    b.x += Math.sin(frameCount * 0.03 + b.sway) * 0.4;                // 左右輕搖
    ui.noFill(); ui.stroke(125, 250, 255, 120); ui.strokeWeight(1.5); // 半透明青色圓圈
    ui.circle(b.x, b.y, b.r * 2);                                     // 畫泡泡
    ui.noStroke();                                                    // 還原
    if (b.y < -30) introBubbles.splice(i, 1);                         // 飄出畫面就移除
  }
}

// ---------- 開頭畫面點擊判定 ----------
function clickIntro(mx, my) {                                         // 傳入滑鼠座標
  if (!introOn || !introBtn) return false;                            // 沒開頭畫面不用處理
  const b = introBtn;                                                 // 按鈕範圍
  if (mx > b.x && mx < b.x + b.w && my > b.y && my < b.y + b.h) {     // 點到按鈕
    startGame();                                                      // 開始遊戲（含淡出）
    return true;                                                      // 已處理
  }
  return false;                                                       // 沒點到
}

// ---------- 開始遊戲：關閉開頭畫面並啟動淡出轉場 ----------
function startGame() {
  if (!introOn) return;                                               // 已經在遊戲中
  introOn = false;                                                    // 關閉開頭畫面
  introFade = 1;                                                      // 遮罩從全深藍開始淡出
  introBubbles.length = 0;                                            // 清空泡泡
}

// ---------- 繪製介面 ----------
function drawUI() {
  ui.clear();                                                         // 清空圖層（殘影閃爍就是少了這行）
  ui.push();                                                          // 保存圖層狀態
  ui.scale(ui.pixelDensity() / window.devicePixelRatio);              // 只補主畫布與圖層 DPI 的差值，不重覆乘

  // 標題列
  ui.noStroke();                                                      // 不要外框
  ui.fill(10, 30, 60, 190);                                           // 半透明深藍底
  ui.rect(12, 12, 240, 46, 10);                                       // 標題底板
  ui.fill(255); ui.textSize(19); ui.textStyle(BOLD);                  // 白色粗體字
  ui.textFont('Microsoft JhengHei');                                  // 微軟正黑體
  ui.text('🌊 情緒海上島嶼', 28, 41);                                 // 標題文字
  ui.textStyle(NORMAL);                                               // 還原字體粗細

  // 模式切換按鈕（三個）
  const modes = ['白天', '黃昏', '夜晚'];                             // 可選模式
  ui.textSize(14);                                                    // 按鈕文字大小
  modes.forEach((m, i) => {                                           // 逐一繪製
    const bx = 12, by = 70 + i * 44;                                  // 按鈕位置
    const active = (m === mode);                                      // 是否為目前模式
    ui.fill(active ? 255 : color(10, 30, 60, 170));                   // 選中的亮起
    ui.rect(bx, by, 110, 34, 8);                                      // 按鈕底
    ui.fill(active ? 20 : 235);                                       // 選中用深色字
    ui.text(m + '模式', bx + 18, by + 22);                            // 按鈕文字
  });

  // 自動旋轉開關
  const spinBtn = { x: 12, y: 212, w: 110, h: 34 };                   // 旋轉按鈕範圍
  ui.fill(spinOn ? color(120, 200, 140) : color(10, 30, 60, 170));    // 開啟時綠色
  ui.rect(spinBtn.x, spinBtn.y, spinBtn.w, spinBtn.h, 8);             // 底
  ui.fill(spinOn ? 20 : 235);                                         // 字色
  ui.text(spinOn ? '⟳ 旋轉：開' : '⟳ 旋轉：關', spinBtn.x + 16, spinBtn.y + 22); // 文字

  // 目前操控中的人物提示
  if (selected) {                                                     // 有選中人時顯示
    ui.fill(10, 30, 60, 190);                                         // 半透明底
    ui.rect(12, 258, 160, 34, 8);                                     // 提示底板
    ui.fill(125, 250, 255);                                           // 亮青色字（配圓環色）
    ui.text('🎮 操控中（Esc 放開）', 22, 280);                        // 提示文字
  }

  drawQuiz();                                                         // 繪製情緒小測驗

  // 說明面板
  if (showHelp) {                                                     // 顯示操作說明
    ui.fill(10, 30, 60, 180);                                         // 半透明底
    ui.rect(width - 232, 12, 220, 158, 10);                           // 面板底板
    ui.fill(235); ui.textSize(13);                                    // 白色小字
    ui.text('操作說明', width - 214, 34);                             // 標題
    ui.text('左鍵點人物：選定操控', width - 214, 56);                 // 操作一
    ui.text('↑↓←→ 或 WASD：走動', width - 214, 76);                   // 操作二
    ui.text('Esc：放開操控', width - 214, 96);                        // 操作三
    ui.text('滑鼠拖曳：環繞視角', width - 214, 116);                  // 操作四
    ui.text('滾輪：縮放 R：重設 H：說明', width - 214, 136);          // 操作五
  } else {                                                            // 收合時顯示提示鍵
    ui.fill(10, 30, 60, 180);
    ui.rect(width - 108, 12, 96, 30, 8);
    ui.fill(235); ui.text('H：說明', width - 92, 32);
  }

  image(ui, 0, 0);                                                    // 把圖層貼到主畫布
  ui.pop();                                                           // 還原圖層狀態（含縮放）
}

// ---------- 繪製測驗面板 ----------
function drawQuiz() {
  if (!quiz) return;                                                  // 沒有測驗就直接離開
  const data = QUIZ[quiz.theme];                                      // 取得這座島的題目
  const w = 420, h = 240;                                             // 面板尺寸
  const x = (width - w) / 2, y = height - h - 40;                     // 置中靠下方
  quizRects = [];                                                     // 重置按鈕範圍

  ui.fill(10, 25, 50, 225);                                           // 深藍半透明底
  ui.rect(x, y, w, h, 14);                                            // 面板
  ui.fill(255); ui.textSize(17); ui.textStyle(BOLD);                  // 白色粗題目
  ui.textFont('Microsoft JhengHei');                                  // 微軟正黑體
  ui.text(data.q, x + 22, y + 36);                                    // 題目文字
  ui.textStyle(NORMAL);                                               // 還原字重

  if (quiz.step === 'done') {                                         // 已作答：顯示結果
    ui.fill(255); ui.textSize(16); ui.textStyle(BOLD);                // 白色粗標題
    ui.text('在 ' + quiz.isl + ' 的回答', x + 22, y + 36);           // 島名標題
    ui.textStyle(NORMAL); ui.textSize(15);                            // 還原字重
    ui.text('你選了：' + quiz.answer, x + 22, y + 74);               // 顯示答案
    ui.fill(160, 220, 255);                                           // 淡藍提示字
    ui.text('🙏 謝謝分享！畫面即將關閉…', x + 22, y + 104);          // 感謝語
    if (quiz.doneAt === undefined) quiz.doneAt = frameCount;          // 記錄答完的幀數
    if (frameCount - quiz.doneAt > 150) {                             // 約 2.5 秒後關閉
      quizDone[quiz.theme] = true;                                    // 標記此島已答過
      quiz = null;                                                    // 關閉測驗
    }
    return;                                                           // 結果畫面不用按鈕
  }

  data.options.forEach((opt, i) => {                                  // 三個選項按鈕
    const bx = x + 22, by = y + 62 + i * 52;                          // 按鈕位置
    ui.fill(color(60, 110, 180, 220));                                // 藍色按鈕
    ui.rect(bx, by, w - 44, 42, 10);                                  // 底
    ui.fill(255); ui.textSize(15);                                    // 白色字
    ui.text(opt, bx + 16, by + 27);                                   // 選項文字
    quizRects.push({ x: bx, y: by, w: w - 44, h: 42, idx: i });       // 記錄點擊範圍（原本漏了！）
  });
}
// ---------- 點擊測驗選項 ----------
function clickQuiz(mx, my) {                                          // 傳入滑鼠座標
  if (!quiz) return false;                                            // 沒測驗不用處理
  let hit = false;                                                    // 是否點到按鈕
  for (const r of quizRects) {                                        // 逐一檢查按鈕範圍
    if (mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h) {   // 點到了
      hit = true;                                                     // 標記
      const data = QUIZ[quiz.theme];                                  // 對應題目
      const islName = ISLANDS.find(i => i.theme === quiz.theme).name; // 島名
      quiz = { theme: quiz.theme, step: 'done', answer: data.options[r.idx], isl: islName }; // 記錄答案
      quizDone[quiz.theme] = true;                                    // 標記此島已答過
      quizRects = [];                                                 // 清空按鈕
      break;                                                          // 只處理一個
    }
  }
  return hit;                                                         // 回傳是否有處理
}

// ---------- 滑鼠操作：拖曳環繞、滾輪縮放 ----------
function mousePressed() {
  if (clickIntro(mouseX, mouseY)) return;                             // 開頭畫面優先處理
  for (let i = 0; i < 3; i++) {                                       // 三個模式按鈕
    if (mouseX > 12 && mouseX < 122 && mouseY > 70 + i * 44 && mouseY < 104 + i * 44) {
      mode = ['白天', '黃昏', '夜晚'][i];                             // 切換模式
      applyMode();                                                    // 套用光照
      return;                                                         // 結束
    }
  }
  if (mouseX > 12 && mouseX < 122 && mouseY > 212 && mouseY < 246) {  // 旋轉按鈕
    spinOn = !spinOn;                                                 // 切換開關
    return;
  }
  if (mouseX > width - 108 && mouseY < 42) {                          // 說明面板
    showHelp = !showHelp;                                             // 切換顯示
    return;
  }
  if (clickQuiz(mouseX, mouseY)) return;                              // 測驗按鈕優先處理
  // --- 滑鼠左鍵點選小人（僅左鍵）---
  if (mouseButton === LEFT) {                                         // 左鍵
    const hit = pickChibi(mouseX, mouseY);                            // 嘗試挑選小人
    if (hit) {                                                        // 有打到人
      if (selected) selected.controlled = false;                      // 先取消前一個的控制權
      selected = hit;                                                 // 設定新選中人
      selected.controlled = true;                                     // 標記為受控
      spinOn = false;                                                 // 停止自動旋轉，方便操控
      return;                                                         // 不進入拖曳模式
    }
  }
  dragging = true;                                                    // 其餘區域：開始拖曳
  lastX = mouseX;                                                     // 記錄起點
  spinOn = false;                                                     // 拖曳時停止自動旋轉
}

function mouseReleased() { dragging = false; }                        // 放開：結束拖曳

function mouseDragged() {
  if (dragging) {                                                     // 拖曳中
    spinAngle -= (mouseX - lastX) * 0.005;                            // 依水平位移轉角度
    lastX = mouseX;                                                   // 更新起點
    updateCamera();                                                   // 更新攝影機
  }
}

function mouseWheel(e) {                                              // 滾輪縮放
  const z = e.delta * 0.001;                                          // 縮放係數
  camera.zoom = Math.max(0.4, Math.min(2.2, camera.zoom - z));        // 限制範圍
  camera.updateProjectionMatrix();                                    // 更新投影
  return false;                                                       // 阻止頁面捲動
}

function keyPressed() {
  keys[key] = true;                                                   // 記錄按下（供持續走動）
  if (key === 'Escape' && quiz) {                                     // Esc：跳過測驗
    quizDone[quiz.theme] = true;                                      // 標記已答過
    quiz = null;                                                      // 關閉
  }
  if (key === 'r' || key === 'R') {                                   // R：重設視角
    spinAngle = 0; camera.zoom = 1;                                   // 歸零
    camera.updateProjectionMatrix();
    updateCamera();
  }
  if (key === 'h' || key === 'H') showHelp = !showHelp;               // H：切換說明
  if (introOn && (key === 'Enter' || key === ' ')) {                  // 開頭畫面按 Enter/空白鍵
    startGame();                                                      // 直接進入遊戲
    return;                                                           // 結束
  }
  if ((key === 'Escape' || key === 'q' || key === 'Q') && selected) { // Esc/Q：取消操控
    selected.controlled = false;                                      // 取消標記
    selected = null;                                                  // 清空選中
  }
}

function keyReleased() { keys[key] = false; }                          // 放開按鍵：清除狀態

function windowResized() {                                            // 視窗大小改變
  resizeCanvas(windowWidth, windowHeight);                            // p5 畫布重設
  ui.resizeCanvas(windowWidth, windowHeight);                         // 圖層重設
  renderer.setSize(windowWidth, windowHeight);                        // 3D 畫布重設
  const aspect = windowWidth / windowHeight;                          // 重新計算比例
  const v = 42;                                                       // 可視範圍
  camera.left = -v * aspect / 2; camera.right = v * aspect / 2;       // 更新左右邊界
  camera.updateProjectionMatrix();                                    // 更新投影
}

// ---------- 把 p5 需要的函式掛到全域（ES module 內的宣告不會自動變全域） ----------
window.setup = setup;                    // p5 的初始化函式
window.introOn = () => introOn;          // （除錯用）查詢開頭畫面狀態
window.draw = draw;                      // p5 的每幀繪圖函式
window.mousePressed = mousePressed;      // 滑鼠按下
window.mouseReleased = mouseReleased;    // 滑鼠放開
window.mouseDragged = mouseDragged;      // 滑鼠拖曳
window.mouseWheel = mouseWheel;          // 滾輪
window.keyPressed = keyPressed;          // 鍵盤按下
window.keyReleased = keyReleased;        // 鍵盤放開
window.windowResized = windowResized;    // 視窗縮放
window.walkers = walkers;                // （測試/除錯用）小人清單
window.__setSelected = (w) => { if (selected) selected.controlled = false; selected = w; w.controlled = true; }; // （測試/除錯用）選定小人
window.__getSelected = () => selected;   // （測試/除錯用）取得目前選中
window.quizPadMeshes = quizPadMeshes;    // （測試/除錯用）踏板清單
window.quizPads = quizPads;              // （測試/除錯用）踏板座標
window.quizRects = quizRects;            // （測試/除錯用）按鈕範圍
Object.defineProperty(window, 'quiz', {  // （測試/除錯用）測驗狀態（get/set 同步）
  get() { return quiz; }, set(v) { quiz = v; }
});
Object.defineProperty(window, 'quizDone', {
  get() { return quizDone; }
});
