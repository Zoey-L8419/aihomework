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
// v16 本轮调整（仅新增贴图加载 + 替换材质，逻辑/几何体/坐标/碰撞/landables/addedRoots 全部不动）：
//   - 新增 4 张本地像素贴图 TextureLoader 加载；Nearest 过滤+关 mipmap+RepeatWrapping 硬像素平铺
//   - 按每个物体主面真实尺寸计算 repeat（统一 TILE_UNIT=6 基准），大物体多铺、小构件少铺，格子大小统一不拉伸
//   - 草地→grass、屋顶→roof、墙体→wall、木构件(窗框/门框/门板/货架/篱笆/桌椅)→wood，均 MeshToonMaterial
//   - 柜台/零食罐/书本饮料等小件维持原纯色材质；玻璃沿用 MAT_GLASS(Lambert 半透)
// v17 本轮调整（仅材质贴图替换，其余全部不动）：
//   - 新增 wood2_pixel.png 贴图(TEX_WOOD2/wood2Mat)，仅用于：门(门框+门板)、柜子(后墙货架)、柜台(柜体+台面)
//   - 其余木构件(窗框/篱笆/桌椅/装饰窗框)仍用 wood_pixel，小件/玻璃/几何/碰撞/landables/逻辑均不变
// v18 本轮调整（仅材质贴图处理，几何/坐标/碰撞/landables/逻辑全不动）：
//   - 木纹(wood/wood2)注入片元 UV：每个平铺周期内裁掉右侧约6%深色边，消除拼接硬缝；平铺次数/格子大小不变
//   - 新增 floor_pixel.png 贴图，店内地板改用 floor 平铺材质
//   - 屋顶改为材质数组：仅顶面(+y)贴稻草图，底面与四侧面用纯色 MAT_ROOF 不贴图
// v19 本轮调整（仅材质，几何/坐标/碰撞/landables/addedRoots/逻辑全不动）：
//   - 新增 wood3_pixel.png 贴图(TEX_WOOD3/wood3Mat)，柜子(后墙货架)+柜台(柜体/台面)改用 wood3；门仍用 wood2
//   - wood3 同样带右缘6%深色边裁切，保持木纹拼接无硬缝
//   - 货架小件与零食罐改星露谷风纯代码像素材质(pixelPropMat，无贴图/无外部图片)：
//       饮料=橙汽水竖纹+金盖、零食盒=番茄红格纹、书本=深蓝封面格纹；
//       零食罐底座=暖木竖纹、糖果=点阵、罐盖=暖红格纹，玻璃罐身保留 MAT_GLASS 半透明
// v20 本轮调整（仅材质，几何/坐标/碰撞/landables/addedRoots/逻辑全不动）：
//   - 零食罐盖改用 wood3 贴图；wood3 所有贴处（柜子/柜台/罐盖）统一底部裁 10%（wood/wood2 仍右侧裁 6%）
//   - 货架 3 个饮料瓶(gi 8/21/32)保留透明玻璃瓶身并换蓝色盖，其余橙瓶金盖
//   - 3 个正方体零食盒(gi 4/17/30)换成绿色；所有零食盒花纹改不规律噪声
//   - 全部像素花纹 cell 缩小约一半，格子更细密
// v21 本轮调整（仅新增建模 + 一处材质引用，旧几何/坐标/碰撞/原landables/材质配置/逻辑全不动）：
//   - 围栏整套（柱+横杆）材质由 wood_pixel 改用 wood3Mat（底部裁10%深边），仅换材质引用
//   - 核对：全部 35 件货架商品与零食罐早已登记带高度范围的碰撞盒，本轮不重复添加
//   - 新增两处纯视觉装饰植物（小 Box 堆叠 + MeshToonMaterial 纯色像素平涂，不新增碰撞盒）：
//       ① 篱笆 L 形柱/横杆表面缠绕深绿藤蔓 + 浅绿小叶片，依附表面错落分布；
//       ② 地块左后角（篱笆对角）L 型荷花丛：中绿荷叶/暗绿荷梗/淡粉花瓣，高矮错落；
//       两处植物 Group 均加入 addedRoots（destroy 可释放），并选两片最大荷叶登记为新增 landables，小鸟可穿过植物
// v22 本轮调整（仅重做 v21 新增的两处植物，其余旧代码/贴图/碰撞/landables/逻辑全不动）：
//   - 藤蔓改为一条深绿主茎连续螺旋缠绕篱笆杆/柱，随机选段生成、覆盖度约60%，其余段留空不缠满；主茎上点缀浅绿叶片
//   - 荷花丛整体放大：高株梗达 6.5~9（≈房子 H/2=9），中株/贴地矮株错落；荷叶半径放大 1.9~3.0
//   - 荷叶精细建模：圆形盾状基板+波浪边缘+10条放射主脉与分叉支脉+中心叶柄点（亮绿叶脉）
//   - 荷花精细建模：外层8大尖瓣(深粉尖)+内层6小瓣(浅粉)+莲蓬(黄绿)+莲子(深绿)
// v23 本轮调整（仅荷叶/荷花建模 + 正面大窗加 wood2 外框；其余旧代码/贴图/碰撞/landables/逻辑全不动）：
//   - 荷叶改为薄的大圆盘(CylinderGeometry 厚0.12)+盘面小像素放射纹路，带微微倾斜弧度；一叶一梗、分散铺满左后角约1/3区域、沿角两边延伸、错落分布
//   - 每片荷叶都登记为 landable（都可停）；荷梗高度区间保持 v22 不变
//   - 荷花只留 4 朵，每朵花瓣加密(外10/内8)
//   - 正面大窗四周外墙面加一圈 wood2 木框把大窗框住（纯装饰不挖洞、无碰撞）
// v24 本轮调整（仅荷叶布局 + 大窗外框加粗；其余旧代码/贴图/碰撞/landables/逻辑全不动）：
//   - 荷叶在左后角 3×3 基础上，沿左边往前(+z)补 5 片、沿后边往右(+x)补 6 片（共 20 片），全部夹紧保证不进房/不越草地/不碰左前角篱笆；新增点同套高度/圆盘/landable 逻辑，只长叶不开花
//   - 正面大窗 wood2 外框条宽 0.32→0.96（加粗 3 倍），框条只向外扩不遮窗洞，仍为纯装饰无碰撞
// v25 本轮调整（仅窗框材质 + 荷叶错落 + 门把手建模；其余旧代码/贴图/碰撞/landables/逻辑全不动）：
//   - 正面大窗粗外框由 wood2 改 wood3 贴图
//   - 左侧一排荷叶横向错开、高度显式高/矮交替，打散原三片同高平行的问题（其余荷叶逻辑不变）
//   - 门板自由端中上位置新增深黄色圆钮门把手，门内门外各一组、作为 doorPanel 子对象随门旋转；无碰撞、不新增 landables
// v26 本轮调整（仅把手放大 + 顶灯/开关建模；其余旧代码/贴图/碰撞/landables/逻辑全不动）：
//   - 门把手两端各加一颗半径 0.27 圆球(与鸟头同大)，随门旋转
//   - 屋内顶部正中央加正方形薄灯(深色边框+暖白发光面，name="ceiling-light")，仅建模不接光源，供后期挂 PointLight
//   - 左墙内壁靠柜台处加灯光开关(name="light-switch")，仅建模，供后期绑定开关灯；两件均 collide=false 不新增碰撞盒
// v27 本轮调整（仅内置白鹡鸰建模精细化；碰撞/游戏逻辑/走路扇翅动画变量语义均不变）：
//   - 参照白鹡鸰各角度实拍按普通亚种重做配色：黑顶白颊白喉、灰背、黑翅白翼斑白羽缘、黑尾夹白羽、细尖黑喙
//   - 腿由短方块改为细长黑腿+脚掌+脚趾；整体尺寸维持原尺度(体半径0.42/头y0.86/尾端≈-0.84/脚底≈0)
//   - 头=headPivot、尾=tailPivot 独立 Pivot 可单独驱动；翅/脚保留 rotation.z 与 position.z 动画语义
// v28 本轮调整（仅白鹡鸰细部与飞行尾巴动画；碰撞/逻辑/尺寸不变）：
//   - 删除眼睛上的眼先黑纹突起，只保留黑眼
//   - 翅膀转轴移到"靠近头部的内侧上顶角"（Group 原点+几何反向偏移，翅膀世界位置不变）
//   - 腿改为两截：上段竖直 + 下段自膝关节朝尾巴(-z)折下到脚踝，脚掌落地；保留走路摆动基准
//   - 飞行时 5 根尾羽随 tailSpread 平滑扇形展开呈三角形，落地收拢；新增 tailFeathers/tailSpread（外部鸟时为空安全）
// v29 本轮调整（尾巴展开方向 + 腿脚结构 + 翅膀转轴；碰撞/逻辑/尺寸不变）：
//   - 修正尾巴展开方向：尾尖向外张开（rotation.y 取 -i），落地初始也向外微张
//   - 腿恢复一整根竖腿，在其与脚之间额外接一截朝尾巴(-z)折下的黑柱，再接脚掌脚趾
//   - 翅膀转轴由"贯穿前缘的线"改为"靠近头部的肩点那一点"：Group 原点置于肩点、翅膀作子物体绕该点画弧
// v30 本轮调整（胸口斑纹 + 腿等长折角 + 翅膀穿模 + 静止/走路动画；碰撞/游戏逻辑/旧几何尺寸不变）：
//   - 胸口加黑色月牙形斑纹(类似领巾)：ShapeGeometry 构造两端收窄的 U 形弧带，纯装饰无碰撞
//   - 腿两截改为等长(竖直段=后折段=0.24)，折角仍朝尾巴(-z)，脚底高度不变
//   - 翅膀放下穿模修复：翅膀沿 x 外移贴身 + 交换左右 rotation.z 符号，使静止角把翼下缘带向外侧
//   - 静止 idle(仅落地静止、飞行/走路不改)：尾巴每5s一次4次不均匀频率上翘；头部每8s一次2~3次小幅左右转；
//     二者首次错开(尾5s/头6.5s)，游戏开始5s内保持静止无动画
//   - 走路：walkPhase 频率 10→16(双脚加快)，头部以相同 walkPhase 频率前后小幅移动
// v31 本轮调整（胸口色块 + 腿上端/折角 + 翅膀贴身外倾 + 转头自然化；碰撞/游戏逻辑/飞行扇动不变）：
//   - 胸口改为参考正面实拍的实心黑色胸带：压扁椭球贴躯干前表面，替换原细 U 形月牙弧带
//   - 腿上截上端移到紧接躯干外侧(x±0.29)，折角明确放在竖直上截与后折下截之间(等长0.22)，脚底高度不变
//   - 翅膀轴留原处、本体贴回肩点下(x偏移0.13→0.02)，改为静止外倾角0.18→0.34让翼下缘外张不穿模；飞行扇动原样
//   - 转头 idle：结合白鹡鸰警觉张望行为，幅度0.22→0.42、2.5→2次、一轮2.4→3.0s，tanh塑形在转向极值处停顿
// v32 本轮调整（胸口改贴图 + 腿部撤回重做 + 转头90°交替；碰撞/游戏逻辑/飞行/走路基准不变）：
//   - 胸口不再建模：删除凸出椭球，改为躯干球贴 CanvasTexture 小像素黑色胸带(白底+正面小片黑像素)
//   - 腿部撤回重做(参考实拍)：腿回归腹下(x±0.12)，更细(半径~0.014)、更长的两截等长斜腿，关节朝前→折角朝尾巴，细长脚趾
//   - 头部 idle：每次只转一下(±90°)、停顿后转回，左右交替(idleHeadDir)，一轮2.2s
// v33 修正腿部装反：膝关节改向尾巴侧(-z)凸出、下截向前下方回到脚踝，脚趾朝前(+z)、两侧趾外张
// v34 本轮调整（屋顶降落 + 鸟巢 + 飞行体积碰撞 + 门洞可走出）：
//   - 屋顶登记为可降落平台(name="landable-roof")；点击屋顶落点对齐屋顶顶面；屋顶整体也登记实体碰撞盒
//   - 屋顶右后方新增鸟巢：细长圆柱树枝不均匀围成碗状(wood3 贴图)，随 store 销毁/投影
//   - 全部碰撞盒补高度范围(minY/maxY)；地面行走按身高过滤 → 门楣不再挡路，可直接从右侧门洞走出/走入
//   - 飞行改为体积碰撞(小方盒 vs 3D AABB)：撞墙/屋顶/货架/篱笆即停止并坠落；货架整体盒仅行走用(noFly)，飞行用真实板件盒
//   - 飞行轨迹改为先垂直升空再水平飞+平滑落点，并从顶面滑行出边缘，保证屋顶等顶面能正常起降
// v35 本轮调整（仅新增收集物品系统，原有小鸟/场景/灯光/碰撞/landables/降落逻辑全部保留不动）：
//   - 8 件收集物（鸟蛋/树枝/种子/硬币/虫子/糖/冰淇淋/发光正方体）+ 2 处地面×挖掘标记：
//     全部落地靠近才显示 #tip 提示，按 E 交互；发光 MeshStandardMaterial + 独立相位正弦浮动；
//     地面×标记半透明持续 0.6~1.3 缩放闪烁；全部 visible 控制显隐；状态用独立布尔变量并导出
//   - 发光正方体位置=柜子第三层中间绿色商品上方；仅顶灯关闭(页面 ceilingLightOn=false)且未通关时显示
//   - 饼干/糖/冰淇淋等交互严格按 树枝→鸟巢→鸟蛋→冰淇淋 与 种子/硬币→虫子 的时序条件判定
//   - 通关(gameWin=true)后所有收集/挖掘/组装交互锁定，#tip 只显示“游戏完成！”
// v36 本轮调整（按新流程重排收集链 + 游戏结束画面；其余旧逻辑保留不动）：
//   - 种子模型缩小；虫子改为蝗虫(节肢动物：分节腹/胸/头/触角/折翅/跳跃后腿/前中足)；×标记改半透明灰色
//   - 鸟蛋可直接按 E 收集；鸟巢流程：无树枝“好像还差什么东西”→ 有树枝“按 E 组装鸟巢”→ 有蛋且已组装“按 E 把蛋物归原主”→ 冰淇淋出现
//   - 硬币位点：挖硬币→拾取硬币→未收种子“好像可以埋点什么东西”(无键)/已收种子“要不要把种子埋下去，按 E 埋下种子”→ 埋下满5秒蝗虫出现→按E吃掉
//   - 跳上柜台提示“有个罐子”(无互动键)；糖物品移除；关灯后发光方块出现，收集即通关
//   - run-wagtail.html 新增游戏结束画面与「重新开始」按钮（点击刷新页面完整重置）
// v37 本轮调整（模型/材质微调 + 恢复糖 + 结束页进度条）：
//   - 蝗虫整体缩小(scale 0.58)并改棕色系；硬币改为多层金属质感（外圈亮金、内凹暗金、浮雕徽记、高光边缘）
//   - 冰淇淋整体放大(scale 1.5)并抬高锚点；恢复「糖」物品：柜台右侧上方，靠近提示“按 E 拾取糖”
//   - 结束画面新增进度条：显示“你一共收集到了 X / 8 个物品”（由 game.collectedCount / game.totalItems 提供）
// v38 本轮修复（只改行走碰撞，其余小鸟/场景/飞行/收集逻辑全部不动）：
//   - 走路时站在货架层板等高处不再跳过碰撞判定：按脚底~头顶高度范围对所有碰撞盒做判定（0.03 容差避免把脚下平台当障碍），
//     货架整体盒标记 walkFloorOnly 仅地面生效，层板高度用背板/侧板/高位商品真实盒阻挡 → 不会再从背板穿出屋外
// v39 本轮清理（灯开关迁移 + 旧拾取代码删除 + 状态复位）：
//   - run-wagtail.html 删除顶灯 window keydown 监听；JS 模块 onCollectKeyDown 中 activeAction==="" && showLightSwitchHint 时切换顶灯
//   - update 中整块删除旧 collectibles 浮动/距离自动拾取代码；删除 collectibles/collected/gameEnded 变量，gameEnded 全部改为 gameWin
//   - destroy() 复位全部收集/通关/提示/灯光状态并关闭结束遮罩，顶灯恢复开灯，供后续多游戏切换互不干扰
// v41 本轮（资源释放 + 灯光内聚 + 多游戏切换安全）：
//   - destroy() 现在释放全部 GPU 资源：遍历 addedRoots 释放 geometry + 材质 + 材质所有 map 贴图（去重），
//     单独释放 7 张基础贴图、tiledMat/pixelPropMat 缓存材质与独立材质；室内灯 shadow map、灯 target 一并移除
//   - 室内聚光灯整段从 run-wagtail.html 迁到本模块：init() 内按 ceiling-light 模型位置创建 name="ceiling-spot"，
//     HTML 只保留环境光；findCeilingSpot 只认本模块引用，切游戏不误操作别的游戏的灯
//   - destroy 幂等 + destroyed 标志：destroy 后 update/pointer/init 直接返回，重复 destroy 不重复释放，
//     复位所有状态/集合/DOM/进度条，并调用 window.__wagtailStopLoop 停止外层渲染循环
//   - 移除 MeshToonMaterial 上无效的 flatShading 参数（r160 不支持，会刷控制台警告）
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
  const CAM_MIN_DIST = 2, CAM_MAX_DIST = 24; // 相机距离限制（放宽到 6~35）

  // --------------------------------------------------------------------------
  // 运行时状态
  // --------------------------------------------------------------------------
  let bird = null, birdPos = null, moveDir = null;
  let walkPhase = 0;
  let footL = null, footR = null;
  let wingL = null, wingR = null;      // 左右翅膀（转轴在肩膀）
  let headPivot = null, tailPivot = null; // v27：独立的头部/尾巴Pivot（可单独驱动，现有动画未触碰）
  let wingFlap = 0;                    // 当前翅膀扇动角度
  let tailFeathers = [];               // v28：尾羽数组([{mesh,i}])，飞行时扇形展开成三角
  let tailSpread = 0;                  // 当前尾羽展开系数 0(收拢)~1(三角展开)

  // v30：静止(idle)动画状态——仅落地静止时生效，飞行时不改
  let walkingNow = false;              // 本帧是否在走路（区分静止/走路）
  let idleTailStart = -1, nextTailAt = 5;   // 尾巴：首次 5s 后触发，之后每 5s 一次
  let idleHeadStart = -1, nextHeadAt = 6.5; // 头部：首次 6.5s 触发(与尾巴错开)，之后每 8s 一次
  let idleHeadDir = 1;                      // v32：下次转头方向(左右交替 +1/-1)

  let flying = false;
  let flyFrom = null, flyTo = null;
  let flyT = 0, flyDur = 0, flyPeak = 0;
  let supportY = 0;

  let elapsed = 0;
  let initialized = false;

  let raycaster = null;
  let landables = [];                  // 可降落表面（射线检测目标）
  // 总框架可通过 regions[name].meshes 统一访问可拾取/可降落网格。
  // landables 在 destroy 中使用 length=0 原地清空，因此这里的数组引用始终有效。
  const regions = {
    landable: { name: "landable", meshes: landables },
    bird: { name: "bird", meshes: [] }
  };
  let colliders = [];                  // 碰撞盒 {minX,maxX,minZ,maxZ,minY?,maxY?,noFly?}（v34：带高度范围，供飞行体积碰撞使用）
  let roofSurface = null;              // v34：屋顶可降落面信息 {y,minX,maxX,minZ,maxZ}，点击屋顶时把落点对齐到屋顶顶面
  const addedRoots = [];               // 所有加入 scene 的根节点，destroy 时清理

  // ---- 相机跟随状态 ----
  // 【修改】目标偏航/俯仰角（鼠标移动时 camYaw/camPitch 向目标靠拢）
  let camYaw = 0, camPitch = 0.52, camDist = 5; // 水平角/俯仰角/距离
  let camTargetYaw = 0, camTargetPitch = 0.52;   // 目标角度（鼠标驱动）
  let mouseInCanvas = false;                      // 鼠标是否在画布内
  let lastInternalTap = -1e9;                     // 内部 tap 时间戳，防止外层重复触发

  // 灯光
  let showLightSwitchHint = false; // 是否显示按E开关灯提示

  // ==========================================================================
  // 【v35 新增·收集物品系统】独立状态布尔变量（初始化默认值严格按要求）
  // ==========================================================================
  let collected_branch = false;       // 树枝是否收集
  let nestBuilt = false;              // 鸟巢是否组装完成
  let collected_egg = false;          // 鸟蛋是否收集（拿在身上）
  let eggPlaced = false;              // 鸟蛋是否放入鸟巢（物归原主）
  let dug_seed = false;               // 种子是否挖掘出来
  let collected_seed = false;         // 种子是否收集（拿在身上）
  let dug_coin = false;               // 硬币是否挖掘并拾取
  let seedPlanted = false;            // 种子是否已经埋下（原硬币位点）
  let bugEaten = false;               // 蝗虫是否吃掉
  let collected_candy = false;        // 糖收集（v37 恢复糖物品：柜台右侧上方，按 E 拾取）
  let collected_icecream = false;     // 冰淇淋收集
  let gameWin = false;                // 是否通关（拿到发光方块）

  // 收集系统内部辅助状态
  let coinRevealed = false;           // 硬币是否已挖出实体（未拾取前为 true）
  let seedPlantedAt = -1;             // 埋下种子的时刻（elapsed），5 秒后蝗虫出现
  let ceilingLightOn = true;          // 室内灯开关状态（灯由本模块创建，见 ensureCeilingSpot）
  let ceilingSpotRef = null;          // 本模块创建的室内聚光灯引用（多游戏切换时精准清理，不碰别的游戏的灯）
  let ceilingSpotTarget = null;       // 室内聚光灯的 target（同由本模块创建/清理）
  let ceilingLampMesh = null;         // ceiling-light 灯面模型（开关时同步亮暗）
  let destroyed = false;              // destroy 后阻止 update/draw/pointer 继续运行，避免残留动画
  let activeHint = "";                // 当前应显示的提示文案
  let activeAction = "";              // 当前可执行的交互标识

  // 开场引导与首次行为科普卡
  let introElapsed = 0;
  let introDismissed = false;
  let walkCardShown = false;
  let flyCardShown = false;
  let scienceStack = null;
  let scienceStyle = null;
  const INTRO_FIRST = "你是一只白鹡鸰";
  const INTRO_SECOND = "移动鼠标，放大缩小看看周边有什么";
  const WAGTAIL_SCIENCE_CARDS = {
    walk: {
      title: "翘尾巴的小鸟",
      body: "白鹡鸰黑白相间，身形修长，最爱在空地、水边和路边快步走。它平时尾巴会不停上下翘动，像在打节拍，停停走走、走走停停。它主要吃昆虫和小型无脊椎动物，常在地面边走边找食。你收集物品时的每一步，都是它真实的日常节奏。"
    },
    flight: {
      title: "波浪式飞行的白鹡鸰",
      body: "白鹡鸰飞行时翅膀一收一展，路线呈明显的波浪状，边飞边叫，声音清脆。它的尾羽黑白分明，外侧尾羽白色，停栖或行走时尾巴常上下摆动。它不怕人，城市绿地、河滩、农田都能见到，是常见又活泼的邻居。"
    }
  };

  function ensureScienceCardLayer() {
    if (typeof document === "undefined" || scienceStack) return;

    scienceStyle = document.createElement("style");
    scienceStyle.id = "wagtail-science-card-style";
    scienceStyle.textContent = `
      #wagtail-science-stack {
        position: fixed; left: 18px; top: 50%; transform: translateY(-50%);
        z-index: 40; display: flex; flex-direction: column; gap: 12px;
        width: min(330px, calc(100vw - 36px)); max-height: calc(100vh - 28px);
        overflow-y: auto; pointer-events: none; user-select: none;
      }
      .wagtail-science-card {
        position: relative;
        padding: 15px 40px 16px 17px; border-radius: 16px;
        color: #263226; background: rgba(255, 252, 238, .94);
        border: 2px solid rgba(91, 112, 72, .55);
        box-shadow: 0 12px 30px rgba(0,0,0,.22), inset 0 0 0 3px rgba(255,255,255,.5);
        opacity: 0; transform: translateX(-18px);
        transition: opacity .28s ease, transform .28s cubic-bezier(.18,1.2,.32,1);
        backdrop-filter: blur(5px);
      }
      .wagtail-science-card.show { opacity: 1; transform: translateX(0); }
      /* 卡片右上角关闭按钮：卡片本身不吃点击，只有这个 × 可点 */
      .wagtail-science-close {
        position: absolute; top: 7px; right: 8px;
        width: 26px; height: 26px; padding: 0;
        display: flex; align-items: center; justify-content: center;
        border: 0; border-radius: 50%;
        font-size: 18px; line-height: 1;
        color: #405d2c; background: rgba(64, 93, 44, .12);
        cursor: pointer; pointer-events: auto;
        transition: background .18s ease, transform .12s ease;
      }
      .wagtail-science-close:hover { background: rgba(64, 93, 44, .24); }
      .wagtail-science-close:active { transform: scale(.9); }
      .wagtail-science-card h3 {
        margin: 0 0 8px; font-size: 17px; line-height: 1.35; color: #405d2c;
      }
      .wagtail-science-card p {
        margin: 0; font-size: 13px; line-height: 1.78; color: #4f4434;
      }
      @media (max-width: 720px) {
        #wagtail-science-stack { left: 10px; width: min(300px, calc(100vw - 20px)); }
        .wagtail-science-card { padding: 12px 14px; }
        .wagtail-science-card h3 { font-size: 15px; }
        .wagtail-science-card p { font-size: 12px; }
      }
    `;
    document.head.appendChild(scienceStyle);

    scienceStack = document.createElement("div");
    scienceStack.id = "wagtail-science-stack";
    scienceStack.setAttribute("aria-live", "polite");
    document.body.appendChild(scienceStack);
  }

  function showScienceCard(key) {
    const data = WAGTAIL_SCIENCE_CARDS[key];
    if (!data || typeof document === "undefined") return;
    ensureScienceCardLayer();
    if (!scienceStack || scienceStack.querySelector(`[data-card="${key}"]`)) return;

    const card = document.createElement("section");
    card.className = "wagtail-science-card";
    card.dataset.card = key;

    const title = document.createElement("h3");
    title.textContent = data.title;
    const body = document.createElement("p");
    body.textContent = data.body;

    // 右上角关闭按钮：点叉即收起这张科普卡（不响应卡片其它区域的点击，避免挡住场景）
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "wagtail-science-close";
    closeBtn.setAttribute("aria-label", "关闭这条科普");
    closeBtn.textContent = "\u00d7";
    closeBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      card.classList.remove("show");
      window.setTimeout(() => { if (card.parentNode) card.parentNode.removeChild(card); }, 260);
    });

    card.append(title, body, closeBtn);
    scienceStack.appendChild(card);

    requestAnimationFrame(() => card.classList.add("show"));
  }

  function dismissIntro() {
    introDismissed = true;
  }

  function destroyScienceCards() {
    if (scienceStack) {
      scienceStack.remove();
      scienceStack = null;
    }
    if (scienceStyle) {
      scienceStyle.remove();
      scienceStyle = null;
    }
  }

  // 收集物模型 / 标记引用与位置锚点（init 中赋值）
  let colBranch = null, colEgg = null, colSeed = null, colCoin = null, colBug = null;
  let colCandy = null, colIcecream = null, colCube = null;
  let seedMarker = null, coinMarker = null;
  const colPos = {
    branch: { x: -10.8, y: 0.62, z: 10 },
    egg:    { x: -15.3, y: 8.7,  z: -17.3 },
    seed:   { x: -2.4,  y: 0.62, z: 10 },
    coin:   { x: 16.2,  y: 0.68, z: -2.4 },
    bug:    { x: 16.2,  y: 0.62, z: -2.4 },
    candy:  { x: 6.5,   y: 5.9,  z: -0.16 },
    nest:   { x: 9.2,   y: 18.4, z: -11.2 },
    ice:    { x: 9.2,   y: 19.95, z: -11.2 },
    cube:   { x: -0.28, y: 8.18, z: -11.06 }
  };

  // 提供给外层的操作提示
  const hint = "WASD 按镜头方向移动白鹡鸰；鼠标移动旋转视角、滚轮缩放；点击地面/桌面/椅面/柜台起飞并降落，收集全部 8 件物品！";

  // 材质缓存（白模）
  const MAT_WHITE = new THREE.MeshLambertMaterial({ color: 0xf5f5f5 });
  const MAT_GRAY  = new THREE.MeshLambertMaterial({ color: 0xd9d9d9 });
  const MAT_WOOD  = new THREE.MeshLambertMaterial({ color: 0xbfbfbf });
  const MAT_GOLD  = new THREE.MeshLambertMaterial({ color: 0xffd24d, emissive: 0x553300 });
  const MAT_GLASS = new THREE.MeshLambertMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.45 });

  // ============================================================================
  // 【贴图平铺·新增】四张本地像素贴图（相对路径，无外部网络依赖）。
  //   硬像素配置：Nearest 过滤 + 关闭 mipmap，杜绝模糊插值；开启 RepeatWrapping 重复平铺。
  // ============================================================================
  const textureLoader = new THREE.TextureLoader();
  function loadPixelTexture(path) {
    const t = textureLoader.load(path);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const TEX_GRASS = loadPixelTexture("./textures/grass_pixel.png");
  const TEX_ROOF  = loadPixelTexture("./textures/roof_straw_pixel.png");
  const TEX_WALL  = loadPixelTexture("./textures/wall_pixel.png");
  const TEX_WOOD  = loadPixelTexture("./textures/wood_pixel.png");
  const TEX_WOOD2 = loadPixelTexture("./textures/wood2_pixel.png"); // 门专用木贴图
  const TEX_WOOD3 = loadPixelTexture("./textures/wood3_pixel.png"); // 【新增】柜子(货架)/柜台专用木贴图
  const TEX_FLOOR = loadPixelTexture("./textures/floor_pixel.png"); // 店内地板贴图

  // 【贴图平铺核心】TILE_UNIT = 一张贴图在世界中覆盖的边长（世界单位），全场景统一基准。
  //   repeat = 物体主可见面的世界尺寸 / TILE_UNIT：
  //   → 地面/屋顶/长墙这类大物体平铺次数多，桌椅窗框等小构件次数少；
  //     因基准统一，所有物体上的像素格子在世界里大小一致，不会拉伸变形或粗细突兀。
  const TILE_UNIT = 6;

  // 相同贴图 + 相同 repeat 的材质复用，避免生成过多材质/纹理对象。
  //   baseTex.clone() 共享同一图像数据（不重复加载），仅 repeat 独立。
  const _tiledMatCache = new Map();
  function tiledMat(baseTex, texKey, faceW, faceH) {
    // 短边至少完整显示 1 次循环（repeat≥1），避免细长构件贴图被压成一条而失真。
    const rx = Math.max(1, faceW / TILE_UNIT);
    const ry = Math.max(1, faceH / TILE_UNIT);
    const key = texKey + "|" + rx.toFixed(3) + "|" + ry.toFixed(3);
    const cached = _tiledMatCache.get(key);
    if (cached) return cached;
    const tex = baseTex.clone();
    tex.needsUpdate = true;
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);                     // ★按物体几何尺寸适配的平铺次数
    const mat = new THREE.MeshToonMaterial({ map: tex }); // 像素卡通平涂

    // 【木纹裁切】wood/wood2 贴图最右侧颜色偏深 → 每块右边裁 6%；
    //   【v20 改动】wood3 贴图底部颜色偏深 → 所有 wood3 贴处（柜子/柜台/罐盖）统一在底部裁 10%。
    //   只在【每个平铺周期内部】压缩采样范围，周期数(repeat)、格子大小都不变，仅接缝/深边变柔和。
    //   注：用 floor/fract 需放在片元阶段(vMapUv 已插值)，故注入 map_fragment。
    if (texKey === "wood" || texKey === "wood2") {
      const cropUvFactor = (1 - 0.06).toFixed(3); // 裁掉每个 tile 右侧约 6% 的深色边
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
             vec2 cropUv = vMapUv;
             cropUv.x = floor(cropUv.x) + fract(cropUv.x) * ${cropUvFactor};
             vec4 sampledDiffuseColor = texture2D( map, cropUv );
             diffuseColor *= sampledDiffuseColor;
           #endif`
        );
      };
    } else if (texKey === "wood3") {
      // 【v20 底部裁 10%】v 方向采样压到 [0.1, 1]：y = floor(v)+0.1+fract(v)*0.9，跳过底部深边；x 方向不裁。
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
             vec2 cropUv = vMapUv;
             cropUv.y = floor(cropUv.y) + 0.1 + fract(cropUv.y) * 0.9;
             vec4 sampledDiffuseColor = texture2D( map, cropUv );
             diffuseColor *= sampledDiffuseColor;
           #endif`
        );
      };
    }
    _tiledMatCache.set(key, mat);
    return mat;
  }
  // 简写：按主面世界尺寸生成墙体 / 木构件平铺材质。
  const wallMat = (w, h) => tiledMat(TEX_WALL, "wall", w, h);
  const woodMat = (w, h) => tiledMat(TEX_WOOD, "wood", w, h);
  const wood2Mat = (w, h) => tiledMat(TEX_WOOD2, "wood2", w, h); // 门专用木纹，按主面尺寸自适应平铺
  const wood3Mat = (w, h) => tiledMat(TEX_WOOD3, "wood3", w, h); // 柜子/柜台/罐盖专用木纹，硬像素配置 + 底部裁10%，按主面尺寸自适应平铺

  // ============================================================================
  // 【v19 星露谷像素小件材质】纯代码着色，无贴图、无 TextureLoader、无外部图片：
  //   以基色打底，用世界坐标 floor 量化出深浅像素块/条纹/点阵，硬边缘无渐变，模拟星露谷像素小物。
  //   颜色按物品属性合理指定（见下方 MAT_PIXEL_* 定义）：
  //     饮料=橙汽水+金盖、零食盒=番茄红包装、书本=深蓝封面、零食罐=暖木底/糖果/红盖；玻璃罐身仍半透明。
  //   仅替换材质引用；几何体/坐标/碰撞盒/landables/addedRoots/游戏逻辑全部不动。
  // ============================================================================
  const _propMatCache = new Map();
  function pixelPropMat(key, baseHex, patternHex, patternType, cell) {
    const cacheKey = `${key}|${baseHex}|${patternHex}|${patternType}|${cell}`;
    if (_propMatCache.has(cacheKey)) return _propMatCache.get(cacheKey);
    const c = new THREE.Color(patternHex); // 花纹色转线性 rgb，与 material.color 同一色彩空间
    const patternVec = `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
    const patExpr = patternType === 0
      ? 'pm = mod(ppx + ppy + ppz, 2.0);'                                   // 棋盘格
      : patternType === 1
      ? 'pm = mod(ppx + ppz, 2.0);'                                          // 竖条纹
      : patternType === 2
      ? 'pm = (mod(ppx,3.0)<1.0 && mod(ppy,3.0)<1.0 && mod(ppz,3.0)<1.0) ? 1.0 : 0.0;'  // 稀疏点阵
      : 'pm = step(0.5, fract(sin(ppx*127.1 + ppy*311.7 + ppz*74.7) * 43758.5453));';  // 【v20】不规律噪声花纹（格子伪随机明暗）
    const mat = new THREE.MeshToonMaterial({ color: baseHex });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPixW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPixW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPixW;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float ppx = floor(vPixW.x / ${cell.toFixed(3)});
          float ppy = floor(vPixW.y / ${cell.toFixed(3)});
          float ppz = floor(vPixW.z / ${cell.toFixed(3)});
          float pm = 0.0;
          ${patExpr}
          diffuseColor.rgb = mix(diffuseColor.rgb, ${patternVec}, pm);`);
    };
    mat.customProgramCacheKey = () => cacheKey; // 不同花纹组合各自编译，避免串色
    _propMatCache.set(cacheKey, mat);
    return mat;
  }
  // 合理色系 + 像素花纹。cell=单格世界尺寸，【v20 缩小】约减到原来的 1/2~1/3，像素花纹更细密。
  const MAT_PIXEL_DRINK     = pixelPropMat("drink",     0xe07b2e, 0xf2a94a, 1, 0.10); // 橙汽水瓶 + 浅橙竖条标签
  const MAT_PIXEL_DRINK_CAP = pixelPropMat("drinkCap",  0xe9c33f, 0xf5d86a, 0, 0.09); // 金黄瓶盖 + 细格纹
  const MAT_PIXEL_DRINK_GLASS = new THREE.MeshLambertMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.45 }); // 【v20】保留的透明玻璃瓶身
  const MAT_PIXEL_CAP_BLUE  = pixelPropMat("capBlue",  0x2f6fd0, 0x6fa8f0, 0, 0.09); // 【v20】透明瓶换成蓝色盖
  const MAT_PIXEL_SNACK     = pixelPropMat("snack",     0xc9452f, 0xe87a4a, 3, 0.11); // 番茄红零食盒(正方体) + 不规律花纹
  const MAT_PIXEL_SNACK_GREEN = pixelPropMat("snackGrn",0x3f9a52, 0x7fd08a, 3, 0.11); // 【v20】换色零食盒(绿) + 不规律花纹
  const MAT_PIXEL_BOOK      = pixelPropMat("book",      0x3f5a86, 0x647fb0, 0, 0.11); // 深蓝书本封面 + 细格纹
  const MAT_PIXEL_JAR_BASE  = pixelPropMat("jarBase",   0x8a5a32, 0xa87946, 1, 0.14); // 暖木罐底 + 细竖纹
  const MAT_PIXEL_JAR_FOOD  = pixelPropMat("jarFood",   0xa9682f, 0xd89b4a, 2, 0.14); // 罐内糖果 + 细点阵
  // 【v20】罐盖改用 wood3 贴图材质（见下方 jarLid），原 MAT_PIXEL_JAR_LID 不再使用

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
    if (destroyed || initialized) return; // 已销毁实例不可复用；重复 init 也不重复生成场景
    initialized = true;
    raycaster = new THREE.Raycaster();
   birdPos = new THREE.Vector3(0, 0, 13); // 出生点：房子门前的草地上
    moveDir = new THREE.Vector3();

    // 本地 HTML 没有传入主框架小鸟时，使用内置白模；小组主框架传入 birdUser 时优先用它。
    if (birdUser) {
      bird = birdUser;
    } else {
      bird = new THREE.Group();

      // 【v27 精细白鹡鸰】参照白鹡鸰(Motacilla alba)各角度实拍/图鉴，按普通亚种配色：
      //   黑头顶+白脸颊+白喉、灰背、黑翅带白翼斑、黑尾夹白羽、细长黑腿黑脚、细尖黑喙。
      //   整体尺寸维持原尺度(躯干半径0.42、头中心y0.86、尾端≈-0.84、脚底≈0)，不改碰撞/逻辑。
      //   头/尾/翅/脚各自独立：头=headPivot、尾=tailPivot 可单独驱动；翅=wingL/wingR 保留 rotation.z 绕肩动画；
      //   脚=footL/footR 从短方块改为细长腿 Group，仍保留 position.z=0.05 基准的走路摆动动画。
      const featherWhite = new THREE.MeshLambertMaterial({ color: 0xf7f5ef }); // 脸颊/腹部/翼斑/外侧尾羽
      const featherGray  = new THREE.MeshLambertMaterial({ color: 0x8d959b }); // 背部灰
      const featherBlack = new THREE.MeshLambertMaterial({ color: 0x1d2023 }); // 头顶/后颈/翅/中央尾羽/眼
      const beakMat      = new THREE.MeshLambertMaterial({ color: 0x23272a }); // 细尖黑喙
      const legMat       = new THREE.MeshLambertMaterial({ color: 0x2b2f32 }); // 细长黑腿/脚

      // ---- 躯干：白腹椭球 + 灰背 ----
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), featherWhite);
      body.scale.set(0.92, 0.82, 1.28);
      body.position.y = 0.48;
      bird.add(body);
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), featherGray);
      back.scale.set(0.9, 0.6, 1.2);
      back.position.set(0, 0.62, -0.04);
      bird.add(back);

      // ---- 胸口黑色胸带：直接画在躯干贴图上（不额外建模，避免凸出）----
      // 【v32】按用户要求取消凸出的胸口椭球，改为给躯干球贴一张小像素 CanvasTexture：
      //   白底(featherWhite 同色) + 正面胸口处一小片黑色像素块（横向椭圆/围兜）。
      //   躯干球 UV：正面(+z)对应 u≈0.25，胸带中心在 uv.y≈0.61(上胸)，换算到 64x32 画布约 (16,12)。
      const bibCanvas = document.createElement('canvas');
      bibCanvas.width = 64; bibCanvas.height = 32;
      const bctx = bibCanvas.getContext('2d');
      bctx.fillStyle = '#f7f5ef';
      bctx.fillRect(0, 0, 64, 32);
      bctx.fillStyle = '#1d2023';
      // 逐像素画一块小胸带（横向椭圆）
      const bcx = 16, bcy = 12, brx = 5, bry = 2.7;
      for (let py = Math.floor(bcy - bry); py <= Math.ceil(bcy + bry); py++) {
        for (let px = Math.floor(bcx - brx); px <= Math.ceil(bcx + brx); px++) {
          const dx = (px - bcx) / brx, dy = (py - bcy) / bry;
          if (dx * dx + dy * dy <= 1.05) bctx.fillRect(px, py, 1, 1);
        }
      }
      const bibTex = new THREE.CanvasTexture(bibCanvas);
      bibTex.magFilter = THREE.NearestFilter;
      bibTex.minFilter = THREE.NearestFilter;
      bibTex.generateMipmaps = false;
      bibTex.colorSpace = THREE.SRGBColorSpace;
      const bodyMat = new THREE.MeshLambertMaterial({ map: bibTex });
      body.material = bodyMat; // 躯干换成带胸带像素贴图的材质（face 等其它仍用 featherWhite）

      // ---- 头部（独立 Pivot，可单独转头）：白脸颊 + 黑顶/后颈 + 黑眼先 + 细尖黑喙 ----
      headPivot = new THREE.Group();
      headPivot.name = "wagtail-head";
      headPivot.position.set(0, 0.86, 0.36);
      bird.add(headPivot);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), featherWhite);
      headPivot.add(face);
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.274, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), featherBlack);
      crown.position.set(0, 0.015, -0.01);
      headPivot.add(crown);
      const nape = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8), featherBlack); // 后颈黑
      nape.scale.set(1, 0.8, 0.7);
      nape.position.set(0, 0.02, -0.17);
      headPivot.add(nape);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 10), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.02, 0.3);
      headPivot.add(beak);
      const eyes = new THREE.Group();
      eyes.name = "wagtail-eyes";
      headPivot.add(eyes);
      for (const x of [-0.105, 0.105]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 8), featherBlack);
        eye.position.set(x, 0.04, 0.225);
        eyes.add(eye);
      }

      // ---- 翅膀（独立 Group，保留 rotation.z 扇翅动画）：黑翼 + 白翼斑 + 白羽缘 ----
      // 【v29】转轴为"靠近头部的那一个点"（肩点单点）：wingL/wingR 这个 Group 的原点就放在肩点上，
      //   翅膀网格整体作为子物体相对该点偏移；扇动时整只翅膀绕这一个点画弧。
      //   肩点取在头后方、身体两侧的定点 (±0.30, 0.72, 0.30)。
      // 【v31】按用户要求：轴留在原处、翅膀本体不再沿 x 外移(撤 v30 的 ±0.13)重新贴回身体；
      //   改为让整只翅膀绕肩轴"向下外倾"一个固定角(动画里的静止基准角)，使翼下缘向外张开刚好不穿模。
      wingL = new THREE.Group(); wingL.name = "wagtail-wing-L"; wingL.position.set(-0.3, 0.72, 0.3);
      wingR = new THREE.Group(); wingR.name = "wagtail-wing-R"; wingR.position.set(0.3, 0.72, 0.3);
      for (const [g, sign] of [[wingL, -1], [wingR, 1]]) {
        const wingMesh = new THREE.Group(); // 翅膀本体：相对肩点整体偏移
        wingMesh.position.set(sign * 0.02, -0.24, -0.27); // v31：轴留原处；x 偏移 0.13→0.02 贴回肩点正下方，下端外倾解决穿模
        const wg = new THREE.BoxGeometry(0.09, 0.4, 0.5); wg.translate(0, 0, 0);
        wingMesh.add(new THREE.Mesh(wg, featherBlack));
        const patch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, 0.2), featherWhite);
        patch.position.set(0, 0.03, 0.05);
        wingMesh.add(patch);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.04, 0.46), featherWhite);
        edge.position.set(0, -0.16, 0.01);
        wingMesh.add(edge);
        g.add(wingMesh);
      }
      bird.add(wingL); bird.add(wingR);

      // ---- 尾巴（独立 Pivot，可单独上下摆）：5 根扇形尾羽，中央黑、外侧白 ----
      tailPivot = new THREE.Group();
      tailPivot.name = "wagtail-tail";
      tailPivot.position.set(0, 0.46, -0.36);
      bird.add(tailPivot);
      tailFeathers = [];
      for (let i = -2; i <= 2; i++) {
        const len = 0.46 - Math.abs(i) * 0.02;
        const feather = new THREE.Mesh(
          new THREE.BoxGeometry(0.07, 0.03, len),
          Math.abs(i) >= 2 ? featherWhite : featherBlack);
        feather.position.set(i * 0.068, -Math.abs(i) * 0.008, -len / 2 - 0.02);
        feather.rotation.y = -i * 0.05; // 初始(落地)向外微张（与动画同向）
        tailPivot.add(feather);
        tailFeathers.push({ mesh: feather, i }); // v28：保存引用，飞行时扇形展开成三角
      }

      // ---- 脚（独立 Group，按白鹡鸰实拍参考重做：细长两截黑腿 + 两截间朝尾巴的折角 + 细长脚趾）----
      // 【v32】撤回 v31 的外侧站位(±0.29)，腿回归腹下(x=±0.12，与参考图一致：两腿靠近身体中线下垂)。
      //   参考图姿态(关节朝尾巴)：上截自腹下向后下方伸到膝关节(z≈-0.105，向尾巴侧凸出)，
      //   下截自膝关节向前下方回到脚踝(z≈+0.07)，脚掌脚趾朝前(+z)。整体比之前更细更长：
      //   半径 0.022→0.014，两截斜向长度各约 0.20(总长约0.40)，脚底仍落 y≈0。
      //   保留 footL/footR.position.z=0.05 基准供走路摆动动画使用。
      footL = new THREE.Group(); footL.position.set(-0.12, 0, 0.05);
      footR = new THREE.Group(); footR.position.set(0.12, 0, 0.05);
      // 在 yz 平面内连接两点的细圆柱（用于两截斜腿）
      const addLegSeg = (g, y1, z1, y2, z2, rTop, rBot) => {
        const dy = y2 - y1, dz = z2 - z1;
        const len = Math.hypot(dy, dz);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 7), legMat);
        seg.position.set(0, (y1 + y2) / 2, (z1 + z2) / 2);
        seg.rotation.x = Math.atan2(dz, dy); // 使圆柱轴(+y)对齐 (dy,dz) 方向
        g.add(seg);
        return seg;
      };
      for (const g of [footL, footR]) {
        const TOP_Y = 0.8, TOP_Z = 0.02;     // 上截顶端(埋入腹下)
        const KNEE_Y = 0.125, KNEE_Z = -0.06; // 膝关节(向尾巴侧凸出 → 关节折角朝尾巴，与真实白鹡鸰一致)
        const ANKLE_Y = 0.015, ANKLE_Z = 0.07; // 脚踝(回到前下方，两截等长)
        // 上截：腹下 → 后下方膝关节（向后伸向尾巴）
        addLegSeg(g, TOP_Y, TOP_Z, KNEE_Y, KNEE_Z, 0.014, 0.016);
        // 膝关节
        const joint = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), legMat);
        joint.position.set(0, KNEE_Y, KNEE_Z);
        g.add(joint);
        // 下截：膝关节 → 朝前下方回到脚踝（折角在膝盖处朝尾巴）
        addLegSeg(g, KNEE_Y, KNEE_Z, ANKLE_Y, ANKLE_Z, 0.012, 0.015);
        // 脚掌 + 三根前趾 + 一根后趾（细长，贴地 y≈0；脚趾朝前 +z）
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.05), legMat);
        foot.position.set(0, 0.012, ANKLE_Z + 0.005);
        g.add(foot);
        for (const tx of [-0.022, 0.022]) {
          const toe = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.011, 0.10), legMat);
          toe.position.set(tx, 0.008, ANKLE_Z + 0.05);
          toe.rotation.y = tx > 0 ? 0.28 : -0.28; // 两侧趾向外张开
          g.add(toe);
        }
        const midToe = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.011, 0.12), legMat);
        midToe.position.set(0, 0.008, ANKLE_Z + 0.06);
        g.add(midToe);
        const backToe = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.011, 0.05), legMat);
        backToe.position.set(0, 0.008, ANKLE_Z - 0.03);
        g.add(backToe);
      }
      bird.add(footL); bird.add(footR);

      bird.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      scene.add(bird);
      addedRoots.push(bird);
    }
    regions.bird.meshes.length = 0;
    regions.bird.meshes.push(bird);

    // 挂接事件监听（destroy 中移除）
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerleave", onPointerLeave);
    dom.addEventListener("wheel", onWheel, { passive: false });
    // v35：收集系统 E 键交互（与页面原有 E 开关灯监听互不冲突：各自只在对应区域内生效）
    window.addEventListener("keydown", onCollectKeyDown);

    // ------------------------------------------------------------------------
    // 1. 正方形草地地面（顶面 y=0，同时充当小鸟的移动边界）
    // ------------------------------------------------------------------------
    // 【贴图平铺】草地地面：单块大平面，主面 GROUND_SIZE×GROUND_SIZE（44×44），
    //   repeat = 主面/TILE_UNIT ≈ 7.3×7.3，草格子均匀铺满整块地，不会放大成几大格。
    const MAT_GRASS_PIXEL = tiledMat(TEX_GRASS, "grass", GROUND_SIZE, GROUND_SIZE);
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(GROUND_SIZE, 0.5, GROUND_SIZE),
      MAT_GRASS_PIXEL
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
          minZ: z - d / 2 + STORE_Z, maxZ: z + d / 2 + STORE_Z,
          // v34：记录世界高度范围，用于飞行体积碰撞；地面行走按身高过滤（门楣等高空墙块不再挡路）
          minY: y - h / 2, maxY: y + h / 2
        });
      }
      return mesh;
    }

    // 后墙、左墙、薄地板
    // 【贴图平铺·墙体】每块墙按自身主面宽×高算 repeat：长墙平铺多、小墙垛少，墙纹格子大小一致。
    addBox(W, H, wallT, 0, H / 2, -D / 2 + wallT / 2, wallMat(W, H));                 // 后墙主面 W×H
    addBox(wallT, H, D, -W / 2 + wallT / 2, H / 2, 0, wallMat(D, H));                 // 左墙主面 D×H

    // 【v10 重做】屋顶回到原来的平顶薄板，不再用四棱台；只在【正面(+z)整面墙】方向向外延长出檐。
    //   左右与背面屋顶边缘与墙体齐平、不外伸 → 只有正面有屋檐；沿用已有 MAT_ROOF，未新增材质。
    //   屋顶仅装饰、collide=false，随 store 进入 addedRoots 一起销毁。
    const roofT = 0.4;                    // 【v11 改动】平顶薄板厚度 0.9 → 0.4，屋顶更薄
    const frontEave = 1.6 * S;            // 【改动】正面屋檐外伸量（沿 +z 超过正面墙）
    const roofW = W;                      // 左右与墙同宽，无侧檐
    const roofD = D + frontEave;          // 深度 = 墙深 + 正面外伸，背面仍与后墙齐平
    // 【贴图平铺】屋顶：主顶面 roofW×roofD（约 25×21）面积大，
    //   repeat = 顶面/TILE_UNIT ≈ 4.2×3.5，稻草纹理均匀铺满屋顶，不拉伸成巨格也不细碎。
    const MAT_ROOF_PIXEL = tiledMat(TEX_ROOF, "roof", roofW, roofD);
    const roofGeo = new THREE.BoxGeometry(roofW, roofT, roofD);
    // 【屋顶仅顶面贴图】BoxGeometry 面序：0右 1左 2上 3下 4前 5后。
    //   只有顶面(index 2)用稻草贴图，底面与四个侧面用现有纯色 MAT_ROOF，不贴图案。几何体/位置不变。
    const roof = new THREE.Mesh(roofGeo, [
      MAT_ROOF, MAT_ROOF, MAT_ROOF_PIXEL, MAT_ROOF, MAT_ROOF, MAT_ROOF
    ]);
    roof.position.set(0, H + roofT / 2, frontEave / 2); // 后缘对齐后墙 -D/2，前缘延至 D/2+frontEave
    store.add(roof);

    // ========================================================================
    // 【v34 新增】① 屋顶登记为可降落平台；② 屋顶右后方用细长圆柱(树枝)围一个碗状鸟巢
    // ========================================================================
    roof.name = "landable-roof";
    landables.push(roof);
    const roofTopY = H + roofT;
    roofSurface = {
      y: roofTopY,
      minX: STORE_X - roofW / 2 + 0.7, maxX: STORE_X + roofW / 2 - 0.7,
      minZ: STORE_Z - D / 2 + 0.7, maxZ: STORE_Z + D / 2 + frontEave - 0.7
    };
    // 屋顶自身也是实心碰撞体：飞行从下方/侧面撞到屋顶会被挡住（落地时脚踩顶面 maxY，不会触发碰撞）
    colliders.push({
      minX: STORE_X - roofW / 2, maxX: STORE_X + roofW / 2,
      minZ: STORE_Z - D / 2, maxZ: STORE_Z + D / 2 + frontEave,
      minY: H, maxY: roofTopY
    });

    // 鸟巢：位于屋顶右后区（store 局部坐标 +x 右、-z 后），碗状由细长圆柱树枝层层围成：
    //   底部圆盘 + 自下而上半径渐大的 5 圈树枝（角度/半径/高度/长度/粗细/倾角全部不均匀随机），
    //   树枝沿碗壁切向并向外上方略翘，堆叠成真实的碗口；统一 wood3 像素木纹贴图，随 store 销毁/投影。
    {
      const nestGroup = new THREE.Group();
      nestGroup.name = "bird-nest";
      const NEST_LX = 9.2, NEST_LZ = -5.2;        // 屋顶右后区中心（store 局部坐标）
      const NEST_Y = roofTopY;                    // 巢底落在屋顶顶面
      const nestRand = (seed) => {
        const v = Math.sin(seed * 91.7 + 127.1) * 43758.5453;
        return v - Math.floor(v);
      };
      const MAT_NEST_TWIG = wood3Mat(1.5, 0.14);  // 树枝统一 wood3
      // 碗底圆盘（封底）
      const nestBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.62, 0.16, 16),
        wood3Mat(1.6, 0.16)
      );
      nestBase.position.set(NEST_LX, NEST_Y + 0.08, NEST_LZ);
      nestGroup.add(nestBase);
      // [高度(相对屋顶), 环绕半径, 根数]
      const NEST_RINGS = [
        [0.19, 0.72, 14], [0.35, 0.92, 16], [0.51, 1.12, 18],
        [0.67, 1.34, 20], [0.83, 1.54, 18]
      ];
      const Y_AXIS = new THREE.Vector3(0, 1, 0);
      let twigSeed = 0;
      for (let ri = 0; ri < NEST_RINGS.length; ri++) {
        const [ry, rr, cnt] = NEST_RINGS[ri];
        for (let k = 0; k < cnt; k++) {
          twigSeed += 1;
          // 环向角度：在均匀间隔上叠加大幅随机偏移 → 摆放不均匀
          const a = (k / cnt) * Math.PI * 2 + (nestRand(twigSeed * 1.7) - 0.5) * (Math.PI * 2 / cnt) * 1.5;
          const rad = rr + (nestRand(twigSeed * 2.3) - 0.5) * 0.18;
          const yy = NEST_Y + ry + (nestRand(twigSeed * 3.1) - 0.5) * 0.11;
          const len = 0.95 + nestRand(twigSeed * 4.3) * 0.65;
          const thick = 0.042 + nestRand(twigSeed * 5.1) * 0.024;
          // 树枝方向：沿碗壁切向为主 + 向外上方翘起（倾角不均） → 层层叠成碗口
          const tilt = 0.08 + nestRand(twigSeed * 6.7) * 0.26;
          const outK = 0.55 + nestRand(twigSeed * 7.3) * 0.9;
          const dir = new THREE.Vector3(
            -Math.sin(a) + Math.cos(a) * tilt * outK,
            tilt,
            Math.cos(a) + Math.sin(a) * tilt * outK
          ).normalize();
          const twig = new THREE.Mesh(
            new THREE.CylinderGeometry(thick, thick * 1.15, len, 6),
            MAT_NEST_TWIG
          );
          twig.position.set(
            NEST_LX + Math.cos(a) * rad + (nestRand(twigSeed * 8.1) - 0.5) * 0.12,
            yy,
            NEST_LZ + Math.sin(a) * rad + (nestRand(twigSeed * 8.7) - 0.5) * 0.12
          );
          twig.quaternion.setFromUnitVectors(Y_AXIS, dir);
          nestGroup.add(twig);
        }
      }
      // 碗口再横搭几根穿插枝，打破规整环圈感
      for (let k = 0; k < 7; k++) {
        twigSeed += 1;
        const a = nestRand(twigSeed * 9.3) * Math.PI * 2;
        const len = 1.25 + nestRand(twigSeed * 10.1) * 0.55;
        const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, len, 6), MAT_NEST_TWIG);
        const r0 = 1.35 + nestRand(twigSeed * 11.7) * 0.16;
        twig.position.set(
          NEST_LX + Math.cos(a) * r0,
          NEST_Y + 0.72 + nestRand(twigSeed * 12.3) * 0.24,
          NEST_LZ + Math.sin(a) * r0
        );
        twig.quaternion.setFromUnitVectors(Y_AXIS, new THREE.Vector3(
          -Math.sin(a) + Math.cos(a) * 0.4,
          (nestRand(twigSeed * 13.1) - 0.5) * 0.3,
          Math.cos(a) + Math.sin(a) * 0.4
        ).normalize());
        nestGroup.add(twig);
      }
      store.add(nestGroup);
    }

    // 【地板贴图】店内地板按主面 (W-2wallT)×(D-2wallT) 平铺 floor_pixel，纹理格子大小与场景统一；碰撞/可降落不变。
    const MAT_FLOOR_PIXEL = tiledMat(TEX_FLOOR, "floor", W - wallT * 2, D - wallT * 2);
    const floorT = 0.12;
    const floorIn = addBox(W - wallT * 2, floorT, D - wallT * 2, 0, floorT / 2, 0, MAT_FLOOR_PIXEL, false);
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
    // 【贴图平铺·右墙各段】主面宽(沿 z)×高(沿 y)，按各自实际尺寸平铺，洞口上下小块同样适配。
    addBox(wallT, H, decoHoleZ0 - backSegZ0, rightWallX, H / 2, (backSegZ0 + decoHoleZ0) / 2, wallMat(decoHoleZ0 - backSegZ0, H));                       // 洞后侧墙段
    addBox(wallT, H, backSegZ1 - decoHoleZ1, rightWallX, H / 2, (decoHoleZ1 + backSegZ1) / 2, wallMat(backSegZ1 - decoHoleZ1, H));                       // 洞前侧墙段
    addBox(wallT, decoHoleY0, decoHoleZ1 - decoHoleZ0, rightWallX, decoHoleY0 / 2, decoWinZ, wallMat(decoHoleZ1 - decoHoleZ0, decoHoleY0));             // 洞下方墙块
    addBox(wallT, H - decoHoleY1, decoHoleZ1 - decoHoleZ0, rightWallX, decoHoleY1 + (H - decoHoleY1) / 2, decoWinZ, wallMat(decoHoleZ1 - decoHoleZ0, H - decoHoleY1)); // 洞上方墙块
    addBox(wallT, H, D / 2 - sideDoorFrontZ, rightWallX, H / 2, (sideDoorFrontZ + D / 2) / 2, wallMat(D / 2 - sideDoorFrontZ, H));
    addBox(wallT, H - sideDoorH, sideDoorW, rightWallX, sideDoorH + (H - sideDoorH) / 2, sideDoorCenterZ, wallMat(sideDoorW, H - sideDoorH));

    // 正面大窗：宽度约占墙宽 70%，左右墙垛完全对称。
    const winW = W * 0.70;
    const winH = H * 0.55;
    const sillH = 3 * S;
    const frontZ = D / 2 - wallT / 2;
    const winL = -winW / 2;
    const winR = winW / 2;
    const winTop = sillH + winH;
    const pierW = (W - winW) / 2;

    // 【贴图平铺·正面墙】窗左右墙垛、窗下/窗上墙按各自宽×高平铺，与侧墙纹理密度统一。
    addBox(pierW, H, wallT, -W / 2 + pierW / 2, H / 2, frontZ, wallMat(pierW, H));
    addBox(pierW, H, wallT, W / 2 - pierW / 2, H / 2, frontZ, wallMat(pierW, H));
    addBox(winW, sillH, wallT, 0, sillH / 2, frontZ, wallMat(winW, sillH));
    addBox(winW, H - winTop, wallT, 0, winTop + (H - winTop) / 2, frontZ, wallMat(winW, H - winTop));

    // 木色窗框（不封玻璃，方便看到柜台和店内）
    const trim = 0.12;
    // 【贴图平铺·窗框】木条细长：按"长边×短边"主面算 repeat，长条沿长度多铺、细边至少 1 次，木纹不拉伸。
    addBox(winW + trim * 2, trim, 0.18, 0, sillH, frontZ + 0.08, woodMat(winW + trim * 2, trim), false);
    addBox(winW + trim * 2, trim, 0.18, 0, winTop, frontZ + 0.08, woodMat(winW + trim * 2, trim), false);
    addBox(trim, winH, 0.18, winL, sillH + winH / 2, frontZ + 0.08, woodMat(winH, trim), false);
    addBox(trim, winH, 0.18, winR, sillH + winH / 2, frontZ + 0.08, woodMat(winH, trim), false);

    // 【v25 大窗外框改 wood3】在正面大窗四周的外墙面上加一圈 wood3 木框把大窗框住，
    //   比原细木框更粗、贴外墙面(wallT 外沿)，纯装饰不挖洞、collide=false，不改旧几何体/碰撞/landables。
    {
      const bw = 0.96;                       // 外框条宽度（v24 加粗到原来 3 倍 0.32→0.96；框条只向外扩，不遮窗洞）
      const bz = D / 2 + 0.05;                // 贴正面外墙面、略外凸
      const bzT = 0.18;                       // 框条厚度
      const outW = winW + bw * 2;             // 上下横档总长（略超出窗左右缘）
      // 上下横档（贴在窗上墙 / 窗下墙表面）
      addBox(outW, bw, bzT, 0, winTop + bw / 2, bz, wood3Mat(outW, bw), false);
      addBox(outW, bw, bzT, 0, sillH - bw / 2, bz, wood3Mat(outW, bw), false);
      // 左右竖档（贴在左右墙垛表面，长度覆盖整个窗高）
      addBox(bw, winH + bw * 2, bzT, winL - bw / 2, sillH + winH / 2, bz, wood3Mat(winH + bw * 2, bw), false);
      addBox(bw, winH + bw * 2, bzT, winR + bw / 2, sillH + winH / 2, bz, wood3Mat(winH + bw * 2, bw), false);
    }
    // 【打回重做 / 本轮再改】已撤销上一轮加在正面大窗的十字木格与玻璃；
    //   装饰木格窗改在【右墙门右侧实墙】挖贯穿洞制作（见上方后段墙拆分与下方【新增建模 C】），室内外可见。

    // 右侧门门框
    // 【wood2 贴图】门框/门板改用户新增的 wood2_pixel：竖框"高×厚"、横楣"门宽×厚"、门板"高×宽"，各自尺寸适配平铺。
    addBox(0.18, sideDoorH, trim, W / 2 + 0.08, sideDoorH / 2, sideDoorBackZ, wood2Mat(sideDoorH, trim), false);
    addBox(0.18, sideDoorH, trim, W / 2 + 0.08, sideDoorH / 2, sideDoorFrontZ, wood2Mat(sideDoorH, trim), false);
    addBox(0.18, trim, sideDoorW + trim * 2, W / 2 + 0.08, sideDoorH, sideDoorCenterZ, wood2Mat(sideDoorW + trim * 2, trim), false);

    // 向外打开的木门板
    const doorPivot = new THREE.Group();
    doorPivot.position.set(W / 2 + 0.1, 0, sideDoorBackZ);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, sideDoorH, sideDoorW), wood2Mat(sideDoorH, sideDoorW));
    doorPanel.position.set(0, sideDoorH / 2, -sideDoorW / 2);
    doorPivot.add(doorPanel);
    // 【v25 新增·深黄门把手】装在门板自由端(远离铰链侧)中上位置；门板内外两面各一组，作为 doorPanel 子对象随门一起旋转。
    //   门板局部坐标：厚 x∈[-0.06,0.06]、高 y∈[-sideDoorH/2,sideDoorH/2]、宽 z∈[-sideDoorW/2,sideDoorW/2]；
    //   铰链在 pivot(z=0)、自由端在 z=-sideDoorW 侧 → 把手 z≈-sideDoorW/2+0.35 靠自由端，y=sideDoorH*0.1(绝对高约门高 60%)。
    {
      const MAT_HANDLE = new THREE.MeshToonMaterial({ color: 0xb8860b }); // 深金黄
      const hz = -sideDoorW / 2 + 0.35;
      const hy = sideDoorH * 0.1;
      for (const side of [1, -1]) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), MAT_HANDLE);
        base.rotation.z = Math.PI / 2; // 圆柱轴转到 x(门板法线)方向，圆面贴门板
        base.position.set(side * 0.09, hy, hz);
        doorPanel.add(base);
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 10), MAT_HANDLE);
        knob.rotation.z = Math.PI / 2;
        knob.position.set(side * 0.21, hy, hz);
        doorPanel.add(knob);
        // 【v26】两端各加一颗与鸟头差不多大的圆球(鸟头 SphereGeometry 半径 0.27)：球心在握把外端、与握把重叠衔接
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), MAT_HANDLE);
        ball.position.set(side * 0.38, hy, hz);
        doorPanel.add(ball);
      }
    }
    doorPivot.rotation.y = -1.05;
    store.add(doorPivot);

    // 【v26 新增·室内顶灯】屋子内部正中央、贴天花板(屋顶底面 y=H)下方的一块正方形薄灯。
    //   仅建模、不接真实光源；后期可按 name="ceiling-light" 取到该 mesh 位置挂 PointLight。
    {
      const lampY = H - 0.35;                 // 屋顶底面 y=H，灯贴其下方
      const frame = addBox(3.3, 0.12, 3.3, 0, lampY, 0,
        new THREE.MeshToonMaterial({ color: 0x8a7a52 }), false); // 深色底框
      frame.name = "ceiling-light-frame";
      const lamp = addBox(3.0, 0.16, 3.0, 0, lampY - 0.02, 0,
        new THREE.MeshToonMaterial({ color: 0xfff3c4 }), false); // 暖白发光面
      lamp.name = "ceiling-light";
    }

    // 【v26 新增·墙壁灯光开关】左侧墙内壁、靠柜台一侧；仅建模，后期可按 name="light-switch" 绑定开关灯逻辑。
    //   addBox 用 collide=false，不新增碰撞盒；两件均随 store 进入 addedRoots 销毁。
    {
      const innerX = -W / 2 + wallT;          // 左墙内表面 x
      const swZ = D / 2 - wallT - 3.0;        // 靠柜台侧（≈counterZ）
      const swY = 4;                          // 开关离地高度
      const plate = addBox(0.12, 0.9, 0.7, innerX + 0.06, swY, swZ,
        new THREE.MeshToonMaterial({ color: 0xf2ede0 }), false); // 米白面板
      plate.name = "light-switch-plate";
      const btn = addBox(0.1, 0.34, 0.4, innerX + 0.17, swY, swZ,
        new THREE.MeshToonMaterial({ color: 0x8a8a7a }), false); // 灰色翘板
      btn.name = "light-switch";
    }

    // 白色柜台：贴正面窗下墙，高度增加；鸟可以飞到柜台上停住。
    const counterW = winW * 1;
    const counterH = 5;
    const counterD = 5;
    const counterZ = D / 2 - wallT - counterD / 2 - 0.03;
    // 【v19 wood3 贴图】柜台改用 wood3_pixel：柜体按主面"宽×高"、台面按"宽×深"平铺，尺寸自适应不拉伸；碰撞/可降落登记不变。
    const counter = addBox(
      counterW, counterH, counterD,
      0, counterH / 2, counterZ,
      wood3Mat(counterW, counterH), true
    );
    counter.name = "landable-counter";
    landables.push(counter);

    const counterTop = addBox(
      counterW + 0.12, 0.1, counterD + 0.12,
      0, counterH + 0.05, counterZ,
      wood3Mat(counterW + 0.12, counterD + 0.12), false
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
    // 【v19 wood3 贴图·货架(柜子)】柜子改用 wood3_pixel：木板按主面宽×进深算 repeat，背板/层板较宽多铺，侧板窄少铺，木纹密度统一。
    // 背板（装饰，贴墙，不参与碰撞）
    addBox(shelfX1 - shelfX0, shelfH, shelfBackT, 0, shelfCenterY, -D / 2 + wallT + 0.06 * SHELF_SCALE, wood3Mat(shelfX1 - shelfX0, shelfH), false);
    // 左右侧板
    addBox(shelfSideT, shelfH, shelfDepth, shelfX0 + shelfSideT / 2, shelfCenterY, shelfZc, wood3Mat(shelfDepth, shelfH), false);
    addBox(shelfSideT, shelfH, shelfDepth, shelfX1 - shelfSideT / 2, shelfCenterY, shelfZc, wood3Mat(shelfDepth, shelfH), false);
    // 五块层板【本轮改动】每块登记为可降落表面（landables），鸟点击即可飞上任意一层站立
    for (const by of shelfBoardYs) {
      const board = addBox(shelfX1 - shelfX0, shelfBoardT, shelfDepth, 0, by, shelfZc, wood3Mat(shelfX1 - shelfX0, shelfDepth), false);
      board.name = "landable-shelf";
      landables.push(board);
    }
    // 【v10 改动】货架整体碰撞盒：宽度回退到 0.8W、进深加大往屋内延伸，maxZ 随加深后移（已含 STORE_Z 偏移）
    // 【v34 飞行碰撞】整体盒只用于地面行走阻挡(noFly)，飞行碰撞改为下面的真实板件盒，避免飞到层板上被整体盒挡住
    colliders.push({
      minX: STORE_X + shelfX0 - 0.1, maxX: STORE_X + shelfX1 + 0.1,
      minZ: STORE_Z + (-D / 2 + wallT), maxZ: STORE_Z + (shelfZc + shelfDepth / 2),
      minY: 0, maxY: shelfH,
      noFly: true,
      walkFloorOnly: true   // 【v38】仅在地面走路时阻挡；站在层板上走路改用下面背板/侧板/商品真实盒
    });
    // 飞行用真实板件碰撞盒：背板 + 左右侧板 + 每块层板（薄板；踩在板顶时脚底=maxY 不会误判碰撞）
    const shelfBackZc = -D / 2 + wallT + 0.06 * SHELF_SCALE;
    colliders.push(
      { // 背板
        minX: STORE_X + shelfX0, maxX: STORE_X + shelfX1,
        minZ: STORE_Z + shelfBackZc - shelfBackT / 2, maxZ: STORE_Z + shelfBackZc + shelfBackT / 2,
        minY: 0, maxY: shelfH
      },
      { // 左侧板
        minX: STORE_X + shelfX0, maxX: STORE_X + shelfX0 + shelfSideT,
        minZ: STORE_Z + shelfZc - shelfDepth / 2, maxZ: STORE_Z + shelfZc + shelfDepth / 2,
        minY: 0, maxY: shelfH
      },
      { // 右侧板
        minX: STORE_X + shelfX1 - shelfSideT, maxX: STORE_X + shelfX1,
        minZ: STORE_Z + shelfZc - shelfDepth / 2, maxZ: STORE_Z + shelfZc + shelfDepth / 2,
        minY: 0, maxY: shelfH
      }
    );
    for (const by of shelfBoardYs) {
      colliders.push({
        minX: STORE_X + shelfX0, maxX: STORE_X + shelfX1,
        minZ: STORE_Z + shelfZc - shelfDepth / 2, maxZ: STORE_Z + shelfZc + shelfDepth / 2,
        minY: by - shelfBoardT / 2, maxY: by + shelfBoardT / 2
      });
    }

    // 货架上层板零散摆放的方块商品（不密集）：
    //   【v19 星露谷像素材质】饮料=橙汽水瓶(像素竖纹)+金盖、零食盒=番茄红包装(格纹)、书本=深蓝封面(格纹)，均纯代码着色无贴图。
    //   【本轮改动】摆放不再等距规律：每层 x 位置错落、类型打乱；每件新增独立尺寸系数 ss(0.8~1.3)，大小有变化。
    const shelfGoods = [
      // [层板索引, 层板上的 x 位置, 类型, 尺寸系数]
      [0, -6.1, "drink", 1.10], [0, -4.5, "snack", 0.85], [0, -2.9, "book", 1.20], [0, -0.6, "drink", 0.90], [0, 1.4, "snack", 1.15], [0, 3.8, "book", 0.80], [0, 6.2, "drink", 1.00],
      [1, -5.8, "book",  1.05], [1, -3.9, "drink", 0.90], [1, -2.2, "snack", 1.25], [1, 0.3, "book", 0.85],  [1, 2.0, "drink", 1.10], [1, 4.4, "snack", 0.95], [1, 6.0, "book", 1.20],
      [2, -6.4, "snack", 1.15], [2, -4.2, "book", 0.90],  [2, -2.6, "drink", 1.30], [2, -0.2, "snack", 0.80], [2, 1.8, "book", 1.05], [2, 4.1, "drink", 0.95], [2, 5.9, "snack", 1.20],
      [3, -5.9, "drink", 0.85], [3, -4.8, "book", 1.10],  [3, -2.3, "snack", 0.95], [3, -0.9, "drink", 1.25], [3, 1.1, "snack", 0.90], [3, 3.5, "book", 1.15], [3, 6.3, "drink", 1.00],
      [4, -6.2, "book",  1.20], [4, -4.0, "drink", 0.90], [4, -2.0, "snack", 1.10], [4, 0.5, "book", 0.85],  [4, 2.4, "drink", 1.30], [4, 4.6, "snack", 0.95], [4, 6.1, "book", 1.05],
    ];
    // 【v20 无规律选取】按商品在 shelfGoods 里的序号 gi 挑：
    //   GLASS_BOTTLES → 3 个饮料瓶保留透明玻璃瓶身 + 换蓝色盖；RECOLOR_BOXES → 3 个正方体零食盒换成绿色。
    //   索引是人为打散的固定值（非按层/等距），视觉上无规律；索引对应的商品类型已核对无误。
    const GLASS_BOTTLES = new Set([8, 21, 32]);   // 这 3 个 gi 都是 drink
    const RECOLOR_BOXES = new Set([4, 17, 30]);   // 这 3 个 gi 都是 snack（正方体零食盒）
    // 【v10 改动】货架向屋内加深后，商品不再全挤在同一进深线上：
    //   按商品序号在进深方向分三档（靠墙 / 居中 / 靠屋内）错落摆放，视觉更自然；碰撞盒同步跟随 gz。
    for (let gi = 0; gi < shelfGoods.length; gi++) {
      const [bi, gx, type, ss] = shelfGoods[gi];
      const topY = shelfBoardYs[bi] + shelfBoardT / 2; // 层板顶面高度（按放大后的板厚）
      const gxScaled = gx * SHELF_SCALE;                // 商品 x 等比缩放
      const s = SHELF_SCALE * ss;                       // 每件商品独立尺寸系数，大小不再一致
      const gz = shelfZc + ((gi % 3) - 1) * shelfDepth * 0.22; // 【改动】进深方向三档错落
      // 【v20 仅换材质】尺寸/坐标/碰撞盒不变：3 个瓶子透明瓶身+蓝盖、3 个正方体零食盒换绿，花纹缩小且不规律。
      if (type === "drink") {
        const isGlass = GLASS_BOTTLES.has(gi);
        addBox(0.45 * s, 0.7 * s, 0.45 * s, gxScaled, topY + 0.35 * s, gz,
          isGlass ? MAT_PIXEL_DRINK_GLASS : MAT_PIXEL_DRINK, false);   // 瓶身：保留3个透明 / 其余橙汽水
        addBox(0.22 * s, 0.12 * s, 0.22 * s, gxScaled, topY + 0.76 * s, gz,
          isGlass ? MAT_PIXEL_CAP_BLUE : MAT_PIXEL_DRINK_CAP, false); // 盖：透明瓶换蓝盖 / 其余金盖
      } else if (type === "snack") {
        addBox(0.65 * s, 0.45 * s, 0.5 * s, gxScaled, topY + 0.225 * s, gz,
          RECOLOR_BOXES.has(gi) ? MAT_PIXEL_SNACK_GREEN : MAT_PIXEL_SNACK, false); // 正方体零食盒：3个换绿 / 其余番茄红，均不规律花纹
      } else {
        addBox(0.55 * s, 0.12 * s, 0.75 * s, gxScaled, topY + 0.06 * s, gz, MAT_PIXEL_BOOK, false);     // 平放小书本（深蓝封面）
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
    // 【新增建模 B】柜台顶面上的大零食储物罐
    //   【本次改动3】方块拼接改为 THREE.CylinderGeometry 圆柱；整体移到柜台左侧；各圆柱 mesh 加入 store（store 已在 addedRoots），随 store 一起销毁。
    //   【本次再放大】罐子整体尺寸放大 JAR_SCALE=1.6 倍（半径与堆叠高度同步）。
    //   【v19 星露谷像素材质】仅换材质不改几何：底座=暖木竖纹、罐内糖果=点阵、罐盖=暖红格纹，玻璃罐身保留半透明 MAT_GLASS。
    // ------------------------------------------------------------------------
    const jarX = -6, jarZ = counterZ;   // 【改动】由右侧 2.5 移到柜台左侧（负值一侧）
    const jarBaseY = counterH + 0.1;     // 柜台顶面高度
    const JAR_SCALE = 1.6;              // 【本次再放大】罐子整体放大系数
    // 圆柱底座（v19 暖木竖纹）
    const jarBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75 * JAR_SCALE, 0.75 * JAR_SCALE, 0.18 * JAR_SCALE, 20),
      MAT_PIXEL_JAR_BASE
    );
    jarBase.position.set(jarX, jarBaseY + 0.09 * JAR_SCALE, jarZ);
    store.add(jarBase);
    // 罐内零食块（圆柱，v19 糖果点阵）
    const jarSnack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3 * JAR_SCALE, 0.3 * JAR_SCALE, 0.6 * JAR_SCALE, 16),
      MAT_PIXEL_JAR_FOOD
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
    // 【v20 改动】罐盖改用 wood3 木纹贴图（同柜子/柜台，底部裁10%）；几何体/landable 登记与碰撞完全不变。
    const jarLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.625 * JAR_SCALE, 0.625 * JAR_SCALE, 0.22 * JAR_SCALE, 24),
      wood3Mat(1.25 * JAR_SCALE, 0.22 * JAR_SCALE) // 按罐盖直径×高自适应平铺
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
    // 【贴图平铺·装饰窗木框】横档按"窗宽×条宽"、竖档按"窗高×条宽"，细木条至少铺 1 次不拉伸。
    // 外框四根（上下横档 + 左右竖档），贯穿墙厚
    addBox(wallSpanX, fr, decoWinW + fr * 2, rightWallX, decoWinY + decoWinH / 2, decoWinZ, woodMat(decoWinW + fr * 2, fr), false);
    addBox(wallSpanX, fr, decoWinW + fr * 2, rightWallX, decoWinY - decoWinH / 2, decoWinZ, woodMat(decoWinW + fr * 2, fr), false);
    addBox(wallSpanX, decoWinH, fr, rightWallX, decoWinY, decoWinZ - decoWinW / 2, woodMat(decoWinH, fr), false);
    addBox(wallSpanX, decoWinH, fr, rightWallX, decoWinY, decoWinZ + decoWinW / 2, woodMat(decoWinH, fr), false);
    // 中间十字格条（分成四格），贯穿墙厚
    addBox(wallSpanX, decoWinH, fr * 0.7, rightWallX, decoWinY, decoWinZ, woodMat(decoWinH, fr * 0.7), false); // 竖梃
    addBox(wallSpanX, fr * 0.7, decoWinW, rightWallX, decoWinY, decoWinZ, woodMat(decoWinW, fr * 0.7), false); // 横梃
    // 玻璃嵌在框内（贯穿墙厚、半透明 MAT_GLASS，室内外都能看到、封闭死不可通行）
    addBox(wallT + 0.06, decoWinH, decoWinW, rightWallX, decoWinY, decoWinZ, MAT_GLASS, false);
    // 【v34 飞行碰撞】封闭装饰窗玻璃登记为实体盒（高空，不影响地面行走），飞行不会穿窗而过
    colliders.push({
      minX: STORE_X + rightWallX - wallT / 2, maxX: STORE_X + rightWallX + wallT / 2,
      minZ: STORE_Z + decoWinZ - decoWinW / 2, maxZ: STORE_Z + decoWinZ + decoWinW / 2,
      minY: decoWinY - decoWinH / 2, maxY: decoWinY + decoWinH / 2
    });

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
    // 【v21 改动·贴图平铺·篱笆】围栏改用 wood3 木纹（与柜子/柜台/罐盖一致，底部裁10%深边）；
    //   柱按"高×柱宽"、横杆按"杆长×杆厚"，细构件 repeat 小、木纹密度与其他木件一致。仅换材质引用，几何/坐标/碰撞不变。
    const MAT_FENCE_POST_PIXEL = wood3Mat(fenceH, 0.25);   // 柱主面：高 fenceH × 宽 0.25
    const MAT_FENCE_RAIL_PIXEL = wood3Mat(10, 0.14);       // 横杆主面：长 10 × 厚 0.14
    // 沿前边一排（z = 21，x 从 -21 到 -11）
    for (const px of [-21, -17, -13, -11]) {
      const post = new THREE.Mesh(fencePostGeo, MAT_FENCE_POST_PIXEL);
      post.position.set(px, fenceH / 2, fenceZ0); // 【改动】柱中心随新高度上移
      fence.add(post);
    }
    for (const ry of [0.45 * fenceRailRatio, 0.9 * fenceRailRatio]) { // 【改动】上下横杆同步加高
      const rail = new THREE.Mesh(fenceRailXGeo, MAT_FENCE_RAIL_PIXEL);
      rail.position.set(-16, ry, fenceZ0); // 横杆中心 x = (-21 + -11) / 2
      fence.add(rail);
    }
    // 沿左边一排（x = -21，z 从 17 到 11，拐角柱已在上排添加）
    for (const pz of [17, 13, 11]) {
      const post = new THREE.Mesh(fencePostGeo, MAT_FENCE_POST_PIXEL);
      post.position.set(fenceX0, fenceH / 2, pz); // 【改动】柱中心随新高度上移
      fence.add(post);
    }
    for (const ry of [0.45 * fenceRailRatio, 0.9 * fenceRailRatio]) { // 【改动】上下横杆同步加高
      const rail = new THREE.Mesh(fenceRailZGeo, MAT_FENCE_RAIL_PIXEL);
      rail.position.set(fenceX0, ry, 16);  // 横杆中心 z = (21 + 11) / 2
      fence.add(rail);
    }
    scene.add(fence);
    addedRoots.push(fence);
    // 两段篱笆的薄板碰撞盒（防止小鸟穿栅栏）；【改动】新增 maxY 字段记录篱笆新高度，
    // 水平覆盖范围保持与柱子/横杆一致（maxY 不参与现有 2D 碰撞判定，故不影响游戏逻辑）。
    const fenceHalfT = 0.15; // 碰撞半厚，覆盖柱子 0.25 与横杆 0.14
    colliders.push(
      { minX: fenceX0 - fenceHalfT, maxX: -11 + fenceHalfT, minZ: fenceZ0 - fenceHalfT, maxZ: fenceZ0 + fenceHalfT, minY: 0, maxY: fenceH },
      { minX: fenceX0 - fenceHalfT, maxX: fenceX0 + fenceHalfT, minZ: 11 - fenceHalfT, maxZ: fenceZ0 + fenceHalfT, minY: 0, maxY: fenceH }
    );

    // ------------------------------------------------------------------------
    // 4. 店门口：长桌 + 长凳（整体 1.7 倍，原 1.5）
    // ------------------------------------------------------------------------
    // 【贴图平铺·桌椅】桌面/凳面按"长×宽"顶面、腿按"高×厚"，尺寸各异各自适配木纹密度。
    const T = 3;
    const tableX = -6.6, tableZ = 10;
    const tableTopH = 0.95 * T;
    const table = new THREE.Mesh(new THREE.BoxGeometry(4.5 * T, 0.25 * T, 1.6 * T), woodMat(4.5 * T, 1.6 * T));
    table.position.set(tableX, tableTopH, tableZ);
    table.name = "landable-table";
    scene.add(table);
    addedRoots.push(table);
    landables.push(table);
    // 【v34 飞行碰撞】桌面实体盒（高度高，不影响地面行走）；踩在桌面上时脚底=maxY 不会误判
    colliders.push({
      minX: tableX - 4.5 * T / 2, maxX: tableX + 4.5 * T / 2,
      minZ: tableZ - 1.6 * T / 2, maxZ: tableZ + 1.6 * T / 2,
      minY: tableTopH - 0.125 * T, maxY: tableTopH + 0.125 * T
    });

    for (const dx of [-2.0 * T, 2.0 * T]) {
      for (const dz of [-0.6 * T, 0.6 * T]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22 * T, 0.85 * T, 0.22 * T), woodMat(0.22 * T, 0.85 * T));
        leg.position.set(tableX + dx, 0.42 * T, tableZ + dz);
        scene.add(leg);
        addedRoots.push(leg);
        colliders.push({
          minX: leg.position.x - 0.18, maxX: leg.position.x + 0.18,
          minZ: leg.position.z - 0.18, maxZ: leg.position.z + 0.18,
          minY: leg.position.y - 0.425 * T, maxY: leg.position.y + 0.425 * T
        });
      }
    }

    const benchTopH = 0.55 * T;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8 * T, 0.22 * T, 0.8 * T), woodMat(3.8 * T, 0.8 * T));
    bench.position.set(tableX, benchTopH, tableZ + 2.8 * T);
    bench.name = "landable-bench";
    scene.add(bench);
    addedRoots.push(bench);
    landables.push(bench);
    for (const dx of [-1.6 * T, 1.6 * T]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22 * T, 0.45 * T, 0.55 * T), woodMat(0.55 * T, 0.45 * T));
      leg.position.set(tableX + dx, 0.22 * T, bench.position.z);
      scene.add(leg);
      addedRoots.push(leg);
    }
    colliders.push({
      minX: bench.position.x - 1.9 * T, maxX: bench.position.x + 1.9 * T,
      minZ: bench.position.z - 0.4 * T, maxZ: bench.position.z + 0.4 * T,
      minY: 0, maxY: benchTopH + 0.11 * T
    });

    const chair = new THREE.Group();
    const chairX = -15.8, chairZ = 10;
    chair.position.set(chairX, 0, chairZ);
    const seatH = 0.55 * T;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2 * T, 0.15 * T, 1.1 * T), woodMat(1.2 * T, 1.1 * T));
    seat.position.set(0, seatH, 0);
    seat.name = "landable-chair-seat";
    chair.add(seat);
    landables.push(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.2 * T, 1.0 * T, 0.12 * T), woodMat(1.2 * T, 1.0 * T));
    back.position.set(0, seatH + 0.45 * T, -0.5 * T);
    chair.add(back);
    for (const dx of [-0.5 * T, 0.5 * T]) {
      const legA = new THREE.Mesh(new THREE.BoxGeometry(0.12 * T, 0.62 * T, 0.12 * T), woodMat(0.12 * T, 0.62 * T));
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
      minY: 0, maxY: seatH + 0.075 * T
    });
    // 椅背单独实体盒（高 1.5~4.5，细薄、只拦飞行，不影响坐面降落）
    colliders.push({
      minX: chairX - 0.6 * T, maxX: chairX + 0.6 * T,
      minZ: chairZ - 0.5 * T - 0.06 * T, maxZ: chairZ - 0.5 * T + 0.06 * T,
      minY: seatH + 0.45 * T - 0.5 * T, maxY: seatH + 0.45 * T + 0.5 * T
    });

    // ------------------------------------------------------------------------
    // 【v39 清理】旧版“8 个漂浮收集物 + 自动拾取”整段已删除（含变量 collectibles / collected / gameEnded），
    //   现在的收集系统完全在下方 v35 模块内实现，由 E 键交互驱动，不再有自动拾取。
    // ------------------------------------------------------------------------
    // ========================================================================
    // 【v21 新增装饰植物】仅新增建模：旧几何体/坐标/碰撞盒/原有 landables/材质配置/游戏逻辑全部不动。
    //   全部用很小的 Box 方块堆叠组合 + MeshToonMaterial 纯色平涂像素风，无贴图、无外部图片；
    //   每块尺寸与位置带微小随机差异，避免整齐网格感；纯视觉装饰，小鸟可穿过（不新增任何碰撞盒）。
    //   两个植物 Group 均加入 addedRoots，destroy() 会 traverse 释放全部方块 geometry。
    // ========================================================================
    const MAT_VINE_MAIN    = new THREE.MeshToonMaterial({ color: 0x397025 }); // 藤蔓主色 深绿
    const MAT_VINE_LEAF    = new THREE.MeshToonMaterial({ color: 0x62b842 }); // 叶片点缀 浅绿
    const MAT_LOTUS_LEAF   = new THREE.MeshToonMaterial({ color: 0x488c2e }); // 荷叶 中绿
    const MAT_LOTUS_STEM   = new THREE.MeshToonMaterial({ color: 0x2f5c1e }); // 荷梗 偏暗绿
    const MAT_LOTUS_FLOWER = new THREE.MeshToonMaterial({ color: 0xe898a2 }); // 荷花花瓣 淡粉（指定主色）
    // 【v22 精细建模·辅助色】仅在主色基础上增加叶脉/瓣尖/莲蓬等辅助色，主色维持指定值不变
    const MAT_LOTUS_VEIN   = new THREE.MeshToonMaterial({ color: 0x6fae4a }); // 荷叶放射叶脉 亮绿
    const MAT_LOTUS_PETAL_LIGHT = new THREE.MeshToonMaterial({ color: 0xf6c4cc }); // 内层花瓣 浅粉
    const MAT_LOTUS_PETAL_TIP   = new THREE.MeshToonMaterial({ color: 0xd9768e }); // 花瓣尖 深粉
    const MAT_LOTUS_SEEDPOD = new THREE.MeshToonMaterial({ color: 0xc9c94f }); // 莲蓬 黄绿
    const MAT_LOTUS_SEED    = new THREE.MeshToonMaterial({ color: 0x5b6b28 }); // 莲子 深绿
    // 确定性伪随机：同一 seed 结果固定（刷新不跳变），但空间分布看起来无规律
    const plantRand = (seed) => {
      const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };

    // ---------- ① 篱笆缠绕藤蔓【v22 重做】：一条深绿主茎连续螺旋缠绕篱笆杆/柱，随机选段缠绕、约60%覆盖，不缠满 ----------
    const vineGroup = new THREE.Group();
    let vineSeed = 0;
    const VINE_COVER = 0.6; // 覆盖度：每段被藤蔓缠绕的概率（其余段留空 → 不缠满）
    // 生成一枚藤蔓/叶片小方块：主茎块略大、叶片略小，尺寸带微小随机
    const addVineCube = (x, y, z, base, isLeaf) => {
      vineSeed += 1;
      const r = plantRand(vineSeed * 3.7 + x * 2.1 + z * 1.3);
      const sz = base * (0.82 + r * 0.36);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), isLeaf ? MAT_VINE_LEAF : MAT_VINE_MAIN);
      cube.position.set(x, y, z);
      vineGroup.add(cube);
    };
    // 【主干螺旋缠绕】沿杆/柱把路径切成多段，随机选约60%的段生成连续主茎：
    //   主茎由密集小方块串成连续螺旋线，绕在杆/柱表面外侧；选中的段两端各留一点空，形成断续缠绕感；
    //   主茎上随机点浅绿色小叶片。axis="x"/"z" 为横杆、axis="y" 为立柱。
    const vineRun = (axis, a0, a1, fixedA, fixedB, seedBase, radius) => {
      const SEG = 11;                        // 把杆长切成 11 段，逐段随机决定是否缠绕
      const STEP = 0.16;                     // 主茎方块间距（小 → 连续）
      const turnsPerSeg = 1.15;              // 每段螺旋圈数，形成缠绕纹
      for (let sg = 0; sg < SEG; sg++) {
        if (plantRand(seedBase + sg * 7.13) >= VINE_COVER) continue; // 【60%覆盖】未被选中的段留空
        const s0 = a0 + (a1 - a0) * (sg / SEG);
        const s1 = a0 + (a1 - a0) * ((sg + 1) / SEG);
        const segLen = Math.abs(s1 - s0);
        const n = Math.max(2, Math.round(segLen / STEP));
        for (let k = 0; k <= n; k++) {
          const t = k / n;
          const pos = s0 + (s1 - s0) * t;
          const theta = (sg + t) * turnsPerSeg * Math.PI * 2;
          let x, y, z;
          if (axis === "x") { x = pos; y = fixedA + Math.cos(theta) * radius; z = fixedB + Math.sin(theta) * radius; }
          else if (axis === "z") { z = pos; y = fixedA + Math.cos(theta) * radius; x = fixedB + Math.sin(theta) * radius; }
          else /* y 立柱 */ { y = pos; x = fixedA + Math.cos(theta) * radius; z = fixedB + Math.sin(theta) * radius; }
          addVineCube(x, y, z, 0.2, false); // 主茎方块（连续）
          // 叶片：沿主茎随机点缀浅绿小叶，叶尖略朝外
          if (plantRand(seedBase + sg * 3.1 + k * 1.7) > 0.72) {
            const ox = axis === "x" ? 0 : (axis === "z" ? Math.sign(x - fixedB) * 0.12 : Math.cos(theta) * 0.12);
            const oz = axis === "z" ? 0 : (axis === "x" ? Math.sign(z - fixedB) * 0.12 : Math.sin(theta) * 0.12);
            addVineCube(x + ox, y + 0.06, z + oz, 0.15, true);
          }
        }
      }
    };
    // 前排横杆（沿 x：x=-21→-11，中心 z=fenceZ0，高 ry）与左排横杆（沿 z：z=11→21，中心 x=fenceX0）
    for (const ry of [0.45 * fenceRailRatio, 0.9 * fenceRailRatio]) {
      vineRun("x", -21, -11, ry, fenceZ0, 11 + ry * 3, 0.12);  // 绕横杆半径略大于半杆厚(0.07)
      vineRun("z", 11, 21, ry, fenceX0, 23 + ry * 5, 0.12);
    }
    // 立柱：沿 y 从底到顶螺旋攀爬（半径略大于半柱宽 0.125）
    const vinePosts = [[-21, 21], [-17, 21], [-13, 21], [-11, 21], [-21, 17], [-21, 13], [-21, 11]];
    for (let pi = 0; pi < vinePosts.length; pi++) {
      const [px, pz] = vinePosts[pi];
      vineRun("y", 0.18, fenceH - 0.1, px, pz, 37 + pi * 9.7, 0.19);
    }
    scene.add(vineGroup);
    addedRoots.push(vineGroup);

    // ---------- ② 地块左后角 L 型荷花丛【v22 放大+精细建模】：整体放大到接近房子一半高(H/2=9)，参考真实形态 ----------
    const lotusGroup = new THREE.Group();
    const lotusLeaves = []; // 收集荷叶中心基板 mesh + 半径，稍后挑两片最大的登记为 landables
    const lotusFlowerAnchors = []; // v35：记录每朵荷花中心世界坐标，供鸟蛋定位
    let lotusSeed = 2000;
    // 小方块生成器：尺寸/位置微随机、可绕 y 微转，避免整齐网格
    const addLotusCube = (w, h, d, x, y, z, mat, spin) => {
      lotusSeed += 1;
      const jx = (plantRand(lotusSeed * 3.1) - 0.5) * 0.1;
      const jz = (plantRand(lotusSeed * 6.7) - 0.5) * 0.1;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      cube.position.set(x + jx, y, z + jz);
      if (spin) cube.rotation.y = plantRand(lotusSeed * 9.1) * Math.PI;
      lotusGroup.add(cube);
      return cube;
    };
    // 【v23·荷叶重做】不用层层堆叠，改为：一片薄的大圆盘(CylinderGeometry 扁圆柱)作叶面，
    //   盘面上用小像素方块点出放射纹路；圆盘带一个很小的倾斜角模拟微微倾斜弧度；
    //   用户要求「每个荷叶都可以停」→ 每片圆盘本体都登记为 landable（纹路子块不参与降落检测）。
    const makeLotusLeaf = (cx, cy, cz, R) => {
      // 薄圆盘叶面：半径 R、厚度仅 0.12（比上一版更薄）、20 段近似圆
      const disk = new THREE.Mesh(
        new THREE.CylinderGeometry(R, R, 0.12, 20),
        MAT_LOTUS_LEAF
      );
      // 微微倾斜弧度：两轴各一个很小的固定随机角(±0.06rad)，盘面略倾但不会翻
      disk.rotation.x = (plantRand(lotusSeed * 1.7 + cx) - 0.5) * 0.12;
      disk.rotation.z = (plantRand(lotusSeed * 2.9 + cz) - 0.5) * 0.12;
      disk.position.set(cx, cy, cz);
      // 盘面纹路小像素：纹路挂到圆盘子级，随盘面一起倾斜；中心点 + 8 条放射短线
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.14), MAT_LOTUS_STEM);
      hub.position.set(0, 0.08, 0);
      disk.add(hub);
      const VEINS = 8, PER = 3;
      for (let v = 0; v < VEINS; v++) {
        const ang = (v / VEINS) * Math.PI * 2 + 0.12;
        for (let s = 1; s <= PER; s++) {
          const rr = R * (s / (PER + 1)) * 0.92;
          const dot = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.04, 0.12),
            s === 2 ? MAT_LOTUS_STEM : MAT_LOTUS_VEIN // 纹路深浅交错
          );
          dot.position.set(Math.cos(ang) * rr, 0.08, Math.sin(ang) * rr);
          disk.add(dot);
        }
      }
      lotusGroup.add(disk);
      lotusSeed += 1;
      // 每片荷叶都能停：登记为可降落面（raycaster 用 intersectObjects(landables,false) 只测圆盘本体）
      disk.name = "landable-lotus-leaf";
      landables.push(disk);
    };
    // 【v23·荷花加密】仅 4 朵，花瓣适度加密（外层 8→10、内层 6→8），每朵更饱满密实。
    const makeLotusFlower = (cx, cy, cz, sc) => {
      lotusFlowerAnchors.push({ x: cx, y: cy, z: cz }); // v35：记录荷花坐标（仅新增记录，不改建模）
      for (let p = 0; p < 10; p++) {
        const ang = (p / 10) * Math.PI * 2;
        for (let s = 0; s < 3; s++) {
          const rr = (0.28 + s * 0.24) * sc, yy = cy + (0.1 + s * 0.3) * sc, pw = (0.34 - s * 0.06) * sc;
          const petal = addLotusCube(pw, 0.14 * sc, pw * 0.7, cx + Math.cos(ang) * rr, yy, cz + Math.sin(ang) * rr,
            s === 2 ? MAT_LOTUS_PETAL_TIP : MAT_LOTUS_FLOWER, false);
          petal.rotation.y = ang; petal.rotation.x = -0.5 - s * 0.12;
        }
      }
      for (let p = 0; p < 8; p++) {
        const ang = (p / 8) * Math.PI * 2 + 0.4;
        for (let s = 0; s < 2; s++) {
          const rr = (0.16 + s * 0.16) * sc, yy = cy + (0.28 + s * 0.28) * sc, pw = (0.24 - s * 0.04) * sc;
          const petal = addLotusCube(pw, 0.12 * sc, pw * 0.7, cx + Math.cos(ang) * rr, yy, cz + Math.sin(ang) * rr, MAT_LOTUS_PETAL_LIGHT, false);
          petal.rotation.y = ang; petal.rotation.x = -0.25;
        }
      }
      addLotusCube(0.46 * sc, 0.16 * sc, 0.46 * sc, cx, cy + 0.5 * sc, cz, MAT_LOTUS_SEEDPOD, false);
      for (let s = 0; s < 5; s++) {
        const ang = (s / 5) * Math.PI * 2;
        addLotusCube(0.1 * sc, 0.06 * sc, 0.1 * sc, cx + Math.cos(ang) * 0.16 * sc, cy + 0.6 * sc, cz + Math.sin(ang) * 0.16 * sc, MAT_LOTUS_SEED, false);
      }
    };
    // 【v23 布局】左后角铺开成一片（约占该角三分之一区域），沿角落两条边（后边 -z、左边 -x）延伸：
    //   房子占 x∈[-12.6,12.6]、z∈[-15,3]，圆盘半径≤1.9；中心夹紧 x≤-15、z≤-17.3，
    //   最坏边缘 x≤-13.1<-12.6、z≤-15.4<-15，严格不进房子、不越出地块。
    //   一叶一梗、彼此拉开间距（列/行距≈2.8），错位随机偏移，避免「挤在一起」。
    const lotusSpots = [];
    const COLS = [-20.6, -17.8, -15.0]; // 沿后边由角向房子方向延伸的 3 列
    const ROWS = [-20.6, -17.8, -15.3]; // 沿左边由角向房子方向延伸的 3 行（角两边都铺到）
    for (let r = 0; r < ROWS.length; r++) {
      for (let c = 0; c < COLS.length; c++) {
        // 奇数行错开半格形成梅花状错落；每点再叠随机偏移，避免整齐网格
        const stag = (r % 2 === 1) ? 0.6 : 0;
        const jx = (plantRand((r * 7 + c) * 2.3 + 0.7) - 0.5) * 0.7;
        const jz = (plantRand((r * 7 + c) * 4.7 + 1.3) - 0.5) * 0.7;
        // 双向安全夹紧：上界不进房子(x≤-15,z≤-17.3)，下界不越出草地(≥-19.8，含半径1.9后边缘≥-21.7>-22)
        lotusSpots.push([
          Math.max(-19.8, Math.min(COLS[c] + stag + jx, -15.0)),
          Math.max(-19.8, Math.min(ROWS[r] + jz, -17.3))
        ]);
      }
    }
    // 【v24 新增】沿两条边再补几片荷叶：① 左边一排(x≈-18.3)往前(+z)；② 后边一排(z≈-18.3)往右(+x)。
    //   安全边界（半径≤1.9）：左边 x∈[-19.8,-15.0] → 边缘 x+1.9≤-13.1<-12.6 不进房；
    //   后边 z∈[-19.8,-17.3] → 边缘 z+1.9≤-15.4<-15 不进房；
    //   前方止于 z≤6.5(边缘 8.4<左前角篱笆 z=11，不重叠)；右侧止于 x≤14(边缘 15.9<22，不越草地)。
    //   新增点沿用同一套高度/圆盘/梗/landable 逻辑；LOTUS_FLOWERS 仍只对应原 9 点，故新增点只长叶不开花。
    // ① 沿左边往前 —— v25 打散：原 x≈-18.3 一条直线、三片同高 → 各点 x 基准不同(横向错开)、高度显式高/矮交替。
    //   x 仍夹紧 ≤-15.0(边缘 x+1.9≤-13.7<-12.6 不进房)、≥-19.8(边缘≥-21.7>-22)；高度取三档区间内显式值。
    const LEFT_X = [-18.6, -16.3, -19.0, -17.0, -15.6];
    const LEFT_H = [8.2, 1.4, 5.0, 7.3, 1.2];
    const LEFT_Z = [-12, -7.5, -3, 1.5, 6];
    for (let k = 0; k < LEFT_Z.length; k++) {
      const pz = LEFT_Z[k];
      const jx = (plantRand(pz * 3.3 + 11.7) - 0.5) * 0.5;
      const jz = (plantRand(pz * 5.1 + 7.3) - 0.5) * 0.8;
      lotusSpots.push([
        Math.max(-19.8, Math.min(LEFT_X[k] + jx, -15.0)),
        Math.max(-19.8, Math.min(pz + jz, 6.5)),
        LEFT_H[k] // 第三项=显式高度覆盖，杜绝三片同高平行
      ]);
    }
    // ② 沿后边往右
    for (const px of [-12, -7.5, -3, 1.5, 6, 10.5]) {
      const jx = (plantRand(px * 2.7 + 5.9) - 0.5) * 0.8;
      const jz = (plantRand(px * 4.9 + 9.1) - 0.5) * 0.8;
      lotusSpots.push([
        Math.max(-19.8, Math.min(px + jx, 14.0)),
        Math.max(-19.8, Math.min(-18.3 + jz, -17.3))
      ]);
    }
    const LOTUS_FLOWERS = [0, 4, 6, 8]; // 只留 4 朵花，分散在角内
    for (let i = 0; i < lotusSpots.length; i++) {
      const [sx, sz, forcedH] = lotusSpots[i];
      const rh = plantRand(i * 13.7 + 4.2);
      // 高度错落：约 1/3 高株(6.5~9)、1/3 中株(3.5~5.5)、1/3 矮株(0.8~1.6)，高度区间不变
      let stalkH;
      if (forcedH !== undefined) stalkH = forcedH; // v25：左侧一排用显式高度，打散三片同高平行
      else if (rh > 0.66) stalkH = 6.5 + plantRand(i * 17.9) * 2.5;
      else if (rh > 0.33) stalkH = 3.5 + plantRand(i * 17.9) * 2.0;
      else stalkH = 0.8 + plantRand(i * 17.9) * 0.8;
      const R = 1.4 + plantRand(i * 19.1) * 0.5; // 薄圆盘半径 1.4~1.9
      // 一根独立荷梗从地面撑到叶底，略弯曲；一叶一梗、彼此分开
      const segs = Math.max(2, Math.round(stalkH / 0.8));
      for (let s = 0; s < segs; s++) {
        const yy = (s + 0.5) / segs * stalkH, bend = Math.sin(s * 0.5 + i) * 0.14;
        const sw = 0.12 + plantRand(i * 23.3 + s) * 0.05;
        addLotusCube(sw, stalkH / segs + 0.04, sw, sx + bend, yy, sz + bend * 0.5, MAT_LOTUS_STEM, false);
      }
      // 顶端一片薄圆盘荷叶（每片都可停，makeLotusLeaf 内部已登记 landable）
      makeLotusLeaf(sx, stalkH + 0.12, sz, R);
      // 四朵荷花：只在指定索引上，花梗略高于叶面
      if (LOTUS_FLOWERS.indexOf(i) !== -1) {
        const flowerTop = stalkH + 1.0 + plantRand(i * 43.9) * 0.5;
        const fs = Math.max(2, Math.round((flowerTop - stalkH) / 0.5));
        for (let s = 0; s < fs; s++) {
          addLotusCube(0.11, (flowerTop - stalkH) / fs + 0.03, 0.11, sx, stalkH + (s + 0.5) / fs * (flowerTop - stalkH), sz, MAT_LOTUS_STEM, false);
        }
        makeLotusFlower(sx, flowerTop, sz, 1.0 + plantRand(i * 47.3) * 0.25);
      }
    }
    // 【v23 改动】每片荷叶在 makeLotusLeaf 内已登记 landable，这里不再「只挑两片」。
    scene.add(lotusGroup);
    addedRoots.push(lotusGroup);

    // ========================================================================
    // 【v35 新增·收集物品系统建模】仅新增模型与状态，不改动上方任何旧场景/碰撞/landables
    //   所有模型直接加入 scene + addedRoots（destroy 自动清理）；显隐统一由 visible 控制。
    //   发光材质统一 MeshStandardMaterial（开启 emissive / emissiveIntensity）。
    // ========================================================================
    const collectGlowMat = (color, emissive, intensity) =>
      new THREE.MeshStandardMaterial({
        color, emissive, emissiveIntensity: intensity, roughness: 0.45, metalness: 0.15
      });

    // 定位锚点（世界坐标）
    const eggFlower = lotusFlowerAnchors.length >= 4
      ? lotusFlowerAnchors[3]
      : (lotusFlowerAnchors.length ? lotusFlowerAnchors[lotusFlowerAnchors.length - 1] : { x: -15.3, y: 7.71, z: -17.3 });
    colPos.egg.x = eggFlower.x;
    colPos.egg.y = eggFlower.y + 0.95;
    colPos.egg.z = eggFlower.z;
    colPos.nest.x = 9.2; colPos.nest.z = STORE_Z - 5.2;      // 与 v34 鸟巢同点
    colPos.nest.y = roofTopY;
    colPos.ice.x = colPos.nest.x; colPos.ice.z = colPos.nest.z;
    colPos.ice.y = roofTopY + 1.78;                          // 【v37】冰淇淋放大后抬高悬浮锚点
    colPos.candy.x = 6.5;                                    // 柜台右侧上方（柜台面 y=5.1，糖悬浮其上）
    colPos.candy.z = STORE_Z + counterZ;
    colPos.candy.y = counterH + 0.1 + 0.8;
    { // 发光方块：柜子第三层中间绿色商品（gi=17）正上方
      const s17 = SHELF_SCALE * 0.8;
      colPos.cube.x = STORE_X + (-0.2 * SHELF_SCALE);
      colPos.cube.y = shelfBoardYs[2] + shelfBoardT / 2 + 0.45 * s17 + 0.8;
      colPos.cube.z = STORE_Z + shelfZc + shelfDepth * 0.22;
    }

    const registerCollectRoot = (g, name) => {
      g.name = name;
      scene.add(g);
      addedRoots.push(g);
      return g;
    };

    // ---- 1. 鸟蛋（荷花上方，初始显示）----
    colEgg = new THREE.Group();
    {
      const mat = collectGlowMat(0xfff6e2, 0xffe0a0, 0.75);
      const eggMesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat);
      eggMesh.scale.set(0.85, 1.18, 0.85);
      colEgg.add(eggMesh);
    }
    colEgg.position.set(colPos.egg.x, colPos.egg.y, colPos.egg.z);
    registerCollectRoot(colEgg, "collect-egg");

    // ---- 2. 树枝（桌子左边底下，初始显示）----
    colBranch = new THREE.Group();
    {
      const mat = collectGlowMat(0x9b6a35, 0x6a3410, 0.55);
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 1.15, 7), mat);
      main.rotation.z = Math.PI / 2 - 0.16;
      colBranch.add(main);
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.55, 6), mat);
      twig.position.set(0.18, 0.13, 0.04);
      twig.rotation.z = -0.75;
      colBranch.add(twig);
    }
    colBranch.position.set(colPos.branch.x, colPos.branch.y, colPos.branch.z);
    registerCollectRoot(colBranch, "collect-branch");

    // ---- 3. 种子（桌子右边底下，初始隐藏；体型缩小）----
    colSeed = new THREE.Group();
    {
      const mat = collectGlowMat(0xc5953f, 0x7c4a12, 0.65);
      const seedMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat);
      seedMesh.scale.set(0.8, 1.2, 0.8);
      colSeed.add(seedMesh);
    }
    colSeed.position.set(colPos.seed.x, colPos.seed.y, colPos.seed.z);
    colSeed.visible = false;
    registerCollectRoot(colSeed, "collect-seed");

    // ---- 4. 硬币（地块右侧门前，初始隐藏）----
    // 【v37】改为多层金属质感：主体金色高金属度 + 亮边外圈 + 内凹暗金面 + 浮雕菱形徽记 + 四颗铆珠
    colCoin = new THREE.Group();
    {
      const goldBody = new THREE.MeshStandardMaterial({
        color: 0xf7c948, emissive: 0xc98a12, emissiveIntensity: 0.55,
        metalness: 0.75, roughness: 0.22
      });
      const goldBright = new THREE.MeshStandardMaterial({
        color: 0xfff2b0, emissive: 0xffc23c, emissiveIntensity: 1.15,
        metalness: 0.85, roughness: 0.12
      });
      const goldDeep = new THREE.MeshStandardMaterial({
        color: 0xb5761a, emissive: 0x7a4a05, emissiveIntensity: 0.45,
        metalness: 0.7, roughness: 0.42
      });

      // 币身（圆面朝 ±Z 竖立）
      const coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 28), goldBody);
      coinMesh.rotation.x = Math.PI / 2;
      colCoin.add(coinMesh);

      // 外圈亮金轮缘（凸出币面，形成高光边）
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 28), goldBright);
      colCoin.add(rim);

      // 内外两面：内凹暗金面 + 浮雕徽记 + 四颗小铆珠（正反都做，旋转时两面都有细节）
      for (const sz of [-1, 1]) {
        // 内凹暗金盘面（略薄，比币面内收，形成台阶）
        const face = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.02, 24), goldDeep);
        face.rotation.x = Math.PI / 2;
        face.position.z = sz * 0.055;
        colCoin.add(face);
        // 浮雕菱形徽记（旋转 45° 的方片）
        const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.035), goldBright);
        emblem.rotation.z = Math.PI / 4;
        emblem.position.z = sz * 0.072;
        colCoin.add(emblem);
        // 徽记中心小凹点
        const coreDot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), goldDeep);
        coreDot.position.z = sz * 0.085;
        colCoin.add(coreDot);
        // 四颗铆珠（围绕徽记）
        for (const [ex, ey] of [[0.165, 0.0], [-0.165, 0.0], [0.0, 0.165], [0.0, -0.165]]) {
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), goldDeep);
          bead.position.set(ex, ey, sz * 0.068);
          colCoin.add(bead);
        }
      }
    }
    colCoin.position.set(colPos.coin.x, colPos.coin.y, colPos.coin.z);
    colCoin.visible = false;
    registerCollectRoot(colCoin, "collect-coin");

    // ---- 5. 蝗虫（节肢动物，硬币原挖掘点位，初始隐藏）----
    // 【v37】整体缩小(scale 0.58) + 改棕色系（土棕体/深棕足/浅褐翅）
    colBug = new THREE.Group();
    {
      const bodyMat = collectGlowMat(0x8b5a2e, 0x4a2a0c, 0.6);
      const limbMat = collectGlowMat(0x6b4423, 0x331d08, 0.5);
      const wingMat = collectGlowMat(0xa9814a, 0x5c3f1c, 0.45);
      const eyeMat = collectGlowMat(0x2a1c10, 0x140c04, 0.25);
      const V3 = THREE.Vector3;
      const limb = (ax, ay, az, bx, by, bz, r, mat) => {
        const a = new V3(ax, ay, az), b = new V3(bx, by, bz);
        const dir = new V3().subVectors(b, a);
        const len = dir.length();
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, len, 6), mat);
        mesh.position.copy(a).addScaledVector(dir, 0.5);
        mesh.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir.normalize());
        colBug.add(mesh);
        return mesh;
      };

      // 腹部（分节）+ 胸 + 头
      const abSegs = [[-0.30, 0.085], [-0.19, 0.11], [-0.07, 0.12]];
      for (const [zz, rr] of abSegs) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), bodyMat);
        s.position.set(0, 0.02, zz);
        s.scale.set(1, 0.8, 1.05);
        colBug.add(s);
      }
      const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), bodyMat);
      thorax.position.set(0, 0.03, 0.08);
      thorax.scale.set(1, 0.95, 1.15);
      colBug.add(thorax);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), bodyMat);
      head.position.set(0, 0.035, 0.25);
      colBug.add(head);
      for (const sx of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), eyeMat);
        eye.position.set(sx * 0.075, 0.075, 0.3);
        colBug.add(eye);
        // 触角（细长）
        limb(sx * 0.045, 0.1, 0.32, sx * 0.11, 0.31, 0.6, 0.009, limbMat);
        // 折叠的翅（两片，覆盖背部）
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.02, 0.52), wingMat);
        wing.position.set(sx * 0.065, 0.155, -0.09);
        wing.rotation.y = sx * 0.1;
        wing.rotation.z = -sx * 0.16;
        colBug.add(wing);
        // 大跳跃后腿：股节向上后折 + 胫节向下后斜
        const hipX = sx * 0.1, kneeX = sx * 0.225, footX = sx * 0.285;
        limb(hipX, 0.02, 0.1, kneeX, 0.23, -0.16, 0.036, limbMat);
        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), limbMat);
        knee.position.set(kneeX, 0.23, -0.16);
        colBug.add(knee);
        limb(kneeX, 0.23, -0.16, footX, -0.3, -0.48, 0.019, limbMat);
        // 前足 + 中足
        limb(sx * 0.075, -0.03, 0.2, sx * 0.145, -0.26, 0.25, 0.016, limbMat);
        limb(sx * 0.09, -0.02, 0.06, sx * 0.155, -0.28, 0.04, 0.016, limbMat);
      }
    }
    colBug.position.set(colPos.bug.x, colPos.bug.y, colPos.bug.z);
    colBug.scale.setScalar(0.58); // 【v37】整体缩小
    colBug.visible = false;
    registerCollectRoot(colBug, "collect-bug");

    // ---- 6. 糖（柜台右侧上方，初始显示；靠近按 E 拾取）----
    // 【v37】恢复糖物品：位置=柜台右半段上方，与“有个罐子”提示共存（靠近糖优先显示拾取糖）
    colCandy = new THREE.Group();
    {
      const mat = collectGlowMat(0xff7fb0, 0xd62e73, 0.7);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat);
      body.scale.set(0.95, 0.85, 0.95);
      colCandy.add(body);
      // 糖纸两端扭结
      const wrapMat = collectGlowMat(0xffc2da, 0xe86a9a, 0.6);
      for (const sx of [-1, 1]) {
        const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 10), wrapMat);
        wrap.rotation.z = sx * Math.PI / 2;
        wrap.position.x = sx * 0.32;
        colCandy.add(wrap);
        // 糖纸卷边小环
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12), wrapMat);
        tie.rotation.y = Math.PI / 2;
        tie.position.x = sx * 0.2;
        colCandy.add(tie);
      }
    }
    colCandy.position.set(colPos.candy.x, colPos.candy.y, colPos.candy.z);
    registerCollectRoot(colCandy, "collect-candy");

    // ---- 7. 冰淇淋（鸟巢上面，初始隐藏；【v37】整体放大）----
    colIcecream = new THREE.Group();
    {
      const coneMat = collectGlowMat(0xd9a05a, 0x7a4a1a, 0.45);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 10), coneMat);
      cone.rotation.x = Math.PI; // 锥尖朝下
      cone.position.y = -0.2;
      colIcecream.add(cone);
      // 蛋筒口的卷边
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.035, 6, 14), coneMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.08;
      colIcecream.add(rim);
      const scoopMat = collectGlowMat(0xffa9c8, 0xe86a8a, 0.65);
      const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), scoopMat);
      scoop.position.y = 0.2;
      colIcecream.add(scoop);
      const cherryMat = collectGlowMat(0xff4646, 0xc01616, 0.7);
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), cherryMat);
      cherry.position.y = 0.48;
      colIcecream.add(cherry);
      colIcecream.scale.setScalar(1.5); // 【v37】整体放大 1.5 倍
    }
    colIcecream.position.set(colPos.ice.x, colPos.ice.y, colPos.ice.z);
    colIcecream.visible = false;
    registerCollectRoot(colIcecream, "collect-icecream");

    // ---- 8. 发光正方体（柜子第三层中间绿色物体上方，初始隐藏）----
    colCube = new THREE.Group();
    {
      const coreMat = collectGlowMat(0x7ef2ff, 0x2fd8ff, 2.0);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), coreMat);
      colCube.add(core);
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0x8ff6ff, emissive: 0x38e0ff, emissiveIntensity: 1.2,
        transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.3
      });
      const halo = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.94, 0.94), haloMat);
      colCube.add(halo);
    }
    colCube.position.set(colPos.cube.x, colPos.cube.y, colPos.cube.z);
    colCube.visible = false;
    registerCollectRoot(colCube, "collect-cube");

    // ---- 地面半透明 × 挖掘标记（半透明灰色，只作提示，不可收集；不抬高）----
    const makeDigMarker = (x, z, name) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0x9a9a9a, emissive: 0x555555, emissiveIntensity: 0.3,
        transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.9, metalness: 0.0
      });
      const barA = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.03, 0.2), mat);
      barA.rotation.y = Math.PI / 4;
      g.add(barA);
      const barB = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.03, 0.2), mat);
      barB.rotation.y = -Math.PI / 4;
      g.add(barB);
      g.position.set(x, 0.035, z);
      g.renderOrder = 2;
      scene.add(g);
      addedRoots.push(g);
      g.name = name;
      return g;
    };
    seedMarker = makeDigMarker(colPos.seed.x, colPos.seed.z, "dig-marker-seed");
    coinMarker = makeDigMarker(colPos.coin.x, colPos.coin.z, "dig-marker-coin");

    // 相机初始摆位（房子在中间，鸟在门口草地）
    camera.position.set(birdPos.x, 7, birdPos.z + 12);
    camera.lookAt(birdPos.x, birdPos.y + 0.9, birdPos.z);

    // ------------------------------------------------------------------------
    // 【v34 · 阴影属性】只设置 castShadow / receiveShadow，不新建任何 Light
    //   （灯光全部由外层 run-wagtail.html 统一创建，本模块绝不实例化光源）
    // ------------------------------------------------------------------------
    const setShadowFlags = (obj, cast, receive) => {
      if (!obj) return;
      obj.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = cast;
          child.receiveShadow = receive;
        }
      });
    };
    // Group 类：店铺、篱笆、藤蔓、荷花丛、椅子 → 子 mesh 全部投射+接收
    for (const g of [store, fence, vineGroup, lotusGroup, chair]) {
      setShadowFlags(g, true, true);
    }
    // 独立 mesh：桌子、长凳 → 投射+接收
    setShadowFlags(table, true, true);
    setShadowFlags(bench, true, true);
    // 地面：只接收阴影，不投射阴影
    if (ground) {
      ground.castShadow = false;
      ground.receiveShadow = true;
    }

    // 【室内灯迁移】灯模型(ceiling-light)已建好，现在由本模块创建室内聚光灯；HTML 只写环境光。
    ensureCeilingSpot();
  }

  // ============================================================================
  // 矩形碰撞：圆形小鸟 vs 一组 AABB，沿最浅穿透轴推出
  // 仅在地面行走（未飞行且高度接近地面）时调用
  // ============================================================================
  function resolveCollisions() {
    const bodyLo = birdPos.y;
    const bodyHi = birdPos.y + 1.0; // 行走时小鸟身体高度范围（脚底~头顶）
    for (const b of colliders) {
      // 【v34】高度过滤：门楣(门洞上方)、封闭高窗、商品、桌面等不与地面身体高度重叠的碰撞盒不再阻挡 → 可直接从门洞走出
      // 【v38】站在货架层板等高处走路同样生效：脚底 == 所站平台顶面 maxY，故用 0.03 容差视为不重叠（不会把脚下平台当障碍）；
      //   背板 / 侧板 / 墙面 / 高位商品盒照常挡住 → 不会再穿出货架背板。
      if (b.minY !== undefined && b.maxY !== undefined) {
        if (bodyHi <= b.minY + 0.02 || bodyLo >= b.maxY - 0.03) continue;
      }
      // 货架整体盒只用于地面阻挡(walkFloorOnly)：离开地面（站在层板上）时跳过，避免自己脚下整体盒把小鸟挡住
      if (b.walkFloorOnly && bodyLo >= 0.8) continue;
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
  // 【v34 飞行体积碰撞】把飞行中的小鸟近似为竖直小方盒，与带高度范围的碰撞盒做 AABB 检测。
  //   命中即结束飞行并让小鸟原地坠落（撞墙/撞屋顶/撞货架都不会再穿模）。
  //   注意：站在可降落面顶面时脚底 y == 盒顶 maxY，故用 >= maxY-0.02 视为不重叠，保证正常起降。
  // ============================================================================
  const FLY_BIRD_R = 0.38;
  const FLY_BIRD_H = 0.85;
  const _flyPos = new THREE.Vector3();
  function flightBlocked(x, y, z) {
    const hi = y + FLY_BIRD_H;
    for (const b of colliders) {
      if (b.noFly) continue;
      const bMinY = b.minY === undefined ? 0 : b.minY;
      const bMaxY = b.maxY === undefined ? 1e9 : b.maxY;
      if (hi <= bMinY + 0.001 || y >= bMaxY - 0.02) continue;
      if (x + FLY_BIRD_R <= b.minX || x - FLY_BIRD_R >= b.maxX) continue;
      if (z + FLY_BIRD_R <= b.minZ || z - FLY_BIRD_R >= b.maxZ) continue;
      return true;
    }
    return false;
  }

  // 贴顶滑行：如果小鸟上一帧在某个碰撞盒顶面之上(refY)，而本帧轨迹下压到该顶面以下，
  //   则把脚底钳在最高那个顶面上（从屋顶/桌面等顶面起飞时先沿顶面滑出边缘，不会被自己的落脚面挡住）。
  function flightSkimTop(x, z, refY) {
    let top = null;
    for (const b of colliders) {
      if (b.noFly) continue;
      const bMaxY = b.maxY === undefined ? 1e9 : b.maxY;
      if (bMaxY > refY + 0.05 || bMaxY < refY - 8) continue;
      if (x + FLY_BIRD_R <= b.minX || x - FLY_BIRD_R >= b.maxX) continue;
      if (z + FLY_BIRD_R <= b.minZ || z - FLY_BIRD_R >= b.maxZ) continue;
      if (top === null || bMaxY > top) top = bMaxY;
    }
    return top;
  }

  // 飞行轨迹：竖直方向前 35% 快速升到最高点(> 目标高度)，最后 65% 边水平移动边平滑落到目标点。
  //   v34：垂直起降式弧线 —— 先在原地升空再水平飞，避免刚起飞就被身旁高台边缘擦到；
  //   高点目标(如屋顶)也能先从上方越过檐口再落上去，不会从侧面/下方钻进屋顶。
  function flightPosAt(t, out) {
    // 原版抛物线：全程x/z同时前进，y用正弦做拱起，没有原地升空阶段
    const horiz = t * t * (3 - 2 * t); // 水平缓入缓出插值 0→1
    const apex = Math.max(flyFrom.y, flyTo.y) + flyPeak;
    // 正弦抛物线：t=0起点，t=0.5最高点，t=1落到目标高度
    const arc = Math.sin(t * Math.PI);
    const y = flyFrom.y + (apex - flyFrom.y) * arc + (flyTo.y - flyFrom.y) * t;

    out.set(
      flyFrom.x + (flyTo.x - flyFrom.x) * horiz,
      y,
      flyFrom.z + (flyTo.z - flyFrom.z) * horiz
    );
}
  // 给定飞行进度 t，算出带"贴顶滑行"修正后的候选位置
  function flightCandidateAt(t, prevY, out) {
    flightPosAt(t, out);
    const skimY = flightSkimTop(out.x, out.z, prevY);
    if (skimY !== null && out.y < skimY) out.y = skimY;
  }

  // ============================================================================
  // 起飞核心逻辑：由 NDC 坐标射线求落点，启动弧线飞行
  // 点击任意 landable 表面（地面/桌面/椅面/柜台/店内地板），鸟精确飞过去落下
  // ============================================================================
  function flyToNDC(ndc) {
    if (flying || gameWin) return; // 【v39】原 gameEnded 全部改为 gameWin
    raycaster.far = Infinity; // 点击飞行需要远距离射线，不能沿用站立检测的 3.2
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(landables, false);
    if (hits.length === 0) return;  // 点击的不是可降落表面 → 不飞行

    const hitObj = hits[0].object;
    const target = hits[0].point.clone();
    // 目标点限制在草地范围内；高度=被点击表面高度（桌面就落在桌面上）
    target.x = Math.max(-BOUND, Math.min(BOUND, target.x));
    target.z = Math.max(-BOUND, Math.min(BOUND, target.z));
    target.y = hits[0].point.y;
    // 【v34 屋顶】点到屋顶(含檐口侧面/边缘)时，落点统一对齐到屋顶顶面并夹在屋顶范围内
    if (hitObj && hitObj.name === "landable-roof" && roofSurface) {
      target.x = Math.max(roofSurface.minX, Math.min(roofSurface.maxX, target.x));
      target.z = Math.max(roofSurface.minZ, Math.min(roofSurface.maxZ, target.z));
      target.y = roofSurface.y;
    }

    const dist = birdPos.distanceTo(target);
    flying = true;
    dismissIntro();
    if (!flyCardShown) {
      flyCardShown = true;
      showScienceCard("flight");
    }
    flyFrom = birdPos.clone();
    flyTo = target;
    flyT = 0;
    // 【修改】中远距离飞行时间拉长一些，弧线更自然
    flyDur = Math.max(0.35, Math.min(1.2, dist / 14));
    flyPeak = Math.min(3.5, 1.0 + dist * 0.08);  // 抛物线最高点随距离增大
  }

  // ============================================================================
  // 【v35 收集物品系统】—— 与原有小鸟运动/灯光逻辑完全分离，仅在 update 末尾调用一次
  // ============================================================================

  // ==========================================================================
  // 【室内灯 · 由本模块创建与销毁】
  //   原先这盏 SpotLight 写在 run-wagtail.html；现已整体迁移到 JS：
  //   HTML 只写环境光（ambient / hemi / sun），室内聚光灯在这里依据 ceiling-light
  //   模型的世界坐标创建，并在 destroy() 中从 scene 移除 + 释放 shadow map。
  //   每个游戏实例各持一盏自己的灯，切换游戏时互不残留、互不误操作别人的灯。
  // ==========================================================================
  function ensureCeilingSpot() {
    if (ceilingSpotRef) return;
    ceilingLampMesh = typeof scene.getObjectByName === "function"
      ? scene.getObjectByName("ceiling-light") : null;
    if (!ceilingLampMesh) return;
    scene.updateMatrixWorld(true);
    const wp = new THREE.Vector3();
    ceilingLampMesh.getWorldPosition(wp);

    // target：垂直向下照屋内地面
    ceilingSpotTarget = new THREE.Object3D();
    ceilingSpotTarget.name = "ceiling-spot-target";
    ceilingSpotTarget.position.set(wp.x, 0, wp.z);
    scene.add(ceilingSpotTarget);

    // 高度约 17.2m：强度 5000 + decay 2；锥角 Math.PI/5.5≈33°，
    // 地面光斑半径≈11m < 屋内半宽 12.6m，光锥不外溢；castShadow 让屋顶/墙挡光。
    const spot = new THREE.SpotLight(0xffe8bc, 5000, 24, Math.PI / 5.5, 0.12, 2);
    spot.name = "ceiling-spot";
    spot.position.set(wp.x, wp.y - 0.4, wp.z); // 贴在灯模型正下方
    spot.target = ceilingSpotTarget;
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.radius = 0;                    // 像素硬边阴影
    spot.shadow.bias = -0.0008;
    spot.shadow.normalBias = 0.03;
    spot.shadow.camera.near = 0.5;
    spot.shadow.camera.far = 30;
    spot.visible = true;                       // 初始开灯
    scene.add(spot);
    ceilingSpotRef = spot;
    ceilingLightOn = true;
    setLampVisual(true);
  }

  // 开关时同步灯面材质：开=暖白发光，关=暗灰
  function setLampVisual(on) {
    if (!ceilingLampMesh || !ceilingLampMesh.material) return;
    const mat = ceilingLampMesh.material;
    if (mat.color && mat.color.setHex) mat.color.setHex(on ? 0xfff3c4 : 0x8f8876);
    if (mat.emissive && mat.emissive.setHex) {
      mat.emissive.setHex(on ? 0xffd98a : 0x000000);
      mat.emissiveIntensity = on ? 2 : 0;
    }
  }

  // 只认本模块创建的灯；若已被外部移除则视为无灯，绝不误取其它游戏创建的灯
  function findCeilingSpot() {
    if (ceilingSpotRef && ceilingSpotRef.parent) return ceilingSpotRef;
    return null;
  }

  function readCeilingLightOn() {
    const spot = findCeilingSpot();
    if (!spot) return true; // 尚未创建灯时按“开灯”处理（方块隐藏）
    return spot.visible !== false;
  }

  function setCeilingLightState(on) {
    const spot = findCeilingSpot();
    if (!spot) return false;
    spot.visible = !!on;
    ceilingLightOn = !!on;
    setLampVisual(on);
    return true;
  }

  function toggleCeilingLight() {
    return setCeilingLightState(!readCeilingLightOn());
  }

  // 取小鸟脚下实际支撑面的 name（用于柜台“有个罐子”提示；与 findSupportY 判定一致）
  function getSupportObjectName() {
    raycaster.set(_v1.set(birdPos.x, birdPos.y + 0.9, birdPos.z), _down);
    raycaster.far = 3.2;
    const hits = raycaster.intersectObjects(landables, false);
    for (const hit of hits) {
      if (hit.point.y > birdPos.y + 0.45) continue;
      return hit.object.name || "";
    }
    return "";
  }

  function isLocustReady() {
    return seedPlanted && seedPlantedAt >= 0 && (elapsed - seedPlantedAt) >= 5;
  }

  // 按当前布尔状态统一刷新全部新增模型/标记的显隐（visible 控制）
  function syncCollectVisibility() {
    if (!colBranch) return;
    colBranch.visible = !collected_branch;                       // 树枝：拾取后消失
    colEgg.visible = !collected_egg && !eggPlaced;               // 鸟蛋：拾取后隐藏（放入巢后也不显示）
    colSeed.visible = dug_seed && !collected_seed;               // 种子：挖出后出现，拾取后消失
    colCoin.visible = coinRevealed && !dug_coin;                 // 硬币：挖出后出现，拾取后消失
    colBug.visible = isLocustReady() && !bugEaten;               // 蝗虫：埋下种子满 5 秒后出现
    colCandy.visible = !collected_candy;                         // 糖：拾取后消失（v37 恢复）
    colIcecream.visible = eggPlaced && !collected_icecream;      // 冰淇淋：鸟蛋入巢后出现
    colCube.visible = (!ceilingLightOn) && !gameWin;             // 发光方块：关灯且未通关才显示
    // ×标记：按需求始终显示，收集/挖掘/通关都不隐藏，作为固定地点提示
    seedMarker.visible = true;
    coinMarker.visible = true;
  }

  // 每帧：浮动动画 / 标记闪烁 / 可见性 / 距离检测 / #tip 文案
  function updateCollectSystem(dt) {
    if (!colBranch) return; // 未初始化完成时安全跳过

    ceilingLightOn = readCeilingLightOn();
    syncCollectVisibility();

    // ---- 1) 所有实体物品：统一正弦上下浮动（各自独立相位，不同步）----
    const bob = (obj, anchor, phase, amp, speed) => {
      if (obj.visible) obj.position.y = anchor.y + Math.sin(elapsed * speed + phase) * amp;
    };
    bob(colBranch,   colPos.branch, 0.35, 0.12, 1.9);
    bob(colEgg,      colPos.egg,    1.55, 0.12, 2.15);
    bob(colSeed,     colPos.seed,   2.85, 0.11, 1.75);
    bob(colCoin,     colPos.coin,   4.10, 0.12, 2.35);
    bob(colBug,      colPos.bug,    5.30, 0.09, 2.05);
    bob(colCandy,    colPos.candy,  0.95, 0.12, 2.25);
    bob(colIcecream, colPos.ice,    3.65, 0.14, 1.85);
    bob(colCube,     colPos.cube,   2.20, 0.12, 2.45);

    // ---- 2) 挖掘标记 ×：贴地不抬高，scale 在 0.6~1.3 之间循环缩放闪烁 ----
    if (seedMarker.visible) {
      const s = 0.95 + Math.sin(elapsed * 3.0 + 1.1) * 0.35; // 0.6 ~ 1.3
      seedMarker.scale.setScalar(s);
      seedMarker.position.y = 0.035;
    }
    if (coinMarker.visible) {
      const s = 0.95 + Math.sin(elapsed * 2.6 + 4.2) * 0.35; // 0.6 ~ 1.3
      coinMarker.scale.setScalar(s);
      coinMarker.position.y = 0.035;
    }

    // ---- 3) 距离检测与提示：只有落地（supportY 不为空）才触发；飞行中/空中不触发 ----
    activeHint = "";
    activeAction = "";

    if (gameWin) {
      // 通关最高优先级：其余交互全部锁定，tip 只显示游戏完成
      activeHint = "游戏完成！";
    } else {
      const supportName = !flying ? getSupportObjectName() : "";
      const grounded = supportName !== "";
      if (grounded) {
        const bx = birdPos.x, bz = birdPos.z, by = birdPos.y;

        // 8. 发光正方体（最高优先级）
        if (!activeAction && colCube.visible) {
          const dx = bx - colPos.cube.x, dz = bz - colPos.cube.z;
          if (dx * dx + dz * dz <= 2.3 * 2.3 && Math.abs(by - colPos.cube.y) <= 2.1) {
            activeHint = "按 E 获取神秘方块";
            activeAction = "cube";
          }
        }

        // 6. 糖（柜台右侧上方，v37 恢复）：靠近直接按 E 拾取
        if (!activeAction && !activeHint && !collected_candy && colCandy.visible) {
          const dx = bx - colPos.candy.x, dz = bz - colPos.candy.z;
          if (dx * dx + dz * dz <= 1.8 * 1.8 && Math.abs(by - colPos.candy.y) <= 1.8) {
            activeHint = "按 E 拾取糖";
            activeAction = "candy";
          }
        }

        // 柜台提示：跳上柜台/台面只提示“有个罐子”，无互动键（远离糖时）
        if (!activeAction && !activeHint &&
            (supportName === "landable-counter" || supportName === "landable-counter-top")) {
          activeHint = "有个罐子";
        }

        // 1. 荷花上的鸟蛋（初始显示，可直接按 E 收集）
        if (!activeAction && !collected_egg && !eggPlaced) {
          const dx = bx - colPos.egg.x, dz = bz - colPos.egg.z;
          if (dx * dx + dz * dz <= 1.8 * 1.8 && Math.abs(by - colPos.egg.y) <= 2.6) {
            activeHint = "按 E 拾取鸟蛋";
            activeAction = "egg";
          }
        }

        // 2a. 桌子左边底下的树枝
        if (!activeAction && !activeHint && !collected_branch) {
          const dx = bx - colPos.branch.x, dz = bz - colPos.branch.z;
          if (dx * dx + dz * dz <= 1.6 * 1.6 && Math.abs(by - colPos.branch.y) <= 1.5) {
            activeHint = "按 E 拾取树枝";
            activeAction = "branch";
          }
        }

        // 2b. 屋顶鸟巢：按流程依次提示 好像还差什么东西 → 组装鸟巢 → 把蛋物归原主 → 冰淇淋
        if (!activeAction && !activeHint) {
          const dx = bx - colPos.nest.x, dz = bz - colPos.nest.z;
          if (dx * dx + dz * dz <= 2.4 * 2.4 && Math.abs(by - colPos.nest.y) <= 1.6) {
            if (!collected_branch) {
              activeHint = "好像还差什么东西";
            } else if (!nestBuilt) {
              activeHint = "按 E 组装鸟巢";
              activeAction = "nest";
            } else if (!eggPlaced && collected_egg) {
              activeHint = "按 E 把蛋物归原主";
              activeAction = "placeEgg";
            } else if (eggPlaced && !collected_icecream) {
              activeHint = "按 E 拾取冰淇淋";
              activeAction = "icecream";
            }
          }
        }

        // 3a. 桌子右边底下的种子挖掘×标记
        if (!activeAction && !activeHint && !dug_seed) {
          const dx = bx - colPos.seed.x, dz = bz - colPos.seed.z;
          if (dx * dx + dz * dz <= 1.6 * 1.6 && Math.abs(by - colPos.seed.y) <= 1.5) {
            activeHint = "按 E 挖掘";
            activeAction = "digSeed";
          }
        }

        // 3b. 种子挖出后：靠近种子按 E 拾取
        if (!activeAction && !activeHint && dug_seed && !collected_seed) {
          const dx = bx - colPos.seed.x, dz = bz - colPos.seed.z;
          if (dx * dx + dz * dz <= 1.6 * 1.6 && Math.abs(by - colPos.seed.y) <= 1.5) {
            activeHint = "按 E 拾取种子";
            activeAction = "seed";
          }
        }

        // 4. 原硬币位点：挖掘× → 拾取硬币 → 埋种子（需已收集种子）→ 5 秒后蝗虫 → 吃掉
        if (!activeAction && !activeHint) {
          const dx = bx - colPos.coin.x, dz = bz - colPos.coin.z;
          if (dx * dx + dz * dz <= 1.6 * 1.6 && Math.abs(by - colPos.coin.y) <= 1.5) {
            if (!coinRevealed) {
              activeHint = "按 E 挖掘";
              activeAction = "digCoin";
            } else if (!dug_coin) {
              activeHint = "按 E 拾取硬币";
              activeAction = "coin";
            } else if (!seedPlanted) {
              if (collected_seed) {
                activeHint = "要不要把种子埋下去，按 E 埋下种子";
                activeAction = "plantSeed";
              } else {
                activeHint = "好像可以埋点什么东西"; // 尚未收集种子：仅提示，无互动键
              }
            } else if (isLocustReady() && !bugEaten) {
              activeHint = "按 E 吃掉虫子";
              activeAction = "bug";
            }
          }
        }
      }
    }

    // ---- 4) 复用页面现有的 #tip 元素（不新增 DOM）；HTML 每帧先写默认文案，这里后写覆盖 ----
    if (typeof document !== "undefined") {
      const tipDom = document.getElementById("tip");
      if (tipDom) {
        if (gameWin) {
          tipDom.style.display = "block";
          tipDom.innerText = "游戏完成！";
        } else if (!introDismissed) {
          tipDom.style.display = "block";
          tipDom.innerText = introElapsed < 5 ? INTRO_FIRST : INTRO_SECOND;
        } else if (activeHint) {
          tipDom.style.display = "block";
          tipDom.innerText = activeHint;
        }
      }
    }
  }

  // E 键交互入口（仅当帧内存在有效交互区域且已落地时生效；gameWin 后全部锁定）
  function onCollectKeyDown(e) {
    if (e.repeat) return;
    if (e.code !== "KeyE" && e.key !== "e" && e.key !== "E") return;
    if (gameWin) return;
    if (flying) return;

    // 【v39】顶灯开关：没有任何收集交互、且站在零食罐盖上时按 E 切换顶灯
    //   （原 run-wagtail.html 的 window keydown 监听已删除，全部集中在这里）
    if (activeAction === "" && showLightSwitchHint) {
      if (toggleCeilingLight()) {
        activeHint = "";
        syncCollectVisibility(); // 立即刷新发光方块显隐，不等下一帧
      }
      return;
    }
    if (!activeAction) return;

    switch (activeAction) {
      case "branch":
        if (!collected_branch) collected_branch = true;
        break;
      case "nest":
        if (collected_branch && !nestBuilt) nestBuilt = true;
        break;
      case "egg":
        if (!collected_egg && !eggPlaced) collected_egg = true;
        break;
      case "placeEgg":
        if (nestBuilt && collected_egg && !eggPlaced) eggPlaced = true;
        break;
      case "digSeed":
        if (!dug_seed) dug_seed = true;
        break;
      case "seed":
        if (dug_seed && !collected_seed) collected_seed = true;
        break;
      case "digCoin":
        if (!coinRevealed) coinRevealed = true;
        break;
      case "coin":
        if (coinRevealed && !dug_coin) dug_coin = true;
        break;
      case "plantSeed":
        if (dug_coin && collected_seed && !seedPlanted) {
          seedPlanted = true;
          seedPlantedAt = elapsed;
        }
        break;
      case "bug":
        if (isLocustReady() && !bugEaten) bugEaten = true;
        break;
      case "icecream":
        if (eggPlaced && !collected_icecream) collected_icecream = true;
        break;
      case "candy":
        if (!collected_candy) collected_candy = true;
        break;
      case "cube":
        gameWin = true;
        break;
    }

    // 交互后立刻刷新显隐与提示，避免出现一帧延迟或重复触发
    activeAction = "";
    activeHint = "";
    syncCollectVisibility();
    if (typeof document !== "undefined" && gameWin) {
      const tipDom = document.getElementById("tip");
      if (tipDom) {
        tipDom.style.display = "block";
        tipDom.innerText = "游戏完成！";
      }
    }
  }

  // 当前已收集物品数量（8 件：树枝/鸟蛋/种子/硬币/蝗虫/糖/冰淇淋/发光方块）
  function countCollectedItems() {
    let n = 0;
    if (collected_branch) n++;                  // 1 树枝
    if (collected_egg || eggPlaced) n++;        // 2 鸟蛋（拾取或已放入鸟巢）
    if (collected_seed) n++;                    // 3 种子
    if (dug_coin) n++;                          // 4 硬币
    if (bugEaten) n++;                          // 5 蝗虫
    if (collected_candy) n++;                   // 6 糖
    if (collected_icecream) n++;                // 7 冰淇淋
    if (gameWin) n++;                           // 8 发光方块
    return n;
  }

  // ============================================================================
  // update(dt) — 每帧逻辑
  // ============================================================================
  function update(dt) {
    if (destroyed || !initialized) return; // 未初始化或已销毁时，外层循环空转也不访问场景对象
    elapsed += dt;
    if (!introDismissed) introElapsed += dt;
    walkingNow = false; // v30：每帧先复位，走路分支再置 true；用于区分静止/走路动画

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
        walkingNow = true; // v30：本帧在走路
        dismissIntro();
        if (!walkCardShown) {
          walkCardShown = true;
          showScienceCard("walk");
        }
        moveDir.normalize();
        birdPos.x += moveDir.x * WALK_SPEED * dt;
        birdPos.z += moveDir.z * WALK_SPEED * dt;

        birdPos.x = Math.max(-BOUND, Math.min(BOUND, birdPos.x));
        birdPos.z = Math.max(-BOUND, Math.min(BOUND, birdPos.z));

        resolveCollisions(); // 【v38】不再只在 y<0.8 时判定：站在高处走路也按身体高度范围做碰撞（防穿出货架背板）

        const targetYaw = Math.atan2(moveDir.x, moveDir.z);
        let dyaw = targetYaw - bird.rotation.y;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        bird.rotation.y += dyaw * Math.min(1, dt * 12);

        walkPhase += dt * 20; // v30：走路频率加快 10→16
        if (footL) footL.position.z = 0.05 + Math.sin(walkPhase) * 0.22;
        if (footR) footR.position.z = 0.05 + Math.sin(walkPhase + Math.PI) * 0.22;
        // v30：头部以与双脚相同的 walkPhase 频率前后小幅移动（±0.06）
        if (headPivot) headPivot.position.z = 0.36 + Math.sin(walkPhase) * 0.06;

        if (supportY !== null) {
          birdPos.y = supportY;
        } else {
          birdPos.y = Math.max(0, birdPos.y - 14 * dt);
        }
      } else {
        if (footL) footL.position.z += (0.05 - footL.position.z) * Math.min(1, dt * 8);
        if (footR) footR.position.z += (0.05 - footR.position.z) * Math.min(1, dt * 8);
        if (supportY !== null) {
          birdPos.y = supportY;
        } else {
          birdPos.y = Math.max(0, birdPos.y - 14 * dt);
        }
      }

    }

    // ---------------- 飞行：先升空再水平飞 + 平滑落点；撞到碰撞盒即停下坠落 ----------------
    if (flying) {
      const prevT = flyT;
      const prevY = birdPos.y;
      flyT += dt / flyDur;
      if (flyT >= 1) {
        flying = false;
        flyT = 1;
        birdPos.copy(flyTo);
        supportY = flyTo.y;
        if (footL) footL.position.z = 0.05;
        if (footR) footR.position.z = 0.05;
      } else {
        flightCandidateAt(flyT, prevY, _flyPos);
        if (flightBlocked(_flyPos.x, _flyPos.y, _flyPos.z) &&
            !flightBlocked(birdPos.x, birdPos.y, birdPos.z)) {
          // 撞到碰撞盒（墙/屋顶/货架/篱笆等）：沿本帧轨迹二分找到最后不碰撞点，结束飞行 → 原地坠落
          let lo = prevT, hi = flyT;
          for (let it = 0; it < 12; it++) {
            const mid = (lo + hi) / 2;
            flightCandidateAt(mid, prevY, _flyPos);
            if (flightBlocked(_flyPos.x, _flyPos.y, _flyPos.z)) hi = mid;
            else lo = mid;
          }
          flightCandidateAt(lo, prevY, _flyPos);
          birdPos.copy(_flyPos);
          flying = false;
        } else {
          birdPos.copy(_flyPos);
        }
      }
      // 飞行期间面朝目标方向
      const dx = flyTo.x - bird.position.x, dz = flyTo.z - bird.position.z;
      if (dx * dx + dz * dz > 0.001) {
        bird.rotation.y = Math.atan2(dx, dz);
      }
    }

    bird.position.copy(birdPos);

    // ========================================================================
    // 【灯光开关提示】向下射线检测小鸟脚下的可降落物体：
    //   仅当射线命中 name === "landable-jar-lid"（真正落在零食罐盖上）才为 true；
    //   空中(飞行中)、站柜台、站地面、站荷叶等情况一律 false。
    // ========================================================================
    showLightSwitchHint = false;
    if (!flying) {
      const rayOrigin = _v1.set(birdPos.x, birdPos.y + 0.9, birdPos.z);
      raycaster.set(rayOrigin, _down);
      raycaster.far = 3.2;
      const hits = raycaster.intersectObjects(landables, false);
      // 取脚下那一层实际支撑面（与 findSupportY 判定一致）：命中顺序由近及远，
      // 第一个不高于脚面+0.45 的面就是小鸟正站在上面的物体。
      for (const hit of hits) {
        if (hit.point.y > birdPos.y + 0.45) continue;
        if (hit.object.name === "landable-jar-lid") {
          showLightSwitchHint = true;
        }
        break;
      }
    }

    // ---------------- 翅膀动画：飞行快速扇动，落地缓慢收回 ----------------
    // v31：静止基准角 0.18→0.34 rad —— 整只翅膀绕肩轴向外下方倾斜，翼下缘向外张开刚好不插进躯干；
    //   飞行扇动保持原样不改（仍以 0 为中线快速拍打），落地才回到 0.34 的贴身外倾姿态。
    const REST_FLAP = 0.34;
    let s = -Math.sin(elapsed * 30); // 相位：起始先向上抬起
    let offset;
    if(s > 0){
        // s>0：翅膀向上抬起，大振幅
        offset = s * 0.85;
    }else{
        // s<0：翅膀向下拍打，小振幅
        offset = s * 0.35;
    }
    const targetFlap = flying ? (REST_FLAP + offset) : REST_FLAP;

    const flapSpeed = flying ? 18 : 4;
    wingFlap += (targetFlap - wingFlap) * Math.min(1, dt * flapSpeed);

    // 左右镜像，下面两行正负禁止修改！
    if (wingL) wingL.rotation.z = -wingFlap;
    if (wingR) wingR.rotation.z = wingFlap;

    // ---------------- 尾巴动画：飞行时尾羽扇形打开呈三角形，落地缓慢收拢 ----------------
    const targetSpread = flying ? 1 : 0;
    tailSpread += (targetSpread - tailSpread) * Math.min(1, dt * 6);
    for (const { mesh, i } of tailFeathers) {
      // i=-2(左侧)需把尾尖(-)甩向 -x 外、i=+2(右侧)甩向 +x 外 → 取 -i（负号修正方向）
      mesh.rotation.y = -i * (0.05 + tailSpread * 0.34);
    }

    // ========================================================================
    // v30 静止(idle)动画：仅"落地且静止"时生效，飞行/走路时不改头尾。
    //   尾巴：每 5s 触发一次"4 次不均匀频率上翘"；头部：每 8s 触发一次"左右小幅转 2~3 次"。
    //   二者首次触发错开(尾 5s / 头 6.5s)，且游戏开始 5s 内不触发任何 idle（保持静止）。
    // ========================================================================
    const idleActive = !flying && !walkingNow;

    // 触发调度：idleActive 时到达各自时间点才启动一轮，并把下一次时间点后移一个周期
    if (idleActive && elapsed >= nextTailAt) {
      idleTailStart = elapsed;
      nextTailAt = elapsed + 5;
    }
    if (idleActive && elapsed >= nextHeadAt) {
      idleHeadStart = elapsed;
      idleHeadDir = -idleHeadDir; // v32：每次触发左右交替
      nextHeadAt = elapsed + 8;
    }

    // ---- 尾巴上翘：每轮 4 次、间隔不等（不均匀频率），尾尖向上摆 ----
    if (tailPivot) {
      let tailLift = 0;
      if (idleActive && idleTailStart >= 0) {
        const t = elapsed - idleTailStart;
        // 4 次上翘峰值时刻，间隔 0.36/0.51/0.30 不等 → 不均匀
        const peaks = [0.18, 0.54, 1.05, 1.35];
        const halfPulse = 0.16; // 每次上翘脉冲半宽
        for (const pk of peaks) {
          const d = t - pk;
          if (d >= 0 && d < halfPulse * 2) {
            tailLift += Math.sin((d / (halfPulse * 2)) * Math.PI) * 0.8;
          }
        }
        if (t > 1.75) idleTailStart = -1; // 一轮结束
      }
      // 飞行/走路时尾巴上翘归零，保留原飞行/收拢表现
      tailPivot.rotation.x = idleActive ? tailLift : 0;
    }

    // ---- 头部张望(v32)：每次只转一下 → 转回，转角 90°，左右交替 ----
    //   一轮内：0~0.42 平滑转到 ±90°，0.42~0.58 停顿观察，0.58~1 平滑转回 0°。
    if (headPivot) {
      let headYaw = 0;
      if (idleActive && idleHeadStart >= 0) {
        const t = elapsed - idleHeadStart;
        const dur = 2.2;
        if (t > dur) {
          idleHeadStart = -1;
        } else {
          const u = t / dur;
          let k;
          if (u < 0.42) {
            const s = u / 0.42;
            k = s * s * (3 - 2 * s);                      // 平滑转到 90°
          } else if (u < 0.58) {
            k = 1;                                        // 停顿
          } else {
            const s = (u - 0.58) / 0.42;
            k = 1 - s * s * (3 - 2 * s);                  // 平滑转回
          }
          headYaw = idleHeadDir * (Math.PI / 2) * k;      // 90°，左右交替
        }
      }
      // 静止 idle 时叠加左右转；飞行/走路时头部朝向交还给各自逻辑（这里只清 idle 偏航）
      headPivot.rotation.y = idleActive ? headYaw : 0;
      // 走路时头部前后移动在上方 walking 分支已写；静止(含 idle)时缓慢回到基准 z
      if (!walkingNow) {
        headPivot.position.z += (0.36 - headPivot.position.z) * Math.min(1, dt * 8);
      }
    }

    // ---------------- 相机平滑跟随 ----------------
    updateCamera(dt);

    // ---------------- v35 收集物品系统（独立于上方小鸟/灯光逻辑）----------------
    // 【v39】旧 collectibles 浮动 + 距离自动拾取代码块已整块删除；收集全部由 E 键交互驱动
    updateCollectSystem(dt);
  }

  // ============================================================================
  // draw() — 渲染由外层框架统一处理，此处留空
  // ============================================================================
  function draw() {}

  // ============================================================================
  // pointer(x, y) — 外层点击回调
  // ============================================================================
  function pointer(x, y) {
    if (destroyed || !initialized) return; // 未初始化或销毁后忽略外部点击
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
    if (destroyed) return; // 幂等：重复调用不会重复释放
    destroyed = true;

    // ---- 1) 移除事件监听 ----
    dom.removeEventListener("pointerdown", onPointerDown);
    dom.removeEventListener("pointermove", onPointerMove);
    dom.removeEventListener("pointerleave", onPointerLeave);
    dom.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", onCollectKeyDown);

    // ---- 2) 释放 GPU 资源：几何体 / 材质 / 贴图（全部去重，避免重复 dispose）----
    const disposedGeo = new Set();
    const disposedMat = new Set();
    const disposedTex = new Set();
    const TEX_SLOTS = [
      "map", "alphaMap", "aoMap", "bumpMap", "normalMap", "displacementMap",
      "emissiveMap", "envMap", "lightMap", "metalnessMap", "roughnessMap",
      "specularMap", "specularIntensityMap", "specularColorMap", "gradientMap",
      "matcap", "clearcoatMap", "clearcoatNormalMap", "clearcoatRoughnessMap",
      "sheenColorMap", "sheenRoughnessMap", "transmissionMap", "thicknessMap"
    ];
    const disposeTexture = (t) => {
      if (!t || typeof t.isTexture !== "boolean" || !t.isTexture) return;
      if (disposedTex.has(t)) return;
      disposedTex.add(t);
      t.dispose();
    };
    const disposeMaterial = (m) => {
      if (!m || disposedMat.has(m)) return;
      disposedMat.add(m);
      for (const slot of TEX_SLOTS) {
        if (m[slot]) disposeTexture(m[slot]);
      }
      m.dispose();
    };

    for (const root of addedRoots) {
      root.traverse((obj) => {
        if (obj.geometry && !disposedGeo.has(obj.geometry)) {
          disposedGeo.add(obj.geometry);
          obj.geometry.dispose();
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterial);
          else disposeMaterial(obj.material);
        }
      });
      scene.remove(root);
    }
    addedRoots.length = 0;

    // 缓存/独立材质：有些可能未被任何 mesh 引用（或已随 mesh 释放），统一去重清理
    for (const m of _tiledMatCache.values()) disposeMaterial(m);
    _tiledMatCache.clear();
    for (const m of _propMatCache.values()) disposeMaterial(m);
    _propMatCache.clear();
    for (const m of [MAT_WHITE, MAT_GRAY, MAT_WOOD, MAT_GOLD, MAT_GLASS, MAT_PIXEL_DRINK_GLASS]) {
      disposeMaterial(m);
    }
    // 基础贴图是 clone 的源图，不在任何 mesh.material.map 上，需单独释放
    for (const t of [TEX_GRASS, TEX_ROOF, TEX_WALL, TEX_WOOD, TEX_WOOD2, TEX_WOOD3, TEX_FLOOR]) {
      disposeTexture(t);
    }

    // ---- 3) 室内灯：从 scene 移除、释放 shadow map、断开引用 ----
    if (ceilingSpotRef) {
      if (ceilingSpotRef.shadow && typeof ceilingSpotRef.shadow.dispose === "function") {
        ceilingSpotRef.shadow.dispose(); // 释放 1024×1024 的深度渲染目标
      }
      if (typeof ceilingSpotRef.dispose === "function") ceilingSpotRef.dispose();
      scene.remove(ceilingSpotRef);
      ceilingSpotRef = null;
    }
    if (ceilingSpotTarget) {
      scene.remove(ceilingSpotTarget);
      ceilingSpotTarget = null;
    }
    ceilingLampMesh = null;

    // ---- 4) 集合与状态复位：避免上一局的残留影响后续切换的游戏 ----
    landables.length = 0;
    regions.bird.meshes.length = 0;
    colliders.length = 0;
    collected_branch = false;
    nestBuilt = false;
    collected_egg = false;
    eggPlaced = false;
    dug_seed = false;
    collected_seed = false;
    dug_coin = false;
    seedPlanted = false;
    bugEaten = false;
    collected_candy = false;
    collected_icecream = false;
    gameWin = false;
    coinRevealed = false;
    seedPlantedAt = -1;
    activeHint = "";
    activeAction = "";
    introElapsed = 0;
    introDismissed = false;
    walkCardShown = false;
    flyCardShown = false;
    destroyScienceCards();
    showLightSwitchHint = false;
    ceilingLightOn = true;
    colBranch = colEgg = colSeed = colCoin = colBug = null;
    colCandy = colIcecream = colCube = null;
    seedMarker = coinMarker = null;

    // ---- 5) DOM 复位并停止测试页渲染循环（若外层提供钩子）----
    if (typeof document !== "undefined") {
      const tipDom = document.getElementById("tip");
      if (tipDom) {
        tipDom.style.display = "none";
        tipDom.innerText = "";
      }
      const overDom = document.getElementById("gameover");
      if (overDom && overDom.classList) overDom.classList.remove("show");
      // 结束页进度条复位，避免上一局的进度残留到下一次游戏
      const pf = document.getElementById("progress-fill");
      if (pf) pf.style.width = "0%";
      const pc = document.getElementById("progress-count");
      if (pc) pc.textContent = "0";
    }
    if (typeof window !== "undefined" && typeof window.__wagtailStopLoop === "function") {
      window.__wagtailStopLoop();
    }
  }

  // ============================================================================
  // 固定返回结构
  //   showLightSwitchHint 用 getter 实时读取模块内变量（否则导出的是返回瞬间的旧布尔值，
  //   外层按 E 判断提示时会永远是 false）。
  // ============================================================================
  const api = { hint, init, update, draw, pointer, destroy, regions };
  Object.defineProperty(api, "showLightSwitchHint", {
    get() { return showLightSwitchHint; },
    enumerable: true,
    configurable: true
  });
  // v35/v36：收集系统全部状态通过 getter 导出给外层（读取时始终是最新值）
  const collectStateGetters = {
    collected_branch: () => collected_branch,
    nestBuilt: () => nestBuilt,
    collected_egg: () => collected_egg,
    eggPlaced: () => eggPlaced,
    dug_seed: () => dug_seed,
    collected_seed: () => collected_seed,
    dug_coin: () => dug_coin,
    seedPlanted: () => seedPlanted,
    bugEaten: () => bugEaten,
    collected_candy: () => collected_candy,
    collected_icecream: () => collected_icecream,
    gameWin: () => gameWin,
    ceilingLightOn: () => ceilingLightOn,
    collectedCount: () => countCollectedItems(),
    totalItems: () => TOTAL_ITEMS
  };
  for (const key of Object.keys(collectStateGetters)) {
    Object.defineProperty(api, key, {
      get: collectStateGetters[key],
      enumerable: true,
      configurable: true
    });
  }
  return api;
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
//   [✓] v16：4贴图Nearest+RepeatWrapping+无mipmap；按主面尺寸自适应repeat；草地/屋顶/墙/木构件换Toon贴图，小件/玻璃保持纯色
//   [✓] 贴图对象不进 addedRoots（mesh 已随 store/fence/独立根节点销毁）；几何/坐标/碰撞/landables/逻辑全未改
//   [✓] v17：新增 wood2 贴图仅用于门/货架(柜子)/柜台，其余木件仍 wood；几何/碰撞/landables/逻辑未动
//   [✓] v18：木纹每周期裁右侧6%深边(平铺不变)；地板换floor贴图；屋顶只顶面贴图、底/侧纯色
//   [✓] v19：新增 wood3 贴图给柜子/柜台(门仍wood2)；商品与零食罐换星露谷纯代码像素材质(pixelPropMat无贴图)，饮料/书本/盒子配色合理；几何/碰撞/landables/逻辑未动
//   [✓] v20：罐盖wood3+底部裁10%；3瓶透明+蓝盖、3盒换绿、零食盒不规律花纹、像素更细；几何/碰撞/landables/逻辑未动
//   [✓] v21：围栏改 wood3Mat；35件商品+零食罐碰撞盒已存在(不重复加)；新增藤蔓+左后角L型荷花丛两处植物
//   [✓] v21：植物均小Box+MeshToonMaterial、尺寸/位置微随机、入 addedRoots；两片荷叶为新增landables，无新增碰撞盒、鸟可穿过
//   [✓] v22：藤蔓主茎螺旋缠绕(~60%随机覆盖)；荷花放大至≈房子半高+放射叶脉荷叶/双层瓣莲蓬精细建模；其余旧代码全未动
//   [✓] v23：荷叶薄圆盘+小像素纹路+微倾斜、一叶一梗分散铺满左后角1/3、每片都可停；荷花仅4朵加密；正面大窗四周加 wood2 外框；旧代码/碰撞/landables/逻辑全未动
//   [✓] 货架、篱笆附碰撞盒；木格窗为封闭装饰窗；门洞保持无碰撞可通行
//   [✓] 8 个收集物已暂时清空（itemPositions 整体注释），update 对空数组安全
//   [✓] destroy() 移除所有事件监听并释放几何体
// ============================================================================
