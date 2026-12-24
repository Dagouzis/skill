---
name: code-explainer-video
description: 用 ExplainerKit 把讲稿或数据制作成原创二维解说动画，适合物件比喻、因果分镜、数字联动、字幕、音效和可选配乐卡点。Use for storyboard-driven 2D explainer videos, animated comparisons and captioned data stories.
---

# ExplainerKit

根据用户要求交付文案、分镜、关键帧、试片或成片。命令中的 `KIT` 表示本文件所在目录的绝对路径。以用户的项目目录作为工作目录，使用 `node "<KIT>/kit.cjs" …` 调用。实际执行时替换占位路径，路径中有空格要加引号。新分镜写在工作目录的 episodes 下。传入 `--out` 可指定输出目录，默认使用工作目录下的 output。

## 从问题到镜头

1. 明确观众会问的问题和结尾要回答的因果关系。核对单位、统计周期、分母、来源，区分虚构演示和真实数据。选一个能直观看出变化的动作，给结论留出阅读时间。
2. 先看[分镜格式](FORMAT.md)。可用 `new episode01` 建副本，也可直接编写 JSON。参照[图书馆](examples/library.json)处理分流、峰值与转折，参照[仓库](examples/warehouse.json)处理比例和因果。把数字写进 data，由公式生成图表和字幕。切换题材时检查标题、单位、图标与结论。
3. 按需要选 host 开场、flow 分流、count 增减、chain 串联因果、trend 展示趋势、compare 做对照。特殊角色表演需要另做设计。复杂任务可按授权并行核对数据、分镜和实际成片，指定一人集中渲染与验收。

## 预览和验收

- `check episodes/episode01.json` 做数据和画布校验。需要诊断工具链时用 `doctor`。故障处理见[安装说明](README.md)或 [English guide](README_EN.md)。不带外部音频的 check 和 preview 可独立于 FFmpeg 执行。
- 用 `preview episodes/episode01.json` 打开打印目录中的分镜代表帧，检查遮挡、字体、入格数量、结论和节奏。可用 draft 生成 540p 试片。指定交付成片时用 render 输出 1080p 的 MP4 和同版 SRT。
- 对照 timeline.json 和 qa.json 复核帧数、时长与音轨。打开实际成片抽查切镜、高潮和结尾，检查字幕、音量与阅读时长。交付成片、分镜和限制。避免把本机绝对路径或私人音轨加入共享仓库。

## 节奏和声音

- 默认无配乐。静音需求使用 `--no-sfx` 且不传其他音轨。可选音效见[素材清单](assets/manifest.json)。旁白用 `--voice`，按录音安排镜头长度和句间停顿，关键词对时可用 lock。
- 用户提供或授权的本地曲目可用 `--bgm`。保持 preview 和 render 的音频选项一致。标出一个 sync 为 climax 的镜头，trend 用 focus 指定转折点，音效用 at 为 hit 跟随动作。对照 analysis.json 与 timeline.json，确认候选高潮在目标镜内。需要时用 `--hit` 指定成片绝对秒数或调整分镜和选曲起点。没有可靠重音时保留原落点。
- 分析只调整镜内动作和关联音效。故事时长、台词及字幕不会自动重排。只使用有权限的素材。
