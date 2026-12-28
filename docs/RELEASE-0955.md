# 0.9.5.5 · West End 灯季

在游戏里把日期调到十二月，时间调到伦敦傍晚或夜间。沿摄政街从牛津圆环往皮卡迪利方向看，再到 Regent Street St James’s 观察较开阔的灯组。牛津街保留星灯。

- 12 组灯饰采用 17 米翼展，三种展臂和翼尖姿态，独立的人体金属网、分羽灯串和下垂灯网。另有 5 排星灯。
- 58 个固定点按当前地图楼面测距。承重索、翼尖拉线、背索和锚座为立体几何。街墙与路面用局部着色模拟反光。灯珠沿街渐次闪动，启用系统减少动态效果后停止闪烁。
- 入冬并靠近街区时才构建灯组。支持模块工作线程时在后台生成，失败时回退。一个横跨街道的灯组使用三批绘制。
- 真实依据包括[摄政街的设计说明](https://www.regentstreetonline.com/news/the-spirit-of-christmas-by-regent-street)、[James Glancy Design 实景照片](https://www.jamesglancydesign.com/project/regent-st/)、[圣詹姆斯街区说明](https://www.stjameslondon.co.uk/news/st-jamess-festive-lights-return-for-2026)和[牛津街星灯](https://www.oxfordstreet.co.uk/whats-happening/harry-potter-x-oxford-street-christmas/)。
- 覆盖经过校验的路段。灯数、排距、安装结构及 11 月 1 日至 1 月 6 日的游戏灯季为场景适配，未对每一季的现场吊点逐一测绘。邻近建筑仍采用游戏现有模型。

验证脚本见 tests/festival-0955.mjs，校验道路、固定点、灯网净高、季节开关与缓存复用。
