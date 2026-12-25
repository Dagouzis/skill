# ExplainerKit 2.0

**用 JSON 分镜做一集会动的故事。** 复古插画短片让物件承担动作，数据解说让同一组数字驱动道具、图表和字幕。

[English](README_EN.md) · [Codex Skill](SKILL.md) · [导演与审片](references/production.md) · [复古场景](references/series.md) · [数据分镜](FORMAT.md) · [素材来源](THIRD_PARTY.md)

![空箱故事的四帧画面，吊钩抓空、猫掌柜开箱、装船和天亮出航](docs/boxes.jpg)

《箱子去哪了？》里，三个箱子去了西港，回来的货只够装一只。为什么还要把空箱子运回去？这支 34 秒的虚构示例用 10 个镜头讲完一个小问题。[打开可编辑分镜](examples/boxes.json)。

## 复古故事短片

安装 Node.js 20+、中文字体和 npm 依赖。以下命令从仓库根目录运行。预览无外部配乐的分镜不需要 FFmpeg。导出视频需 FFmpeg 和 ffprobe。

```sh
npm ci --ignore-scripts
npm run series
node series.cjs draft examples/boxes.json
node series.cjs render examples/boxes.json
```

查看终端打印的 runs 目录。预览会生成分镜表、每镜重音附近的画面和字幕。正式输出为 1080p、30 fps、1020 帧，内含七处 CC0 音效。可用 --no-sfx 关闭音效。默认不带配乐、旁白或对白。

要开始下一集，运行 `node series.cjs new myStory`，编辑 `episodes/myStory.json`，再用 check、preview、draft、render 引用它。传入 `--bgm "本地文件路径"` 可以跟随授权音视频的节拍。可显式设置变速锚点与交叉淡化，字幕、动作与音效共用时间轴。参见[字段与示例](references/series.md)。复古片和数据解说各有自己的分镜格式，原有 kit.cjs 命令继续可用。

想换成陆地上的小故事，可以试试[《多出来的一文》](examples/coin.json)。车票两文一张，爷爷买两张为什么给了五文？这个 16.1 秒的虚构小剧场只用街市和桌面，换用车票、铜钱与售票窗口讲故事。

## 数据解说示例

![图书馆示例的四个实际镜头，展示猫掌柜提问、图书分流、库存折线和结果对照](docs/preview.jpg)

《还书车为什么越理越满》用 20 秒讲清积压如何形成。每分钟送来 6 本，上架 4 本，车上的书从 4 本增加到 10 本。上架提速后，折线转向，积压从峰值减少 60%。[打开可编辑的分镜](examples/library.json)。

## 跑通第一个镜头

需要 **Node.js 20+ 与 npm**，以及能显示中文的字体。建议安装 Noto Sans CJK SC 或 Noto Serif SC。安装依赖后，渲染在本地完成，无需视频生成服务、模型密钥或 GPU。也可以直接使用命令行。

在解压后的项目根目录中执行。Windows PowerShell 如限制 npm 脚本，可将 npm 换成 npm.cmd。

```sh
npm ci --ignore-scripts
npm run preview
```

打开终端打印的 `output/runs/LibraryRush-…` 目录。如果能看到书本分流的 JPEG、时间轴和 SRT，预览就已跑通。**不接外部音频的预览无需 FFmpeg。**

导出视频还需要 PATH 中的 FFmpeg 和 ffprobe，FFmpeg 需有 libx264 和 AAC 编码器。先诊断，再出片。

```sh
npm run doctor
npm run demo
```

第一次会得到 `output/LibraryRush_v001.mp4` 和同名 SRT。样片为 1920×1080、24 fps、480 帧，带画面字幕和五个音效，无旁白或配乐。再次导出会递增版本号。SRT 供编辑使用，播放时无需再叠一层字幕。

## 做一集自己的片子

```sh
node kit.cjs new episode01
node kit.cjs check episodes/episode01.json
node kit.cjs preview episodes/episode01.json
node kit.cjs draft episodes/episode01.json
node kit.cjs render episodes/episode01.json --out "output/final"
```

`new` 新建可编辑副本，遇到同名分镜会停止。把 `data.start` 从 4 改为 6，再运行 check。峰值会变成 12，最后剩 6，降幅变成 50%。标题、物件数量和字幕由同一组数字推导。换题材时还需检查单位、文案和因果关系。

| 你想表达什么 | 镜头 | 怎么用 |
|---|---|---|
| 现在的问题是什么 | host | 角色举出问题和关键道具 |
| 一批物件去了哪里 | flow | 将 1–16 件物品按数量分到两路 |
| 还剩多少件 | count | 逐件进出，范围为 0–20 |
| 事情如何一步步发生 | chain | 2–4 个因果环节依次出现 |
| 在哪一刻发生转折 | trend | 画出 2–12 个等距数值并标记转折点 |
| 最后变了多少 | compare | 同步显示起点、终点和变化量 |

[仓库示例](examples/warehouse.json)用 12 秒展示 12 箱发走 3 箱之后，为什么减少了 25%。两个示例均使用虚构数据。完整字段、公式、图标和限制见[分镜格式](FORMAT.md)。

## 可选的 Codex Skill

只需要命令行时可以跳过这一步。希望由 Codex 设计分镜时，在根目录运行安装命令。

```sh
npm run install-skill
```

安装器将清单中的文件复制到 Codex 用户目录下的 `skills/code-explainer-video`，并在副本内用 npm 安装锁定依赖。优先使用 CODEX_HOME，未设置时使用用户主目录下的 .codex。已存在同名 Skill 时停止并保留旧版。可用 `npm run install-skill -- --dest "sandbox/skills"` 试装到独立的父目录。不要把私人项目放进安装目录。

在新会话中可尝试以下请求。

> 用 $code-explainer-video 做一集复古二维短片《箱子去哪了？》。先用空箱示例看构图，再把故事换成一封寄往对街的信，保留物件叙事和片尾回扣。

> 用 $code-explainer-video 做一集 30 秒的二维动画，解释为什么多开一个窗口后队伍开始变短。用虚构数字标明每分钟的到达和服务人数。先交付可编辑分镜与关键帧，不加配乐。

## 数据解说的声音与节奏

- 默认无配乐。`--no-sfx` 可略过分镜音效。完全静音时也不传旁白和配乐。
- 用 `--voice "voice.wav"` 接本地录音。录音不能长于画面。先按停顿划分镜头，工具不会自动转写和对口型。
- 用 `--bgm "track.wav" --offset 8.5 --gain -15` 选择有权使用的本地配乐，指定曲内起点与增益。短音轨结束后保留空白。镜头内重音检测是估计值，变速、弱拍可能误判，需要复听。
- 图书馆示例可用 `node kit.cjs preview examples/library.json --hit 13.5` 把折线转折和对应音效调整到成片第 13.5 秒。预览查看 timeline.json，试听用 draft。参数应在正式导出时保持一致。

## 诊断和验证

| 现象 | 处理 |
|---|---|
| 画布依赖无法加载 | 在当前系统重新运行 `npm ci --ignore-scripts`，保留可选依赖。跨系统迁移时只复制源码 |
| 汉字缺失或乱码 | 安装中文字体，或将 EXPLAINER_FONT 指向本地中文字体文件的完整路径 |
| 找不到 FFmpeg | 配置 PATH，或分别设置 FFMPEG_PATH 和 FFPROBE_PATH 指向可执行文件 |
| 找不到生成物 | 相对路径按命令的工作目录解析。查看终端打印的本次 runs 目录和 qa.json |
| 字幕过密 | 缩短字幕或拆成两个镜头，再预览检查 |

`npm test` 检查公式、时序、字幕、素材、字体和命令行。设置环境变量 `EXPLAINER_SMOKE=1` 后再运行会实际编码短片、核验音频剪辑与版本保留。当前在 Windows 做过本地验收，仓库包含 [Linux 测试工作流](.github/workflows/check.yml)。其他系统的字体与字形可能不同。

## 分发

原创代码、示例和文档使用 [MIT](LICENSE)。随附五个 Kenney 音效使用 [CC0](THIRD_PARTY.md)。包内不含音乐、字体、FFmpeg 或私人素材。公开自己的作品前请检查分镜来源、音轨和可能含本机路径的报告。
