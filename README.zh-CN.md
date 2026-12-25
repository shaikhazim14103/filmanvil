<div align="center">

# FilmAnvil

**给你自己拍的视频加上电影特效。想要什么，直接告诉 AI agent。**

能量波、传送门、防护罩、换背景、卡点剪辑。<br>
全部用代码实现，在你自己的电脑上运行。不用 AI 视频生成，也不用剪辑软件。

<img src="docs/effects.webp" width="800" alt="英雄和机器人反派在屋顶上对决，小窗里是原片：能量波、防护罩、魔法阵、重击地面、切换到熔岩世界、闪电，最后反派化为碎片">

<sub>同一段视频，七种特效加一个新背景。角色是原创的，由电脑生成；小窗里是加特效之前的原片。</sub>

</div>

[English](README.md)

## 说一句，就能做

> 这是 `fight.mp4`。第 2 秒从我手里发出一道蓝色能量波，打到墙上，镜头跟着震一下。

> 把 `dance.mp4` 里的我放到日落时的沙漠，再在我身后打开一个传送门。

> 把这五段视频按 `song.mp3` 的节拍剪到一起，配上逐词弹出的大字幕。

agent 会在画面里找准位置，先给你看静帧，再渲染成片，音效也一起配好。你的原视频只会被读取，不会被改动。

## 特效

<p align="center"><img src="docs/powers.webp" width="800" alt="英雄以超级速度跑过机器人，手中燃起火焰，瞬移躲开重击，并在机器人身后打开传送门"><br>
<sub>超级速度、火焰、瞬移、重击地面和传送门。小窗里是原片。</sub></p>

| 特效 | 画面效果 |
|---|---|
| **能量波** | 能量在手中聚集，然后射出光束击中目标 |
| **闪电** | 一道闪电从天而降，电弧在身上游走 |
| **传送门** | 一圈光环，通向另一个地方 |
| **重击地面** | 冲击波、裂缝和扬尘 |
| **防护罩** | 能量护盾，被击中的地方会亮起来 |
| **瞬间移动** | 在这里消失，转眼出现在那里 |
| **超级速度** | 奔跑的人身后拖着残影和闪电 |
| **化为碎片** | 人变成碎片随风飘散 |
| **全息屏** | 悬浮的屏幕，文字由你定 |
| **魔法阵** | 正对镜头，或者平铺在地面 |
| **火焰** | 手上或地上的火 |

<p align="center"><img src="docs/superpowers.webp" width="800" alt="英雄用热视线灼伤机器人，用蛛丝把它拽倒在地，冻住它的双腿，全身燃起金色光焰，再用红色混沌魔法把它击飞，最后打开一圈火花传送门"><br>
<sub>热视线、蛛丝、冰冻、能量爆发、混沌魔法和火花传送门。</sub></p>

| 特效 | 画面效果 |
|---|---|
| **热视线** | 眼睛射出光束，烧焦碰到的东西 |
| **蛛丝** | 从手腕射出的丝线，粘住目标并炸开成网 |
| **冰冻** | 冰冻光束，地面随后长出冰晶 |
| **能量爆发** | 光焰从身体周围升腾 |
| **混沌魔法** | 红色漩涡缠绕双手，并可甩出一道能量流 |
| **火花传送门** | 一圈飞溅的火花，通向另一个地方 |
| **超级重拳** | 发光的拳头，命中时气浪炸开 |
| **变大变小** | 缩成蚂蚁或变成巨人，再变回来 |
| **飞行** | 离地、悬停、落地 |
| **隐身** | 透过身体看到背景，像玻璃一样弯曲 |
| **时间静止** | 除了一个人，所有人都停住 |
| **自动跟踪** | 能力和伤口自动跟着手或身体移动 |
| **受击伤害** | 攻击命中后火花和碎片飞溅，灼伤的伤口会跟着目标移动 |
| **镜头震动** | 单独使用，或配合任何一次撞击 |

**背景和光线**

<p align="center"><img src="docs/backgrounds.webp" width="800" alt="绿幕前的英雄，依次来到沙漠、极光下的雪地、熔岩世界和能看到带环行星的星球"><br>
<sub>同一段绿幕视频，四个地方。英雄身上的光线会随场景改变。</sub></p>

- 把人从视频里抠出来，有没有绿幕都行。
- 身后的地方可以换成图片、视频或纯色，也可以只做虚化或变成夜晚。
- 人物会带上新环境的光线和颜色，还能在新的地面上投下影子。
- 多数特效可以放到人物*身后*。

全部设置见[特效指南](core/vfx/README.md)（英文）。

## 剪辑工具

<p align="center"><img src="docs/editor.webp" width="800" alt="六个镜头，用甩镜、燃烧、故障、缩放和圆形转场连接，配逐词大字幕"><br>
<sub>六个镜头、五种转场加字幕，按节拍剪辑。这段循环动图没有声音。</sub></p>

把视频、照片和做好的特效剪成一支片子：

- **镜头运动**：急推、特写、揭示镜头、手持晃动、相机闪光
- **变速**和调色，包括红黑片头风格
- **18 种转场**，从简单的叠化到甩镜、故障和燃烧
- **7 种字幕样式**，逐词显示，和说话对齐
- **按音乐节拍剪切**，有人说话时音乐自动变小
- 竖屏、方形、横屏都可以

全部设置见[剪辑指南](core/edit/README.md)（英文）。

## 怎么用

需要 Node 20+、ffmpeg 7+、Python 3.11+（或 [uv](https://docs.astral.sh/uv/)），以及一个编程 agent。下面以 [Claude Code](https://claude.com/claude-code) 为例。Ubuntu 24.04 自带的 ffmpeg 是 6.1，版本太旧，请换成[静态版](https://johnvansickle.com/ffmpeg/)。

### 方式一：clone 这个仓库

```sh
git clone --depth 1 https://github.com/shaikhazim14103/filmanvil.git filmanvil
cd filmanvil
claude
```

`--depth 1` 会跳过旧的提交历史，下载约 100 MB。然后说出你想要的效果，并给出视频的路径，其余的由 agent 安装。做出来的东西都在 `films/<名字>/` 里。

### 方式二：装成 skill

```sh
claude plugin marketplace add shaikhazim14103/filmanvil --sparse .claude-plugin plugin
claude plugin install filmanvil@filmanvil
```

- 请保留 `--sparse` 这一段：它只下载很小的插件。去掉的话会下载整个库，可能超过 Claude Code 的两分钟限制。
- 第一次使用时，它会把指南、工具和风格提示词下载到 `~/filmanvil`，所有片子共用这一份。
- 每个工程都放在你发起时所在的文件夹里。
- 其他 agent 可以把 [`plugin/skills/filmanvil/`](plugin/skills/filmanvil/) 复制到它们的 skills 目录。

指南是英文写给 agent 看的，你用中文跟它说就行。

### 不用 agent

这些工具就是普通命令。在仓库文件夹里，给一段视频加上能量波：

```sh
sh plugin/skills/filmanvil/scripts/setup.sh deps          # 只需一次
node tools/vfx.mjs new my-clip.mp4 films/blast             # 导入视频
node tools/vfx.mjs look films/blast 1 2 3 --raw            # 带位置网格的静帧
```

把特效写进 `films/blast/vfx.json`。位置是画面的比例，先横后竖：

```json
{
 "grade": "cinematic",
 "effects": [{ "type": "blast", "t": 2.4, "from": [0.47, 0.49], "to": [0.83, 0.56] }]
}
```

```sh
node tools/vfx.mjs look films/blast 2 2.5 3                # 检查效果
node tools/vfx.mjs render films/blast                      # → films/blast/my-clip-vfx.mp4
```

没有绿幕时抠人需要多装一个模型，只下载一次：`sh tools/fetch.sh cutout`（15 MB，GPL-3.0，不包含在本仓库里）。

### 怎么拍效果好

- **用三脚架。** 特效会停在你放的位置，新背景也不会跟着镜头移动。
- **同一条里多拍几秒空镜。** 瞬间移动、化为碎片和超级速度需要没有人的画面。
- 换背景时，**柔和均匀的光线**效果最好。脸上的硬阴影去不掉。
- 头发、手指和很快的动作最难抠干净。
- 有些特效会强烈闪光，给对闪光敏感的人看时请注意。

## 还有：100 种影片风格

没有素材？FilmAnvil 也能从一个想法做出整支片子：水彩、1920s 默片、像素 RPG、卫星简报等 100 种风格，画面、音乐和旁白全都包办。

![全部风格](docs/cover.jpg)

> 用**油画厚涂**风格做一支 30 秒的片子，讲我家那只每天在窗台等我下班的橘猫。

> 用**点云测绘**风格做一支 40 秒的片子，讲我们镇后山那座废弃的采石场，数据用公开的激光扫描。

风格用中文名、英文名或文件夹名都行。全部风格见[风格索引](styles/README.md)，[下面的画廊](#风格)里每种都有一张图。

还没想好也没关系：装成 skill 的，输入 `/filmanvil:filmanvil` 直接启动。它先问你用什么语言，再问这次想做什么。

它开工前只问你一次：

- 主题里它定不了的事；
- 你有没有自己的**配音、音乐或其他素材**；
- 要不要先看**分镜故事板**。要看的话，它会停一次，给你看用真实风格画出来的关键镜头；不看就直接做完成片。

一支片子 agent 大约要做 30–60 分钟，token 用量不小。默认 1920×1080、24 fps，其他尺寸可以指定。配音和字幕默认跟你用的语言一致。

交付前，每支片子都会过一道[质量关](qa/README.md)：黑场、阅读时长、响度、音乐有没有盖住人声，再加一份画面检查表。目前在 [100 种风格中的 12 种](qa/FLAGSHIP_STYLES.md)上测试过。

### 改成你自己的风格

<details>
<summary>改库里的风格，或者从空白开始</summary>

每个人想要的都不一样：有自己的品牌色、logo、IP 和账号调性。现在你可以把库里的风格改成只属于你的，或者从空白做一个库里没有的。

<table><tr>
<td width="50%" valign="top"><img src="docs/my-style-before.jpg" alt="库里的风格：瑞士动态排版"><br><b>库里的风格</b> · 瑞士动态排版<br><sub>平面网格、一个信号色、动作卡着节拍。</sub></td>
<td width="50%" valign="top"><img src="docs/my-style-after.jpg" alt="我的风格：材质网格"><br><b>我的风格</b> · 材质网格 · ▶ 31 秒 demo 片<br><sub>留下瑞士排版的网格、节拍和字体，换成陶土、塑料、绒布、玻璃和铬的实物：俯视是一张海报，镜头一倾全是实物。</sub></td>
</tr></table>

**两个入口。** 启动 skill 后在入口里选，或者一句话直接说：

> 我想把**浮世绘**风格改成我自己的版本。

> 从空白开始，做一个黑板粉笔画的风格，暖一点、慢一点。

- **改库里的风格**：它列出全部风格和画廊链接，你打字说改哪一个。
- **从空白开始**：用你自己的话描述想要的样子，也可以给一张喜欢的图或一支片。Claude 从库里挑一个最接近的风格当技法底子，说清楚为什么选它，你点头或者换一个。

**接下来五步：**

1. **一个问题一个问题定方案。** 每个问题都带几个选项，推荐的排第一，附上理由。大概会问：
   - 拿来做什么：做什么片、发在哪个平台（竖屏就用 1080×1920 或 1080×1440），有没有品牌色、logo、字体或固定角色；
   - 想改哪里：改库里风格时，它先把风格分成三组讲给你听，**放心改**（配色、字体、动作快慢、声音、标志镜头）、**一改就变味**（材质和画法、配色的逻辑、镜头语法）、**不能改**（风格的本质，改了就是另一个风格）；
   - 每一项往哪个方向改，最后起名字。

   说得模糊也行，比如「高级一点」「活泼一点」，它会翻译成具体的改法让你挑。嫌慢就选每题最后的「自由对话」，直接聊；随时说「你定」，剩下的它按推荐填好。改库里风格时一轮最多改五处；全部用代码画，不用生图。
2. **看汇总，点头。** 每一项改前是什么、改后是什么、代价是什么，你点头了它才写下来。
3. **先看一张风格图。** 用真实的绘制代码画出来。改库里风格的，同一个画面用原风格再出一张，左边原版、右边你的并排放。不满意就说，两轮还不对它会直说，建议换一个更接近的底子。
4. **一支 15–30 秒的 demo 片。** 每一处改动都在画面里出现，配音乐和音效。它自己检查、修一轮再交给你。
5. **满意了再固化。** 它问你：固化、再改一轮，还是先不固化。你点头之前，一切都只在这次的项目文件夹里。

固化以后，风格存在 `~/filmanvil-my-styles/<名字>/`，和库里的风格同一个结构：风格说明、改了什么、demo 片和它的源码，以后做片能接着用这些技法。之后像用库里的风格一样叫它的名字：“用我的**夜浮世绘**风格做一支 30 秒的片子，讲……”。挑风格时，你自己的风格排在最前面。

库更新、重装 skill 都不会动它们。底子风格以后更新了，它会提一句，问你要不要把有用的修复同步过来。Claude 照着 [`MY-STYLES.md`](MY-STYLES.md) 一步步做。

</details>

## 更新和卸载

更新，然后重启 Claude Code（`~/filmanvil` 里的库会在下一次做片时自动更新）：

```sh
claude plugin marketplace update filmanvil && claude plugin update filmanvil@filmanvil
```

更新后照常说要做什么片；想把风格改成自己的，看[上面](#改成你自己的风格)。

卸载，然后删除 `~/filmanvil`：

```sh
claude plugin uninstall filmanvil@filmanvil
```

你自己的风格存在 `~/filmanvil-my-styles/`，更新和卸载都不会删；不要了就自己删掉这个文件夹。

一直卡住就看 [`MANUAL.md`](MANUAL.md) 的 FAQ，或者直接把报错贴给 Claude。

## 风格

<details>
<summary><b>展开全部 100 种风格</b>（点图片看它的 <code>STYLE.md</code>）</summary>

<!-- styles:start -->

### 剪辑纪实

<table>
<tr>
<td width="33%" valign="top"><a href="styles/caption-news/STYLE.md"><img src="docs/frames/caption-news.jpg" alt="字幕新闻"></a><br><b>字幕新闻</b><br>Caption News<br><i>The Bee Ledger</i><br><sub>美国一年死掉 130 万箱蜜蜂，总数却涨了 6%：静音也能看懂的新闻。</sub></td>
<td width="33%" valign="top"><a href="styles/newsreel/STYLE.md"><img src="docs/frames/newsreel.jpg" alt="1920s 新闻影片"></a><br><b>1920s 新闻影片</b><br>1920s Newsreel<br><i>Knock-Knee Alert</i><br><sub>1926 年报纸说查尔斯顿会跳坏膝盖，福特工人野餐会上的孩子照跳不误。</sub></td>
<td width="33%" valign="top"><a href="styles/countdown/STYLE.md"><img src="docs/frames/countdown.jpg" alt="实时倒计时分屏"></a><br><b>实时倒计时分屏</b><br>Live Countdown Split-screen<br><i>Counting Itself Down</i><br><sub>阿尔忒弥斯二号发射的最后一分钟，一秒不剪：格子从 1 开到 9，点火合成 1。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/city-symphony/STYLE.md"><img src="docs/frames/city-symphony.jpg" alt="城市交响曲"></a><br><b>城市交响曲</b><br>City Symphony<br><i>One Day in New York</i><br><sub>纽约的一天：延时光河、踩着十六分音符的网格，1899 年和今天并排。</sub></td>
<td width="33%" valign="top"><a href="styles/visual-investigation/STYLE.md"><img src="docs/frames/visual-investigation.jpg" alt="视觉调查"></a><br><b>视觉调查</b><br>Visual Investigation<br><i>The Hindenburg: Four Minutes, 32 Seconds</i><br><sub>新闻片、照片、证词和调查报告排上同一条时间轴，五路来源指向一处。</sub></td>
<td width="33%" valign="top"><a href="styles/kino-montage/STYLE.md"><img src="docs/frames/kino-montage.jpg" alt="构成主义蒙太奇"></a><br><b>构成主义蒙太奇</b><br>Constructivist Montage<br><i>410 Days</i><br><sub>帝国大厦的小册子写着建造者，工地实拍和老照片给出答案：每天 2,500 人。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/telestrator/STYLE.md"><img src="docs/frames/telestrator.jpg" alt="体育战术板"></a><br><b>体育战术板</b><br>Sports Telestrator<br><i>Freeze Frame</i><br><sub>半场 0–3，费内巴切 12 分钟连进三球：冻住画面、画线、分屏、射门图。</sub></td>
<td width="33%" valign="top"><a href="styles/news-package/STYLE.md"><img src="docs/frames/news-package.jpg" alt="电视新闻包装"></a><br><b>电视新闻包装</b><br>Broadcast News Package<br><i>The Week in AI</i><br><sub>一周四条 AI 新闻，一整套电视台包装：串联单、标题条、翻牌价格表、规格卡。</sub></td>
<td width="33%" valign="top"><a href="styles/viral-explainer/STYLE.md"><img src="docs/frames/viral-explainer.jpg" alt="爆款解说"></a><br><b>爆款解说</b><br>Viral Explainer<br><i>Signal Cut</i><br><sub>一张海底电缆的暗色地图；拖锚刮过，红点炸开，一个国家瞬间断网 —— 用刷到停不下来的方式讲清楚为什么。</sub></td>
</tr>
</table>

### 绘画插画

<table>
<tr>
<td width="33%" valign="top"><a href="styles/crayon-book/STYLE.md"><img src="docs/frames/crayon-book.jpg" alt="蜡笔儿童绘本"></a><br><b>蜡笔儿童绘本</b><br>Crayon Picture Book<br><i>The Moon Can&#x27;t Sleep</i><br><sub>月亮失眠了，小女孩爬上屋顶给它唱摇篮曲。</sub></td>
<td width="33%" valign="top"><a href="styles/watercolor/STYLE.md"><img src="docs/frames/watercolor.jpg" alt="水彩笔刷"></a><br><b>水彩笔刷</b><br>Watercolor Brush<br><i>Follow the Rain</i><br><sub>跟着降雨从澳洲红色腹地一路画到绿色海岸，一镜到底。</sub></td>
<td width="33%" valign="top"><a href="styles/impasto/STYLE.md"><img src="docs/frames/impasto.jpg" alt="油画厚涂"></a><br><b>油画厚涂</b><br>Impasto Oil Painting<br><i>The Colour of Rain</i><br><sub>灰色雨中广场，第一把红伞撑开，圆舞曲把整个广场刷上颜色。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/urban-sketch/STYLE.md"><img src="docs/frames/urban-sketch.jpg" alt="钢笔淡彩"></a><br><b>钢笔淡彩</b><br>Urban Sketch · Pen &amp; Wash<br><i>Where the Wind Went</i><br><sub>公园只是一张钢笔速写，风把草帽吹到哪里，哪里才有颜色。</sub></td>
<td width="33%" valign="top"><a href="styles/colored-pencil/STYLE.md"><img src="docs/frames/colored-pencil.jpg" alt="彩铅科普插画"></a><br><b>彩铅科普插画</b><br>Colored-Pencil Science Illustration<br><i>The Other Half</i><br><sub>树会互相喂食吗？一张彩铅画沉到草地下面，跟着一粒糖沿菌丝走到下一棵树，再拉开看整片森林在地下连在一起。</sub></td>
</tr>
</table>

### 速写板书

<table>
<tr>
<td width="33%" valign="top"><a href="styles/one-line/STYLE.md"><img src="docs/frames/one-line.jpg" alt="一笔画"></a><br><b>一笔画</b><br>One-line Drawing<br><i>The Line That Never Lifted</i><br><sub>一根不离纸的线画完一个人的一生，再把笔交给孩子。</sub></td>
<td width="33%" valign="top"><a href="styles/whiteboard/STYLE.md"><img src="docs/frames/whiteboard.jpg" alt="白板讲解"></a><br><b>白板讲解</b><br>Whiteboard Explainer<br><i>Einstein in Your Pocket</i><br><sub>手机怎么知道你在哪：GPS、原子钟，和相对论每天多出的 38 微秒。</sub></td>
<td width="33%" valign="top"><a href="styles/chalkboard/STYLE.md"><img src="docs/frames/chalkboard.jpg" alt="黑板粉笔"></a><br><b>黑板粉笔</b><br>Chalkboard<br><i>The Story of Chinese Characters</i><br><sub>粉笔写下网上的说法，再一擦，把「射」写回三千年前。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/sketchnote/STYLE.md"><img src="docs/frames/sketchnote.jpg" alt="视觉笔记"></a><br><b>视觉笔记</b><br>Sketchnote<br><i>How Bees Make Honey</i><br><sub>一只蜜蜂一辈子只酿 1/12 茶匙蜜；笔跟着一滴黄从花走到罐子，最后整页成了一张海报。</sub></td>
<td width="33%" valign="top"><a href="styles/stick-explainer/STYLE.md"><img src="docs/frames/stick-explainer.jpg" alt="火柴人讲解"></a><br><b>火柴人讲解</b><br>Stick-figure Explainer<br><i>Six Hands Away</i><br><sub>从你到一个陌生人，一串手拉起来：1967 年用信验证，一圈圈的人算到超过地球，最后围着地球合上。</sub></td>
<td width="33%" valign="top"><a href="styles/ipad-sketch/STYLE.md"><img src="docs/frames/ipad-sketch.jpg" alt="平板速写讲解"></a><br><b>平板速写讲解</b><br>Tablet Sketch Explainer<br><i>From Cherry to Cup</i><br><sub>杯里的咖啡变成一颗红果子，再一路走回杯子：成熟、晒干、烘焙、磨粉，一张铅笔速写页上一次换一种颜色。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/marker-paper/STYLE.md"><img src="docs/frames/marker-paper.jpg" alt="马克笔白纸速写"></a><br><b>马克笔白纸速写</b><br>Marker on Paper<br><i>How Far Can You See?</i><br><sub>一支马克笔在白纸上算出海边能看多远，再告诉你：爬高 100 倍，只能多看远 10 倍。</sub></td>
</tr>
</table>

### 传统工艺

<table>
<tr>
<td width="33%" valign="top"><a href="styles/ink-wash/STYLE.md"><img src="docs/frames/ink-wash.jpg" alt="中国水墨"></a><br><b>中国水墨</b><br>Chinese Ink Wash<br><i>The Swordsman and the River</i><br><sub>侠客踏水过江，一剑断流。</sub></td>
<td width="33%" valign="top"><a href="styles/shadow-puppet/STYLE.md"><img src="docs/frames/shadow-puppet.jpg" alt="皮影戏"></a><br><b>皮影戏</b><br>Shadow Puppetry<br><i>Hou Yi Shoots the Suns</i><br><sub>十日炙烤大地，后羿张弓射日。</sub></td>
<td width="33%" valign="top"><a href="styles/ukiyoe/STYLE.md"><img src="docs/frames/ukiyoe.jpg" alt="浮世绘"></a><br><b>浮世绘</b><br>Ukiyo-e<br><i>Toward the Mountain</i><br><sub>旅人走向远山，每个镜头都是一幅版画；巨浪是高潮，结尾是远山与整幅画轴拉远。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/papercut-red/STYLE.md"><img src="docs/frames/papercut-red.jpg" alt="红色窗花剪纸"></a><br><b>红色窗花剪纸</b><br>Red Paper-cut<br><i>Nian Comes to Town</i><br><sub>除夕年兽进村，小女孩剪出的大窗花照亮全村，把它吓跑。</sub></td>
<td width="33%" valign="top"><a href="styles/paper-lantern/STYLE.md"><img src="docs/frames/paper-lantern.jpg" alt="纸雕灯影"></a><br><b>纸雕灯影</b><br>Paper-cut Lightbox<br><i>The Last Night Train</i><br><sub>一列老夜车跑最后一趟：从雪山小站穿过长隧道开到海边，到站后车窗一扇扇熄灭。</sub></td>
<td width="33%" valign="top"><a href="styles/stained-glass/STYLE.md"><img src="docs/frames/stained-glass.jpg" alt="彩色玻璃窗"></a><br><b>彩色玻璃窗</b><br>Stained Glass<br><i>The Dragon of the East Window</i><br><sub>阳光从清晨移到黄昏，照到哪一格花窗，哪一格的故事就动起来。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/gilded-illumination/STYLE.md"><img src="docs/frames/gilded-illumination.jpg" alt="金箔彩绘"></a><br><b>金箔彩绘</b><br>Gilded Illumination<br><i>Borrowed Light</i><br><sub>画里的世界只有金子会发光，可太阳熄了；一个女孩提着最后一盏灯上山，把光还给了太阳。</sub></td>
</tr>
</table>

### 印刷版画

<table>
<tr>
<td width="33%" valign="top"><a href="styles/risograph/STYLE.md"><img src="docs/frames/risograph.jpg" alt="孔版印刷"></a><br><b>孔版印刷</b><br>Risograph Print<br><i>Sunday Ride</i><br><sub>周日早晨骑车穿过城市：面包店、公园、河边，每到一处加一版油墨，最后三版套印。</sub></td>
<td width="33%" valign="top"><a href="styles/halftone-dossier/STYLE.md"><img src="docs/frames/halftone-dossier.jpg" alt="网点档案"></a><br><b>网点档案</b><br>Halftone Dossier<br><i>Case File: Chubby</i><br><sub>橘猫胖橘被立案审查：测试重力、凌晨跑酷，最后无罪释放。</sub></td>
<td width="33%" valign="top"><a href="styles/woodcut/STYLE.md"><img src="docs/frames/woodcut.jpg" alt="木刻版画"></a><br><b>木刻版画</b><br>Woodcut Print<br><i>The Bell Founder</i><br><sub>村子用一整个冬天铸一口钟，钟声第一次响起，雪停了。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/engraving/STYLE.md"><img src="docs/frames/engraving.jpg" alt="铜版画"></a><br><b>铜版画</b><br>Copperplate Engraving<br><i>The Honeybee, Plate VII</i><br><sub>一张博物志图版自己刻出来：雕刀推开铜版，蜜蜂一线线成形，最后手工水彩上色。</sub></td>
<td width="33%" valign="top"><a href="styles/silkscreen-poster/STYLE.md"><img src="docs/frames/silkscreen-poster.jpg" alt="丝印旅行海报"></a><br><b>丝印旅行海报</b><br>Silkscreen Travel Poster<br><i>The Long Way Home</i><br><sub>一张满屏丝印海报一座城，票根数着离家的公里数，走到世界的另一头，才发现那是回家的路。</sub></td>
<td width="33%" valign="top"><a href="styles/printed-long-take/STYLE.md"><img src="docs/frames/printed-long-take.jpg" alt="刮版画长镜头"></a><br><b>刮版画长镜头</b><br>Scratchboard Long Take<br><i>Thirty-Three Cranes</i><br><sub>刮版画的北海道河谷一镜到底，丹顶鹤从 33 只数回到 1,927 只。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/pop-art/STYLE.md"><img src="docs/frames/pop-art.jpg" alt="波普艺术"></a><br><b>波普艺术</b><br>Pop Art<br><i>The Same Banana</i><br><sub>超市里几乎每根香蕉都是同一株植物的复制：一面一模一样的版画墙，一根被网点吃黑的老香蕉，最后一波换色翻出上千种香蕉。</sub></td>
<td width="33%" valign="top"><a href="styles/vintage-collage/STYLE.md"><img src="docs/frames/vintage-collage.jpg" alt="复古版画拼贴"></a><br><b>复古版画拼贴</b><br>Vintage Engraving Collage<br><i>The Inverted Jenny</i><br><sub>1918 年一整版印反了的航空邮票：24 美元买下、剪开散落，66 号至今下落不明。</sub></td>
</tr>
</table>

### 平面排版

<table>
<tr>
<td width="33%" valign="top"><a href="styles/swiss-motion/STYLE.md"><img src="docs/frames/swiss-motion.jpg" alt="瑞士动态排版"></a><br><b>瑞士动态排版</b><br>Swiss Motion Graphics<br><i>Five Rules for a Poster</i><br><sub>一张音乐会海报按瑞士设计的五条规则自己排版，第五条是只打破一条。</sub></td>
<td width="33%" valign="top"><a href="styles/spy-titles/STYLE.md"><img src="docs/frames/spy-titles.jpg" alt="60s 间谍片头"></a><br><b>60s 间谍片头</b><br>60s Spy Title Sequence<br><i>The Velvet Cipher</i><br><sub>虚构 1964 年间谍片的片头：追一把被偷的钥匙，几何碎片最后拼成片名。</sub></td>
<td width="33%" valign="top"><a href="styles/art-deco/STYLE.md"><img src="docs/frames/art-deco.jpg" alt="装饰艺术"></a><br><b>装饰艺术</b><br>Art Deco<br><i>Midnight at the Starlight Hotel</i><br><sub>1930 年的大饭店，门童赶在午夜前把一封信送上顶楼。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/pictogram-motion/STYLE.md"><img src="docs/frames/pictogram-motion.jpg" alt="象形运动图形"></a><br><b>象形运动图形</b><br>Pictogram Motion<br><i>Left Behind</i><br><sub>一把被落在公交车上的黄伞，晴天里在失物招领的货架上等了一整天，暴雨回来时和另外 312 把一起撑开：物件、交通、天气和标识，都是卡着节拍的几何象形符号。</sub></td>
<td width="33%" valign="top"><a href="styles/bauhaus-shapes/STYLE.md"><img src="docs/frames/bauhaus-shapes.jpg" alt="包豪斯几何"></a><br><b>包豪斯几何</b><br>Bauhaus Shapes<br><i>COMPOUND</i><br><sub>一个点每十年翻一倍：七十年后是 128，不复利只有 6.02，最后十年抵得上之前的全部。</sub></td>
<td width="33%" valign="top"><a href="styles/flat-space-explainer/STYLE.md"><img src="docs/frames/flat-space-explainer.jpg" alt="扁平尺度漫游"></a><br><b>扁平尺度漫游</b><br>Scale Zoom Explainer<br><i>The Long Way Down</i><br><sub>眼睛就是变焦镜头的小探测器，一站站打出点线，带我们从银河一路缩到病毒。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/text-flash-cuts/STYLE.md"><img src="docs/frames/text-flash-cuts.jpg" alt="文字闪切"></a><br><b>文字闪切</b><br>Text Flash Cuts<br><i>Behind You</i><br><sub>一封信、一通电话、一面窗墙、十三级台阶：叫他别回头的她每一话都更近一步，直到她自己猛地回头。</sub></td>
<td width="33%" valign="top"><a href="styles/silhouette-rhythm/STYLE.md"><img src="docs/frames/silhouette-rhythm.jpg" alt="剪影律动"></a><br><b>剪影律动</b><br>Silhouette Rhythm<br><i>Half a Beat</i><br><sub>一群踩着拍子的火烈鸟里，只有一只小火烈鸟总慢半拍；鸟群留在水面上的涟漪，教会了它拍子。</sub></td>
</tr>
</table>

### 线稿图解

<table>
<tr>
<td width="33%" valign="top"><a href="styles/blueprint/STYLE.md"><img src="docs/frames/blueprint.jpg" alt="工程蓝图"></a><br><b>工程蓝图</b><br>Blueprint<br><i>Patent Pending: The Cloud Catcher</i><br><sub>发明家的蓝图自己画出一台接云机器，修订云线变成了真的雨云。</sub></td>
<td width="33%" valign="top"><a href="styles/iso-infographic/STYLE.md"><img src="docs/frames/iso-infographic.jpg" alt="等距信息图"></a><br><b>等距信息图</b><br>Isometric Infographic<br><i>From Bean to Cup</i><br><sub>一杯咖啡从种植园到你手里的旅程。</sub></td>
<td width="33%" valign="top"><a href="styles/teardown/STYLE.md"><img src="docs/frames/teardown.jpg" alt="产品拆解"></a><br><b>产品拆解</b><br>Exploded Teardown<br><i>21 Keys, Opened</i><br><sub>开源键盘的一半在一次环绕中逐层拆开，看到主控再合拢，标上真实尺寸。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/hardcore-info/STYLE.md"><img src="docs/frames/hardcore-info.jpg" alt="线稿剖面图解"></a><br><b>线稿剖面图解</b><br>Line-Art Cutaway<br><i>Where Is Your Phone&#x27;s Antenna?</i><br><sub>一部手机握住底角就掉信号；拆开才发现金属边框就是天线，被切成几段，手一握就把缝连上了。</sub></td>
<td width="33%" valign="top"><a href="styles/precise-mechanism/STYLE.md"><img src="docs/frames/precise-mechanism.jpg" alt="分色机械图解"></a><br><b>分色机械图解</b><br>Color-Coded Mechanism<br><i>Three Systems Keep the Time</i><br><sub>剖开一块不用电的表：三套系统按能量流向逐一染色，抽走擒纵后齿轮疯转，最后放慢到 1/40 等那一声滴答。</sub></td>
<td width="33%" valign="top"><a href="styles/instruction-manual/STYLE.md"><img src="docs/frames/instruction-manual.jpg" alt="说明书插画"></a><br><b>说明书插画</b><br>Instruction Manual Art<br><i>Step Ten</i><br><sub>两个从没装过家具的新手照说明书装婴儿床，十步排在同一张 45° 说明书上；第十步，说明书里没有。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/pen-plotter/STYLE.md"><img src="docs/frames/pen-plotter.jpg" alt="笔式绘图仪"></a><br><b>笔式绘图仪</b><br>Pen Plotter<br><i>8848.86</i><br><sub>深夜台灯下，一台笔式绘图仪用四支笔按真实高程画出珠穆朗玛峰，最后一笔写下它的高度。</sub></td>
<td width="33%" valign="top"><a href="styles/assembly-line-diagram/STYLE.md"><img src="docs/frames/assembly-line-diagram.jpg" alt="流水线图解"></a><br><b>流水线图解</b><br>Assembly-Line Diagram<br><i>The Disassembly Line</i><br><sub>把人体剖成一座倒着开的工厂：12:30 的一份三明治被一站一站拆开，六小时后变成追公交车的力气。</sub></td>
</tr>
</table>

### 卡通动画

<table>
<tr>
<td width="33%" valign="top"><a href="styles/rubber-hose/STYLE.md"><img src="docs/frames/rubber-hose.jpg" alt="1930s 橡皮管卡通"></a><br><b>1930s 橡皮管卡通</b><br>1930s Rubber Hose Cartoon<br><i>Coffee Cup Chase</i><br><sub>一只咖啡杯满厨房追一块逃跑的方糖。</sub></td>
<td width="33%" valign="top"><a href="styles/cel-anime-80s/STYLE.md"><img src="docs/frames/cel-anime-80s.jpg" alt="80 年代赛璐璐动画"></a><br><b>80 年代赛璐璐动画</b><br>80s Cel Anime<br><i>City Lights, 1987</i><br><sub>快递少女骑车穿过雨后霓虹都市，赶在黎明发射前送到一盘磁带。</sub></td>
<td width="33%" valign="top"><a href="styles/scifi-toon/STYLE.md"><img src="docs/frames/scifi-toon.jpg" alt="科幻情景喜剧卡通"></a><br><b>科幻情景喜剧卡通</b><br>Sci-Fi Sitcom Toon<br><i>Coffee Run</i><br><sub>厌世天才开传送门只想买杯咖啡，却穿过越来越离谱的平行宇宙。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/midcentury-toon/STYLE.md"><img src="docs/frames/midcentury-toon.jpg" alt="50s 扁平卡通"></a><br><b>50s 扁平卡通</b><br>Mid-century Cartoon<br><i>Meet Pip</i><br><sub>用 50 年代教育片的口吻，三步教你装好一台扫地机。</sub></td>
<td width="33%" valign="top"><a href="styles/comic-history/STYLE.md"><img src="docs/frames/comic-history.jpg" alt="搞笑历史卡通"></a><br><b>搞笑历史卡通</b><br>Comic History Cartoon<br><i>One Piece of Paper</i><br><sub>阿尔萨斯-洛林在 1871 到 1945 年间四次换主人：每次都有人撕下那块纸、贴上新的，住在上面的她一步没挪。</sub></td>
<td width="33%" valign="top"><a href="styles/manga-panels/STYLE.md"><img src="docs/frames/manga-panels.jpg" alt="黑白漫画分格"></a><br><b>黑白漫画分格</b><br>Manga Panels<br><i>KOMA ONE: Thirty Frames a Second</i><br><sub>街拍摄影师追着一束跑动的光，等到鸽群腾起的那一秒；她的口袋相机把这一秒拆成三十格。</sub></td>
</tr>
</table>

### 电子游戏

<table>
<tr>
<td width="33%" valign="top"><a href="styles/pixel-rpg/STYLE.md"><img src="docs/frames/pixel-rpg.jpg" alt="16-bit 像素 RPG"></a><br><b>16-bit 像素 RPG</b><br>16-bit Pixel RPG<br><i>The Last Save Point</i><br><sub>勇士在最终 Boss 门前存档，存档画面闪回一路冒险。</sub></td>
<td width="33%" valign="top"><a href="styles/hd-2d/STYLE.md"><img src="docs/frames/hd-2d.jpg" alt="2.5D 像素"></a><br><b>2.5D 像素</b><br>2.5D Pixel Art<br><i>The Lampbearer</i><br><sub>灯塔熄灭，孙女提着最后一簇火穿过夜林、爬上风暴悬崖。</sub></td>
<td width="33%" valign="top"><a href="styles/microgame/STYLE.md"><img src="docs/frames/microgame.jpg" alt="微游戏快闪"></a><br><b>微游戏快闪</b><br>Microgame Frenzy<br><i>Five-Second Astronaut</i><br><sub>见习宇航员闯五秒训练营，越来越快，Boss 关亲手降落回地球。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/game-show/STYLE.md"><img src="docs/frames/game-show.jpg" alt="节奏综艺"></a><br><b>节奏综艺</b><br>Rhythm Game Show<br><i>Rhythm of AI, 1997 → 2026</i><br><sub>把 AI 发展史做成一局节奏游戏，模型踩着拍登场，最后发成绩单。</sub></td>
</tr>
</table>

### 胶片录像

<table>
<tr>
<td width="33%" valign="top"><a href="styles/ascii-crt/STYLE.md"><img src="docs/frames/ascii-crt.jpg" alt="CRT 字符终端"></a><br><b>CRT 字符终端</b><br>CRT ASCII Terminal<br><i>Tranquility.log</i><br><sub>月球基地的 AI 沉睡 40 年后被唤醒，用字符画出“家”来回复。</sub></td>
<td width="33%" valign="top"><a href="styles/silent-film/STYLE.md"><img src="docs/frames/silent-film.jpg" alt="1920s 默片"></a><br><b>1920s 默片</b><br>1920s Silent Film<br><i>The Runaway Loaf</i><br><sub>面包店学徒追一个滚走的面包，最后掰成两半分给饿肚子的小女孩。</sub></td>
<td width="33%" valign="top"><a href="styles/backrooms/STYLE.md"><img src="docs/frames/backrooms.jpg" alt="后室录像带"></a><br><b>后室录像带</b><br>Liminal Found Footage<br><i>Night Shift Orientation</i><br><sub>新夜班员工拍下入职第一晚：无尽的黄色办公空间，和墙上的员工守则。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/scratch-film/STYLE.md"><img src="docs/frames/scratch-film.jpg" alt="胶片直刻"></a><br><b>胶片直刻</b><br>Scratch Film<br><i>The Night Climb</i><br><sub>一条手指长的灯笼鱼摸黑往上游半公里，用自己的光藏起影子；镜头拉远，原来每晚有无数动物和它一起升起。</sub></td>
<td width="33%" valign="top"><a href="styles/double-exposure/STYLE.md"><img src="docs/frames/double-exposure.jpg" alt="双重曝光"></a><br><b>双重曝光</b><br>Double Exposure<br><i>Mountains and Seas</i><br><sub>天黑下来的这一路，从山到海：鹿、狼、鹰、鲑鱼、鲸，每只动物的剪影里装着它的那片天地；最后鲸身体里的港湾落在真的海岸上。</sub></td>
</tr>
</table>

### 屏幕界面

<table>
<tr>
<td width="33%" valign="top"><a href="styles/dark-keynote/STYLE.md"><img src="docs/frames/dark-keynote.jpg" alt="暗色科技发布"></a><br><b>暗色科技发布</b><br>Dark Tech Keynote<br><i>Room to Think</i><br><sub>虚构 app Tidy 的发布片：被埋掉的光标一键把几百个窗口归位。</sub></td>
<td width="33%" valign="top"><a href="styles/living-screencast/STYLE.md"><img src="docs/frames/living-screencast.jpg" alt="像素小人录屏"></a><br><b>像素小人录屏</b><br>Mascot Screencast<br><i>Clawd Moves In</i><br><sub>像素小人 Clawd 搬进 Claude 应用，一镜到底演示 Plan 模式和自检。</sub></td>
<td width="33%" valign="top"><a href="styles/hologram-hud/STYLE.md"><img src="docs/frames/hologram-hud.jpg" alt="科幻全息界面"></a><br><b>科幻全息界面</b><br>Sci-fi Hologram HUD<br><i>Volt · Spec Scan</i><br><sub>电助力车被扫描成全息线框，目标框依次锁定电池、电机、刹车。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/desktop-flythrough/STYLE.md"><img src="docs/frames/desktop-flythrough.jpg" alt="桌面卡片穿梭"></a><br><b>桌面卡片穿梭</b><br>Tabletop App Flythrough<br><i>Before the Ding</i><br><sub>一张猫照片跳过桌上的应用卡片，从一台手机飞到朋友手机里，一镜跟到底。</sub></td>
<td width="33%" valign="top"><a href="styles/spreadsheet/STYLE.md"><img src="docs/frames/spreadsheet.jpg" alt="表格动画"></a><br><b>表格动画</b><br>Spreadsheet Film<br><i>The Hidden Column</i><br><sub>总数说 B 更好；把藏起来的结石大小列打开，A 在每一组都赢。一张表讲清辛普森悖论，一格就是一位病人。</sub></td>
<td width="33%" valign="top"><a href="styles/one-bit-dither/STYLE.md"><img src="docs/frames/one-bit-dither.jpg" alt="1-bit 点阵"></a><br><b>1-bit 点阵</b><br>1-bit Dither<br><i>The Moon&#x27;s Fax</i><br><sub>1966 年 2 月，月面的第一张近照被英国一座射电望远镜当成报社传真收下，一行一行印出来：早了一天，比例却拉高了。</sub></td>
</tr>
</table>

### 发光线条

<table>
<tr>
<td width="33%" valign="top"><a href="styles/circuit-board/STYLE.md"><img src="docs/frames/circuit-board.jpg" alt="电路板"></a><br><b>电路板</b><br>Circuit Board<br><i>Seven Milliseconds</i><br><sub>江河变成电路板上的走线，电流从水坝跑 2,080 公里进手机充电器。</sub></td>
<td width="33%" valign="top"><a href="styles/firefly-pointillism/STYLE.md"><img src="docs/frames/firefly-pointillism.jpg" alt="萤火光点"></a><br><b>萤火光点</b><br>Firefly Pointillism<br><i>Shine Back</i><br><sub>萤火虫闪一下就是在发问：女孩得到的回答是一只鹿，暴风雨吹灭了所有的光，她用最后一只问遍了整片黑夜。</sub></td>
<td width="33%" valign="top"><a href="styles/flow-field/STYLE.md"><img src="docs/frames/flow-field.jpg" alt="流场风线"></a><br><b>流场风线</b><br>Flow-field Wind Lines<br><i>Typhoon Yagi over Qiongzhou</i><br><sub>几千条从最佳路径算出来的墨色风线，画出超强台风摩羯的一生：在南海睁开风眼，在文昌登陆，在越南散开，一整周最后收成一条线。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/oscilloscope-math/STYLE.md"><img src="docs/frames/oscilloscope-math.jpg" alt="示波器数学"></a><br><b>示波器数学</b><br>Oscilloscope Math<br><i>The Gibbs Phenomenon</i><br><sub>方方正正的波，怎么由圆滚出来？一个个圆叠成方波，直到镜头扎进一个角：那里有一个永远消不掉的 9% 尖角。</sub></td>
<td width="33%" valign="top"><a href="styles/neon-tubes/STYLE.md"><img src="docs/frames/neon-tubes.jpg" alt="霓虹灯管"></a><br><b>霓虹灯管</b><br>Neon Tubes<br><i>Midnight Snack</i><br><sub>一只霓虹猫去街尾招牌上偷金鱼当夜宵，一爪子拍漏了鱼缸，又叼着快灭的鱼冒雨跑回家，放进自家招牌上的冰饮杯。</sub></td>
</tr>
</table>

### 立体微缩

<table>
<tr>
<td width="33%" valign="top"><a href="styles/brick-toy/STYLE.md"><img src="docs/frames/brick-toy.jpg" alt="积木玩具"></a><br><b>积木玩具</b><br>Brick Toy<br><i>Rocket from Spare Parts</i><br><sub>积木宇航员用零件拼出火箭，飞向积木月亮。</sub></td>
<td width="33%" valign="top"><a href="styles/paper-popup/STYLE.md"><img src="docs/frames/paper-popup.jpg" alt="纸片立体书"></a><br><b>纸片立体书</b><br>Paper Pop-up Book<br><i>Pip&#x27;s Paper Adventure</i><br><sub>立体书在书桌上打开，小精灵 Pip 在纸片世界冒险，最后跳出书外。</sub></td>
<td width="33%" valign="top"><a href="styles/tilt-shift/STYLE.md"><img src="docs/frames/tilt-shift.jpg" alt="移轴微缩"></a><br><b>移轴微缩</b><br>Tilt-Shift Miniature<br><i>Toy Town Rush Hour</i><br><sub>玩具城的早高峰，一切都像模型。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/lowpoly-island/STYLE.md"><img src="docs/frames/lowpoly-island.jpg" alt="低多边形等距"></a><br><b>低多边形等距</b><br>Low-poly Isometric Island<br><i>The Island That Grew</i><br><sub>空海里一格格长出小岛和村庄，每放一块响一个音符，直到星空。</sub></td>
<td width="33%" valign="top"><a href="styles/glass-product/STYLE.md"><img src="docs/frames/glass-product.jpg" alt="玻璃质感产品"></a><br><b>玻璃质感产品</b><br>Glass Product Render<br><i>Aura — Hear the Light</i><br><sub>虚构玻璃耳机 Aura 的开箱与特写。</sub></td>
<td width="33%" valign="top"><a href="styles/memphis-diorama/STYLE.md"><img src="docs/frames/memphis-diorama.jpg" alt="孟菲斯微缩景观"></a><br><b>孟菲斯微缩景观</b><br>Memphis Diorama<br><i>Four Seasons in Pomelo Town</i><br><sub>一个河湾一镜过完四季，大树一蹲一弹，就换一季。</sub><br><sub>由 <a href="https://x.com/EianLu">@EianLu</a> 提供</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/isometric-picture-book/STYLE.md"><img src="docs/frames/isometric-picture-book.jpg" alt="等距小人场景"></a><br><b>等距小人场景</b><br>Isometric People Scene<br><i>Seventy-Two Seats</i><br><sub>等距的登机口和机舱里，小人按顺序登机，讲清哪种叫法快将近一半。</sub></td>
<td width="33%" valign="top"><a href="styles/crayon-world/STYLE.md"><img src="docs/frames/crayon-world.jpg" alt="蜡笔立体世界"></a><br><b>蜡笔立体世界</b><br>Crayon World 3D<br><i>The Butterfly</i><br><sub>第一人称飞过蜡笔画的村子，落在老人花园里的一朵花上；最后换成他的眼睛，和他说的一句话。</sub><br><sub>由 <a href="https://github.com/2nd1st">@2nd1st</a> 提供</sub></td>
</tr>
</table>

### 仪器实证

<table>
<tr>
<td width="33%" valign="top"><a href="styles/satellite-briefing/STYLE.md"><img src="docs/frames/satellite-briefing.jpg" alt="卫星简报"></a><br><b>卫星简报</b><br>Satellite Briefing<br><i>The Map Still Says Sea</i><br><sub>卫星照着地图去找咸海，找到的是沙漠；只有筑了坝的那一块回来了。</sub></td>
<td width="33%" valign="top"><a href="styles/briefing-board/STYLE.md"><img src="docs/frames/briefing-board.jpg" alt="工程简报板"></a><br><b>工程简报板</b><br>Engineering Briefing Board<br><i>The Ship Decides</i><br><sub>一条河要架桥，四种桥型在一面简报墙上逐个受检，拍板的是桥下要过的船。</sub></td>
<td width="33%" valign="top"><a href="styles/lidar-survey/STYLE.md"><img src="docs/frames/lidar-survey.jpg" alt="点云测绘"></a><br><b>点云测绘</b><br>LiDAR Survey<br><i>The Fields Under the Forest</i><br><sub>激光点云剥掉一片森林的树冠，露出当年农田的石墙：3.4 公里。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/microscope/STYLE.md"><img src="docs/frames/microscope.jpg" alt="显微镜下"></a><br><b>显微镜下</b><br>Under the Microscope<br><i>Measured Blue</i><br><sub>一镜从肝组织玻片推到单个细胞核，两个圆逐像素数出 2.4 倍的蓝。</sub></td>
<td width="33%" valign="top"><a href="styles/archive-lighttable/STYLE.md"><img src="docs/frames/archive-lighttable.jpg" alt="档案看片台"></a><br><b>档案看片台</b><br>Archive Light Table<br><i>Two Seconds Short</i><br><sub>电报说最长飞了 57 秒；放大镜下，莱特兄弟的底片和档案说是 59 秒。</sub></td>
<td width="33%" valign="top"><a href="styles/security-xray/STYLE.md"><img src="docs/frames/security-xray.jpg" alt="安检 X 光"></a><br><b>安检 X 光</b><br>Security X-ray<br><i>Night Shift at Lane 3</i><br><sub>机场安检机屏幕上的一个夜班：一个充电宝、一瓶水，还有在 CT 里动了一下腿的六只活蟹。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/dark-documentary/STYLE.md"><img src="docs/frames/dark-documentary.jpg" alt="雷达扫描纪录片"></a><br><b>雷达扫描纪录片</b><br>Radar Sweep Documentary<br><i>Catching the Moon</i><br><sub>1969 年 7 月 21 日帕克斯的风暴里，一面放倒到极限的 64 米天线顶住了风，替全世界接住了登月直播。</sub></td>
<td width="33%" valign="top"><a href="styles/thermal-camera/STYLE.md"><img src="docs/frames/thermal-camera.jpg" alt="热成像"></a><br><b>热成像</b><br>Thermal Camera<br><i>A Building on a Winter Night</i><br><sub>雪夜里，一台热像仪绕着一栋老居民楼转：漏风的窗、墙里的暖气管、睡在热车盖上的猫，还有一年后改造完的同一栋楼。</sub></td>
</tr>
</table>

### 数据地图

<table>
<tr>
<td width="33%" valign="top"><a href="styles/dataviz/STYLE.md"><img src="docs/frames/dataviz.jpg" alt="数据叙事"></a><br><b>数据叙事</b><br>Data Storytelling<br><i>A Hundred Summers</i><br><sub>一百年的夏季气温，图表本身就是故事。</sub></td>
<td width="33%" valign="top"><a href="styles/white-model/STYLE.md"><img src="docs/frames/white-model.jpg" alt="白模投影"></a><br><b>白模投影</b><br>Projection-Mapped Model<br><i>How a Flattened City Grew Back</i><br><sub>投影机把数据一层层刷上鹿特丹白模：从 1940 年的空洞到今天的塔楼。</sub></td>
<td width="33%" valign="top"><a href="styles/data-physical/STYLE.md"><img src="docs/frames/data-physical.jpg" alt="数据实物化"></a><br><b>数据实物化</b><br>Data Physicalization<br><i>Two Spirals</i><br><sub>十二年风电和太阳能装机叠成实物，绕表盘升成两条螺旋，2021 年太阳能反超。</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/transit-map/STYLE.md"><img src="docs/frames/transit-map.jpg" alt="地铁线路图"></a><br><b>地铁线路图</b><br>Transit Map<br><i>6 Kilometres</i><br><sub>一张纸上的线路图，从 1993 年的 6 公里长到 21 条线、906 公里。</sub></td>
<td width="33%" valign="top"><a href="styles/map-explainer/STYLE.md"><img src="docs/frames/map-explainer.jpg" alt="立体地图解说"></a><br><b>立体地图解说</b><br>3D Map Explainer<br><i>Strait of Hormuz</i><br><sub>从地球一路落进这道海峡：世界约五分之一的石油挤过两条航道，剖开看水下有多深，再看绕行的管道只能分走多少。</sub></td>
<td width="33%" valign="top"><a href="styles/pip-simulation/STYLE.md"><img src="docs/frames/pip-simulation.jpg" alt="小人模拟实验"></a><br><b>小人模拟实验</b><br>Blob Simulation<br><i>Is Faster Better?</i><br><sub>160 只植绒小人抢豆子：快的先抢到也先跑不动，跑完 20 代，整块台面都变蓝了。</sub></td>
</tr>
</table>
<!-- styles:end -->

</details>

## 授权

FilmAnvil 基于 LemoLab 的开源项目 [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)，影片风格和样片来自该项目。特效工具、剪辑工具、质量关和风格起步包是 FilmAnvil 新增的。完整署名见 [`NOTICE.md`](NOTICE.md)。

- **代码**：MIT 协议（见 [`LICENSE`](LICENSE)）。
- **指南和风格文档**（来自 lemo-opuscar 的所有 Markdown 文件，包括每个 `STYLE.md`）：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans)，**非商业使用**。可以用来制作你自己的片子，包括商业片。出售这些文档，或把它们放进商业产品或服务，须向 LemoLab 取得授权，见 [`LICENSE-UPSTREAM`](LICENSE-UPSTREAM)。
- **样片视频及其静帧**（`styles/`、画廊页和 Releases 中的）：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)。可以转载、改编和商用，须按 [`NOTICE.md`](NOTICE.md) 署名，改动过的须注明。
- **你用本库做出的片子**：归你自己，无须署名。
- **样片中的第三方素材**：沿用各自的授权，见各样片的 `CREDITS`。
- **有六段配音不在 CC BY 4.0 范围内**：黑板粉笔（Chalkboard）、电路板（Circuit Board）、桌面卡片穿梭（Tabletop App Flythrough）、等距小人场景（Isometric People Scene）、刮版画长镜头（Scratchboard Long Take）的旁白（微软 Edge TTS，在线服务），以及电视新闻包装（Broadcast News Package）的旁白（豆包 TTS，受火山引擎条款约束）。它们不适用上面的授权。请不要复用；你自己的片子请用 Kokoro（默认）或你有权使用的声音。

你在自己片子里使用的素材由你负责。
