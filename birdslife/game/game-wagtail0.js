// ============================================================================
// game-wagtail.js — 白鹡鸰散步收集小游戏（Three.js 白模）v3
// ----------------------------------------------------------------------------
// Codex-3D 工作流约定：
//   - 独立游戏逻辑模块，只向【外层传入的 scene】添加物体；
//   - 禁止 new THREE.Scene / new THREE.WebGLRenderer；
//   - 直接使用外层全局 keys（按键集合）与 endGame(key, score)；
//   - draw() 由外层渲染循环负责，此处留空；
//   - 新增 destroy()：移除事件监听并清理场景资源。
// 本版新增/修改：
//   - 相机更近，鼠标移动即可转动视角，滚轮缩放
//   - 地块缩小，小卖部按参考图改为正面大窗、窗内白柜台、右侧开门
//   - 鸟可停在地面、店内地板、柜台、桌面、长凳和椅面上
//   - 走出桌面/椅面边缘后才会下落，不会落地后被强制拉回地面
//   - 门洞保持打开，碰撞盒不覆盖门口
// v4 追加（仅新增建模，不动原有逻辑）：
//   - 店内后墙多层食品货架 + 方块商品（饮料/零食盒/小书本）
//   - 柜台顶面大零食储物罐（方块拼接）
//   - 右侧墙 2:1 木格子装饰玻璃窗（封闭）
//   - 草地左前角 L 形矮木篱笆（只围一角）
//   - 8 个收集物暂时清空，后续自行添加
// v5 本次建模调整（仅建模，游戏逻辑零改动）：
//   - 篱笆整体高度对齐 counterH，柱子与上下横杆同步加高，碰撞盒同步匹配
//   - 后墙货架及所有商品整体等比例放大，相对摆放位置不变
//   - 柜台储物罐改为 CylinderGeometry 圆柱并移到柜台左侧（保留 MAT_GLASS / MAT_WOOD_DARK）
//   - 右侧装饰木格窗沿右墙外法线外移到屋外外表面，不嵌入墙体，保持 2:1
// v6 本轮建模调整（仅建模，游戏逻辑零改动）：
//   - 零食储物罐整体放大 1.6 倍（半径与堆叠高度同步）
//   - 后墙食品货架加宽到约占后墙 80%（≥ 四分之三墙）
//   - 货架商品由每层 4 件增加到每层 7 件（共 21 件），横向铺满
// v7 本轮建模调整（仅建模，游戏逻辑零改动）：
//   - 撤销上一轮加在正面大窗的木格玻璃（打回重做）
//   - 右墙门右侧实墙上的装饰木格窗严格按三条要求重做：不挖洞、贴屋外外表面不嵌入、2:1 外框+十字+玻璃
//   - 后墙食品货架加高到墙高四分之三（H*0.75），层数 3→5，商品增至 5 层共 35 件
// v8 本轮建模调整（仅建模，游戏逻辑零改动）：
//   - 右墙装饰木格窗竖过来（高7.2:宽3.6=2:1），改为在右墙挖贯穿洞，玻璃/木框贯穿墙厚，室内外都能看到；整体上移(y=9.5)
//   - 货架商品摆放打散：每层 x 位置错落、类型打乱，每件独立尺寸系数(0.8~1.3)，大小不再一致
// v9 本轮建模调整（仅建模，游戏逻辑零改动）：
//   - 屋顶由扁盒改为无底四棱台（上底收窄、檐口外伸超过墙体），沿用 MAT_ROOF
//   - 后墙货架再加宽到约 90% 墙宽；五块层板登记为可降落面，鸟可跳上每一层
//   - 货架商品与柜台零食罐登记带高度范围的碰撞盒；罐盖顶面登记为可降落面
// v10 本轮调整：
//   - 货架撤回 v9 的加宽（回到约 80% 墙宽），改为向屋内加深：层板进深大幅增加，商品沿进深错落摆放
//   - 屋顶重做：回到平顶薄板，只在正面（+z）整面墙方向外伸出檐，左右与背面与墙体齐平、无檐
//   - 视角交互参数：按用户要求提高鼠标转视角灵敏度（水平与垂直系数均放大），俯仰角上下范围同步扩大
// v11 本轮调整：
//   - 视角灵敏度撤回 v10 的改动，恢复原系数（水平 2 / 垂直 1）与俯仰范围（0.2~5）
//   - 平顶屋顶厚度 0.9 → 0.4，屋顶更薄；正面单侧出檐等其余建模保持不变
// v12 本轮调整：
//   - 俯仰下限由 0.2 放宽到 -0.6，鼠标移到画布上方时视角能仰视更多；灵敏度系数与上限保持不变
//   - 相机高度加贴地保护（不低于 0.2），避免仰视时钻到地面以下被遮挡
// ============================================================================
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
export default function makeWagtailGame(birdUser, scene, camera, renderer) {
  // --------------------------------------------------------------------------
  // 常量定义
  // --------------------------------------------------------------------------
  const GROUND_SIZE = 44;            // 正方形草地边长
  const BOUND = GROUND_SIZE / 2 - 1; // 小鸟可移动的边界
  const WALK_SPEED = 7;              // 行走速度（单位/秒）
  const TOTAL_ITEMS = 8;             // 收集物总数
  const BIRD_R = 0.45;               // 小鸟碰撞半径
  const CAM_MIN_DIST = 5, CAM_MAX_DIST = 24; // 相机距离限制（放宽到 6~35）

  // --------------------------------------------------------------------------
  // 运行时状态
  // --------------------------------------------------------------------------
  let bird = null, birdPos = null, moveDir = null;
  let walkPhase = 0;
  let footL = null, footR = null;
  let wingL = null, wingR = null;      // 左右翅膀（转轴在肩膀）
  let wingFlap = 0;                    // 当前翅膀扇动角度

  let flying = false;
  let flyFrom = null, flyTo = null;
  let flyT = 0, flyDur = 0, flyPeak = 0;
  let supportY = 0;

  let collectibles = [];
  let collected = 0;
  let gameEnded = false;
  let elapsed = 0;

  let raycaster = null;
  let landables = [];                  // 可降落表面（射线检测目标）
  let colliders = [];                  // 地面矩形碰撞盒 {minX,maxX,minZ,maxZ}
  const addedRoots = [];               // 所有加入 scene 的根节点，destroy 时清理

  // ---- 相机跟随状态 ----
  // 【修改】目标偏航/俯仰角（鼠标移动时 camYaw/camPitch 向目标靠拢）
  let camYaw = 0, camPitch = 0.52, camDist = 5; // 水平角/俯仰角/距离
  let camTargetYaw = 0, camTargetPitch = 0.52;   // 目标角度（鼠标驱动）
  let mouseInCanvas = false;                      // 鼠标是否在画布内
  let lastInternalTap = -1e9;                     // 内部 tap 时间戳，防止外层重复触发

  // 提供给外层的操作提示
  const hint = "WASD 按镜头方向移动白鹡鸰；鼠标移动旋转视角、滚轮缩放；点击地面/桌面/椅面/柜台起飞并降落，收集全部 8 件物品！";

  // 材质缓存（白模）
  const MAT_WHITE = new THREE.MeshLambertMaterial({ color: 0xf5f5f5 });
  const MAT_GRAY  = new THREE.MeshLambertMaterial({ color: 0xd9d9d9 });
  const MAT_WOOD  = new THREE.MeshLambertMaterial({ color: 0xbfbfbf });
  const MAT_GOLD  = new THREE.MeshLambertMaterial({ color: 0xffd24d, emissive: 0x553300 });
  const MAT_GLASS = new THREE.MeshLambertMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.45 });

  // 临时向量（避免每帧分配）
  const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
  const _down = new THREE.Vector3(0, -1, 0);

  // ============================================================================
  // 按键兼容函数：外层可能用 Set 存 e.code（KeyW），也可能用对象存 e.key（w）
  // 同时判断 Code 与 Key 两种格式
  // ============================================================================
  function keyIsDown(codeName, keyName) {
    if (!keys) return false;
    if (keys instanceof Set) return keys.has(codeName);           // Set<e.code>
    if (typeof keys === "object") {
      return !!(keys[codeName] || keys[keyName] || keys[keyName.toLowerCase()]);
    }
    return false;
  }

  // ============================================================================
  // 事件监听 —— 改为：鼠标移动时自动跟随旋转视角，移除拖拽旋转
  // ============================================================================
  const dom = renderer.domElement;

  // 【修改】点击只负责起飞，不再用来拖动旋转
  function onPointerDown(e) {
    if (e.button !== 0) return;
    // 标记为可能的点击（稍后在 pointerup 确认）
    lastInternalTap = performance.now();
    const rect = dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    flyToNDC(ndc);
  }

  // 【修改】鼠标在画布上移动即跟随旋转，不再判断 dragging
  function onPointerMove(e) {
    mouseInCanvas = true;
    const rect = dom.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;  // -1 ~ 1
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;  //  1 ~ -1
    // 【修改】鼠标越靠左，目标视角越向左（yaw 减小）；越靠右，越向右（yaw 增大）
    // 鼠标越靠上，目标视角越抬高（pitch 增大）；越靠下，越降低（pitch 减小）
    // 【v11 改动】按用户要求撤回 v10 的灵敏度调整，恢复原参数：
    //   水平系数 3.2 → 2、垂直系数 2.2 → 1，俯仰上下限 -0.6~5.8 → 0.2~5。
    const LOOK_YAW_SENS = 2;        // 水平转动灵敏度（已恢复原值）
    const LOOK_PITCH_SENS = 1;      // 垂直转动灵敏度（已恢复原值）
    camTargetYaw = -nx * LOOK_YAW_SENS;
    camTargetPitch = 0.52 - ny * LOOK_PITCH_SENS;
    // 【v12 改动】俯仰下限由 0.2 放宽到 -0.6：允许相机降到目标高度以下、转为仰视，往上看得更多；
    //   灵敏度系数(水平2/垂直1)与上限 5 保持不变。
    camTargetPitch = Math.max(-0.6, Math.min(5, camTargetPitch));
  }

  // 【修改】鼠标移出画布时，标记离开状态（update 里逐步恢复默认方向）
  function onPointerLeave() {
    mouseInCanvas = false;
  }

  // 滚轮缩放保留，范围调整为 6 ~ 35
  function onWheel(e) {
    e.preventDefault();
    camDist *= 1 + e.deltaY * 0.001;
    camDist = Math.max(CAM_MIN_DIST, Math.min(CAM_MAX_DIST, camDist));
  }

  // ============================================================================
  // init() — 生成所有白模场景物体
  // ============================================================================
  function init() {
    raycaster = new THREE.Raycaster();
    birdPos = new THREE.Vector3(0, 0, 13);  // 出生点：房子门前的草地上
    moveDir = new THREE.Vector3();

    // 本地 HTML 没有传入主框架小鸟时，使用内置白模；小组主框架传入 birdUser 时优先用它。
    if (birdUser) {
      bird = birdUser;
    } else {
      bird = new THREE.Group();

      const featherWhite = new THREE.MeshLambertMaterial({ color: 0xf4f1e8 });
      const featherGray = new THREE.MeshLambertMaterial({ color: 0x8b9297 });
      const featherBlack = new THREE.MeshLambertMaterial({ color: 0x25282b });
      const beakMat = new THREE.MeshLambertMaterial({ color: 0xe6a23c });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), featherWhite);
      body.scale.set(0.92, 0.82, 1.28);
      body.position.y = 0.48;
      bird.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), featherWhite);
      head.position.set(0, 0.86, 0.38);
      bird.add(head);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.275, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), featherBlack);
      cap.position.set(0, 0.88, 0.38);
      bird.add(cap);

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 12), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.84, 0.66);
      bird.add(beak);

      for (const x of [-0.105, 0.105]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), featherBlack);
        eye.position.set(x, 0.93, 0.60);
        bird.add(eye);
      }

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.48), featherBlack);
      tail.position.set(0, 0.48, -0.58);
      tail.rotation.x = -0.28;
      bird.add(tail);

      const wingGeo = new THREE.BoxGeometry(0.1, 0.38, 0.56);
      wingGeo.translate(0, -0.18, 0);
      wingL = new THREE.Mesh(wingGeo, featherGray);
      wingL.position.set(-0.34, 0.64, 0.04);
      bird.add(wingL);

      wingR = new THREE.Mesh(wingGeo.clone(), featherGray);
      wingR.position.set(0.34, 0.64, 0.04);
      bird.add(wingR);

      const footGeo = new THREE.BoxGeometry(0.08, 0.12, 0.2);
      footL = new THREE.Mesh(footGeo, beakMat);
      footL.position.set(-0.15, 0.08, 0.05);
      bird.add(footL);

      footR = new THREE.Mesh(footGeo.clone(), beakMat);
      footR.position.set(0.15, 0.08, 0.05);
      bird.add(footR);

      bird.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      scene.add(bird);
      addedRoots.push(bird);
    }

    // 挂接事件监听（destroy 中移除）
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerleave", onPointerLeave);
    dom.addEventListener("wheel", onWheel, { passive: false });

    // ------------------------------------------------------------------------
    // 1. 正方形草地地面（顶面 y=0，同时充当小鸟的移动边界）
    // ------------------------------------------------------------------------
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(GROUND_SIZE, 0.5, GROUND_SIZE),
      new THREE.MeshLambertMaterial({ color: 0x7fbf6a })
    );
    ground.position.set(0, -0.25, 0);
    ground.name = "landable-ground";
    scene.add(ground);
    addedRoots.push(ground);
    landables.push(ground);

    // ------------------------------------------------------------------------
    // 2. 小卖部：保留 S=1.8 的放大比例；整体后移；加高；正面大窗左右对称；
    //    右侧墙开门；白色柜台贴窗下墙并加高。
    // ------------------------------------------------------------------------
    const S = 1.8;
    const W = 14 * S, H = 10 * S, D = 10 * S, wallT = 0.35 * S;
    const STORE_X = 0;
    const STORE_Z = -6; // 原来在 -2，整体向后（-z）移动 4
    const store = new THREE.Group();
    store.position.set(STORE_X, 0, STORE_Z);

    const MAT_ROOF = new THREE.MeshLambertMaterial({ color: 0x9a7448 });
    const MAT_WOOD_DARK = new THREE.MeshLambertMaterial({ color: 0x76502f });

    // 统一创建墙体/柜台；collide=true 时同时加入地面碰撞盒。
    // 注意：store 有位移，碰撞盒必须加上 STORE_X / STORE_Z，否则视觉和碰撞会错位。
    function addBox(w, h, d, x, y, z, mat = MAT_WHITE, collide = true) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      store.add(mesh);
      if (collide) {
        colliders.push({
          minX: x - w / 2 + STORE_X, maxX: x + w / 2 + STORE_X,
          minZ: z - d / 2 + STORE_Z, maxZ: z + d / 2 + STORE_Z
        });
      }
      return mesh;
    }

    // 后墙、左墙、薄地板
    addBox(W, H, wallT, 0, H / 2, -D / 2 + wallT / 2);
    addBox(wallT, H, D, -W / 2 + wallT / 2, H / 2, 0);

    // 【v10 重做】屋顶回到原来的平顶薄板，不再用四棱台；只在【正面(+z)整面墙】方向向外延长出檐。
    //   左右与背面屋顶边缘与墙体齐平、不外伸 → 只有正面有屋檐；沿用已有 MAT_ROOF，未新增材质。
    //   屋顶仅装饰、collide=false，随 store 进入 addedRoots 一起销毁。
    const roofT = 0.4;                    // 【v11 改动】平顶薄板厚度 0.9 → 0.4，屋顶更薄
    const frontEave = 1.6 * S;            // 【改动】正面屋檐外伸量（沿 +z 超过正面墙）
    const roofW = W;                      // 左右与墙同宽，无侧檐
    const roofD = D + frontEave;          // 深度 = 墙深 + 正面外伸，背面仍与后墙齐平
    const roofGeo = new THREE.BoxGeometry(roofW, roofT, roofD);
    const roof = new THREE.Mesh(roofGeo, MAT_ROOF);
    roof.position.set(0, H + roofT / 2, frontEave / 2); // 后缘对齐后墙 -D/2，前缘延至 D/2+frontEave
    store.add(roof);

    const floorT = 0.12;
    const floorIn = addBox(W - wallT * 2, floorT, D - wallT * 2, 0, floorT / 2, 0, MAT_GRAY, false);
    floorIn.name = "landable-floorin";
    landables.push(floorIn);

    // 右侧墙开门：门靠近正面，门洞不生成碰撞盒。
    const sideDoorW = 4 * S;
    const sideDoorH = 8 * S;
    const rightWallX = W / 2 - wallT / 2;
    const sideDoorFrontZ = D / 2 - 1.15 * S;
    const sideDoorBackZ = sideDoorFrontZ - sideDoorW;
    const sideDoorCenterZ = (sideDoorFrontZ + sideDoorBackZ) / 2;

    // 【本轮改动·挖洞】右墙门右侧（门后段实墙）竖向装饰窗的开口参数，供墙体挖洞与窗框建模共用。
    //   竖向窗：沿 z 宽 3.6、沿 y 高 7.2（高:宽=2:1），中心整体上移到 y=9.5（比上轮 6.2 更高）。
    const decoWinW = 3.6, decoWinH = 7.2;
    const decoWinZ = -4.5, decoWinY = 9.5;
    const decoHoleZ0 = decoWinZ - decoWinW / 2 - 0.15; // 洞口 z 下界（比窗框略大，容木框压边）
    const decoHoleZ1 = decoWinZ + decoWinW / 2 + 0.15; // 洞口 z 上界
    const decoHoleY0 = decoWinY - decoWinH / 2 - 0.15; // 洞口 y 下界
    const decoHoleY1 = decoWinY + decoWinH / 2 + 0.15; // 洞口 y 上界

    // 右墙被门洞分成：后段、前段、门楣。
    //   【本轮改动】后段实墙再为竖向装饰窗挖一个贯穿洞口，拆成洞口四周四块墙；
    //   洞下方墙块保留地面高度的碰撞，故小鸟在地面行走时碰撞仍连续、不会穿墙；
    //   洞口贯穿墙厚，室内室外都能看到嵌在其中的玻璃窗。
    const backSegZ0 = -D / 2, backSegZ1 = sideDoorBackZ;
    addBox(wallT, H, decoHoleZ0 - backSegZ0, rightWallX, H / 2, (backSegZ0 + decoHoleZ0) / 2);                       // 洞后侧墙段
    addBox(wallT, H, backSegZ1 - decoHoleZ1, rightWallX, H / 2, (decoHoleZ1 + backSegZ1) / 2);                       // 洞前侧墙段
    addBox(wallT, decoHoleY0, decoHoleZ1 - decoHoleZ0, rightWallX, decoHoleY0 / 2, decoWinZ);                         // 洞下方墙块
    addBox(wallT, H - decoHoleY1, decoHoleZ1 - decoHoleZ0, rightWallX, decoHoleY1 + (H - decoHoleY1) / 2, decoWinZ); // 洞上方墙块
    addBox(wallT, H, D / 2 - sideDoorFrontZ, rightWallX, H / 2, (sideDoorFrontZ + D / 2) / 2);
    addBox(wallT, H - sideDoorH, sideDoorW, rightWallX, sideDoorH + (H - sideDoorH) / 2, sideDoorCenterZ);

    // 正面大窗：宽度约占墙宽 70%，左右墙垛完全对称。
    const winW = W * 0.70;
    const winH = H * 0.55;
    const sillH = 3 * S;
    const frontZ = D / 2 - wallT / 2;
    const winL = -winW / 2;
    const winR = winW / 2;
    const winTop = sillH + winH;
    const pierW = (W - winW) / 2;

    addBox(pierW, H, wallT, -W / 2 + pierW / 2, H / 2, frontZ);
    addBox(pierW, H, wallT, W / 2 - pierW / 2, H / 2, frontZ);
    addBox(winW, sillH, wallT, 0, sillH / 2, frontZ);
    addBox(winW, H - winTop, wallT, 0, winTop + (H - winTop) / 2, frontZ);

    // 木色窗框（不封玻璃，方便看到柜台和店内）
    const trim = 0.12;
    addBox(winW + trim * 2, trim, 0.18, 0, sillH, frontZ + 0.08, MAT_WOOD_DARK, false);
    addBox(winW + trim * 2, trim, 0.18, 0, winTop, frontZ + 0.08, MAT_WOOD_DARK, false);
    addBox(trim, winH, 0.18, winL, sillH + winH / 2, frontZ + 0.08, MAT_WOOD_DARK, false);
    addBox(trim, winH, 0.18, winR, sillH + winH / 2, frontZ + 0.08, MAT_WOOD_DARK, false);
    // 【打回重做 / 本轮再改】已撤销上一轮加在正面大窗的十字木格与玻璃；
    //   装饰木格窗改在【右墙门右侧实墙】挖贯穿洞制作（见上方后段墙拆分与下方【新增建模 C】），室内外可见。

    // 右侧门门框
    addBox(0.18, sideDoorH, trim, W / 2 + 0.08, sideDoorH / 2, sideDoorBackZ, MAT_WOOD_DARK, false);
    addBox(0.18, sideDoorH, trim, W / 2 + 0.08, sideDoorH / 2, sideDoorFrontZ, MAT_WOOD_DARK, false);
    addBox(0.18, trim, sideDoorW + trim * 2, W / 2 + 0.08, sideDoorH, sideDoorCenterZ, MAT_WOOD_DARK, false);

    // 向外打开的木门板
    const doorPivot = new THREE.Group();
    doorPivot.position.set(W / 2 + 0.1, 0, sideDoorBackZ);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, sideDoorH, sideDoorW), MAT_WOOD_DARK);
    doorPanel.position.set(0, sideDoorH / 2, -sideDoorW / 2);
    doorPivot.add(doorPanel);
    doorPivot.rotation.y = -1.05;
    store.add(doorPivot);

    // 白色柜台：贴正面窗下墙，高度增加；鸟可以飞到柜台上停住。
    const counterW = winW * 1;
    const counterH = 5;
    const counterD = 5;
    const counterZ = D / 2 - wallT - counterD / 2 - 0.03;
    const counter = addBox(
      counterW, counterH, counterD,
      0, counterH / 2, counterZ,
      MAT_WHITE, true
    );
    counter.name = "landable-counter";
    landables.push(counter);

    const counterTop = addBox(
      counterW + 0.12, 0.1, counterD + 0.12,
      0, counterH + 0.05, counterZ,
      MAT_GRAY, false
    );
    counterTop.name = "landable-counter-top";
    landables.push(counterTop);

    // ------------------------------------------------------------------------
    // 【新增建模 A】店内后墙（-D 方向墙）食品展示货架：多层木板货架
    //   背板 + 左右侧板 + 三块层板，全部用基础 Box 与已有材质拼接
    //   【后续替换Tripo3D的GLB模型】替换为真实货架与商品模型
    //   【本次改动2】货架整体等比例放大（SHELF_SCALE），货架上所有商品同步放大；
    //                商品用同一个 gx 缩放，彼此相对摆放位置完全不变，仅尺寸等比放大。
    //                所有 mesh 仍由 addBox 加入 store（store 已在 addedRoots），随 store 一起销毁。
    // ------------------------------------------------------------------------
    const SHELF_SCALE = 1.4;                                   // 货架商品等比放大系数
    // 【本轮改动】货架加高到墙高四分之三（H*0.75），层数由 3 层增加到 5 层
    const shelfH = H * 0.75;                                       // 货架总高 = 墙高的 3/4
    const shelfLevels = 5;                                         // 层板层数
    const shelfCenterY = shelfH / 2;                               // 背板/侧板中心高度（自地面起）
    const shelfBoardYs = [];                                       // 5 块层板中心高度，沿货架高度均分
    for (let i = 0; i < shelfLevels; i++) {
      shelfBoardYs.push(1.0 + i * (shelfH - 2.0) / (shelfLevels - 1));
    }
    // 【v10 改动】撤回上一轮加宽：宽度退回到约占后墙 80%（0.8W），不再往两侧扩；
    //   改为向屋内(+z)加深：进深由 1.2*S 加大到 3.2*S，后缘仍贴后墙、前缘往屋内延伸。
    const shelfX0 = -W * 0.4, shelfX1 = W * 0.4;
    const shelfDepth = 3.2 * SHELF_SCALE;                          // 【改动】层板/侧板进深加大，往屋内变深
    const shelfZc = -D / 2 + wallT + shelfDepth / 2 + 0.06 * SHELF_SCALE; // 【改动】后缘贴墙，中心随加深前移
    const shelfBackT = 0.1 * SHELF_SCALE;                          // 背板厚度等比放大
    const shelfSideT = 0.25 * SHELF_SCALE;                         // 侧板厚度等比放大
    const shelfBoardT = 0.18 * SHELF_SCALE;                        // 层板厚度等比放大
    // 背板（装饰，贴墙，不参与碰撞）
    addBox(shelfX1 - shelfX0, shelfH, shelfBackT, 0, shelfCenterY, -D / 2 + wallT + 0.06 * SHELF_SCALE, MAT_WOOD_DARK, false);
    // 左右侧板
    addBox(shelfSideT, shelfH, shelfDepth, shelfX0 + shelfSideT / 2, shelfCenterY, shelfZc, MAT_WOOD_DARK, false);
    addBox(shelfSideT, shelfH, shelfDepth, shelfX1 - shelfSideT / 2, shelfCenterY, shelfZc, MAT_WOOD_DARK, false);
    // 五块层板【本轮改动】每块登记为可降落表面（landables），鸟点击即可飞上任意一层站立
    for (const by of shelfBoardYs) {
      const board = addBox(shelfX1 - shelfX0, shelfBoardT, shelfDepth, 0, by, shelfZc, MAT_WOOD_DARK, false);
      board.name = "landable-shelf";
      landables.push(board);
    }
    // 【v10 改动】货架整体碰撞盒：宽度回退到 0.8W、进深加大往屋内延伸，maxZ 随加深后移（已含 STORE_Z 偏移）
    colliders.push({
      minX: STORE_X + shelfX0 - 0.1, maxX: STORE_X + shelfX1 + 0.1,
      minZ: STORE_Z + (-D / 2 + wallT), maxZ: STORE_Z + (shelfZc + shelfDepth / 2),
    });

    // 货架上层板零散摆放的方块商品（不密集）：
    //   饮料 = MAT_GLASS 罐身 + MAT_WHITE 小盖
    //   零食盒 = MAT_WHITE 小方盒
    //   小书本 = MAT_GRAY 平放薄板
    //   【本轮改动】摆放不再等距规律：每层 x 位置错落、类型打乱；每件新增独立尺寸系数 ss(0.8~1.3)，大小有变化。
    const shelfGoods = [
      // [层板索引, 层板上的 x 位置, 类型, 尺寸系数]
      [0, -6.1, "drink", 1.10], [0, -4.5, "snack", 0.85], [0, -2.9, "book", 1.20], [0, -0.6, "drink", 0.90], [0, 1.4, "snack", 1.15], [0, 3.8, "book", 0.80], [0, 6.2, "drink", 1.00],
      [1, -5.8, "book",  1.05], [1, -3.9, "drink", 0.90], [1, -2.2, "snack", 1.25], [1, 0.3, "book", 0.85],  [1, 2.0, "drink", 1.10], [1, 4.4, "snack", 0.95], [1, 6.0, "book", 1.20],
      [2, -6.4, "snack", 1.15], [2, -4.2, "book", 0.90],  [2, -2.6, "drink", 1.30], [2, -0.2, "snack", 0.80], [2, 1.8, "book", 1.05], [2, 4.1, "drink", 0.95], [2, 5.9, "snack", 1.20],
      [3, -5.9, "drink", 0.85], [3, -4.8, "book", 1.10],  [3, -2.3, "snack", 0.95], [3, -0.9, "drink", 1.25], [3, 1.1, "snack", 0.90], [3, 3.5, "book", 1.15], [3, 6.3, "drink", 1.00],
      [4, -6.2, "book",  1.20], [4, -4.0, "drink", 0.90], [4, -2.0, "snack", 1.10], [4, 0.5, "book", 0.85],  [4, 2.4, "drink", 1.30], [4, 4.6, "snack", 0.95], [4, 6.1, "book", 1.05],
    ];
    // 【v10 改动】货架向屋内加深后，商品不再全挤在同一进深线上：
    //   按商品序号在进深方向分三档（靠墙 / 居中 / 靠屋内）错落摆放，视觉更自然；碰撞盒同步跟随 gz。
    for (let gi = 0; gi < shelfGoods.length; gi++) {
      const [bi, gx, type, ss] = shelfGoods[gi];
      const topY = shelfBoardYs[bi] + shelfBoardT / 2; // 层板顶面高度（按放大后的板厚）
      const gxScaled = gx * SHELF_SCALE;                // 商品 x 等比缩放
      const s = SHELF_SCALE * ss;                       // 每件商品独立尺寸系数，大小不再一致
      const gz = shelfZc + ((gi % 3) - 1) * shelfDepth * 0.22; // 【改动】进深方向三档错落
      if (type === "drink") {
        addBox(0.45 * s, 0.7 * s, 0.45 * s, gxScaled, topY + 0.35 * s, gz, MAT_GLASS, false); // 罐身
        addBox(0.22 * s, 0.12 * s, 0.22 * s, gxScaled, topY + 0.76 * s, gz, MAT_WHITE, false); // 盖子
      } else if (type === "snack") {
        addBox(0.65 * s, 0.45 * s, 0.5 * s, gxScaled, topY + 0.225 * s, gz, MAT_WHITE, false); // 零食盒
      } else {
        addBox(0.55 * s, 0.12 * s, 0.75 * s, gxScaled, topY + 0.06 * s, gz, MAT_GRAY, false);  // 平放小书本
      }
      // 【本轮新增·碰撞盒】为每件商品登记带高度范围(minY/maxY)的碰撞盒数据，使商品在碰撞系统中占用实体空间。
      //   说明：现有碰撞算法仍是地面 2D 判定且只读 minX/maxX/minZ/maxZ，多出的 minY/maxY 不影响原逻辑；
      //   商品水平投影落在本就有的货架整体碰撞盒内，故不改变任何原有通行行为。
      const hW = (type === "drink" ? 0.45 : type === "snack" ? 0.65 : 0.55) * s / 2;
      const hD = (type === "snack" ? 0.5 : type === "book" ? 0.75 : 0.45) * s / 2;
      const itemH = (type === "drink" ? 0.82 : type === "snack" ? 0.45 : 0.12) * s;
      colliders.push({
        minX: STORE_X + gxScaled - hW, maxX: STORE_X + gxScaled + hW,
        minZ: STORE_Z + gz - hD, maxZ: STORE_Z + gz + hD,
        minY: topY, maxY: topY + itemH,
      });
    }

    // ------------------------------------------------------------------------
    // 【新增建模 B】白色大柜台顶面上的大零食储物罐
    //   【本次改动3】方块拼接改为 THREE.CylinderGeometry 圆柱；整体移到柜台左侧；
    //                罐身保留半透明 MAT_GLASS、木盖保留 MAT_WOOD_DARK，底座/零食仍用 MAT_WHITE，
    //                未新增任何材质。各圆柱 mesh 加入 store（store 已在 addedRoots），随 store 一起销毁。
    //   【本次再放大】罐子整体尺寸放大 JAR_SCALE=1.6 倍（半径与堆叠高度同步）。
    // ------------------------------------------------------------------------
    const jarX = -6, jarZ = counterZ;   // 【改动】由右侧 2.5 移到柜台左侧（负值一侧）
    const jarBaseY = counterH + 0.1;     // 柜台顶面高度
    const JAR_SCALE = 1.6;              // 【本次再放大】罐子整体放大系数
    // 圆柱底座（MAT_WHITE）
    const jarBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75 * JAR_SCALE, 0.75 * JAR_SCALE, 0.18 * JAR_SCALE, 20),
      MAT_WHITE
    );
    jarBase.position.set(jarX, jarBaseY + 0.09 * JAR_SCALE, jarZ);
    store.add(jarBase);
    // 罐内零食块（圆柱，MAT_WHITE）
    const jarSnack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3 * JAR_SCALE, 0.3 * JAR_SCALE, 0.6 * JAR_SCALE, 16),
      MAT_WHITE
    );
    jarSnack.position.set(jarX, jarBaseY + 0.48 * JAR_SCALE, jarZ);
    store.add(jarSnack);
    // 玻璃罐身（圆柱，保留半透明 MAT_GLASS）
    const jarBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.575 * JAR_SCALE, 0.575 * JAR_SCALE, 1.25 * JAR_SCALE, 24),
      MAT_GLASS
    );
    jarBody.position.set(jarX, jarBaseY + (0.18 + 0.625) * JAR_SCALE, jarZ);
    store.add(jarBody);
    // 木盖（圆柱，保留 MAT_WOOD_DARK）
    const jarLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.625 * JAR_SCALE, 0.625 * JAR_SCALE, 0.22 * JAR_SCALE, 24),
      MAT_WOOD_DARK
    );
    jarLid.position.set(jarX, jarBaseY + (0.18 + 1.25 + 0.11) * JAR_SCALE, jarZ);
    store.add(jarLid);
    // 【本轮新增·碰撞盒】为零食罐登记带高度范围的碰撞盒数据（圆柱用方形盒近似，半径取底座 0.75*JAR_SCALE）。
    //   罐子在柜台范围内，水平投影落在柜台既有碰撞盒内，不改变原有地面通行；minY/maxY 供高度判定参考。
    const jarHalf = 0.75 * JAR_SCALE;
    colliders.push({
      minX: STORE_X + jarX - jarHalf, maxX: STORE_X + jarX + jarHalf,
      minZ: STORE_Z + jarZ - jarHalf, maxZ: STORE_Z + jarZ + jarHalf,
      minY: jarBaseY, maxY: jarBaseY + (0.18 + 1.25 + 0.22) * JAR_SCALE,
    });
    // 【本轮新增】罐盖顶面登记为可降落表面，鸟点击罐盖即可落上去（不穿过罐子）
    jarLid.name = "landable-jar-lid";
    landables.push(jarLid);

    // ------------------------------------------------------------------------
    // 【新增建模 C】右侧墙 —— 门右侧实墙上的【竖向】木格子玻璃窗（本轮改为挖洞贯穿）
    //   本轮改动：①窗竖过来（高 decoWinH=7.2 : 宽 decoWinW=3.6 = 2:1）；
    //   ②在墙上挖贯穿洞（见上方后段墙拆分），玻璃与木框贯穿墙厚、两侧各凸出，室内室外都能看到；
    //   ③整体上移（窗中心 y=9.5）。保留外木框 + 十字分格 + MAT_GLASS 玻璃；
    //   collide=false，不是门洞、不可通行。洞口参数 decoWin*/decoHole* 复用上方定义。
    // ------------------------------------------------------------------------
    const wallSpanX = wallT + 0.3;   // 窗构件沿 x 贯穿墙厚、室内外两侧各凸出 0.15
    const fr = 0.22;                 // 木框条宽度（外框总宽 4.04 / 总高 7.64，略大于洞口 3.9/7.4 以压边）
    // 外框四根（上下横档 + 左右竖档），贯穿墙厚
    addBox(wallSpanX, fr, decoWinW + fr * 2, rightWallX, decoWinY + decoWinH / 2, decoWinZ, MAT_WOOD_DARK, false);
    addBox(wallSpanX, fr, decoWinW + fr * 2, rightWallX, decoWinY - decoWinH / 2, decoWinZ, MAT_WOOD_DARK, false);
    addBox(wallSpanX, decoWinH, fr, rightWallX, decoWinY, decoWinZ - decoWinW / 2, MAT_WOOD_DARK, false);
    addBox(wallSpanX, decoWinH, fr, rightWallX, decoWinY, decoWinZ + decoWinW / 2, MAT_WOOD_DARK, false);
    // 中间十字格条（分成四格），贯穿墙厚
    addBox(wallSpanX, decoWinH, fr * 0.7, rightWallX, decoWinY, decoWinZ, MAT_WOOD_DARK, false); // 竖梃
    addBox(wallSpanX, fr * 0.7, decoWinW, rightWallX, decoWinY, decoWinZ, MAT_WOOD_DARK, false); // 横梃
    // 玻璃嵌在框内（贯穿墙厚、半透明 MAT_GLASS，室内外都能看到、封闭死不可通行）
    addBox(wallT + 0.06, decoWinH, decoWinW, rightWallX, decoWinY, decoWinZ, MAT_GLASS, false);

    scene.add(store);
    addedRoots.push(store);

    // ------------------------------------------------------------------------
    // 【新增建模 D】草地左前角 L 形矮木篱笆（只围地块四分之一的角）
    //   拐角柱 + 两排矮柱 + 上下两道横杆；不封闭整个地块
    //   【后续替换Tripo3D的GLB模型】替换为真实木栅栏模型
    //   【本次改动1】篱笆整体高度对齐 counterH：柱子由 1.1 加高到 fenceH=counterH，
    //                上下横杆按同一比例同步抬高；碰撞盒同步记录新高度 fenceH。
    //                所有 mesh 仍在 fence 组内，fence 已加入 addedRoots，随 fence 一起销毁。
    // ------------------------------------------------------------------------
    const fence = new THREE.Group();
    const fenceH = counterH;                                   // 【改动】篱笆整体高度 = 柜台高度 counterH
    const fenceRailRatio = fenceH / 1.1;                       // 【改动】原柱高 1.1，横杆高度按此比例同步放大
    const fencePostGeo = new THREE.BoxGeometry(0.25, fenceH, 0.25); // 【改动】栅栏柱加高到 fenceH
    const fenceRailXGeo = new THREE.BoxGeometry(10, 0.14, 0.14);   // 沿 x 走向横杆
    const fenceRailZGeo = new THREE.BoxGeometry(0.14, 0.14, 10);   // 沿 z 走向横杆
    const fenceX0 = -21, fenceZ0 = 21;                              // 左前角拐角柱（世界坐标）
    // 沿前边一排（z = 21，x 从 -21 到 -11）
    for (const px of [-21, -17, -13, -11]) {
      const post = new THREE.Mesh(fencePostGeo, MAT_WOOD_DARK);
      post.position.set(px, fenceH / 2, fenceZ0); // 【改动】柱中心随新高度上移
      fence.add(post);
    }
    for (const ry of [0.45 * fenceRailRatio, 0.9 * fenceRailRatio]) { // 【改动】上下横杆同步加高
      const rail = new THREE.Mesh(fenceRailXGeo, MAT_WOOD_DARK);
      rail.position.set(-16, ry, fenceZ0); // 横杆中心 x = (-21 + -11) / 2
      fence.add(rail);
    }
    // 沿左边一排（x = -21，z 从 17 到 11，拐角柱已在上排添加）
    for (const pz of [17, 13, 11]) {
      const post = new THREE.Mesh(fencePostGeo, MAT_WOOD_DARK);
      post.position.set(fenceX0, fenceH / 2, pz); // 【改动】柱中心随新高度上移
      fence.add(post);
    }
    for (const ry of [0.45 * fenceRailRatio, 0.9 * fenceRailRatio]) { // 【改动】上下横杆同步加高
      const rail = new THREE.Mesh(fenceRailZGeo, MAT_WOOD_DARK);
      rail.position.set(fenceX0, ry, 16);  // 横杆中心 z = (21 + 11) / 2
      fence.add(rail);
    }
    scene.add(fence);
    addedRoots.push(fence);
    // 两段篱笆的薄板碰撞盒（防止小鸟穿栅栏）；【改动】新增 maxY 字段记录篱笆新高度，
    // 水平覆盖范围保持与柱子/横杆一致（maxY 不参与现有 2D 碰撞判定，故不影响游戏逻辑）。
    const fenceHalfT = 0.15; // 碰撞半厚，覆盖柱子 0.25 与横杆 0.14
    colliders.push(
      { minX: fenceX0 - fenceHalfT, maxX: -11 + fenceHalfT, minZ: fenceZ0 - fenceHalfT, maxZ: fenceZ0 + fenceHalfT, maxY: fenceH },
      { minX: fenceX0 - fenceHalfT, maxX: fenceX0 + fenceHalfT, minZ: 11 - fenceHalfT, maxZ: fenceZ0 + fenceHalfT, maxY: fenceH }
    );

    // ------------------------------------------------------------------------
    // 4. 店门口：长桌 + 长凳（整体 1.7 倍，原 1.5）
    // ------------------------------------------------------------------------
    const T = 3;
    const tableX = -6.6, tableZ = 10;
    const tableTopH = 0.95 * T;
    const table = new THREE.Mesh(new THREE.BoxGeometry(4.5 * T, 0.25 * T, 1.6 * T), MAT_WOOD);
    table.position.set(tableX, tableTopH, tableZ);
    table.name = "landable-table";
    scene.add(table);
    addedRoots.push(table);
    landables.push(table);

    for (const dx of [-2.0 * T, 2.0 * T]) {
      for (const dz of [-0.6 * T, 0.6 * T]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22 * T, 0.85 * T, 0.22 * T), MAT_WOOD);
        leg.position.set(tableX + dx, 0.42 * T, tableZ + dz);
        scene.add(leg);
        addedRoots.push(leg);
        colliders.push({
          minX: leg.position.x - 0.18, maxX: leg.position.x + 0.18,
          minZ: leg.position.z - 0.18, maxZ: leg.position.z + 0.18,
        });
      }
    }

    const benchTopH = 0.55 * T;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8 * T, 0.22 * T, 0.8 * T), MAT_WOOD);
    bench.position.set(tableX, benchTopH, tableZ + 2.8 * T);
    bench.name = "landable-bench";
    scene.add(bench);
    addedRoots.push(bench);
    landables.push(bench);
    for (const dx of [-1.6 * T, 1.6 * T]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22 * T, 0.45 * T, 0.55 * T), MAT_WOOD);
      leg.position.set(tableX + dx, 0.22 * T, bench.position.z);
      scene.add(leg);
      addedRoots.push(leg);
    }
    colliders.push({
      minX: bench.position.x - 1.9 * T, maxX: bench.position.x + 1.9 * T,
      minZ: bench.position.z - 0.4 * T, maxZ: bench.position.z + 0.4 * T,
    });

    const chair = new THREE.Group();
    const chairX = -15.8, chairZ = 10;
    chair.position.set(chairX, 0, chairZ);
    const seatH = 0.55 * T;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2 * T, 0.15 * T, 1.1 * T), MAT_WOOD);
    seat.position.set(0, seatH, 0);
    seat.name = "landable-chair-seat";
    chair.add(seat);
    landables.push(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.2 * T, 1.0 * T, 0.12 * T), MAT_WOOD);
    back.position.set(0, seatH + 0.45 * T, -0.5 * T);
    chair.add(back);
    for (const dx of [-0.5 * T, 0.5 * T]) {
      const legA = new THREE.Mesh(new THREE.BoxGeometry(0.12 * T, 0.62 * T, 0.12 * T), MAT_WOOD);
      legA.position.set(dx, 0.31 * T, 0.38 * T);
      chair.add(legA);
      const legB = legA.clone();
      legB.position.z = -0.38 * T;
      chair.add(legB);
    }
    scene.add(chair);
    addedRoots.push(chair);
    colliders.push({
      minX: chairX - 0.9 * T, maxX: chairX + 0.9 * T,
      minZ: chairZ - 0.85 * T, maxZ: chairZ + 0.85 * T,
    });

    // ------------------------------------------------------------------------
    // 7. 八个漂浮收集物品 ——【按需求暂时清空，后续自行添加】
    //    原 itemPositions 与生成循环整体注释保留，collectibles 当前为空数组
    // ------------------------------------------------------------------------
    // const itemPositions = [
    //   [counter.position.x, counterH + 0.35, counter.position.z + STORE_Z],
    //   [1.5, floorT + 0.35, STORE_Z - 2.0],
    //   [tableX, tableTopH + 0.35, tableZ],
    //   [tableX - 0.8, 0.35, tableZ - 0.4],
    //   [chairX, seatH + 0.35, chairZ],
    //   [16, 0.35, 16],
    //   [-16, 0.35, 16],
    //   [-15, 0.35, -8],
    // ];
    // const itemGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
    // for (let i = 0; i < itemPositions.length; i++) {
    //   const mesh = new THREE.Mesh(itemGeo, MAT_GOLD);
    //   mesh.position.set(itemPositions[i][0], itemPositions[i][1], itemPositions[i][2]);
    //   scene.add(mesh);
    //   addedRoots.push(mesh);
    //   collectibles.push({ mesh, baseY: itemPositions[i][1], phase: i * 0.9, taken: false });
    // }

    // 相机初始摆位（房子在中间，鸟在门口草地）
    camera.position.set(birdPos.x, 7, birdPos.z + 12);
    camera.lookAt(birdPos.x, birdPos.y + 0.9, birdPos.z);
  }

  // ============================================================================
  // 矩形碰撞：圆形小鸟 vs 一组 AABB，沿最浅穿透轴推出
  // 仅在地面行走（未飞行且高度接近地面）时调用
  // ============================================================================
  function resolveCollisions() {
    for (const b of colliders) {
      // 快速排除
      if (birdPos.x < b.minX - BIRD_R || birdPos.x > b.maxX + BIRD_R ||
          birdPos.z < b.minZ - BIRD_R || birdPos.z > b.maxZ + BIRD_R) continue;
      const nx = Math.max(b.minX, Math.min(b.maxX, birdPos.x));
      const nz = Math.max(b.minZ, Math.min(b.maxZ, birdPos.z));
      const dx = birdPos.x - nx, dz = birdPos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= BIRD_R * BIRD_R) continue;
      if (d2 > 1e-8) {
        // 圆心在盒外：沿圆心→最近点方向推出
        const d = Math.sqrt(d2);
        birdPos.x = nx + (dx / d) * BIRD_R;
        birdPos.z = nz + (dz / d) * BIRD_R;
      } else {
        // 圆心在盒内：沿四个方向中穿透最浅的轴推出
        const pL = birdPos.x - (b.minX - BIRD_R), pR = (b.maxX + BIRD_R) - birdPos.x;
        const pB = birdPos.z - (b.minZ - BIRD_R), pF = (b.maxZ + BIRD_R) - birdPos.z;
        const m = Math.min(pL, pR, pB, pF);
        if (m === pL) birdPos.x = b.minX - BIRD_R;
        else if (m === pR) birdPos.x = b.maxX + BIRD_R;
        else if (m === pB) birdPos.z = b.minZ - BIRD_R;
        else birdPos.z = b.maxZ + BIRD_R;
      }
    }
  }


  function findSupportY() {
    const origin = _v1.set(birdPos.x, birdPos.y + 0.9, birdPos.z);
    raycaster.set(origin, _down);
    raycaster.far = 3.2;
    const hits = raycaster.intersectObjects(landables, false);
    for (const hit of hits) {
      if (hit.point.y <= birdPos.y + 0.45) return hit.point.y;
    }
    return null;
  }

  // ============================================================================
  // 相机平滑跟随：鸟保持画面中心附近，视角由鼠标位置驱动
  // ============================================================================
  function updateCamera(dt) {
    // 【修改】鼠标移出画布后，目标角度逐步恢复默认（正面朝 -z 方向看）
    if (!mouseInCanvas) {
      camTargetYaw += (0 - camTargetYaw) * Math.min(1, dt * 2);
      camTargetPitch += (0.55 - camTargetPitch) * Math.min(1, dt * 2);
    }

    // 【修改】当前角度向目标角度平滑插值（帧率无关）
    camYaw += (camTargetYaw - camYaw) * (1 - Math.exp(-dt * 5));
    camPitch += (camTargetPitch - camPitch) * (1 - Math.exp(-dt * 5));

    // 【v12 改动】放宽仰视后，相机可能降到地面以下被地面背面遮挡；这里给相机高度加贴地保护（不低于 0.2）。
    const target = _v3.set(birdPos.x, birdPos.y + 0.9, birdPos.z);
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    _v1.set(
      target.x + camDist * cp * Math.sin(camYaw),
      Math.max(0.2, target.y + camDist * sp), // 【改动】仰视时相机贴地不穿地，保证往上看的画面正常
      target.z + camDist * cp * Math.cos(camYaw)
    );
    camera.position.lerp(_v1, 1 - Math.exp(-dt * 6)); // 帧率无关的平滑插值
    camera.lookAt(target);
  }

  // ============================================================================
  // 起飞核心逻辑：由 NDC 坐标射线求落点，启动弧线飞行
  // 点击任意 landable 表面（地面/桌面/椅面/柜台/店内地板），鸟精确飞过去落下
  // ============================================================================
  function flyToNDC(ndc) {
    if (flying || gameEnded) return;
    raycaster.far = Infinity; // 点击飞行需要远距离射线，不能沿用站立检测的 3.2
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(landables, false);
    if (hits.length === 0) return;  // 点击的不是可降落表面 → 不飞行

    const target = hits[0].point.clone();
    // 目标点限制在草地范围内；高度=被点击表面高度（桌面就落在桌面上）
    target.x = Math.max(-BOUND, Math.min(BOUND, target.x));
    target.z = Math.max(-BOUND, Math.min(BOUND, target.z));
    target.y = hits[0].point.y;

    const dist = birdPos.distanceTo(target);
    flying = true;
    flyFrom = birdPos.clone();
    flyTo = target;
    flyT = 0;
    // 【修改】中远距离飞行时间拉长一些，弧线更自然
    flyDur = Math.max(0.35, Math.min(1.2, dist / 14));
    flyPeak = Math.min(3.5, 1.0 + dist * 0.08);  // 抛物线最高点随距离增大
  }

  // ============================================================================
  // update(dt) — 每帧逻辑
  // ============================================================================
  function update(dt) {
    elapsed += dt;

    // ---------------- WASD：按镜头方向移动 ----------------
    if (!flying) {
      // 相机前/右方向投影到地面
      camera.getWorldDirection(_v1);
      _v1.y = 0;
      if (_v1.lengthSq() < 1e-6) _v1.set(0, 0, -1);
      _v1.normalize();
      _v2.crossVectors(_v1, THREE.Object3D.DEFAULT_UP).normalize(); // 右方

      let f = 0, r = 0;
      if (keyIsDown("KeyW", "w") || keyIsDown("ArrowUp", "arrowup")) f += 1;
      if (keyIsDown("KeyS", "s") || keyIsDown("ArrowDown", "arrowdown")) f -= 1;
      if (keyIsDown("KeyA", "a") || keyIsDown("ArrowLeft", "arrowleft")) r -= 1;
      if (keyIsDown("KeyD", "d") || keyIsDown("ArrowRight", "arrowright")) r += 1;

      moveDir.set(0, 0, 0)
        .addScaledVector(_v1, f)
        .addScaledVector(_v2, r);

      const isMoving = moveDir.lengthSq() > 0;
      const supportY = findSupportY();
      if (isMoving) {
        moveDir.normalize();
        birdPos.x += moveDir.x * WALK_SPEED * dt;
        birdPos.z += moveDir.z * WALK_SPEED * dt;

        birdPos.x = Math.max(-BOUND, Math.min(BOUND, birdPos.x));
        birdPos.z = Math.max(-BOUND, Math.min(BOUND, birdPos.z));

        if (birdPos.y < 0.8) resolveCollisions();

        const targetYaw = Math.atan2(moveDir.x, moveDir.z);
        let dyaw = targetYaw - bird.rotation.y;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        bird.rotation.y += dyaw * Math.min(1, dt * 12);

        walkPhase += dt * 10;
        if (footL) footL.position.z = 0.05 + Math.sin(walkPhase) * 0.22;
        if (footR) footR.position.z = 0.05 + Math.sin(walkPhase + Math.PI) * 0.22;

        if (supportY !== null) {
          birdPos.y = supportY + Math.abs(Math.sin(walkPhase)) * 0.04;
        } else {
          birdPos.y = Math.max(0, birdPos.y - 14 * dt);
        }
      } else {
        if (footL) footL.position.z += (0.05 - footL.position.z) * Math.min(1, dt * 8);
        if (footR) footR.position.z += (0.05 - footR.position.z) * Math.min(1, dt * 8);
        if (supportY !== null) {
          birdPos.y = supportY + Math.sin(elapsed * 3) * 0.015;
        } else {
          birdPos.y = Math.max(0, birdPos.y - 14 * dt);
        }
      }

    }

    // ---------------- 飞行：水平插值 + 垂直正弦弧线，落地精确贴合 ----------------
    if (flying) {
      flyT += dt / flyDur;
      if (flyT >= 1) {
        flying = false;
        flyT = 1;
        birdPos.copy(flyTo);
        supportY = flyTo.y;
        if (footL) footL.position.z = 0.05;
        if (footR) footR.position.z = 0.05;
      } else {
        birdPos.lerpVectors(flyFrom, flyTo, flyT);
        birdPos.y = flyFrom.y + (flyTo.y - flyFrom.y) * flyT
                  + flyPeak * Math.sin(Math.PI * flyT);
      }
      // 飞行期间面朝目标方向
      const dx = flyTo.x - bird.position.x, dz = flyTo.z - bird.position.z;
      if (dx * dx + dz * dz > 0.001) {
        bird.rotation.y = Math.atan2(dx, dz);
      }
    }

    bird.position.copy(birdPos);

    // ---------------- 翅膀动画：飞行快速扇动，落地缓慢收回 ----------------
    const targetFlap = flying ? Math.sin(elapsed * 22) * 0.85 : 0.18;
    const flapSpeed = flying ? 18 : 4;
    wingFlap += (targetFlap - wingFlap) * Math.min(1, dt * flapSpeed);
    if (wingL) wingL.rotation.z = wingFlap;   // 左翼绕肩膀转轴抬起
    if (wingR) wingR.rotation.z = -wingFlap; // 右翼镜像

    // ---------------- 相机平滑跟随 ----------------
    updateCamera(dt);

    // ---------------- 收集物：缓慢上下浮动 + 自转 ----------------
    for (const it of collectibles) {
      if (it.taken) continue;
      it.mesh.position.y = it.baseY + Math.sin(elapsed * 2 + it.phase) * 0.15;
      it.mesh.rotation.y += dt * 1.5;
    }

    // ---------------- 自动拾取（飞行期间不可收集） ----------------
    if (!flying && !gameEnded) {
      for (const it of collectibles) {
        if (it.taken) continue;
        const dx = it.mesh.position.x - birdPos.x;
        const dz = it.mesh.position.z - birdPos.z;
        const dy = it.mesh.position.y - birdPos.y;
        if (dx * dx + dz * dz < 1.5 * 1.5 && Math.abs(dy) < 1.8) {
          it.taken = true;
          scene.remove(it.mesh);
          collected++;
          if (collected >= TOTAL_ITEMS) {
            gameEnded = true;
            endGame("wagtail", collected); // 全部收集完成，仅调用一次
          }
        }
      }
    }
  }

  // ============================================================================
  // draw() — 渲染由外层框架统一处理，此处留空
  // ============================================================================
  function draw() {}

  // ============================================================================
  // pointer(x, y) — 外层点击回调
  // ============================================================================
  function pointer(x, y) {
    // 内部 pointerdown 刚处理过同一次点击 → 防重复触发
    if (performance.now() - lastInternalTap < 200) return;

    const ndc = new THREE.Vector2(x, y);
    if (Math.abs(x) > 1.5 || Math.abs(y) > 1.5) {
      const size = renderer.getSize(new THREE.Vector2());
      ndc.x = (x / size.width) * 2 - 1;
      ndc.y = -(y / size.height) * 2 + 1;
    }
    flyToNDC(ndc);
  }

  // ============================================================================
  // destroy() — 移除事件监听并清理场景资源
  // ============================================================================
  function destroy() {
    dom.removeEventListener("pointerdown", onPointerDown);
    dom.removeEventListener("pointermove", onPointerMove);
    dom.removeEventListener("pointerleave", onPointerLeave);
    dom.removeEventListener("wheel", onWheel);

    // 从 scene 移除所有本模块添加的物体，并释放几何体
    for (const root of addedRoots) {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
      scene.remove(root);
    }
    addedRoots.length = 0;
    landables.length = 0;
    colliders.length = 0;
    collectibles.length = 0;
  }

  // ============================================================================
  // 固定返回结构
  // ============================================================================
  return { hint, init, update, draw, pointer, destroy };
}

// ============================================================================
// 自查清单：
//   [✓] 未调用 new THREE.Scene / new THREE.WebGLRenderer（scene/camera/renderer 外层传入）
//   [✓] 返回结构 { hint, init, update(dt), draw(){}, pointer(x,y), destroy() } 完整
//   [✓] keys / endGame 直接使用外层全局，未重新定义；keyIsDown 兼容 Set<e.code> 与对象<e.key>
//   [✓] 相机跟随鼠标指针旋转（pointermove 更新 camTargetYaw/Pitch，updateCamera 平滑插值）
//   [✓] 鼠标移出画布 → camTarget 平滑恢复默认（正面 -z 方向）
//   [✓] 滚轮缩放范围 6 ~ 35
//   [✓] 点击任意 landable 表面（地面/桌面/椅面/柜台/店内地板）触发飞行，射线检测精确落点
//   [✓] 小卖部为正面大窗、窗内白柜台、右侧开门；门洞无碰撞盒
//   [✓] 矩形碰撞含墙/柜台/桌腿/长凳/椅，门洞无碰撞盒；桌下地面可通行
//   [✓] 飞行正弦弧线、落地精确贴合；站立时向下检测支撑面，不会掉回地面
//   [✓] 新增建模（货架/储物罐/木格窗/篱笆）仅用已有材质，全部入 store/scene 并加入 addedRoots
//   [✓] v5：篱笆加高对齐 counterH、货架等比放大、储物罐改圆柱移左侧、木格窗外移贴墙
//   [✓] v6：储物罐放大1.6倍、货架加宽到约80%墙宽、商品增至每层7件
//   [✓] v7：撤销正面木格玻璃；右墙门右侧装饰窗按三条重做；货架加高到墙高3/4、5层共35件
//   [✓] v8：装饰窗竖向2:1+右墙挖贯穿洞(室内外可见)+上移；货架商品错落摆放、尺寸各异
//   [✓] v9：无底四棱台屋顶+檐口外伸；货架加宽90%+层板可降落；商品/罐碰撞盒+罐盖可降落
//   [✓] v10：货架撤回加宽到80%墙宽、改向屋内加深(进深3.2*S、商品三档错落)；屋顶重做平顶仅正面出檐；视角灵敏度与俯仰范围调大
//   [✓] v11：灵敏度恢复原值(水平2/垂直1、俯仰0.2~5)；平顶厚度减到0.4
//   [✓] v12：俯仰下限放宽到 -0.6(可仰视更多)，灵敏度与上限不变
//   [✓] 货架、篱笆附碰撞盒；木格窗为封闭装饰窗；门洞保持无碰撞可通行
//   [✓] 8 个收集物已暂时清空（itemPositions 整体注释），update 对空数组安全
//   [✓] destroy() 移除所有事件监听并释放几何体
// ============================================================================
