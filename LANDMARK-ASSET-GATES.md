# 地标与室内质量门槛

本轮用户补充：继续重点地标，新增考虑 Tower Bridge 和可进入室内；不再把塔桥无限期从需求中排除，但必须按其真实地理位置扩图，不得搬到 Strand 附近。Buckingham Palace 仍不制作。

| 资产 | 已核验来源 | 制作与验收重点 |
| --- | --- | --- |
| Elizabeth Tower / Big Ben | [议会官方塔楼资料](https://www.parliament.uk/about/living-heritage/building/palace/architecture/palacestructure/towers-of-parliament/)；[官方内外导览](https://virtualtours-assets.parliament.uk/elizabeth-tower/index.html) | 96.3m整体尺度；四面钟盘、屋顶、钟室和尖饰分别对照。混元候选必须多面检查，不以一张正面概念图断言1:1。内部楼梯/机械房/钟室按官方导览分区，不能任造房间冒充实物。 |
| Palace of Westminster / Westminster Abbey | [议会资料](https://www.parliament.uk/about/living-heritage/building/palace/architecture/palacestructure/towers-of-parliament/)；[教堂官方内部导览](https://www.westminster-abbey.org/learning/virtual-tours) | 两栋不同建筑不得混称。侧立面、飞扶壁/塔楼、尖拱、窗棂和屋顶真实结构；室内中殿与礼拜堂分区，不做通用咖啡馆换皮。 |
| London Eye | [运营方尺寸/结构](https://www.londoneye.com/about-us/history/) | 高135m、轮径120m、32舱。轮圈、轴、单侧支架、拉索、客舱保持精确可控构件及水平姿态；整件生成网格不适合直接作运动机构。 |
| Tower Bridge | [运营方内部体验](https://www.towerbridge.org.uk/explore-inside) | 两塔、蓝白钢构、上层步道、双叶开启桥面分别建模，匹配真实河段道路；高层玻璃步道和机房有官方实景依据。扩图与交通可达先通过再并入主地图。 |
| Somerset House · Seamen’s Hall | [官方场地与图册](https://www.somersethouse.org.uk/venue-hire/our-spaces)；[官方图册PDF](https://media.somersethouse.org.uk/documents/Somerset_House_Venue_Hire_Brochure.pdf)第6页 | 17×10m、地面层、科林斯柱、黑白大理石、拱顶大窗；由中庭中央门进入，连接河岸露台。实际入口/楼层需与地图对齐；层高、柱数等未测参数留推定。未通过的12月8日试作不能作为资产基线。 |

## 复核此前用户与GPT建议

- **真实地形/GIS**：沿用既有OSM与EA地形资料；地形可视化不等于道路/碰撞已迁移，不为精修建筑移动地标位置。
- **免费PBR与扫描**：优先复用已验证CC0扫描纹理；明确物理铺装尺度、底色/法线/粗糙度色彩空间；细小雕纹烘焙法线，厚度/窗洞/屋檐靠几何。生成图烘焙的阴影不能当作可随光照改变的真实结构。
- **混元/其他Image-to-3D**：登录后先确认免费生成与导出，试一个局部候选；不能无成本依据批量跑全部地标。适合尝试雕刻、装饰、非运动独立部件；完整地标尤其精确机械结构需Blender修正。缺少背面来源时不许称为真实复原。
- **Blender MCP/CLI**：MCP用于看现有场景与修整；CLI用于确定尺寸、批处理、烘焙与导出。脚本能快速复制结构，但没有真实轮廓、扫描表面、细节设计和光照验收，仍会有积木感。工具名称不是质量证明。
- **img2threejs**：适合可解释、规则的组件和交互原型；不能拿大量基本几何替代已认可角色或要求精细雕饰的地标。没有必要为试技能重复重做同一角色。
- **Meshroom/摄影测量**：需要有许可且覆盖充分的多角度照片。少量概念图不能变成测绘级重建；不可随意打包官网照片当免费纹理。
- **室内体验**：室内高度/门口/碰撞/楼梯/摄影/移动端和出口恢复必须实际走通；室内空间可以分区按需加载，不能让玩家穿墙进入或把任意商业房间命名为真实地标内部。
- **角色与动画**：保留混元母版、中立并拢悬浮、移动不摆臂；正/侧/背和连续动作验证，禁止坐标盒切碎剑翼，骨骼数据合法不等于视觉合法。
- **光照/UI/声音**：概念轮播标作概念；实机截图未经AI美化。固定白天/黄昏/雨夜看PBR与UI让位，音频需有峰值余量、资源复用、用户手势解锁；浏览器模拟不等于手机真机。
- **性能与用量**：先做一处真实可玩的高质量切片再复制。离线预处理、复用真实截图与检查程序；固定相机/设备做耗时比较。约334万三角形的场景不能无预算继续塞进多份高面数生成模型。无实测不宣称节省多少token或提升多少FPS。

## 资产放行

1. 官方/可靠来源与推定字段记录；主轮廓和比例先核对。
2. 独立候选源文件、纹理来源、LOD与碰撞代理，保护母版。
3. Blender QA错误清零；有意重叠UV、灯具悬挂等告警逐项解释，不能直接忽略全部报告。
4. Three.js实际导入、近远多角度与连续运动、室内出入/触屏验证；截图与概念图并列说明差距。
5. 未通过的试作隔离到工作目录，不加到正式包，不以“已生成GLB/通过语法”冒充艺术验收。不要在一次失败后继续批量复制相同简化方案。
