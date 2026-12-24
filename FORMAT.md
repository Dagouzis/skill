# 分镜格式与节拍

从工程根目录运行 `node kit.cjs new my-episode` 取得[可用样例](examples/library.json)的独立副本，替换为本集内容。普通 JSON，不执行任意表达式。可直接传入别处的 JSON 文件。

| 顶层字段 | 用途 |
|---|---|
| id | 英文字母开头，英文、数字、短横或下划线，至多 48 字符。避开 CON、AUX、NUL、PRN、COM1–9 和 LPT1–9 等保留名。用作文件名，保持系列与集号明确 |
| title、sources | 单行片名。来源为非空字符串数组，事实填资料及日期，举例标注虚构 |
| fps | 24、25 或 30，全片以整数帧为准，默认 24 |
| data | 键以英文字母开头，后面可用英文数字及下划线。值填数字、另一键名或三项算式，如 `["-", "inRate", "outRate"]`，四则可嵌套。禁用保留键 from、to、delta、pct、rest |
| shots | 镜头数组，顺序播放。内置比例为 16:9 |

每镜给 type、seconds（0.5–90）、title（≤23 字）与 caption（≤42 字）。每镜一句短字幕，自动硬字幕，同时导出 SRT，勿二次烧录。超出可读宽度会提示拆镜。文本里用 `{键名}`，所有数值按最多两位小数展示。默认时长不随音乐变化。不要把未核对的估算精度写成事实。

| type | 还需填写 | 演出 |
|---|---|---|
| host | icon、kicker（≤16 字） | 黑猫主持、道具出场、题注 |
| chain | steps，2–4 项，每项≤8 字 | 依次引出因果关系，最后一环落在 hit |
| flow | icon、from、to、unit、labels（依次为来源、去向、剩余，单项≤6 字） | 将 1–16 件实物分两路。to 表示分出的数量，剩余为 {rest}，需 0≤to≤from |
| count | icon、from、to、unit | 数量为 0–20 的整数，逐件进出。书、箱子带推车 |
| trend | values（2–12 个数字、数据键或公式）、labels（等量字符串）、unit，可填 focus、badge（≤10 字） | 等距横轴，强调 focus 所在点。索引从 0 起，填 1 至末点，默认末点。转折点上可落印章。时间不等距时请另行处理 |
| compare | from、to、unit | 数码读数变化和相对增减。从非正数起算时只显示绝对差 |

icon 可选 book、box、person、bowl、drop。单位≤5 字。count、compare、flow 的 from、to 可填数字、键或公式。trend 的首尾值也生成 from、to。上述四种镜头的文字可用 `{from}`、`{to}`、`{delta}`（有符号差），起点为正时可用 `{pct}`（带百分号）。百分比按起点计算，结果包含方向。“减少”之后建议写绝对差额或由组件自动展示。字幕与数字需和实际语义一致，不把增长一概涂成利好。

## 声音与剪辑点

- sfx 是可选数组。例 `[{"at":"hit","id":"impactWood_light_000","db":-12}]`。at 为镜内秒数或跟随 hit。db 从 −48 到 0。可用 ID 见 [assets/manifest.json](assets/manifest.json) 的 audio_sfx，示例附带五个带 CC0 声明的 Kenney 音效。`--no-sfx` 可忽略分镜音效。音效跟随帧，在片尾裁止。
- 不提供配乐则不读音乐。旁白用 `--voice "本地录音路径"`，从头播放，超过片长会拦截。先手工按语句给每镜定长。选用有权使用的本地音乐时可传 `--bgm "本地音乐路径" --offset 8.5 --gain -15`。offset 指曲目内起始秒数，gain 是相对增益 dB。默认音乐音量有旁白 −16 dB，无旁白 −7 dB。音乐短于成片时留空，长于成片时淡出，不补写、不变速。请试听并按实际响度调节。
- sync 默认为 beat，优先寻找目标动作前后约 0.32 秒的重拍。lock 保持原动作排布。climax 限一镜，在可演出时间内优先选持续能量抬升处的重音，落在别镜则改用本镜强拍。强拍影响主动作、冲击、道具和跟随音效，不整体挪字幕。多个高潮可拆成多段独立编排。
- `--hit 13.25` 是以成片开头为 0 的人工高潮秒数，需有一镜设为 climax，允许区间由程序提示。没有配乐也能用于手工卡点。若要固定解说，使用 lock 与数值音效，不传手动覆盖。
- 分析会出现半速、双速、弱起和变速误差。检查 analysis.json 里的 peaks、beats、confidence、climax。timeline.json 的 hit 为镜内帧，hitSource 的 manual、climax、accent、beat、fixed 分别表示手动、检测高潮、重音、节拍和保留原位。全片落点秒数等于 (start + hit) / fps。

## 文件位置与复现

命令行传入的相对路径以工作目录为基准。内置示例、素材和依赖从工具本身的位置读取。在其他工程中使用时可从工作目录运行 `node "/path/to/code-explainer-video/kit.cjs" new episode01`，这会在当前目录的 episodes 下生成分镜。请按环境换成工具的实际路径。

- check 只做内存校验。preview、draft、render 为每次调用在输出目录的 runs 下建独立子目录。默认输出到当前目录的 output，可用 `--out "路径"` 修改。镜内索引从 0 开始。预览图命名如 f000141.jpg，表示成片第 141 帧（从 0 计），不含声音。
- draft 输出 video.mp4 或含音频的 mix.mp4。render 输出带版本号的 MP4 和同名 SRT。视频包含画面字幕。qa.json 保存实际流信息和本机成片路径，只作本地核验。音频分析结果仅在指定配乐时产生。
- 复现一集需要分镜 JSON、实际使用的字体与音频、版本号和 CLI 参数。外部音频应为本地文件。分镜 JSON、报告和导出物可能包含个人信息，分享前逐项检查。
