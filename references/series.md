# 复古叙事短片的命令与字段

参考[空箱故事](../examples/boxes.json)做港口和路线，参考[多出来的一文](../examples/coin.json)做街市与桌面小剧场。下列命令以工具根目录为例。可从任意工程用 series.cjs 的绝对路径调用，路径有空格时加引号。先把分镜放进自己的目录。

```sh
node series.cjs new myStory --out episodes
node series.cjs check episodes/myStory.json
node series.cjs preview episodes/myStory.json --out review
node series.cjs draft episodes/myStory.json --out review
node series.cjs render episodes/myStory.json --out final
```

new 复制空箱模板，拒绝覆盖。请重写选题、来源、镜头和片尾。check 验证数据和每镜重音帧。preview 输出每镜前中后帧、拼图、timeline.json 与 captions.srt。draft 编码 960×540，render 编码 1920×1080 并复制到输出根目录，文件名自动递增。中间结果在输出目录的 runs 下，每次新建独立子目录。默认输出目录是工作目录下的 output。选择外部音源时，check、preview、draft 和 render 使用相同的 --bgm 参数。

## 分镜

根对象需要 id、title、sources、shots。id 用英文字母开头的文件短名，限英文数字、横线、下划线，最多 48 字符。title 是片尾显示的片名，最多 16 字。sources 列出史料出处或虚构说明，存在源文件中。fps 可选 24、25 或 30，默认 30。

每镜包含 scene、caption、seconds、count。caption 为单行字幕，最多 27 字，尽量控制在 15 字左右。seconds 是原画时长，0.6–60 秒。count 是画面最终物件数，0–6 的整数。place 是可选地点或情境角标。hit 是主动作原本落在本镜的比例，范围 0.25–0.8，默认 0.55。transition 可在第二镜起使用 wipe 遮挡切换或 light 暖光过渡，省略时直切。

| scene | 适用动作 | 附加字段 |
| --- | --- | --- |
| street | 开店、排货、揭示空箱 | item、from、sign、cameo、empty |
| table | 俯视核对、票据或一件物品的细节 | 与 street 相同 |
| dock | 吊钩抓空或落箱到甲板 | mode 为 missing 时 count 必须是 0，load 时至少 1。可加 dawn 和 empty |
| sail | 港口横移，帆船和货轮行进 | reverse、dawn、empty |
| route | 两地之间的移动和到达 | labels 是左右两个站名，每个最多 6 字。count 至少 1。可加 reverse 和 empty |

街市与桌面的 item 选 box、tea、rice、letter、coin、ticket。from 是起始数量，省略则等于 count。sign 最多 6 个字。cameo 开启黑猫短暂探头。empty 是其中空箱的个数，默认零，不能超过总数。reverse 开启从右到左，dawn 开启暖色晨光。以上开关用 JSON 布尔值。

## 选曲与重排

- 无 --bgm 时不加配乐。单镜 sfx 取 tap、wood 或 bell，放在重排后的主动作上。--no-sfx 关闭全部音效，也不传 --bgm 就是静音。没有声音的 MP4 不含音轨。
- 提供可剪辑本地音频或视频时加 --bgm "本地文件路径"。选取第一条音轨，支持常用 MP4、M4A、MP3、WAV、FLAC 等可解码文件。文件名不写进 JSON。用实际选段分析节拍，analysis.json 输出候选重拍。没有可靠节拍时保留原时间。
- 单镜 sync 可用 beat 跟附近的拍，climax 优先选择本镜内的高潮，lock 锁定镜内时序。高潮落在其他镜时，调整选段或镜长，不会把全片强行推到一个重音。timeline.json 里的 start、end、hit 是成片全局整数帧，end 不含在本镜内。
- 要重排整个故事时提供根字段 anchors，格式为若干对 [原画秒,成片秒]。手工锚点接管全片，优先于单镜 sync。两列严格递增，时间不能挤到同一帧。起点自动补零。末尾不写时总长保持原值。要延长收尾，在最后列出 [总原画秒,新总秒]。例如 10 秒画面设 [[2,2.1],[5,4.8],[10,10.5]]，成片为 10.5 秒。每帧按新时间重绘，字幕和音效跟着移动。
- 根字段 audio 可设置 offset 起播秒数、gain 增益（−60 至 0 dB）、fade 尾部淡出秒数。可用 join 在同一授权文件里拼接两段。例如 {"audio":{"offset":1,"gain":-2,"fade":0.3,"join":{"at":7,"from":22,"overlap":0.4}}}，从成片第 7 秒起交叉淡化到音源第 22 秒，重叠 0.4 秒。源文件必须覆盖两个区间，片尾不足会报错。先确认两段能自然衔接。
- 需要讲解配音、图表和数据公式时可使用 kit.cjs 引擎，见 [数据分镜](../FORMAT.md)。两套 JSON 格式分别由对应引擎读取。

## 为新题材加镜头

先在工作副本内扩展。用 lib/episode.cjs 登记字段与范围，用 lib/illustrate.cjs 分派绘制函数，在 lib 下写专属模块。接口为 draw(G, shot, p, t, hit)。G 包含 1600×900 的逻辑画布及调色板，at 保存并变换坐标，end 恢复。p 是原画镜内进度，t 是镜内原画秒，hit 是主动作的原画进度。把真正的接触、反转或露面放在 hit，勿在绘制函数内另读播放器进度。顶部留出 100、底部留出 180 逻辑像素给字。检查前、中、后帧和反向移动。需要分发新模块时一并更新打包清单。
