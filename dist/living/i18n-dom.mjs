// Universal zh/en layer. One language state (shared with the title menu through
// window.GtaPresentation), a dictionary-driven DOM translator that also covers text the game
// writes later (toasts, dialogue, HUD), and a compact language button injected into every
// full-screen interface that had none (gallery, photo mode, album, pause menu, in-game HUD).
// Original Chinese is remembered per text node, so switching back restores it exactly.
const D = {
  '正在准备武器特效…':'Preparing weapon effects…',
  // ---- loading / title / gallery
  '翼临伦敦': 'The Archangel', '视觉概念参考': 'Visual concept art', '雨夜 · 威斯敏斯特': 'Rainy Night · Westminster',
  '日光下的萨默塞特': 'Somerset by Daylight', '烛光与密约': 'Candlelight & Secrets', '切换背景：': 'Background: ',
  '加载背景画面': 'Loading backdrops', '播放': 'Play', '暂停': 'Pause', '播放背景轮换': 'Play backdrop rotation', '暂停背景轮换': 'Pause backdrop rotation',
  '角色图鉴': 'Archangel Gallery', '图鉴动作': 'Gallery pose', '展翼': 'Wings spread', '悬停': 'Hover', '悬浮滑移': 'Hover glide', '俯冲': 'Dive',
  '挥剑': 'Sword swing', '滑翔': 'Glide', '疾速滑移': 'Rapid glide', '瞄准': 'Aim', '返回': 'Back',
  '拖动旋转 · 滚轮缩放 · Esc 返回': 'Drag to rotate · Scroll to zoom · Esc to go back',
  '新游戏': 'New Game', '自由探索': 'Free Roam', '设置': 'Settings', '进入伦敦 ↗': 'Enter London ↗', '继续游戏 ↗': 'Continue ↗',
  '选择你的伦敦': 'Choose your London', '为这段旅程选择合适的画质。': 'Pick the graphics quality for this journey.',
  '流畅': 'Smooth', '均衡': 'Balanced', '精细': 'High', '电影': 'Cinematic', '完成': 'Done',
  '电影模式适合摄影；均衡适合日常游玩。': 'Cinematic suits photography; Balanced suits everyday play.',
  '开始新的伦敦旅程': 'Start a new London journey',
  '此操作会重置当前浏览器的故事进度、现金和收藏；画质与按键设置保留。': 'This resets story progress, cash and collection in this browser. Graphics and key settings are kept.',
  '确认新游戏': 'Confirm new game',
  // ---- in-game HUD / pause menu
  '主菜单': 'Home', '地图': 'Map', '操作': 'Guide', '摄影': 'Photo', '菜单': 'Menu', '游戏工具': 'Game tools', '返回主菜单': 'Exit to main menu',
  '返回主菜单？': 'Return to the main menu?', '进度会自动保存，随时可以从主菜单继续游戏。': 'Your progress is saved automatically. You can continue from the main menu any time.',
  '暂停菜单': 'Pause menu', '返回游戏': 'Back to game', '继续你的伦敦旅程': 'Continue your London journey', '游戏已暂停。设置会立即应用。': 'Game paused. Settings apply instantly.',
  '继续游戏': 'Resume', '环境与画质': 'Environment & graphics', '城市地图': 'City map', '摄影模式': 'Photo mode',
  '旅程与挑战': 'Journey & challenges', '开始 / 重试驾驶挑战': 'Start / retry driving challenge', '进度保存在当前浏览器。': 'Progress is saved in this browser.',
  '操作手册': 'Controls guide', '摄影自由镜头：左键旋转、右键平移、滚轮推拉。': 'Free camera: left-drag to orbit, right-drag to pan, scroll to dolly.',
  '画面为游戏模拟；建筑内部如有开放均为虚构设计。': 'Visuals are a game simulation; any open interiors are fictional designs.',
  '暂时失去行动能力': 'Incapacitated for now', '返回安全地点继续探索。': 'Return to a safe place and keep exploring.', '返回 Strand': 'Back to the Strand',
  '地图真实性校核': 'Map accuracy audit', '保存并返回': 'Save & exit', '其他模式': 'Other modes',
  '警方正在追捕': 'Police in pursuit', '目击者报警 · 警方正在响应': 'Witness reported · police responding', '生命': 'Health', '护甲': 'Armour',
  '装备': 'Gear', '装备列表': 'Gear list', '打开装备列表': 'Open gear list', '关闭装备列表': 'Close gear list', '武器': 'Weapons',
  '按住 Tab 选择武器': 'Hold Tab to choose a weapon', '松开 Tab 返回': 'Release Tab to return', '按住 Tab / 点击装备': 'Hold Tab / tap gear',
  '无限使用': 'unlimited use', '选择': 'Select ',
  '徒手': 'Fists', '仪式剑': 'Ceremonial Sword', '短刃': 'Dagger', '手枪': 'Pistol', '冲锋枪': 'SMG', '霰弹枪': 'Shotgun', '手榴弹': 'Grenade',
  '街头': 'On foot', '驾驶': 'Driving', '翼行': 'Winged', '战斗': 'Combat', '地图与摄影': 'Map & photo', '蓄力': 'Charge',
  '· 距你': '· distance', '距你': 'away', '警方搜索中': 'Police searching', '摄影地点': 'Photo spots', '已完成': 'Done',
  '500 m / 90 s，无碰撞或新增通缉': '500 m / 90 s, no collisions or new wanted level',
  '上车、下车、进入建筑、交谈或交付': 'Get in/out, enter buildings, talk or deliver', 'E 下车 · V / C 驾驶视角': 'E exit · V / C camera',
  'E 交互 / 上车 · Q 展翼 · F1 操作手册': 'E interact / enter · Q wings · F1 guide', 'Q 降落 · 空格 上升 · C 下降 · Shift+C 俯冲': 'Q land · Space rise · C descend · Shift+C dive',
  'Shift / 空格': 'Shift / Space', '上升 / 下降': 'Rise / Descend', '交通车辆 / 自有车辆': 'Traffic / own vehicle', '出拳、挥剑或使用装备；长按拖动只观察': 'Punch, swing or use gear; hold-drag to look only',
  '切换装备 / 拉近拉远镜头': 'Switch gear / zoom camera', '加速滑移 / 跃升': 'Boost glide / leap', '动作回收中': 'Recovering',
  '右键': 'Right-click', '展开双翼 / 自动降落；再按可取消降落': 'Spread wings / auto-land; press again to cancel landing',
  '左侧移动 · 右侧观察 · 点飞行展开双翼': 'Left: move · Right: look · Tap Fly to spread wings', '左键射击 · 右键瞄准': 'Left: shoot · Right: aim', '左键投掷': 'Left: throw', '左键轻按': 'Left: tap',
  '徒手快捷键 / 近身抢劫': 'Fists hotkey / mugging', '手刹 / 下车': 'Handbrake / exit', '拖动 / 滚轮': 'Drag / wheel',
  '拖动观察 · 靠近柜台点交互': 'Drag to look · tap Interact near the counter', '持枪切换瞄准；持近战武器按住蓄力，释放重击': 'Guns: toggle aim; melee: hold to charge, release for a heavy blow',
  '摄影时左键旋转、右键平移，滚轮推拉': 'In photo mode: left-drag orbit, right-drag pan, scroll dolly', '摇杆驾驶 · 交互下车 · 视角切换': 'Joystick drive · Interact to exit · Camera switch',
  '时间流动 / 隐藏界面': 'Time flow / hide UI', '本地双人 / 手机控制器 / 行动报告': 'Local 2P / Phone controller / Report', '油门、刹车或倒车 / 转向': 'Throttle, brake or reverse / steer',
  '滑翔 / 俯冲': 'Glide / dive', '滚轮 / Shift + 滚轮': 'Wheel / Shift + wheel', '点降落收翼 · 上升 / 下降控制高度': 'Tap Land to fold wings · Rise / Descend for altitude',
  '环绕观察 / 悬浮探索 / 自由摄影机': 'Orbit / Hover explore / Free camera', '短按左键轻击 · 按住右键蓄力': 'Tap left: light hit · Hold right: charge', '空格 / C': 'Space / C', '空格 / E': 'Space / E',
  '第一或第三人称 / 调整跟随距离': 'First / third person / follow distance', '自有车切视角；街车 V 换车、C 切视角': 'Own car: change view; street cars: V swap, C view',
  '车辆道具 / 二号玩家交互 / 二号玩家投掷': 'Vehicle items / P2 interact / P2 throw', '轮盘 / 鼠标装备列表': 'Wheel / mouse gear list', '返回路面 / 电台开关': 'Back to road / Radio toggle',
  '进入或退出摄影': 'Enter / leave photo mode', '选任务、地标或点地图，再确认导航': 'Pick a mission, landmark or map point, then confirm navigation',
  '飞行转向，松开悬停': 'Steer in flight, release to hover', '警员下车 · 停下接受盘查': 'Officer on foot · stop for questioning',
  // ---- vehicle combat toasts (bilingual strings keep both halves; English-only in en mode)
  '最高通缉 · 直升机火箭弹 · 全面封锁 / Weapons free': 'Weapons free', '武装直升机 · 机枪扫射 / Gunship engaging': 'Gunship engaging',
  '火箭弹来袭 / ROCKET': 'ROCKET', '直升机开火 / INCOMING': 'INCOMING', '直升机被击落！/ Helicopter down': 'Helicopter down',
  '警员倒地 · 通缉升级 / Officer down': 'Officer down', '警员拔枪 · 警车围堵 / Officers armed': 'Officers armed',
  '警用直升机升空 · 探照灯锁定 / Air support airborne': 'Air support airborne', '警车被击毁 / Patrol car destroyed': 'Patrol car destroyed',
  // ---- photo mode / album / camera
  '拍照': 'Photo', '录制短片': 'Record clip', '录像': 'Record', '停止': 'Stop', '构图线': 'Grid', '滤镜': 'Filter', '切换滤镜': 'Change filter', '相册': 'Album', '打开相册': 'Open album', '相册与快拍': 'Album & quick shot',
  '自然': 'Natural', '电影感': 'Cinematic', '胶片': 'Film', '冷雨': 'Cold rain', '皇家金': 'Royal gold', '关': 'Off', '开': 'On', '退出': 'Exit', '关闭': 'Close', '15 秒': '15 s',
  '左键环绕 · 右键平移 · 滚轮推拉 · 右上角可调镜头': 'Left-drag orbit · Right-drag pan · Scroll dolly · Camera settings at top right',
  '游戏中 F10 快拍 · F9 录像': 'In game: F10 snapshot · F9 record', '已收藏 · SAVED': 'SAVED',
  '还没有作品': 'No shots yet', '进入摄影模式（F8）拍照 / 录像，或游戏中按 F10 快拍、F9 录像。': 'Enter photo mode (F8) to shoot or record, or press F10 / F9 in game.',
  '夜景、雨天、爆炸、直升机入镜都能提升卡片稀有度。': 'Night scenes, rain, explosions and helicopters in frame raise card rarity.',
  '全部': 'All', '照片': 'Photos', '短片': 'Clips', '收藏': 'Favourite', '♡ 收藏': '♡ Favourite', '♥ 已收藏': '♥ Favourited', '删除': 'Delete', '删除这张作品？': 'Delete this shot?',
  '保存卡片': 'Save card', '保存原图': 'Save original', '保存视频': 'Save video', '▶ 播放': '▶ Play', '上一张': 'Previous', '下一张': 'Next',
  '普通': 'Common', '稀有': 'Rare', '史诗': 'Epic', '传说': 'Legendary', '张': ' shots', '通缉': 'Wanted', '伦敦': 'London',
  '夜景': 'Night', '夜晚': 'Night', '白天': 'Daytime', '街拍': 'Street', '地标': 'Landmark', '高空视角': 'Aerial', '爆炸瞬间': 'Explosion', '燃烧残骸': 'Burning wreck', '空中支援入镜': 'Air support in frame',
  '晴天': 'Clear', '多云': 'Cloudy', '阴天': 'Overcast', '降雨': 'Rain', '雨天': 'Rainy', '小雨': 'Light rain', '毛毛雨': 'Drizzle', '暴雨': 'Storm', '大雾': 'Fog', '雨后放晴': 'Clearing',
  '录像发生错误，请重试': 'Recording error, please retry', '未捕获到视频画面，请重试': 'No video captured, please retry', '此浏览器不支持录像': 'This browser cannot record video',
  '此浏览器不支持该录像格式': 'This browser does not support that video format', '此浏览器无法启动录像': 'Recording cannot start in this browser', '画面暂不可用，请重试': 'Frame unavailable, please retry',
  '镜头设置': 'Camera settings', '保存机位': 'Save position', '恢复机位': 'Restore position', '重置镜头': 'Reset camera', '尚未保存机位': 'No saved position', '机位已保存': 'Position saved', '机位已恢复': 'Position restored', '机位无法保存': 'Position could not be saved',
  '正面': 'Front', '背面': 'Back', '俯瞰': 'Top-down', '特写': 'Close-up', '俯仰角度': 'Pitch', '水平角度': 'Yaw', '焦点高度': 'Focus height', '镜头距离': 'Distance', '画面倾斜': 'Roll', '视野 FOV': 'Field of view',
  '平滑惯性': 'Smooth inertia', '录像时自动环绕（操作镜头即停止）': 'Auto-orbit while recording (stops when you move the camera)', '旋转灵敏度': 'Orbit sensitivity', '平移灵敏度': 'Pan sensitivity', '推拉灵敏度': 'Dolly sensitivity',
  '左键环绕 · 右键平移 · 滚轮推拉': 'Left-drag orbit · Right-drag pan · Scroll dolly', '触屏：单指环绕，双指平移 / 缩放。角度以焦点为中心，进入与退出会恢复游戏镜头。': 'Touch: one finger orbits, two fingers pan / zoom. Angles centre on the focus; the game camera is restored on exit.',
  // ---- environment / photography panel
  '探索真实街道，观察时间和天气。': 'Explore real streets and watch time and weather.', '日期与环境 / Environment': 'Date & environment', '日期 / Date': 'Date', '时间 / Time · UTC': 'Time · UTC', '真实伦敦时间': 'Real London time',
  '时间流速': 'Time speed', '暂停时间': 'Pause time', '开始时间': 'Start time', '时钟': 'Clock', '天气 / Weather': 'Weather', '晴天 / Clear': 'Clear', '多云 / Cloudy': 'Cloudy', '阴天 / Overcast': 'Overcast', '毛毛雨 / Drizzle': 'Drizzle',
  '小雨 / Light rain': 'Light rain', '降雨 / Rain': 'Rain', '暴雨 / Storm': 'Storm', '雾 / Fog': 'Fog', '雨后放晴 / Clearing': 'Clearing', '云量': 'Cloud cover', '雨量': 'Rain', '风速 / Wind · m/s': 'Wind · m/s',
  '自然天气演变（每 3–5 分钟决策）': 'Natural weather evolution (every 3–5 min)', '120 分钟 / 昼夜': '120 min / day', '60 分钟 / 昼夜': '60 min / day', '90 分钟 / 昼夜': '90 min / day',
  '画质与舒适性 / Display': 'Display & comfort', '画质': 'Quality', '流畅 / Low': 'Low', '均衡 / Balanced': 'Balanced', '精细 / High': 'High', '电影 / Cinematic': 'Cinematic', '分辨率比例': 'Resolution scale',
  '减少驾驶镜头晃动': 'Reduce driving camera shake', '显示原版完整面板与地名标签': 'Show original panel and place labels', '城市环境音量': 'City ambience volume',
  '摄影 / Photography': 'Photography', '景深 / Depth of field': 'Depth of field', '隐藏游戏界面 / Clean frame': 'Hide game UI / Clean frame', '虚化强度': 'Blur strength', '对焦距离 · m': 'Focus distance · m', '视野 / Field of view': 'Field of view',
  '记住镜头': 'Save camera', '恢复镜头': 'Restore camera', '保存 PNG': 'Save PNG', '固定验收地点': 'Fixed test locations', '选择地点…': 'Choose location…', '查看 EA 实测地形': 'View EA surveyed terrain',
  '请输入有效日期': 'Enter a valid date', '返回游戏 · F8': 'Back to game · F8', '进入摄影模式 · F8': 'Enter photo mode · F8', '退出 / Exit': 'Exit',
  '摄影模式 · 世界已暂停 / PHOTO MODE · F8 返回': 'PHOTO MODE · world paused · F8 to return', '环境 / 摄影': 'Environment / Photo', '关闭面板': 'Close panel',
  '摄影时暂停玩法与环境。拖动旋转、右键平移、滚轮推拉；F8 返回。截图自动隐藏界面，位置与天气写入附带 JSON。': 'Gameplay and environment pause during photography. Drag to orbit, right-drag to pan, scroll to dolly; F8 to return. Screenshots hide the UI automatically; position and weather are saved to a JSON sidecar.',
  '交通、任务、步行、分屏与手机控制沿用原游戏。日期使用 UTC；夏令时伦敦当地时间为 UTC+1。': 'Traffic, missions, walking, split-screen and phone control follow the original game. Dates use UTC; London summer time is UTC+1.',
  '地图 © OpenStreetMap contributors · ODbL': 'Map © OpenStreetMap contributors · ODbL',
  'Big Ben · 大本钟': 'Big Ben', 'Bush House · 布什大楼': 'Bush House', 'Royal Courts · 皇家司法院': 'Royal Courts', 'Somerset House · 萨默塞特宫': 'Somerset House', 'Strand · 国王学院': 'Strand · King\'s College', 'Trafalgar Square · 特拉法加广场': 'Trafalgar Square',
  // ---- control settings
  '键位分配': 'Key bindings', '交互 / 上下车': 'Interact / Enter-exit', '使用装备': 'Use gear', '切换视角': 'Switch view', '前进': 'Forward', '后退': 'Back', '恢复默认键位': 'Restore default keys', '武器轮盘': 'Weapon wheel', '跳跃': 'Jump', '车辆复位': 'Reset vehicle',
  '操控 · 鼠标与镜头': 'Controls · Mouse & camera', '反转垂直方向': 'Invert vertical', '左肩瞄准': 'Left-shoulder aim', '恢复镜头默认值': 'Reset camera defaults', '垂直灵敏度': 'Vertical sensitivity', '水平灵敏度': 'Horizontal sensitivity', '瞄准灵敏度': 'Aim sensitivity',
  '拖动阈值（像素）': 'Drag threshold (px)', '步行镜头起伏': 'Walking camera bob', '第一人称视野': 'First-person FOV', '第三人称视野': 'Third-person FOV', '跟随距离': 'Follow distance', '轻按时限（毫秒）': 'Tap time limit (ms)',
  // ---- mobile
  '上升': 'Rise', '下降': 'Descend', '交互': 'Interact', '制动': 'Brake', '加速': 'Gas', '攻击': 'Attack', '视角': 'View', '跃升': 'Leap', '降落': 'Land', '飞行': 'Fly', '左侧移动 · 右侧拖动视角 · 长按近战蓄力': 'Left: move · Right: look · Hold melee to charge', '移动摇杆 / Movement joystick': 'Movement joystick',
  // ---- navigation / progress / missions
  '城市导航': 'City navigation', '关闭地图': 'Close map', '选择目的地': 'Choose destination', '在地图上选点，或选择地点': 'Pick a point on the map, or choose a place', '地图标记': 'Map marker', '设置导航': 'Set route', '清除路线': 'Clear route', '路线已清除': 'Route cleared',
  '配送目标': 'Delivery target', '当前配送目标': 'Current delivery target', '当前没有配送目标': 'No delivery target', '已到达目的地': 'Arrived at destination', '已到达 ·': 'Arrived ·', '暂无可行路线': 'No route available', '暂未找到贯通步道': 'No connected footpath found',
  '正在计算可通行步道…': 'Calculating walkable route…', '步道计算失败，请重新选点': 'Route calculation failed, pick again', '这处没有可达路面，请选择岸边或街道': 'No reachable surface here, choose a riverside or street',
  '步行路线': 'Walking route', '车行路线': 'Driving route', '· 未找到道路': '· no road found', '· 正在规划': '· planning', '· 步行路线': '· walking route', '· 水平': '· horizontal', '· 沿路': '· along road', '· 直线': '· straight line', '· 确认后开始导航': '· confirm to start', '· 附近可达处': '· nearest reachable',
  '，下车步行': ', continue on foot', '向前': 'Ahead', '向右': 'Right', '向左': 'Left', '向后转': 'Turn around',
  '直线': 'Straight line', '取件 ·': 'Pickup ·', '导航 ·': 'Navigate ·', '送达 ·': 'Deliver ·',
  '第一章 · 初来乍到：完成任意一单原版配送。': 'Chapter 1 · Fresh Arrival: complete any original delivery.',
  '第二章 · 遗失的底片：前往「Ember Café」，向店主询问。': 'Chapter 2 · The Lost Film: go to "Ember Café" and ask the owner.',
  '第二章 · 线索：前往「Strand Civic Hall」询问档案员。': 'Chapter 2 · The Lead: go to "Strand Civic Hall" and ask the archivist.',
  '第三章 · 夜行底片：带着包裹摆脱追捕；被捕后可回大厅重试。': 'Chapter 3 · Night Film: shake off the police with the parcel; if caught, retry from the hall.',
  '故事已完成 · 继续配送、摄影或驾驶挑战。': 'Story complete · keep delivering, shooting or try the driving challenge.',
  // ---- interiors / dialogue
  '虚构场所': 'fictional venue', '店主 Nora': 'Owner Nora', '店员 Ellis': 'Clerk Ellis', '档案员 Sam': 'Archivist Sam',
  'E 与店员交谈': 'E to talk to the clerk', 'E 返回街道': 'E to return to the street', 'E 进入': 'E to enter', 'WASD 行走 · 按住鼠标转向 · 靠近柜台按 E': 'WASD to walk · hold mouse to turn · press E at the counter',
  '聊聊店里的常客': 'Chat about the regulars', '问问外面的天气': 'Ask about the weather', '留 £1 小费': 'Leave a £1 tip', '小吃 · £3 · 恢复30生命': 'Snack · £3 · restore 30 health', '向 Ellis 打听附近的情况': 'Ask Ellis about the neighbourhood', '听 Sam 讲讲这栋楼': 'Ask Sam about the building', '看看失物登记簿': 'Browse the lost-property book', '余额不足。': 'Not enough cash.',
  'Nora：常客里有位老先生，每天九点准时点一杯热茶，坐在窗边看河岸那边的钟楼。': 'Nora: One old gentleman orders hot tea at nine sharp every morning and watches the clock tower by the river from the window.', 'Nora：对街的快递员今早骑得飞快，说是怕被巡逻队盯上。': 'Nora: The courier from across the street was pedalling flat out this morning, said he was afraid of the patrols.', 'Nora：摄影师玛拉每次都坐靠窗那桌，说这里的窗光最适合看底片。': 'Nora: Mara the photographer always takes the window table; she says the light here is best for reading negatives.',
  'Nora：外面在下雨，这种天气热茶卖得最好，窗上的水汽都被客人呵成了画。': 'Nora: It is raining; hot tea sells best on days like this, and the guests have drawn pictures in the steam on the window.', 'Nora：夜里人少，河边风凉。要是赶路，喝完再走。': 'Nora: Quiet at night, and cold by the river. If you are in a hurry, finish your cup first.', 'Nora：风有点大，河岸那边尤其。把兜帽戴好。': 'Nora: Quite windy, especially along the river. Keep your hood up.', 'Nora：天气不错，窗边的位子一会儿就满了。': 'Nora: Nice weather. The window seats will fill up soon.',
  'Sam：Strand 这个名字来自古英语里的“河岸”，早年这条街就紧贴着泰晤士河。': 'Sam: "Strand" comes from the Old English word for shore; in the early days this street ran right beside the Thames.', 'Sam：Somerset House 原是都铎时期的宫殿，现存的大部分建筑建于18世纪后期，设计者是威廉·钱伯斯。': 'Sam: Somerset House began as a Tudor palace; most of what stands today dates from the late 18th century, designed by William Chambers.', 'Sam：人们常把伊丽莎白塔叫“大本钟”，其实“Big Ben”指的是塔里面那口大钟。': 'Sam: People call the Elizabeth Tower "Big Ben", but Big Ben is really the great bell inside it.',
  'Sam：登记簿上有三把雨伞、一只左手手套，还有一本没人来认领的伦敦地图。': 'Sam: The book lists three umbrellas, a left-hand glove and a London map nobody has claimed.', 'Sam：上周有人落下一只旧相机，里面是半卷没冲洗的底片——不过那不是你要找的那卷。': 'Sam: Someone left an old camera last week with half a roll of undeveloped film in it, but it is not the roll you are after.', 'Sam：每件遗失物保管三十天。时间一到，就送去慈善商店。': 'Sam: Every lost item is kept for thirty days, then goes to a charity shop.',
  'Ellis：河边风大，别在桥上逗留；有警车靠近就先躲到巷子里。': 'Ellis: Windy by the river, do not linger on the bridges; if a police car approaches, duck into an alley first.', 'Ellis：想买护甲就趁早，赶上配送高峰货会卖得很快。': 'Ellis: Buy armour early; stock goes fast at delivery rush.', 'Ellis：Strand 往东走能看到 Somerset House 的庭院，那边很安静，适合歇一会儿。': 'Ellis: Walk east along the Strand to the Somerset House courtyard; it is quiet, a good place to rest.',
  'Nora 笑着把零钱放进罐子：“祝你一路平安。”': 'Nora smiles and drops the coins in the jar: "Safe travels."', 'Nora：“谢谢，下次来我多送你一块饼干。”': 'Nora: "Thank you. Next time I will throw in an extra biscuit."', 'Ellis 递给你一个热腾腾的馅饼。生命 +30。': 'Ellis hands you a hot pie. Health +30.', 'Ellis 塞给你一包巧克力饼干。生命 +30。': 'Ellis hands you a pack of chocolate biscuits. Health +30.',
  '结束交谈': 'End conversation', '询问底片线索': 'Ask about the film', '交付收件单': 'Hand over the receipt', '核对 E17 回执，签收底片': 'Check receipt E17 and sign for the film', '直接带走 · 会报警': 'Take it anyway · alerts police',
  '热茶 · £2 · 恢复生命': 'Hot tea · £2 · restore health', '护甲 50 · £10': 'Armour 50 · £10', '当前状态已满，无需购买。': 'Already full, no need to buy.', '余额不足：完成配送可以赚取报酬。': 'Not enough cash: deliveries earn money.',
  '已完成。': 'Done.', '配送已完成。Nora 收好单据，打开了寄存记录。': 'Delivery complete. Nora files the slip and opens the storage records.',
  '你是来送回执的吧？玛拉正在等影展的底片。先把收件单给我，我帮你找寄存号。': 'You\'re here with the receipt, right? Mara is waiting on the exhibition film. Give me the slip and I\'ll find the storage number.',
  '昨晚，摄影师玛拉把河岸商户的最后一卷底片交给了我。我送到社区大厅寄存了，回执上是我的名字。告诉 Sam，登记号是 E17。': 'Last night photographer Mara gave me the riverside traders\' last roll of film. I left it at the community hall; the receipt has my name. Tell Sam the registration number is E17.',
  '店里有护甲供应。配送报酬可以用来添置护甲。': 'We stock armour here. Delivery pay can go towards it.',
  'E17，确实登记在 Nora 名下。我可以复核回执，登记后把底片交给你。你如果直接带走信封，我必须报警。': 'E17 is indeed registered under Nora. I can verify the receipt and hand over the film once logged. If you just take the envelope, I\'ll have to call the police.',
  '这里保管社区遗失物。先去咖啡馆问问底片的线索。': 'This place keeps the community\'s lost property. Ask at the café about the film first.',
  'Sam 在移交簿上签了字。底片已交还玛拉 · 故事完成 · £15': 'Sam signed the handover book. Film returned to Mara · Story complete · £15',
  // ---- terrain inspector
  'STRAND · 实测地形': 'STRAND · surveyed terrain', '源分辨率 1 m · 运行时 2 m': 'Source resolution 1 m · runtime 2 m', '高程为 Ordnance Datum Newlyn 米值，无高度夸张。': 'Heights are Ordnance Datum Newlyn metres, no vertical exaggeration.',
  '仅地形勘察；道路和建筑碰撞仍未迁移。': 'Terrain survey only; road and building collision are not migrated.', '拖动旋转 · 右键平移 · 滚轮缩放': 'Drag to orbit · right-drag to pan · scroll to zoom',
  // ---- wanted / dispatch
  '通缉等级': 'Wanted level', '前往电话亭': 'Go to the phone box', '领取': 'Collect',
  '游戏主界面': 'Game HUD', '玩家状态': 'Player status', '武器选择': 'Weapon select', '点击后启用原创环境配乐；场景变化时柔和过渡': 'Enable the original ambient score; it shifts softly with the scene', '语言': 'Language',
};
// Longest entry first so composite strings win over their parts.
Object.assign(D,{
'正在准备异步场景 Shader…':'Preparing shaders…','正在异步准备场景 Shader…':'Preparing shaders…','正在准备第一帧画面…':'Preparing the first frame…','正在准备武器特效…':'Preparing weapon effects…','正在准备驾驶与街景材质…':'Preparing street and vehicle materials…','正在连接游戏资源…':'Connecting to game assets…','正在载入伦敦街区…':'Loading London…','正在解析街道与建筑数据…':'Reading street and building data…','正在铺设路面、泰晤士河与桥梁…':'Laying roads, the Thames and bridges…','正在种树、安装路灯与街道设施…':'Placing trees and street furniture…','正在放出行人和车辆…':'Releasing traffic and pedestrians…','重新连接并加载 / Retry':'Retry','脚本下载失败，请检查网络后重试':'Script download failed. Check the network and retry.','资源下载停滞，可重新连接；不会清除存档':'Download stalled. Reconnect to retry. Saved progress is safe.','进入伦敦':'Enter London','角色图鉴':'Character gallery',

'游戏主界面':'Main menu','正在准备室内 · Preparing the interior…':'Preparing the interior…','返回街道 / Cancel':'Cancel','室内加载失败，已保留街道位置。请重试。':'Could not load this interior. You are still on the street. Please try again.', '剧情模式 · 河潮之誓':'Story · The Thames Covenant','正在计算可通行步道…':'Finding a walking route…',' · 确认后开始导航':' · Confirm to start navigation','附近可达处':'Nearby access','这处没有可达路面，请选择岸边或街道':'Select an accessible bank or street','E 交互 / 上车 · Q 展翼 · F1 操作手册':'E Interact / Board · Q Fly · F1 Guide','E 下车 · V / C 驾驶视角':'E Exit · V / C Camera',
'大本钟 · Elizabeth Tower':'Elizabeth Tower · Big Ben','议会大厦 · Parliament Square':'Parliament Square','威斯敏斯特教堂 · 北门':'Westminster Abbey · North door','威斯敏斯特教堂 · 西门':'Westminster Abbey · West door','大英博物馆 · Great Russell Street':'British Museum · Great Russell Street','UCL · 主庭院':'UCL · Main Quad','伦敦眼 · 河岸步道':'London Eye · Riverside','Somerset House · 中庭':'Somerset House · Courtyard','特拉法加广场 · Trafalgar Square':'Trafalgar Square','摄政街 · Regent Street':'Regent Street','牛津街 · Oxford Street':'Oxford Street','苏豪广场 · Soho Square':'Soho Square',
'短按左键轻击 · 按住右键蓄力':'Click to strike · Hold right to charge','动作回收中':'Recovering','松开右键':'Release right mouse button','目击者报警 · 警方正在响应':'Witness report · Police responding','警方正在追捕':'Police in pursuit','打开装备列表':'Open equipment','当前没有配送目标':'No active delivery','城市导航':'City navigation','游戏工具':'Tools','关闭地图':'Close map','无限使用':'Unlimited','剧情模式 · 河潮之誓 · F2 提示':'The Thames Covenant · F2 for hints','选择武器':'Select weapon','松开 Tab 返回':'Release Tab to return','武器选择':'Select weapon','返回主菜单':'Back to main menu','切换语言':'Switch language','地图标记':'Map pin','自然天气演变（每 3–5 分钟决策）':'Automatic weather every 3–5 minutes'
});
const KEYS = Object.keys(D).sort((a, b) => b.length - a.length);
const CJK = /[㐀-鿿]/;
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CANVAS', 'SVG']);
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
const originals = new WeakMap();        // text node / [element,attr] key -> original zh
const attrOrig = new WeakMap();         // element -> {attr: zh}
let lang = 'zh';

const RX = [
 [/\s*·\s*确认后开始导航/g,' · Confirm to start navigation'],[/\s*·\s*附近可达处/g,' · Nearby access'],
 [/正在上传材质/g,'Uploading materials'],[/正在建造 (\d+) 栋建筑/g,'Building $1 buildings'],[/网络响应较慢 · 已下载/g,'Slow network · Downloaded'],[/加载未完成：/g,'Could not finish loading: '],
 [/警方搜索中/g,'Police searching'],[/蓄力 /g,'Charging '],
  [/(\d+) 张 · (\d+) 传说 · (\d+) 史诗 · (\d+) 稀有/g, '$1 shots · $2 Legendary · $3 Epic · $4 Rare'],
  [/· 距你 (\d+) m/g, '· $1 m away'],
  [/直线 (\d+) m/g, 'Straight line $1 m'],
  [/选择(.+?)，无限使用/g, (m, w) => 'Select ' + (D[w] || w) + ', unlimited use'],
  [/底片收件单/g, 'Film receipt'], [/底片/g, 'film'], [/收件单/g, 'Receipt'], [/太阳 /g, 'Sun '], [/湿度 /g, 'Humidity '], [/积水 /g, 'Puddles '],
  [/· 驾驶 /g, '· Driving '], [/取件 · /g, 'Pickup · '], [/导航 · /g, 'Navigate · '], [/送达 · /g, 'Deliver · '],
];
const memo=new Map();
function translateString(s){
 if(memo.has(s))return memo.get(s);
 const v=translateOnce(s);
 if(memo.size>=1536)memo.clear();
 memo.set(s,v);return v;
}
function translateOnce(s) {
  const trimmed = s.trim();
  if (!trimmed) return s;
  if (D[trimmed] != null) return s.replace(trimmed, D[trimmed]);
  let out = s;
  for (const [re, rep] of RX) if (rep != null) out = out.replace(re, rep);
  for (const k of KEYS) {
    if (k.length < 3) continue;                       // tiny keys only match a whole string
    if (out.includes(k)) out = out.split(k).join(D[k]);
    if (!CJK.test(out)) break;
  }
  return out;
}
function skipNode(n) {
  const p = n.parentElement;
  if (!p) return true;
  if (SKIP.has(p.tagName.toUpperCase())) return true;
  return p.closest('[data-ui-zh]') != null || p.closest('[data-i18n]') != null || p.closest('[data-no-i18n]') != null;
}
function doText(n) {
  const v = n.nodeValue;
  if (lang === 'en') {
    if (!CJK.test(v) || skipNode(n)) return;
    const prev = originals.get(n);
    if (prev && prev.en === v) return;                    // our own write
    const en = translateString(v);
    if (en !== v) { originals.set(n, { zh: v, en }); n.nodeValue = en; }
  } else {
    const o = originals.get(n);
    if (o && o.en === v) { n.nodeValue = o.zh; }
    originals.delete(n);
  }
}
function doAttrs(el) {
  if (el.closest?.('[data-no-i18n]')) return;
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a);
    if (v == null) continue;
    let rec = attrOrig.get(el);
    if (lang === 'en') {
      if (!CJK.test(v)) continue;
      if (rec?.[a]?.en === v) continue;
      const en = translateString(v);
      if (en !== v) { rec = rec || {}; rec[a] = { zh: v, en }; attrOrig.set(el, rec); el.setAttribute(a, en); }
    } else if (rec?.[a]) {
      if (rec[a].en === v) el.setAttribute(a, rec[a].zh);
      delete rec[a];
    }
  }
}
function syncUiPairs(root) {            // elements that carry their own zh/en pair
  const list = root.querySelectorAll ? [...root.querySelectorAll('[data-ui-zh]')] : [];
  if (root.matches?.('[data-ui-zh]')) list.unshift(root);
  for (const el of list) { if(el.closest('[data-no-i18n]'))continue; const v = lang === 'en' ? (el.dataset.uiEn || el.dataset.uiZh) : el.dataset.uiZh; if (el.textContent !== v) el.textContent = v; }
}
function walk(root) {
  if (!root) return;
  if(root.nodeType!==3)syncUiPairs(root);
  if (root.nodeType === 3) { doText(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1) { if (SKIP.has(root.tagName.toUpperCase())||root.closest('[data-no-i18n]')) return; doAttrs(root); }
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {acceptNode:n=>n.nodeType===1&&(SKIP.has(n.tagName.toUpperCase())||n.hasAttribute('data-no-i18n'))?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  let n = tw.nextNode();
  while (n) { if (n.nodeType === 3) doText(n); else if (!SKIP.has(n.tagName.toUpperCase())) doAttrs(n); n = tw.nextNode(); }
}
// Observe later writes (toasts, dialogue, HUD refresh).
let pending = new Set(), scheduled = false;
function flush() {
  scheduled = false;
  const items = pending; pending = new Set();
  for (const n of items) if (n.isConnected) walk(n);
}
const mo = new MutationObserver(list => {
  if (lang !== 'en') return;
  for (const m of list) {
    if (m.type === 'characterData') pending.add(m.target);
    else if (m.type === 'attributes') doAttrs(m.target);
    else for (const a of m.addedNodes) pending.add(a);
  }
  if (!scheduled && pending.size) { scheduled = true; queueMicrotask(flush); }
});
function start() {
  mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

// ---- language button injected where a screen has none
const BTN = 'gta-lang-btn';
const st = document.createElement('style');
st.textContent = `.${BTN}{pointer-events:auto;cursor:pointer;font:600 11px/1 system-ui,sans-serif;letter-spacing:.08em;color:#ecd9a6;background:#0e1a2ecc;border:1px solid #c9ae71aa;border-radius:999px;padding:7px 11px;min-height:30px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);margin:0 6px;text-transform:none}.${BTN}:hover{background:#2a2a1fdd;border-color:#f0cf86}.ex-tools .${BTN}{margin:0;border-radius:4px;letter-spacing:.04em}#arrival-study header .${BTN}{margin-left:auto}`;
document.head.append(st);
const spots = [
  ['#arrival-study header', 'prepend-close'], ['#ex-menu .ex-menu-head', 'prepend-close'], ['.pm-top', 'after-tag'],
  ['.pm-album-in header', 'append'], ['.ex-tools', 'append'], ['#ll-panel header', 'prepend-close'],
];
function labelBtn(b) { b.textContent = lang === 'en' ? 'ZH' : 'EN'; b.setAttribute('data-no-i18n', ''); b.title = lang === 'en' ? 'Switch to Chinese' : 'Switch to English'; }
function ensureButtons() {
  for (const [sel, how] of spots) {
    for (const host of document.querySelectorAll(sel)) {
      if (host.querySelector('.' + BTN)) continue;
      const b = document.createElement('button');
      b.type = 'button'; b.className = BTN; labelBtn(b);
      b.addEventListener('click', e => { e.stopPropagation(); setLang(lang === 'en' ? 'zh' : 'en'); });
      b.addEventListener('pointerdown', e => e.stopPropagation());
      if (how === 'prepend-close') { const close = host.querySelector('button'); close ? host.insertBefore(b, close) : host.append(b); }
      else if (how === 'after-tag') host.insertBefore(b, host.children[1] || null);
      else host.append(b);
    }
  }
}
// HUD numbers replace text nodes constantly. They cannot create screen hosts;
// don't keep resetting the button-install timer on those per-frame writes.
const mo2 = new MutationObserver(list => {
  if(mo2.t||!list.some(m=>[...m.addedNodes].some(n=>n.nodeType===1)))return;
  mo2.t=setTimeout(()=>{mo2.t=null;ensureButtons()},120);
});

export function currentLang() { return lang; }
export function t(zh, en) { return lang === 'en' ? (en ?? D[zh] ?? zh) : zh; }
export function setLang(next, fromGame) {
  next = next === 'en' ? 'en' : 'zh';
  if (!fromGame && window.GtaPresentation?.setLanguage) { window.GtaPresentation.setLanguage(next); return; }  // re-enters via event
  if(lang===next)return;
  pending.clear();mo.takeRecords();
  lang = next;
  try { localStorage.setItem('kclCityLang', lang); } catch {}
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  walk(document.body);
  document.querySelectorAll('.' + BTN).forEach(labelBtn);
}
function init() {
  try { lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('kclCityLang') || (/^zh/i.test(navigator.language || '') ? 'zh' : 'en'); } catch {}
  lang = lang === 'en' ? 'en' : 'zh';
  start();
  mo2.observe(document.body, { subtree: true, childList: true });
  ensureButtons();
  if (lang === 'en') walk(document.body);
  addEventListener('gta-ui-language', e => setLang(e.detail, true));
  addEventListener('gta-languagechange', e => { if (e.detail && e.detail !== lang) setLang(e.detail, true); });
  document.querySelectorAll('.' + BTN).forEach(labelBtn);
}
window.GtaI18n = { t, setLang, get lang() { return lang; }, translate: translateString };
if (document.body) init(); else addEventListener('DOMContentLoaded', init);
