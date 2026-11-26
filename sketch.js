// ==================== 全域變數宣告區 ====================

// 背景圖片路徑設定 (若您的 3.png 放在子資料夾，請直接修改這裡的路徑)
const BG_IMAGE_PATH = '3.png';

// 備援背景路徑清單 (若主路徑找不到，會依序嘗試這些路徑)
const BG_FALLBACK_PATHS = ['./3.png', 'images/3.png', 'img/3.png', 'assets/3.png'];

// 背景與角色圖片物件變數
let bgImg = null;           // 背景圖片物件
let p1StopImg = null;       // 角色1 待機圖片精靈
let p1WalkImg = null;       // 角色1 行走圖片精靈
let p1MagicImg = null;      // 角色1 施法圖片精靈
let p1EffectImg = null;     // 角色1 魔法特效圖片精靈

let p2StopImg = null;       // 角色2 待機圖片精靈 (2/stop/stop.png)
let p2ActionImg = null;     // 角色2 動作圖片精靈 (2/action/action.png)

// 記錄載入失敗的檔案清單，方便直接顯示在畫面上排查
let loadErrors = [];

// 角色1 狀態與世界座標變數
let p1X = 0;                // 角色1 水平世界座標 (0 為中間背景圖正中央)
let p1Y = 0;                // 角色1 垂直座標
let p1Speed = 8;            // 角色1 水平移動速度
let p1Dir = 1;              // 角色1 面向方向 (1 向右，-1 向左)
let p1State = 'stop';       // 角色1 狀態 ('stop'、'walk'、'magic')
let p1Frame = 0;            // 角色1 目前播放的影格索引

// 角色1 各動作精靈圖張數設定
const P1_STOP_FRAMES = 8;   // 角色1 待機圖張數
const P1_WALK_FRAMES = 8;   // 角色1 行走圖張數
const P1_MAGIC_FRAMES = 8;  // 角色1 施法圖張數
const P1_EFFECT_FRAMES = 8; // 角色1 魔法特效圖張數

// 角色2 狀態、世界座標與觸發距離變數
let p2X = 0;                // 角色2 水平世界座標 (設為 -width，即最左邊背景圖正中間)
let p2Y = 0;                // 角色2 垂直座標
let p2State = 'stop';       // 角色2 目前狀態 ('stop' 或 'action')
let p2Frame = 0;            // 角色2 目前播放的影格索引
let triggerDist = 220;      // 角色1 靠近角色2 觸發互動的距離門檻 (像素)

// 角色2 精靈圖規格常數 (依題目指定數值)
const P2_STOP_FRAMES = 8;       // 2/stop/stop.png 共有 8 張圖片
const P2_STOP_TOTAL_W = 699;    // 2/stop/stop.png 全寬為 699
const P2_STOP_H = 190;          // 2/stop/stop.png 高度為 190

const P2_ACTION_FRAMES = 10;    // 2/action/action.png 共有 10 張圖片
const P2_ACTION_TOTAL_W = 1355; // 2/action/action.png 全寬為 1355
const P2_ACTION_H = 171;        // 2/action/action.png 高度為 171

// 動畫計時器變數
let animTimer = 0;          // 累積經過的時間 (毫秒)
const frameInterval = 90;   // 每 90 毫秒推進一次精靈圖影格

// ==================== 數學題目與特效變數區 ====================
let quizActive = false;     // 是否正在顯示數學測驗方框
let quizQuestion = '';      // 題目文字 (例如 "12 + 7 = ?")
let quizOptions = [];       // 四個選項數值陣列
let quizAnswer = 0;         // 正確答案數值
let selectedIndex = -1;     // 學習者點擊的選項索引 (-1 代表尚未作答)
let quizFeedback = '';      // 作答結果文字提示
let optionButtons = [];     // 儲存四個選項按鈕的座標與尺寸資訊

let effectType = 'none';    // 目前播放的結果特效 ('none'、'firework'、'lightning')
let effectTimer = 0;        // 特效剩餘時間 (毫秒，3000 毫秒 = 3 秒)
let fireworks = [];         // 儲存煙火粒子物件陣列
let fireworkSpawnTimer = 0; // 控制煙火連續施放的間隔計時器

// ==================== 輔助載入函式 ====================
function safeLoadImage(path, onLoaded, onFailed) {
  // 使用回呼函式載入圖片，成功或失敗都不會卡住整個程式
  loadImage(
    path,
    (img) => {
      onLoaded(img);
    },
    () => {
      if (typeof onFailed === 'function') {
        onFailed(path);
      } else {
        loadErrors.push(path);
        console.error('圖片載入失敗：' + path);
      }
    }
  );
}

function loadBackgroundWithFallback(primaryPath, fallbackList, index = 0) {
  // 決定目前要嘗試的路徑：第 0 次用主路徑，之後依序用備援路徑
  const targetPath = (index === 0) ? primaryPath : fallbackList[index - 1];

  // 若已無更多備援路徑可嘗試，則記錄錯誤並結束
  if (!targetPath) {
    loadErrors.push(primaryPath);
    console.error('背景圖片載入失敗，已嘗試路徑：' + primaryPath + '、' + fallbackList.join('、'));
    return;
  }

  // 嘗試載入目前路徑的背景圖片
  safeLoadImage(
    targetPath,
    (img) => {
      bgImg = img;
      console.log('成功載入背景圖片：' + targetPath);
    },
    () => {
      // 載入失敗時自動嘗試下一個備援路徑
      loadBackgroundWithFallback(primaryPath, fallbackList, index + 1);
    }
  );
}

// ==================== 初始化設定區 ====================
function setup() {
  // 建立與視窗同大小的畫布
  createCanvas(windowWidth, windowHeight);

  // 設定圖片繪製基準點為中心點，方便左右翻轉與對齊
  imageMode(CENTER);

  // 初始化角色1 座標於中間背景圖中央
  p1X = 0;
  p1Y = height * 0.75;

  // 初始化角色2 座標：位於最左邊背景圖 (-width) 的正中間
  p2X = -width;
  p2Y = height * 0.75;

  // 載入背景圖片 (支援主路徑與備援路徑自動嘗試)
  loadBackgroundWithFallback(BG_IMAGE_PATH, BG_FALLBACK_PATHS);

  // 逐一安全載入角色精靈圖
  safeLoadImage('1/stop/stop.png', (img) => (p1StopImg = img));
  safeLoadImage('1/walk/walk.png', (img) => (p1WalkImg = img));
  safeLoadImage('1/magic1/magic1.png', (img) => (p1MagicImg = img));
  safeLoadImage('1/magic特效/magic特效.png', (img) => (p1EffectImg = img));
  safeLoadImage('2/stop/stop.png', (img) => (p2StopImg = img));
  safeLoadImage('2/action/action.png', (img) => (p2ActionImg = img));
}

// ==================== 主繪圖迴圈區 ====================
function draw() {
  // 清除畫面並填入深色背景
  background(25);

  // 計算每幀經過毫秒數 (相容 deltaTime 未定義的極端狀況)
  let dt = (typeof deltaTime === 'number' && deltaTime > 0) ? deltaTime : 16.67;
  animTimer += dt;
  let stepFrame = false;

  // 達到設定間隔時，允許推進一次動畫影格
  if (animTimer >= frameInterval) {
    animTimer %= frameInterval;
    stepFrame = true;
  }

  // 更新角色1 與角色2 的狀態、座標與影格
  updatePlayer1(stepFrame);
  updatePlayer2(stepFrame);

  // 計算鏡頭水平平移量，讓角色1 保持在畫面水平中央
  let camX = width / 2 - p1X;

  // 進入世界座標繪製區塊
  push();
  translate(camX, 0);

  // 1. 繪製左右複製共三張的背景圖
  drawThreeBackgrounds();

  // 2. 繪製角色2 (位於最左邊背景圖中間)
  drawPlayer2();

  // 3. 繪製角色1 與施法特效
  drawPlayer1();

  // 結束世界座標繪製區塊
  pop();

  // 4. 若角色1 接近角色2，繪製畫布上方半透明黃色數學題方框
  if (quizActive) {
    drawQuizBox();
  }

  // 5. 更新並繪製 3 秒答對煙火或答錯閃電特效
  updateAndDrawResultEffect(dt);

  // 6. 繪製左上角狀態、距離與載入錯誤提示資訊
  drawHud();
}

// ==================== 三張背景繪製函式 ====================
function drawThreeBackgrounds() {
  // 背景圖尚未載入完成時，先繪製三塊占位底色避免空白
  if (!bgImg || bgImg.width === 0) {
    fill(45);
    rect(-width * 1.5, 0, width, height);
    fill(60);
    rect(-width * 0.5, 0, width, height);
    fill(45);
    rect(width * 0.5, 0, width, height);
    return;
  }

  // 在左端 (-width)、中間 (0)、右端 (+width) 各繪製一張背景圖
  image(bgImg, -width, height / 2, width, height);
  image(bgImg, 0, height / 2, width, height);
  image(bgImg, width, height / 2, width, height);
}

// ==================== 角色1 邏輯更新函式 ====================
function updatePlayer1(stepFrame) {
  // 施法狀態中：播放完一輪施法動畫後回到待機狀態
  if (p1State === 'magic') {
    if (stepFrame) {
      p1Frame++;
      if (p1Frame >= P1_MAGIC_FRAMES) {
        p1State = 'stop';
        p1Frame = 0;
      }
    }
    return;
  }

  // 偵測左右方向鍵移動角色1
  let moving = false;
  if (keyIsDown(LEFT_ARROW)) {
    p1X -= p1Speed;
    p1Dir = -1;
    p1State = 'walk';
    moving = true;
  } else if (keyIsDown(RIGHT_ARROW)) {
    p1X += p1Speed;
    p1Dir = 1;
    p1State = 'walk';
    moving = true;
  }

  // 無按鍵移動時切換為待機狀態
  if (!moving) {
    p1State = 'stop';
  }

  // 限制角色1 移動範圍在三張背景圖內
  p1X = constrain(p1X, -width * 1.4, width * 1.4);

  // 循環更新角色1 影格
  if (stepFrame) {
    let maxFrames = (p1State === 'walk') ? P1_WALK_FRAMES : P1_STOP_FRAMES;
    p1Frame = (p1Frame + 1) % maxFrames;
  }
}

// ==================== 角色1 繪製函式 ====================
function drawPlayer1() {
  // 依狀態選擇對應精靈圖與總張數
  let img = p1StopImg;
  let totalFrames = P1_STOP_FRAMES;

  if (p1State === 'walk') {
    img = p1WalkImg;
    totalFrames = P1_WALK_FRAMES;
  } else if (p1State === 'magic') {
    img = p1MagicImg;
    totalFrames = P1_MAGIC_FRAMES;
  }

  // 圖片尚未載入完成時顯示備援色塊
  if (!img || img.width === 0) {
    drawFallbackCharacter(p1X, p1Y, color(80, 180, 255), 'P1');
    return;
  }

  // 計算單張精靈圖寬高與目前影格裁切起點
  let frameW = img.width / totalFrames;
  let frameH = img.height;
  let safeFrame = p1Frame % totalFrames;
  let sx = max(0, min(safeFrame * frameW, img.width - frameW));

  // 角色高度設為畫布高度的三分之一，等比計算顯示寬度
  let displayH = height / 3;
  let displayW = displayH * (frameW / frameH);

  // 繪製角色1 本體 (依面向左右翻轉)
  push();
  translate(p1X, p1Y);
  scale(p1Dir, 1);
  image(img, 0, 0, displayW, displayH, sx, 0, frameW, frameH);
  pop();

  // 施法時在角色1 前方繪製魔法特效
  if (p1State === 'magic' && p1EffectImg && p1EffectImg.width > 0) {
    let effW = p1EffectImg.width / P1_EFFECT_FRAMES;
    let effH = p1EffectImg.height;
    let effFrame = p1Frame % P1_EFFECT_FRAMES;
    let effSx = max(0, min(effFrame * effW, p1EffectImg.width - effW));
    let effDisplayH = displayH * 0.8;
    let effDisplayW = effDisplayH * (effW / effH);

    push();
    translate(p1X + p1Dir * (displayW * 0.75), p1Y);
    scale(p1Dir, 1);
    image(p1EffectImg, 0, 0, effDisplayW, effDisplayH, effSx, 0, effW, effH);
    pop();
  }
}

// ==================== 角色2 邏輯更新函式 ====================
function updatePlayer2(stepFrame) {
  // 計算角色1 與角色2 之間的水平距離
  let distToP1 = abs(p1X - p2X);

  // 當角色1 接近角色2 (距離小於 triggerDist) 切換為 action 並產生數學選擇題
  if (distToP1 < triggerDist) {
    if (p2State !== 'action') {
      p2State = 'action';
      p2Frame = 0;
    }
    // 若測驗方框尚未開啟，立即出新題目並顯示方框
    if (!quizActive) {
      generateMathQuiz();
      quizActive = true;
    }
  } else {
    // 當角色1 遠離角色2 時恢復為 stop 並關閉測驗方框
    if (p2State !== 'stop') {
      p2State = 'stop';
      p2Frame = 0;
    }
    quizActive = false;
    optionButtons = [];
  }

  // 循環播放角色2 目前狀態的精靈圖影格
  if (stepFrame) {
    if (p2State === 'action') {
      // 2/action/action.png 共 10 張循環播放
      p2Frame = (p2Frame + 1) % P2_ACTION_FRAMES;
    } else {
      // 2/stop/stop.png 共 8 張循環播放
      p2Frame = (p2Frame + 1) % P2_STOP_FRAMES;
    }
  }
}

// ==================== 角色2 繪製函式 ====================
function drawPlayer2() {
  let img;
  let totalFrames;
  let frameW;
  let frameH;

  if (p2State === 'action') {
    // 2/action/action.png：10 張，全寬 1355，高 171
    img = p2ActionImg;
    totalFrames = P2_ACTION_FRAMES;
    frameW = (img && img.width > 0) ? (img.width / totalFrames) : (P2_ACTION_TOTAL_W / totalFrames);
    frameH = (img && img.height > 0) ? img.height : P2_ACTION_H;
  } else {
    // 2/stop/stop.png：8 張，全寬 699，高 190
    img = p2StopImg;
    totalFrames = P2_STOP_FRAMES;
    frameW = (img && img.width > 0) ? (img.width / totalFrames) : (P2_STOP_TOTAL_W / totalFrames);
    frameH = (img && img.height > 0) ? img.height : P2_STOP_H;
  }

  // 圖片尚未載入完成時顯示備援色塊
  if (!img || img.width === 0) {
    drawFallbackCharacter(p2X, p2Y, color(255, 180, 70), 'P2 (' + p2State + ')');
    return;
  }

  // 計算目前影格的來源裁切 X 起點
  let safeFrame = p2Frame % totalFrames;
  let sx = max(0, min(safeFrame * frameW, img.width - frameW));

  // 依畫布高度等比縮放角色2 顯示大小
  let displayH = height / 3;
  let displayW = displayH * (frameW / frameH);

  // 根據角色1 相對於角色2 的左右位置決定角色2 面向：
  // 角色1 在角色2 左邊 (p1X < p2X) 時轉向朝左 (-1)；在右邊時朝右 (1)
  let p2Dir = (p1X < p2X) ? -1 : 1;

  // 在最左邊背景圖中央 (p2X = -width) 繪製角色2
  push();
  translate(p2X, p2Y);
  scale(p2Dir, 1);
  image(img, 0, 0, displayW, displayH, sx, 0, frameW, frameH);
  pop();
}

// ==================== 數學加法選擇題產生函式 ====================
function generateMathQuiz() {
  // 隨機產生兩個 1~20 的整數進行加法出題
  let a = floor(random(1, 21));
  let b = floor(random(1, 21));
  quizAnswer = a + b;
  quizQuestion = a + ' + ' + b + ' = ?';

  // 建立包含正確答案與三個不重複誘答選項的集合
  let optionSet = new Set([quizAnswer]);
  while (optionSet.size < 4) {
    // 在正確答案附近產生合理的錯誤選項 (避免負數)
    let offset = floor(random(-6, 7));
    let candidate = quizAnswer + offset;
    if (candidate > 0 && candidate !== quizAnswer) {
      optionSet.add(candidate);
    }
  }

  // 將四個選項轉為陣列並隨機打亂順序
  quizOptions = shuffle(Array.from(optionSet));
  selectedIndex = -1;
  quizFeedback = '請點選正確答案：';
}

// ==================== 畫布上方黃色測驗方框繪製函式 ====================
function drawQuizBox() {
  push();

  // 方框寬度為整個畫布寬的 1/3，高度為整個畫布高的 1/2
  let boxW = width / 3;
  let boxH = height / 2;

  // 方框中間對準畫布中間，上方靠近畫布上方 (留 16px 上邊距)
  let boxX = (width - boxW) / 2;
  let boxY = 16;

  // 繪製透明度為 90 的黃色方框 (RGBA: 255, 230, 50, 90)
  rectMode(CORNER);
  fill(255, 230, 50, 90);
  stroke(255, 210, 0, 200);
  strokeWeight(3);
  rect(boxX, boxY, boxW, boxH, 16);

  // 繪製題目標題與算式
  noStroke();
  fill(20);
  textAlign(CENTER, CENTER);

  textSize(max(16, boxH * 0.08));
  text('數學加法挑戰', boxX + boxW / 2, boxY + boxH * 0.13);

  textSize(max(24, boxH * 0.15));
  textStyle(BOLD);
  text(quizQuestion, boxX + boxW / 2, boxY + boxH * 0.30);
  textStyle(NORMAL);

  // 計算四個選項按鈕版面 (2 列 x 2 欄排列於方框下半部)
  optionButtons = [];
  let labels = ['A', 'B', 'C', 'D'];
  let btnMarginX = boxW * 0.08;
  let btnGapX = boxW * 0.06;
  let btnGapY = boxH * 0.05;
  let btnW = (boxW - btnMarginX * 2 - btnGapX) / 2;
  let btnH = boxH * 0.18;
  let startY = boxY + boxH * 0.44;

  for (let i = 0; i < 4; i++) {
    let col = i % 2;
    let row = floor(i / 2);
    let bx = boxX + btnMarginX + col * (btnW + btnGapX);
    let by = startY + row * (btnH + btnGapY);

    // 紀錄按鈕邊界供滑鼠點擊偵測使用
    optionButtons.push({ x: bx, y: by, w: btnW, h: btnH, index: i });

    // 判斷滑鼠是否懸停於按鈕上
    let isHover = (mouseX >= bx && mouseX <= bx + btnW && mouseY >= by && mouseY <= by + btnH);

    // 依據作答狀態與滑鼠懸停決定按鈕底色
    if (selectedIndex === i) {
      if (quizOptions[i] === quizAnswer) {
        fill(60, 200, 90, 235);  // 答對顯示綠色
      } else {
        fill(235, 70, 70, 235);  // 答錯顯示紅色
      }
    } else if (isHover) {
      fill(255, 255, 255, 245);  // 滑鼠移入亮白提示
    } else {
      fill(255, 255, 255, 210);  // 預設按鈕白底
    }

    stroke(80, 80, 80, 180);
    strokeWeight(2);
    rect(bx, by, btnW, btnH, 10);

    // 繪製按鈕選項文字
    noStroke();
    fill(selectedIndex === i ? 255 : 20);
    textSize(max(16, btnH * 0.36));
    text(labels[i] + '.  ' + quizOptions[i], bx + btnW / 2, by + btnH / 2);
  }

  // 繪製方框底部回饋訊息
  fill(20);
  textSize(max(14, boxH * 0.07));
  text(quizFeedback, boxX + boxW / 2, boxY + boxH * 0.90);

  pop();
}

// ==================== 3 秒煙火與閃電特效系統 ====================
function triggerFireworksEffect() {
  effectType = 'firework';
  effectTimer = 3000;        // 設定持續 3 秒 (3000 毫秒)
  fireworks = [];
  fireworkSpawnTimer = 0;
  // 立即在畫面上方左右兩側炸開第一波煙火
  spawnFireworkBurst(width * 0.28, height * 0.28);
  spawnFireworkBurst(width * 0.72, height * 0.25);
}

function spawnFireworkBurst(cx, cy) {
  // 隨機產生一組鮮豔色彩，並向四周放射 45 顆煙火粒子
  let baseHue = random(360);
  push();
  colorMode(HSB, 360, 100, 100, 255);
  for (let i = 0; i < 45; i++) {
    let angle = random(TWO_PI);
    let speed = random(2, 8);
    let col = color((baseHue + random(-25, 25) + 360) % 360, 90, 100);
    fireworks.push({
      x: cx,
      y: cy,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      life: 255,
      size: random(4, 8),
      r: red(col),
      g: green(col),
      b: blue(col)
    });
  }
  pop();
}

function triggerLightningEffect() {
  effectType = 'lightning';
  effectTimer = 3000;        // 設定持續 3 秒 (3000 毫秒)
}

function updateAndDrawResultEffect(dt) {
  if (effectType === 'none' || effectTimer <= 0) {
    effectType = 'none';
    return;
  }

  // 倒數 3 秒特效計時器
  effectTimer -= dt;

  if (effectType === 'firework') {
    // 每隔 420 毫秒在隨機天空位置補放一朵新煙火
    fireworkSpawnTimer += dt;
    if (fireworkSpawnTimer >= 420) {
      fireworkSpawnTimer = 0;
      spawnFireworkBurst(random(width * 0.15, width * 0.85), random(height * 0.15, height * 0.48));
    }

    // 更新並繪製所有煙火粒子
    push();
    noStroke();
    for (let i = fireworks.length - 1; i >= 0; i--) {
      let p = fireworks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;          // 模擬重力下墜
      p.vx *= 0.98;          // 空氣阻力
      p.life -= 4.5;         // 漸漸淡出

      if (p.life <= 0) {
        fireworks.splice(i, 1);
      } else {
        fill(p.r, p.g, p.b, p.life);
        circle(p.x, p.y, p.size);
      }
    }
    pop();
  } else if (effectType === 'lightning') {
    // 繪製 3 秒閃電特效：全畫面閃光搭配隨機鋸齒閃電光束
    push();

    // 週期性模擬閃電瞬間強光閃爍
    let flashPulse = sin(millis() * 0.045);
    if (flashPulse > 0.35) {
      noStroke();
      fill(220, 235, 255, map(flashPulse, 0.35, 1, 20, 110));
      rect(0, 0, width, height);
    }

    // 繪製兩道從畫布頂端劈下的鋸齒狀閃電
    drawLightningBolt(random(width * 0.15, width * 0.42), 0, height * 0.85);
    drawLightningBolt(random(width * 0.58, width * 0.85), 0, height * 0.85);

    pop();
  }
}

function drawLightningBolt(startX, startY, endY) {
  // 產生鋸齒折線座標點
  let points = [];
  let curX = startX;
  let curY = startY;
  points.push({ x: curX, y: curY });

  while (curY < endY) {
    curY += random(22, 48);
    curX += random(-32, 32);
    points.push({ x: curX, y: min(curY, endY) });
  }

  // 外層藍紫色電弧光暈
  noFill();
  stroke(120, 180, 255, 160);
  strokeWeight(9);
  beginShape();
  for (let pt of points) {
    vertex(pt.x, pt.y);
  }
  endShape();

  // 內層高亮度白芯閃電
  stroke(255, 255, 255, 240);
  strokeWeight(3);
  beginShape();
  for (let pt of points) {
    vertex(pt.x, pt.y);
  }
  endShape();
}

// ==================== 滑鼠點擊作答事件區 ====================
function mousePressed() {
  // 僅在數學測驗方框顯示時偵測四個選項按鈕點擊
  if (!quizActive || optionButtons.length === 0) {
    return;
  }

  for (let btn of optionButtons) {
    if (
      mouseX >= btn.x &&
      mouseX <= btn.x + btn.w &&
      mouseY >= btn.y &&
      mouseY <= btn.y + btn.h
    ) {
      selectedIndex = btn.index;
      if (quizOptions[selectedIndex] === quizAnswer) {
        quizFeedback = '答對了！放煙火慶祝 3 秒！';
        triggerFireworksEffect();
      } else {
        quizFeedback = '答錯了！正確答案是 ' + quizAnswer + '（閃電 3 秒）';
        triggerLightningEffect();
      }
      break;
    }
  }
}

// ==================== 備援角色繪製函式 ====================
function drawFallbackCharacter(x, y, col, label) {
  push();
  translate(x, y);
  fill(col);
  noStroke();
  rectMode(CENTER);
  rect(0, 0, 80, 120, 12);
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(14);
  text(label, 0, 0);
  pop();
}

// ==================== 畫面狀態提示區 ====================
function drawHud() {
  push();
  fill(0, 165);
  noStroke();
  rect(12, 12, 330, loadErrors.length > 0 ? 115 : 74, 8);

  fill(255);
  textSize(13);
  textAlign(LEFT, TOP);
  text('操作：← / → 移動角色1（往左找角色2答題）', 22, 20);
  text('空白鍵：角色1 施法｜角色2 狀態：' + p2State, 22, 42);
  text('與角色2 距離：' + int(abs(p1X - p2X)) + ' px（<' + triggerDist + ' 觸發）', 22, 62);

  if (loadErrors.length > 0) {
    fill(255, 110, 110);
    text('找不到檔案：' + loadErrors.join(', '), 22, 86);
  }
  pop();
}

// ==================== 鍵盤事件區 ====================
function keyPressed() {
  // 按下空白鍵且角色1 非施法中時，啟動角色1 魔法動畫
  if (keyCode === 32 && p1State !== 'magic') {
    p1State = 'magic';
    p1Frame = 0;
  }
}

// ==================== 視窗縮放自適應區 ====================
function windowResized() {
  // 視窗大小改變時調整畫布並同步更新角色座標
  resizeCanvas(windowWidth, windowHeight);
  p1Y = height * 0.75;
  p2X = -width;
  p2Y = height * 0.75;
}